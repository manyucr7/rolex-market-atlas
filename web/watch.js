import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const $=q=>document.querySelector(q),host=$('.watch'),studio=!!$('#studio'),PI=Math.PI,tau=2*PI;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const styles=[
 {name:'GMT',face:'#132e3e',edge:'#06151f',accent:'#f2b069',metal:'#e2e4e6',ring:'#142b49',half:'#8d3035'},
 {name:'DIVER',face:'#126761',edge:'#05201e',accent:'#feaf4a',metal:'#ccd7de',ring:'#072c29',half:'#072c29'},
 {name:'DRESS',face:'#fff2ce',edge:'#c7b38a',accent:'#a24820',metal:'#ffce82',ring:'#a17a4a',half:'#a17a4a'}
];
let variant=0,amount=0,selected=0,side=false,yaw=-.41,pitch=.25,roll=-.33,drag;
let renderer,scene,camera,model,parts,seconds;
const clips=['Bezel','Hands','Dial','Movement','Case'];
const details=[
 ['The two-tone 24-hour ring works with the arrow hand to track a second time zone.','The graduated bezel pairs with the minute hand to show elapsed minutes.','The polished, slender rim leaves more space for the dial.'],
 'The short hand indicates hours. The longer hand reaches the minute scale. The slender seconds hand turns once per minute.',
 'Raised hour markers surround a radial dial. The chapter ring subdivides each hour into five minutes.',
 'The brass wheels illustrate how motion travels through a gear train. The cutaway is schematic. Rotate to inspect the bridges and screws.',
 'The central case supports the movement. The ridged crown on the right is where the wearer would set the time.'
];
const canvas=(size,draw)=>{
 const c=document.createElement('canvas'); c.width=c.height=size; const ctx=c.getContext('2d');
 ctx.translate(size/2,size/2);ctx.scale(size/2,size/2);draw(ctx);return c
};
function face(c,bezel=false){
 const v=styles[variant],dress=variant===2;
 c.textAlign='center';c.textBaseline='middle';
 if(bezel){
 c.fillStyle=v.ring;c.fillRect(-1,-1,2,2);c.fillStyle=v.half;c.fillRect(-1,0,2,1);
 if(dress)return;
 const count=variant?60:24;
 for(let i=0;i<count;i++){
 c.save();c.rotate(i*tau/count);c.fillStyle='#fff5df';
 if(i===0){c.beginPath();c.moveTo(0,-.843);c.lineTo(-.053,-.958);c.lineTo(.053,-.958);c.fill()}
 else if(i%(variant?10:2)===0){c.font='bold .091px Arial';c.fillText(String(i).padStart(2,'0'),0,-.904)}
 else if(!variant||i<15||i%5===0)c.fillRect(-.008,-.937,.016,.055);
 c.restore()
 }
 return;
 }
 const grad=c.createRadialGradient(-.34,-.54,.02,0,0,1);
 grad.addColorStop(0,v.face);grad.addColorStop(1,v.edge);c.fillStyle=grad;c.fillRect(-1,-1,2,2);
 for(let i=0;i<820;i++){c.rotate(tau/820);c.fillStyle='rgba(255,255,255,'+(.022+.017*Math.sin(i*15.12))+')';c.fillRect(0,-1,.0015,1)}
 const font=dress?'#271f18':'#faf0dc';
 for(let i=0;i<60;i++){
 c.save();c.rotate(i*tau/60);c.fillStyle=font;c.fillRect(-.004,-.985,i%5?.007:.015,i%5?.044:.065);
 if(i%5===0){
 c.fillStyle=v.metal;c.fillRect(-.026,-.886,.052,.171);
 if(!dress){c.fillStyle='#d8edda';c.fillRect(-.017,-.868,.034,.137)}
 }
 c.restore();
 }
 c.fillStyle=font;
 if(!studio){
  c.save();c.translate(0,-.51);c.scale(.001,.001);
  c.fillStyle='#f3d28c';
  c.beginPath();c.moveTo(-68,51);
  for(let i=-2;i<=2;i++){
   const y=-65+8*i*i;
   c.lineTo(i*51,y);c.lineTo(i*33+15,12);
  }
  c.lineTo(68,51);c.closePath();c.fill();
  for(let i=-2;i<=2;i++){c.beginPath();c.arc(i*51,-65+8*i*i,10,0,tau);c.fill()}
  c.beginPath();c.ellipse(0,42,44,10,0,0,tau);c.fillStyle=v.face;c.fill();
  c.fillStyle=font;c.font='bold 80px Georgia,serif';c.fillText('ROLEX',0,125,505);c.restore()
 }else{c.font='bold .071px Arial';c.fillText(v.name,0,-.365)}
 c.fillStyle=dress?'#67432c':v.accent;c.font='.041px Arial';c.fillText('A U T O M A T I C',0,.432);
 if(!dress){c.fillStyle='ivory';c.fillRect(.47,-.073,.189,.146);c.fillStyle='#172531';c.font='bold .112px Arial';c.fillText('13',.562,.005)}
}
function mesh(g,m,p,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o}
const material=(color,metalness=.86,roughness=.25)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide});
function box(p,m,w,h,d,x,y,z,r=.012){return mesh(new RoundedBoxGeometry(w,h,d,2,r),m,p,x,y,z)}
function disk(p,m,r,d,z,x=0,y=0,n=96){
 const o=mesh(new T.CylinderGeometry(r,r,d,n),m,p,x,y,z);o.rotation.x=PI/2;return o
}
function ring(p,m,inside,outside,h,z,x=0,y=0){
 const shape=new T.Shape();shape.absarc(0,0,outside,0,tau);
 const hole=new T.Path();hole.absarc(0,0,inside,0,tau,true);shape.holes.push(hole);
 return mesh(new T.ExtrudeGeometry(shape,{depth:h,curveSegments:56,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2}),m,p,x,y,z-h/2)
}
function radial(p,n,draw){for(let j=0;j<n;j++){const s=new T.Group();p.add(s);s.rotation.z=-j*tau/n;draw(s,j)}}
function print(p,inside,r,z,draw){
 const map=new T.CanvasTexture(canvas(1024,draw));map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const mat=new T.MeshBasicMaterial({map,side:T.DoubleSide});
 mesh(new T.RingGeometry(inside,r,144),mat,p,0,0,z)
}
function build(){
 if(model){model.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});scene.remove(model)}
 model=new T.Group();scene.add(model);
 parts=clips.map(()=>{const g=new T.Group();model.add(g);return g});
 const [bezel,hands,dial,works,body]=parts,v=styles[variant],dress=variant===2;
 const steel=material(v.metal,.94,.2),brushed=material(v.metal,.88,.36),gold=material('#efbf71',.85,.26),black=material('#162029',.68,.37),red=material(v.accent,.49,.24),lume=material(dress?'#2c2a21':'#f1f8dc',.08,.26);
 const link=dress?material('#3c2118',.05,.55):brushed;
 ring(body,steel,.85,1,.32,-.08);ring(body,brushed,.79,.97,.066,-.263);ring(body,black,.74,.79,.025,-.279);
 for(const sign of [-1,1]){
  for(const sx of [-1,1]){
   const lug=box(body,brushed,.21,.6,.265,sx*.572,sign*.898,-.075,.075);lug.rotation.x=sign*-.22;lug.rotation.z=sign*sx*.095
  }
  if(dress){
   box(body,link,.91,1.65,.158,0,sign*1.81,-.166,.072);
   for(let j=0;j<14;j++)for(const x of [-.388,.388])box(body,gold,.012,.067,.01,x,sign*(1.12+j*.107),-.083)
  }else for(let j=0;j<7;j++){
   let y=1.064+.225*j,z=-.147-.017*j*j,w=.93-.026*j;
   const linkGroup=new T.Group();body.add(linkGroup);linkGroup.position.set(0,y*sign,z);linkGroup.rotation.x=-sign*(.06+.105*j);
   for(const sx of [-1,1])box(linkGroup,brushed,.282*w,.225,.17,sx*w*.357,0,0,.035);
   box(linkGroup,steel,.423*w,.224,.177,0,sign*.067,.008,.034)
  }
 }
 const crown=new T.Group();body.add(crown);crown.position.set(1.041,0,-.035);crown.rotation.y=PI/2;disk(crown,steel,.125,.144,0);
 radial(crown,24,g=>box(g,brushed,.018,.022,.132,0,.126,0,.006));disk(crown,black,.077,.006,.075);disk(crown,gold,.042,.009,.08);
 const inner=dress?.886:.776;
 ring(bezel,steel,inner,1.004,.112,.178);ring(bezel,brushed,inner-.007,inner+.024,.033,.233);
 if(!dress){print(bezel,.798,.984,.239,c=>face(c,true));radial(bezel,104,g=>box(g,brushed,.027,.038,.088,0,1,.174,.006))}
 ring(bezel,steel,.983,1,.022,.235);
 const r=inner+.01;disk(dial,black,r,.028,.111);print(dial,0,r,.127,face);
 radial(dial,12,(g,i)=>{
  for(const off of (i===0?[-.033,.033]:[0])){
   box(g,steel,.046,.166,.019,off,r*.8,.138,.006);
   box(g,lume,.027,.136,.009,off,r*.8,.15,.004)
  }
 });
 function hand(angle,len,w,z,mat,tail=.075){
  const h=new T.Group();hands.add(h);h.rotation.z=-angle;
  box(h,mat,w,len+tail,.012,0,(len-tail)/2,z,.004);
  if(w>.03)box(h,lume,w*.54,len*.71,.008,0,len*.54,z+.01,.004);return h
 }
 if(!variant){const gmt=hand(4.1,.618,.021,.16,red);disk(gmt,red,.063,.018,.16,0,.615,3)}
 hand(tau*10.17/12,r*.59,.07,.18,steel);hand(tau*10/60,r*.88,.047,.203,steel);
 seconds=hand(PI,r*.91,.013,.224,red,.19);disk(seconds,red,.027,.013,.224,0,-.17);
 disk(hands,steel,.071,.035,.23);disk(hands,red,.035,.037,.24);
 ring(works,brushed,.65,.834,.089,-.05);
 function gear(x,y,r,n,z,mat){
  const g=new T.Group();works.add(g);g.position.set(x,y,z);
  ring(g,mat,r*.76,r,.041,0);
  radial(g,n,t=>box(t,mat,.024,.038,.031,0,r+.009,0,.003));
  radial(g,6,t=>box(t,mat,.033,r*.82,.027,0,r*.4,0,.005));
  disk(g,steel,.066,.074,0);disk(g,red,.032,.084,0)
 }
 gear(-.316,.123,.324,48,-.066,gold);gear(.22,.26,.213,32,-.069,brushed);gear(.331,-.246,.282,42,-.073,gold);gear(-.142,-.38,.172,26,-.08,steel);
 radial(works,8,g=>{disk(g,steel,.039,.151,-.066,0,.745);box(g,black,.048,.009,.006,0,.745,-.143)});
 const rotor=mesh(new T.RingGeometry(.55,.736,64,1,PI,PI),gold,works,0,0,-.166);
 rotor.rotation.z=.48;
 for(const a of [-.68,.68]){const bridge=box(works,brushed,.081,.627,.038,.192*Math.sign(a),-.244,-.169);bridge.rotation.z=a}
 disk(works,steel,.107,.064,-.186);disk(works,black,.061,.077,-.186);
}
function resize(){
 const aspect=host.clientWidth/Math.max(1,host.clientHeight);
 const frame=studio?Math.max(5.45,3.44/aspect):Math.max(2.58,3.05/aspect);
 camera.left=-frame*aspect/2;camera.right=-camera.left;camera.top=frame/2;camera.bottom=-frame/2;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight,false);draw()
}
function draw(){
 if(!renderer){fallback();return}
 const frac=amount/100;
 model.rotation.set(pitch,yaw,roll,'YXZ');model.scale.setScalar(1-.19*frac);
 parts.forEach((g,i)=>g.position.z=[1.6,.84,.27,-.49,-1.44][i]*frac);
 seconds.rotation.z=-tau*(new Date().getSeconds()/60);
 renderer.render(scene,camera)
}
function fallback(){
 // Keep each layer and control usable on devices without WebGL.
 const v=styles[variant],sep=amount/100;
 const groups=[(c)=>{c.save();c.beginPath();c.arc(0,0,1,0,tau);c.arc(0,0,.79,0,tau,true);c.clip();face(c,true);c.restore()},
 c=>{for(const [a,r] of [[-1,.47],[1,.69],[3.2,.73]]){c.save();c.rotate(a);c.strokeStyle=r>.7?v.accent:'white';c.lineWidth=r>.7?.012:.038;c.beginPath();c.moveTo(0,0);c.lineTo(0,-r);c.stroke();c.restore()}},
 c=>{c.beginPath();c.arc(0,0,.809,0,tau);c.clip();c.scale(.81,.81);face(c)},
 c=>{for(const [x,y,r] of [[-.29,0,.38],[.27,.24,.22],[.27,-.3,.29]]){c.beginPath();c.strokeStyle='#e4ba74';c.lineWidth=.08;c.arc(x,y,r,0,tau);c.stroke();c.setLineDash([.026,.05]);c.beginPath();c.arc(x,y,r+.048,0,tau);c.stroke();c.setLineDash([])}},
 c=>{c.strokeStyle=v.metal;c.lineWidth=.19;c.beginPath();c.arc(0,0,.93,0,tau);c.stroke()}];
 host.replaceChildren();const rear=Math.cos(yaw)<0;
 const layers=rear?[4,3]:[4,3,2,1,0];
 for(const i of layers){const c=canvas(640,groups[i]);c.style.cssText=`position:absolute;top:50%;left:50%;height:${studio?46:77}%;width:auto;transform:translate(-50%,-50%) translateY(${(i-2)*sep*38}%) scaleY(${1-.51*sep}) rotate(${roll+yaw*.4}rad)`;host.append(c)}
 $('.art .tag').textContent='2D COMPATIBILITY VIEW'
}
try{
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;host.append(renderer.domElement);
 scene=new T.Scene();camera=new T.OrthographicCamera(-2,2,2,-2,.1,50);camera.position.z=10;
 const gen=new T.PMREMGenerator(renderer),env=new RoomEnvironment();scene.environment=gen.fromScene(env,.02).texture;env.dispose();gen.dispose();
 const key=new T.DirectionalLight(0xfff4df,2.2);key.position.set(-3,5,4);scene.add(key);
 const rim=new T.DirectionalLight(0xc1eeff,3.4);rim.position.set(4,-2,-3);scene.add(rim);
 build();resize();new ResizeObserver(resize).observe(host);
 if(!reduced)setInterval(()=>{if(!document.hidden&&host.getBoundingClientRect().bottom>0)draw()},1000)
}catch(err){renderer=null;fallback()}
host.onpointerdown=e=>{drag=[e.clientX,e.clientY];host.setPointerCapture(e.pointerId)};
host.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.011;pitch+=(e.clientY-drag[1])*.011;drag=[e.clientX,e.clientY];draw()};
host.onlostpointercapture=host.onpointerup=()=>drag=null;
host.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();yaw+=.18*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));pitch+=.18*((e.key==='ArrowDown')-(e.key==='ArrowUp'));draw()}};
if(studio){
 const buttons=id=>[...document.querySelectorAll('#'+id+' button')];
 const mark=(id,i)=>buttons(id).forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
 function explain(){mark('layers',selected);$('#explain').textContent=selected?details[selected]:details[0][variant]}
 function update(n){
 amount=n;$('#explode').value=n;$('#amount').textContent=n+'%';$('#split').textContent=n?'Reassemble':'Exploded view';
 side=false;$('#back').textContent='Case back';pitch=.25+.77*n/100;yaw=-.41;roll=-.33+.27*n/100;draw()
 }
 buttons('versions').forEach((b,i)=>b.onclick=()=>{variant=i;mark('versions',i);selected=0;explain();if(renderer)build();update(0);
 $('#compare').href=['references.html?code=126710BLRO','references.html?code=124060','condition.html'][i];$('#compare').textContent=['See Rolex GMT-Master II prices →','See Rolex Submariner prices →','Compare Rolex condition premiums →'][i]});
 buttons('layers').forEach((b,i)=>b.onclick=()=>{selected=i;explain();update(100);if(renderer){parts[i].scale.setScalar(1.15);draw();parts[i].scale.setScalar(1)}});
 $('#explode').oninput=e=>update(+e.target.value);$('#split').onclick=()=>update(amount?0:100);
 $('#back').onclick=()=>{if(side){update(0);return}update(0);side=true;pitch=.11;yaw=PI+.15;selected=3;explain();$('#back').textContent='Dial side';draw()};
 $('#home').onclick=()=>{selected=0;explain();update(0)};explain()
}
