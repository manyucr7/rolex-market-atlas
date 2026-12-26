import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
window.makeWatch=function(root,linkAngles){
const $=s=>root.querySelector(s),host=$('.watch'),studio=true,PI=Math.PI,tau=2*PI;
let band='Jubilee · steel',focus=-1,zoom=1;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const styles=[
 {name:'GMT',face:'#142638',edge:'#060d16',accent:'#f57668',metal:'#e2e4e6',ring:'#142b49',half:'#8d3035'},
 {name:'CHRONOGRAPH',face:'#2a3032',edge:'#06070a',accent:'#fafaf4',metal:'#c3c8cc',ring:'#101117',half:'#101117'},
 {name:'DIVER',face:'#204976',edge:'#0a2044',accent:'#f8efce',metal:'#dce1e3',ring:'#143964',half:'#143964'},
 {name:'',face:'#36649a',edge:'#0d253f',accent:'#cedae4',metal:'#b2bbc1',ring:'#929799',half:'#a5a9ae'},
 {name:'',face:'#38637c',edge:'#0d202d',accent:'#e5d8ba',metal:'#ced2d8',ring:'#929799',half:'#a5a9ae'}
];
styles.push({face:'#1c393a',edge:'#0d1b24',metal:'#dbe0e4',ring:'#adb6bb',accent:'#e6cba1'});
let v={...styles[0],brand:'Rolex',lens:true,dual:true,date:3},modelIndex=0;
let variant=0,amount=0,selected=0,side=false,yaw=-.41,pitch=.25,roll=-.33,drag;
let renderer,scene,camera,model,parts,seconds;
const clips=['bezel','hands','dial','movement','case','band','crown','crystal'];
const canvas=(size,draw)=>{
 const c=document.createElement('canvas'); c.width=c.height=size; const ctx=c.getContext('2d');
 ctx.translate(size/2,size/2);ctx.scale(size/2,size/2);draw(ctx);return c
};
// Small dial emblems drawn with paths, independent of external fonts or artwork.
function imprint(c,ink){
 c.save();
 c.scale(.001,.001);
 c.fillStyle=c.strokeStyle=ink;
 c.lineWidth=9;c.lineJoin='round';
 const brand=v.brand;
 if(brand==='Rolex'){
  c.fillStyle=v.light?'#79511c':'#f3d28c';
  c.beginPath();c.moveTo(-68,51);
  for(let i=-2;i<=2;i++){
   const y=-65+8*i*i;
   c.lineTo(i*51,y);c.lineTo(i*33+15,12);
  }
  c.lineTo(68,51);c.closePath();c.fill();
  for(let i=-2;i<=2;i++){c.beginPath();c.arc(i*51,-65+8*i*i,10,0,tau);c.fill()}
  c.beginPath();c.ellipse(0,42,44,10,0,0,tau);c.fillStyle=v.face;c.fill();
 }else if(brand==='Tudor'){
  c.beginPath();c.moveTo(-64,-60);c.quadraticCurveTo(0,-42,64,-60);c.lineTo(59,8);
  c.quadraticCurveTo(53,51,0,72);c.quadraticCurveTo(-53,51,-59,8);c.closePath();
  c.moveTo(-60,-22);c.lineTo(60,-22);c.moveTo(0,-20);c.lineTo(0,70);c.stroke()
 }else if(brand==='Patek Philippe'){
  for(let i=0;i<4;i++){
   c.beginPath();c.moveTo(-8,0);c.lineTo(-12,-39);c.lineTo(-32,-61);
   c.lineTo(32,-61);c.lineTo(12,-39);c.lineTo(8,0);c.fill();c.rotate(PI/2)
  }
 }else{
  c.font='bold 159px Georgia,serif';c.fillText(brand==='Omega'?'Ω':'AP',0,5)
 }
 c.fillStyle=ink;
 c.font=brand==='Patek Philippe'||brand==='Audemars Piguet'?'bold 53px Georgia,serif':'bold 80px Georgia,serif';
 c.fillText(brand.toUpperCase(),0,125,505);
 c.restore()
}
function face(c,bezel=false){
 c.textAlign='center';c.textBaseline='middle';
 const ink=v.light?'#162434':v.warm?'#ffda9b':'#faf4e9';
 if(bezel){
  c.fillStyle=v.ring;c.fillRect(-1,-1,2,2);c.fillStyle=v.half;c.fillRect(-1,0,2,1);
  if(variant>=3)return;
  if(variant===1){
   for(let i=0;i<60;i++){
    c.save();c.rotate(tau*i/60);c.fillStyle='#f8f7ea';
    if(i%5===0&&i>5){c.font='bold .07px Arial';c.fillText(Math.round(3600/i),0,-.904)}
    else c.fillRect(-.007,-.965,.014,.052);c.restore()
   }
   c.font='bold .05px Arial';c.fillText('TACHYMETER',0,-.904);return
  }
  const count=variant?60:24;
  for(let i=0;i<count;i++){
   c.save();c.rotate(i*tau/count);c.fillStyle=v.bezelInk||(v.light&&variant===0?'#172632':'#fff5df');
   if(i===0&&v.sixty){c.font='bold .091px Arial';c.fillText('60',0,-.904)}
   else if(i===0){c.beginPath();c.moveTo(0,-.843);c.lineTo(-.053,-.958);c.lineTo(.053,-.958);c.fill()}
   else if(i%(variant?10:2)===0){c.font='bold .091px Arial';c.fillText(String(v.countdown?60-i:i).padStart(2,'0'),0,-.904)}
   else if(!variant||i<15||i%5===0)c.fillRect(-.008,-.937,.016,.055);
   c.restore()
  }
  return;
 }
 const grad=c.createRadialGradient(-.34,-.54,.02,0,0,1);
 grad.addColorStop(0,v.face);grad.addColorStop(1,v.light?'#c4bcad':v.edge);c.fillStyle=grad;c.fillRect(-1,-1,2,2);
 for(let i=0;i<820;i++){c.rotate(tau/820);c.fillStyle='rgba(255,255,255,'+(.022+.017*Math.sin(i*15.12))+')';c.fillRect(0,-1,.0015,1)}
 if(variant===3||v.grid){
  const step=v.grid?.142:v.two?.049:v.darkRim?.088:.065;
  for(let i=-1;i<1;i+=step)for(let j=-1;j<1;j+=step){c.fillStyle=v.darkRim&&v.face!=='#161d21'?'#3b221577':'#06121c77';c.fillRect(i,j,step*.93,step*.93);c.fillStyle=v.darkRim&&v.face!=='#161d21'?'#efa57170':'#73aecc44';c.fillRect(i+.006,j,step*.76,step*.76)}
 }
 if(v.lines)for(let i=-1;i<1;i+=.072){c.fillStyle='#080d2077';c.fillRect(-1,i,2,.016);c.fillStyle='#fefefe44';c.fillRect(-1,i+.018,2,.009)}
 if(v.inner){c.beginPath();c.arc(0,0,.922,0,tau);c.strokeStyle='#071731';c.lineWidth=.155;c.stroke()}
 if(v.waves){
  c.strokeStyle=v.light?'#53698666':'#b6d9ff55';c.lineWidth=.009;
  for(let y=-1;y<1;y+=.073){
   c.beginPath();for(let x=-1;x<=1;x+=.01)c.lineTo(x,y+.021*Math.sin(x*27));c.stroke()
  }
 }
 if(v.facets){
  for(let i=0;i<12;i++){c.rotate(tau/12);c.beginPath();c.moveTo(-.2,-.72);c.lineTo(.2,-.72);c.lineTo(.29,-1);c.lineTo(-.29,-1);c.fillStyle=i%2?'#30201122':'#ffffff77';c.fill()}
 }
 for(let i=0;i<60;i++){
  c.save();c.rotate(i*tau/60);c.fillStyle=ink;c.fillRect(-.004,-.985,i%5?.007:.015,i%5?.044:.065);
  if(i%5===0&&i!==5*v.date){
   if(numberAt(i/5)){
    c.translate(0,-.814);c.rotate(-i*tau/60);
    if(v.numerals==='quarter')c.fillStyle=v.accent;
    c.font='bold .139px Georgia,serif';c.fillText(v.numerals==='roman'?['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i/5]:(i/5||12),0,0)
   }else if(!renderer)c.fillRect(-.02,-.88,.04,.142);
  }
  c.restore()
 }
 function counter(x,y,moon=false){
  c.save();c.translate(x,y);
  c.beginPath();c.arc(0,0,.209,0,tau);c.fillStyle=v.counterColour||(v.whiteCounters?'#e8e6df':v.silver?'#c7cace':'#0d1523');c.fill();c.strokeStyle='#a7acad';c.lineWidth=.009;c.stroke();
  if(v.panda||moon){c.beginPath();c.arc(0,0,.157,0,tau);c.fillStyle=moon?'#123c61':whiteDial;c.fill()}
  for(let i=0;i<30;i++){c.rotate(tau/30);c.fillStyle=v.silver||v.whiteCounters?'#142024':'#eee';c.fillRect(-.003,-.205,.006,i%5?.014:.043)}
  if(moon){c.fillStyle='#edc879';c.beginPath();c.arc(.035,-.018,.086,0,tau);c.fill()}
  else{c.rotate(x*3+y);if(v.panda)c.fillStyle='#182e30';c.fillRect(-.007,-.173,.014,.2)}
  c.restore()
 }
 const whiteDial='#f7f4ed';
 if(v.moonReserve){
  counter(-.38,.36,true);counter(.49,.15);
  c.beginPath();c.arc(-.43,-.19,.22,-2.45,-.77);c.strokeStyle=ink;c.lineWidth=.027;c.stroke();
 }
 if(v.chrono===1)counter(0,.46);
 else if(v.chrono||v.calendar==='four'){
  const y=v.manual&&variant===5?.09:0;
  counter(-.455,y);counter(.455,y);
  if(v.chrono===3)counter(0,.46);
  if(v.calendar==='four')counter(0,-.45)
 }
 if(v.calendar||v.pilot)counter(0,.46,!!v.calendar);
 function aperture(text,x,y){
  c.fillStyle=whiteDial;c.fillRect(x-.116,y-.058,.232,.116);c.fillStyle='#172531';c.font='bold .085px Arial';c.fillText(text,x,y,.202)
 }
 if(v.day)aperture('MON',0,-.74);
 if(v.date)aperture('13',.61*Math.sin(v.date*PI/6),-.61*Math.cos(v.date*PI/6));
 if(v.calendar==='annual'){aperture('MON',-.345,-.48);aperture('13',0,-.604);aperture('JAN',.345,-.48)}
 if(v.calendar==='twin'){aperture('MON',-.127,-.574);aperture('JAN',.127,-.574)}
 c.save();
 if(v.calendar==='four'){c.translate(0,-.145);c.scale(.55,.55)}
 else if(v.calendar){c.translate(0,-.329);c.scale(.8,.8)}
 else c.translate(0,-.51);
 imprint(c,ink);c.restore();
 if(v.redLine){c.fillStyle='#ff5544';c.font='bold .063px Arial';c.fillText('SEA-DWELLER',0,.34)}
 if(!v.moonReserve&&!v.chrono&&!v.calendar&&!v.pilot&&v.date!==6){c.fillStyle=ink;c.font='.045px Arial';c.fillText('A U T O M A T I C',0,.42)}
}
function numberAt(i){
 return ['roman','arabic'].includes(v.numerals)|| (v.numerals==='quarter'&&i%3===0)||(v.numerals==='369'&&i&&i%3===0)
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
// Simulated lume colours are independent of the dial's daytime paint.
let night=false,keyLight,rimLight;
const glowColour=()=>v.brand==='Rolex'?'#39d9ff':v.warm?'#b4ff9e':v.brand==='Omega'?'#67e5ff':'#52ffbd';
function setLighting(){
 if(!renderer)return;
 scene.environmentIntensity=night ? .055 : .68;
 keyLight.color.set(night?0x839bdc:0xfff4df);
 keyLight.intensity=night ? .28 : 2.05;
 rimLight.color.set(night?0x649eff:0xc1eeff);
 rimLight.intensity=night?1.3:3.4;
 renderer.toneMappingExposure=night ? .78 : 1.12;
 model.traverse(o=>{
  const mat=o.material;
  if(!mat)return;
  if(mat.userData.lume){
   mat.emissive.set(glowColour());
   mat.emissiveIntensity=night?2.25:0;
  }
  if(mat.userData.halo)o.visible=night;
  if(mat.isMeshBasicMaterial&&mat.map&&!mat.userData.halo)mat.color.set(night?0x344362:0xffffff);
 });
}
// Attach spill to each inlay so the glow follows the part in exploded view.
function addHalos(lume){
 lume.userData.lume=true;
 const texture=new T.CanvasTexture(canvas(96,c=>{
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,'rgba(255,255,255,.75)');
  g.addColorStop(.36,'rgba(255,255,255,.28)');
  g.addColorStop(1,'rgba(255,255,255,0)');
  c.fillStyle=g;c.fillRect(-1,-1,2,2)
 }));
 const glow=new T.MeshBasicMaterial({map:texture,color:glowColour(),transparent:true,opacity:.7,
   blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
 glow.userData.halo=true;
 const inlays=[];
 model.traverse(o=>{if(o.material===lume)inlays.push(o)});
 for(const o of inlays){
  const bounds=new T.Box3().setFromBufferAttribute(o.geometry.attributes.position);
  const size=bounds.getSize(new T.Vector3());
  const circle=o.geometry.type==='CylinderGeometry';
  const halo=mesh(new T.PlaneGeometry(size.x+.16,(circle?size.z:size.y)+.16),glow,o.parent);
  halo.position.copy(o.position);halo.position.z+=(circle?size.y:size.z)*.5+.002;
  halo.rotation.z=o.rotation.z;
 }
}

function build(){
 if(model){model.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});scene.remove(model)}
 model=new T.Group();scene.add(model);
 parts=clips.map(()=>{const g=new T.Group();model.add(g);return g});
 const [bezel,hands,dial,works,body,bracelet,wind,glass]=parts;
 const steel=material(v.metal,.94,.2),brushed=material(v.metal,.88,.36),gold=material('#efbf71',.85,.26),black=material('#162029',.68,.37),red=material(v.accent,.49,.24),lume=material(v.light?'#2c2a21':v.warm?'#ffdb95':'#f1f8dc',.08,.26);
 const fabric=band.includes('fabric'),leather=band.includes('Leather'),soft=band.includes('soft touch'),rubber=/rubber|composite/i.test(band);
 const color=/khaki/i.test(band)?'#666e4c':/green/i.test(band)?'#155445':/brown|striped/i.test(band)?'#634833':/Taupe/.test(band)?'#a67f65':/Slate/.test(band)?'#53555b':/blue/i.test(band)?'#163658':/black/i.test(band)?'#15191f':leather?'#703f2b':fabric||soft?'#153360':band.includes('Orange')?'#f35c18':'#1c2127';
 const link=material(color,.04,.72),centre=v.centre?material(v.centre,.9,.22):steel;
 ring(body,steel,.85,1,.32,-.08);ring(body,brushed,.79,.97,.066,-.263);ring(body,black,.74,.79,.025,-.279);
 for(const sign of [-1,1]){
  for(const sx of [-1,1]){
   const lug=box(body,brushed,.21,.6,.265,sx*.572,sign*.898,-.075,.075);lug.rotation.x=sign*-.22;lug.rotation.z=sign*sx*.095
  }
  if(band.includes('mesh')){
   box(bracelet,brushed,.9,1.62,.14,0,sign*1.81,-.166,.058);
   for(let j=0;j<64;j++)box(bracelet,steel,.89,.014,.018,0,sign*(1.04+j*.024),-.09).rotation.z=.05
  }else if(fabric||leather||soft||rubber){
   box(bracelet,link,.91,1.65,.158,0,sign*1.81,-.166,.072);
   if(leather||soft)for(let j=0;j<14;j++)for(const x of [-.388,.388])box(bracelet,leather?gold:steel,.012,.067,.01,x,sign*(1.12+j*.107),-.083);
   if(fabric){for(let j=0;j<80;j++)box(bracelet,link,.89,.007,.014,0,sign*(1.06+j*.019),-.08);box(bracelet,brushed,.066,1.56,.01,0,sign*1.84,-.07)}
   if(rubber)for(const x of [-.32,.32])box(bracelet,link,.043,1.54,.02,x,sign*1.84,-.078);
   if(sign<0)for(let j=0;j<4;j++)disk(bracelet,black,.032,.018,-.068,0,-1.81-j*.18);
  }else for(let j=0;j<7;j++){
   let y=1.064+.225*j,z=-.147-.017*j*j,w=.93-.026*j;
   const linkGroup=new T.Group();bracelet.add(linkGroup);linkGroup.position.set(0,y*sign,z);linkGroup.rotation.x=-sign*(.06+.105*j);
   for(const sx of [-1,1])box(linkGroup,brushed,.282*w,.225,.17,sx*w*.357,0,0,.035);
   if(/Jubilee|Five-link/.test(band)||(variant===1&&v.brand==='Omega')){for(let k=-1;k<=1;k++)box(linkGroup,centre,.138*w,.221,.182,k*.14*w,sign*(k?.046:0),.014,.035)}
   else if(variant===3){for(let k of [-1,1])box(linkGroup,steel,.118*w,.209,.179,k*.154*w,sign*.058,.014,.018);box(linkGroup,brushed,.195*w,.22,.17,0,0,0,.012)}
   else box(linkGroup,centre,.423*w,.224,.177,0,sign*.067,.008,.034)
  }
 }
 if(v.left)wind.rotation.z=PI;
 const crown=new T.Group();wind.add(crown);crown.position.set(1.041,0,-.035);crown.rotation.y=PI/2;disk(crown,steel,.125,.144,0);
 radial(crown,24,g=>box(g,brushed,.018,.022,.132,0,.126,0,.006));disk(crown,black,.077,.006,.075);disk(crown,gold,.042,.009,.08);
 if(v.chrono||v.pilot)for(let sign of [-1,1]){const p=disk(wind,brushed,.09,.168,-.04,v.pilot?-1.004:1.004,sign*.335);p.rotation.y=PI/2}
 if(!variant)for(let sign of [-1,1])box(body,steel,.198,.13,.211,v.left?-.975:.975,sign*.175,-.027,.05);
 if(v.inner){const p=disk(wind,steel,.108,.19,-.055,-.919,.55);p.rotation.z=PI/3}
 if(variant===4&&!v.grid)for(let sign of [-1,1])box(body,steel,.185,.49,.24,.973*sign,0,-.055,.06);
 const inner=variant>2?.80:.776;
 if(variant===5){
 ring(bezel,steel,inner,1,.128,.186);
 if(v.fluted||v.notched)radial(bezel,v.notched?48:104,g=>{
  box(g,brushed,v.notched?.064:.039,.172,.033,0,.895,.254,.004).rotation.y=.44
 });
 }else if(variant<3){
 ring(bezel,steel,inner,1.004,.112,.178);ring(bezel,brushed,inner-.007,inner+.024,.033,.233);
 print(bezel,.798,.984,.239,c=>face(c,true));
 if(variant===2&&!v.sixty)disk(bezel,lume,.023,.014,.248,0,.897);
 if(variant!==1)radial(bezel,104,g=>box(g,brushed,.027,.038,.088,0,1,.174,.006));
 ring(bezel,steel,.983,1,.022,.235)
 }else{
 const outline=new T.Shape(),hole=new T.Path(),ap=variant===3;
 for(let i=0;i<= (ap?8:128);i++){
 const a=ap?tau*(i+.5)/8:tau*i/128;
 const z=t=>Math.sign(t)*Math.pow(Math.abs(t),ap?1:.72);
 const x=z(Math.sin(a))*(ap?1.076:1.011),y=z(Math.cos(a))*(ap?1.076:.988);
 if(!i)outline.moveTo(x,y);else outline.lineTo(x,y)}
 hole.absarc(0,0,inner,0,tau,false);outline.holes.push(hole);
 mesh(new T.ExtrudeGeometry(outline,{depth:.117,bevelThickness:.016,bevelSize:.016,bevelSegments:4,curveSegments:64}),v.darkRim?black:brushed,bezel,0,0,.133);
 ring(bezel,steel,inner-.018,inner+.022,.033,.241);
 if(ap)radial(bezel,8,g=>{g.rotation.z+=PI/8;disk(g,black,.054,.023,.262,0,.943,6);disk(g,steel,.047,.023,.268,0,.943,6);box(g,black,.067,.009,.007,0,.943,.281,.001)})
 }
 const clearGlass=new T.MeshPhysicalMaterial({color:0xb3e8ff,transparent:true,opacity:.089,roughness:.12,depthWrite:false});
 disk(glass,clearGlass,inner-.012,.023,.288);
 if(v.lens)box(glass,clearGlass,.193,.128,.062,v.left?-.475:.475,0,.312,.03);
 const r=inner+.01;disk(dial,black,r,.028,.111);print(dial,0,r,.127,face);
 radial(dial,12,(g,i)=>{
  if(numberAt(i)||(v.date&&i===v.date)||(i===0&&v.day))return;
  if(!v.square&&(variant===0||variant===2)&&i%3){disk(g,steel,.048,.022,.14,0,r*.81);disk(g,lume,.038,.019,.152,0,r*.81);return}
  for(const off of (i===0||(v.double&&i%3===0)?[-.033,.033]:[0])){
   box(g,steel,v.square?.102:.046,v.square?.105:.166,.019,off,r*.8,.138,.006);
   box(g,lume,v.square?.083:.027,v.square?.082:.136,.009,off,r*.8,.15,.004)
  }
 });
 function hand(angle,len,w,z,mat,tail=.075){
  const h=new T.Group();hands.add(h);h.rotation.z=-angle;
  box(h,mat,w,len+tail,.012,0,(len-tail)/2,z,.004);
  if(w>.03)box(h,lume,w*.54,len*.71,.008,0,len*.54,z+.01,.004);return h
 }
 if(v.dual){const gmt=hand(4.1,.618,.021,.16,red);disk(gmt,red,.063,.018,.16,0,.615,3)}
 const hour=hand(tau*10.17/12,r*.59,.07,.18,steel);
 if(v.brand==="Tudor"&&v.shape!==5)box(hour,lume,.133,.133,.02,0,.38,.194,.003).rotation.z=PI/4;
 if(v.brand==="Rolex"&&(variant===0||variant===2))disk(hour,lume,.077,.02,.194,0,.34);hand(tau*10/60,r*.88,.047,.203,steel);
 seconds=hand(PI,r*.91,.013,.224,red,.19);disk(seconds,red,.027,.013,.224,0,-.17);
 seconds.visible=!v.two;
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
 if(!v.manual){const rotor=mesh(new T.RingGeometry(.55,.736,64,1,PI,PI),gold,works,0,0,-.166);
 rotor.rotation.z=.48;
 for(const a of [-.68,.68]){const bridge=box(works,brushed,.081,.627,.038,.192*Math.sign(a),-.244,-.169);bridge.rotation.z=a}
 }disk(works,steel,.107,.064,-.186);disk(works,black,.061,.077,-.186);
 addHalos(lume);setLighting();
}
function resize(){
 if(!host.clientWidth||!host.clientHeight)return;const aspect=host.clientWidth/host.clientHeight;
 const frame=studio?Math.max(5.45,2.81/aspect):Math.max(2.58,3.05/aspect);
 camera.left=-frame*aspect/2;camera.right=-camera.left;camera.top=frame/2;camera.bottom=-frame/2;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight,false);draw()
}
function draw(){
 if(!renderer){fallback();return}
 const frac=amount/100;
 model.rotation.set(pitch,yaw,roll,'YXZ');model.scale.setScalar(zoom*(focus===5?1:focus>=0?1.41:1-.20*frac));
 parts.forEach((g,i)=>{g.visible=focus===-1||i===focus;g.position.z=[1.29,.63,.02,-.67,-1.33,-1.37,-1.28,1.94][i]*frac;g.position.x=i===6?(focus===6?-1.04:frac*.75):0});
 parts[7].children[0].material.opacity=focus===7?.56:frac?.28:.055;
 seconds.rotation.z=-tau*(new Date().getSeconds()/60);
 renderer.render(scene,camera)
}
function fallback(){
 // Keep each layer and control usable on devices without WebGL.
 const sep=amount/100;
 function nightMarkers(c){
  c.fillStyle=glowColour();c.shadowColor=glowColour();c.shadowBlur=15;
  for(let i=0;i<12;i++){
   if(numberAt(i)||(i===v.date&&v.date)||(i===0&&v.day))continue;
   c.save();c.rotate(i*tau/12);
   if(i%3&&!v.square&&(variant===0||variant===2)){c.beginPath();c.arc(0,-.81,.043,0,tau);c.fill()}
   else c.fillRect(-.024,-.878,.048,.136);
   c.restore()
  }
 }
 const groups=[(c)=>{c.save();c.beginPath();c.arc(0,0,1,0,tau);c.arc(0,0,.79,0,tau,true);c.clip();face(c,true);c.restore()},
 c=>{for(const [a,r] of [[-1,.47],[1,.69],[3.2,.73]]){c.save();c.rotate(a);c.strokeStyle=night?(r>.7?'#607998':glowColour()):r>.7?v.accent:'white';if(night&&r<.7){c.shadowColor=glowColour();c.shadowBlur=12}c.lineWidth=r>.7?.012:.038;c.beginPath();c.moveTo(0,0);c.lineTo(0,-r);c.stroke();c.restore()}},
 c=>{c.beginPath();c.arc(0,0,.809,0,tau);c.clip();c.scale(.81,.81);face(c);if(night){c.fillStyle="#030c21dd";c.fillRect(-1,-1,2,2);nightMarkers(c)}},
 c=>{for(const [x,y,r] of [[-.29,0,.38],[.27,.24,.22],[.27,-.3,.29]]){c.beginPath();c.strokeStyle='#e4ba74';c.lineWidth=.08;c.arc(x,y,r,0,tau);c.stroke();c.setLineDash([.026,.05]);c.beginPath();c.arc(x,y,r+.048,0,tau);c.stroke();c.setLineDash([])}},
 c=>{c.strokeStyle=v.metal;c.lineWidth=.19;c.beginPath();c.arc(0,0,.93,0,tau);c.stroke()}];
 groups.push(c=>{c.fillStyle=/Taupe/.test(band)?'#a67f65':/blue/i.test(band)?'#163658':/black/i.test(band)?'#15191f':band.includes('Orange')?'#df7427':band.includes('Leather')?'#72462d':/rubber|composite/i.test(band)?'#151515':band.includes('fabric')||band.includes('touch')?'#193860':'#b6c1c4';for(const sign of [-1,1]){c.save();c.scale(1,sign);c.fillRect(-.24,.38,.48,.61);c.strokeStyle='#334444';c.lineWidth=.008;if(band.toLowerCase().includes('steel'))for(let n=0;n<6;n++)c.strokeRect(-.24,.39+n*.1,.48,.1);c.restore()}},
 c=>{c.fillStyle=v.metal;c.fillRect(v.left?-.97:.73,-.105,.24,.21);if(v.chrono)for(let k of [-1,1])c.fillRect(.7,.33*k,.19,.11)},
 c=>{c.fillStyle='#89cce239';c.strokeStyle='#cceeff';c.lineWidth=.016;c.beginPath();c.arc(0,0,.81,0,tau);c.fill();c.stroke()});
 host.replaceChildren();const rear=Math.cos(yaw)<0;
 const layers=focus>=0?[focus]:rear?[5,4,3]:[5,4,6,3,2,1,0,7];
 for(const i of layers){const c=canvas(640,groups[i]);c.style.cssText=`position:absolute;top:50%;left:50%;height:${(i===5?90:46)*zoom}%;width:auto;transform:translate(-50%,-50%) translateY(${([2,1,0,-1,-2,-1,-2,3][i])*sep*24}%) scaleY(${1-.51*sep}) rotate(${roll+yaw*.4}rad)`;if(night&&i!==1&&i!==2)c.style.filter="brightness(.33) sepia(.35) hue-rotate(165deg)";host.append(c)}
 $('.art .tag').textContent='2D COMPATIBILITY VIEW'
}
try{
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;host.append(renderer.domElement);
 scene=new T.Scene();camera=new T.OrthographicCamera(-2,2,2,-2,.1,50);camera.position.z=10;
 const gen=new T.PMREMGenerator(renderer),env=new RoomEnvironment();scene.environment=gen.fromScene(env,.02).texture;env.dispose();gen.dispose();
 keyLight=new T.DirectionalLight(0xfff4df,2.2);keyLight.position.set(-3,5,4);scene.add(keyLight);
 rimLight=new T.DirectionalLight(0xc1eeff,3.4);rimLight.position.set(4,-2,-3);scene.add(rimLight);
 build();resize();new ResizeObserver(resize).observe(host);
 if(!reduced)setInterval(()=>{if(!document.hidden&&host.clientWidth&&host.getBoundingClientRect().bottom>0&&host.getBoundingClientRect().top<innerHeight)draw()},1000)
}catch(err){renderer=null;fallback()}
host.onpointerdown=e=>{drag=[e.clientX,e.clientY];host.setPointerCapture(e.pointerId)};
host.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.011;pitch+=(e.clientY-drag[1])*.011;drag=[e.clientX,e.clientY];draw();linkAngles([yaw,pitch,roll])};
host.onlostpointercapture=host.onpointerup=()=>drag=null;
host.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();yaw+=.18*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));pitch+=.18*((e.key==='ArrowDown')-(e.key==='ArrowUp'));draw();linkAngles([yaw,pitch,roll])}};

return {
 lighting(isNight){night=isNight;setLighting();draw()},
 rotate(a){[yaw,pitch,roll]=a;draw()},
 zoom(x){zoom=x;draw()},
 update(index,newBand,f,n,isBack,z,watch){
  const rebuild=modelIndex!==index||band!==newBand;
  modelIndex=index;variant=watch.look.shape;
  v={...styles[variant],...watch.look,brand:watch.brand};
  if(watch.look.face&&!v.light)v.edge='#080e13';
  if(watch.look.ring&&!watch.look.half)v.half=v.ring;
  band=newBand;focus=f;amount=n;zoom=z;
  yaw=isBack?PI+.13:-.24;pitch=.13+.93*n/100;roll=-.21+.12*n/100;
  if(renderer){if(rebuild)build();resize()}else fallback()
 }
}
};
