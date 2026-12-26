const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
$('#menu').onclick=e=>e.currentTarget.setAttribute('aria-expanded',$('nav').classList.toggle('open'));
const parts=['Bezel','Hands','Dial','Movement','Case','Band','Crown & pushers','Crystal'];
const watches=[
 ['Rolex','GMT-Master II','126710BLRO','Follow the arrow hand around the 24-hour ring to read a second time zone. The red and blue halves make it easy to spot day and night.',
 ['Jubilee · steel','Oyster · steel'],['24-hour scale · red and blue','Four hands including a 24-hour arrow','Black · date at three','3285 · automatic · dual time','Oystersteel · round','Oyster or Jubilee','Crown with guards','Sapphire · date magnifier'],
 'https://assets.rolex.com/api/brochure/en-us/gmt-master-ii/m126710blro-0001.pdf','https://monochrome-watches.com/rolex-gmt-master-ii-126710blnr-126710blro-oyster-bracelet-option-2021-price/'],
 ['Omega','Speedmaster Moonwatch','310.30.42.50.01.002','Look at the three smaller dials. The central chronograph hand and the tachymeter scale turn elapsed time over a known distance into average speed.',
 ['Steel bracelet','Black rubber · aftermarket','Orange rubber · aftermarket'],['Tachymeter scale','Time and chronograph hands','Black · three subdials','3861 · manual · 50 h reserve','Steel · round with curved lugs','Steel or third-party rubber','Crown and two timing pushers','Sapphire'],
 'https://media.omegawatches.com/documents/manuals/31030425001002_User_Manual_EN.pdf','https://zealande.com/products/rubber-strap-for-omega-speedmaster'],
 ['Tudor','Black Bay Fifty-Eight','79030B','Look for the square on the hour hand. Its snowflake shape helps separate it from the longer minute hand against the navy dial.',
 ['Steel bracelet','Navy fabric','Blue soft touch'],['60-minute dive scale','Snowflake hour hand','Navy · no date','MT5402 · automatic · 70 h reserve','Steel · round','Steel, fabric or soft touch','Exposed winding crown','Domed sapphire'],
 'https://media.tudorwatch.com/image/upload/fl_attachment/v1/tudorwatch/pressroom/products/black-bay-58/pdf/tudor2020-blackbayfifty-eight-navyblue-en.pdf'],
 ['Audemars Piguet','Royal Oak','15500ST.OO.1220ST.01','Count the eight screws around the bezel, then zoom in on the repeating squares of the blue dial. Look at how the first bracelet link meets the case.',
 ['Integrated steel','Rubber · archive example'],['Octagon · eight screws','Baton hands','Blue · grid texture and date','4302 · automatic · time and date','Steel · integrated lugs','Steel · rubber seen in one listing','Faceted crown','Sapphire'],
 'https://www.audemarspiguet.com/en/watch-collection/royal-oak/15500ST.OO.1220ST.01'],
 ['Patek Philippe','Nautilus','5711/1A-010','Compare the outline with the Royal Oak. The rounded corners and lateral hinges evoke a ship’s porthole. Fine horizontal lines run across the blue dial.',
 ['Integrated steel','Leather · conversion study'],['Rounded octagonal frame','Rounded baton hands','Blue · horizontal ridges and date','Automatic · calibre varies by production year','Steel · porthole shape','Steel · conversion requires hardware','Crown between side shoulders','Sapphire'],
 'https://www.patek.com/en/collection/nautilus-50th-anniversary','https://www.watchprosite.com/patek-philippe/i-changed-5711-bracelet-to-strap/11.1330846.17443676/']
].map(([brand,title,code,story,bands,info,url,strap])=>({brand,title,code,story,bands,info,url,strap,stats:catalog.find(r=>r[0]===brand&&r[1]===code)}));
const usd=p=>p==null?'Under 10 rows':p.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const slots=[0,1], bands=[0,0], viewers=[];let dual=false,focus=-1,back=false,amount=0,zoom=1;
const controls=`<div class="deck"><div class="pieces"><button data-part="-1" aria-pressed="true">Whole watch</button>${parts.map((p,i)=>`<button data-part="${i}">${p}</button>`).join('')}</div>
<div class="tools7"><button id="explode">Exploded view</button><label>Separate <input type="range" id="sep" min="0" max="100" value="0"></label><button id="rear">Case back</button><label>Zoom <input type="range" id="zoom" min="70" max="210" value="100"></label><button id="reset7">Reset view</button><label id="syncBox" hidden><input type="checkbox" id="sync" checked> Link rotation</label></div></div>`;
$('#main').innerHTML=`<section class="room"><div class="wrap"><div class="row"><div><div class="cap">05 / Watch studio</div><h1>Five brands, <i>side by side.</i></h1></div><div class="switch"><button aria-pressed="true" id="one">Single</button><button aria-pressed="false" id="two">Compare</button></div></div>
<p class="preface">Five real references, illustrated in 3D. Drag to rotate, change the band or isolate a component. The models show design features and simplified mechanics.</p>
<div id="benches">${slots.map((v,i)=>`<article id="bench${i}" class="bench" ${i?'hidden':''}><div class="art"><div class="watch" tabindex="0" aria-label="Rotate watch ${i+1} with arrow keys"></div><span class="tag">3D STUDY &nbsp; / &nbsp; DRAG TO ROTATE</span></div><div class="readout"><label>${i?'B':'A'} · Choose watch<select class="pick" aria-label="Watch ${i+1}">${watches.map((w,j)=>`<option value="${j}" ${v===j?'selected':''}>${w.brand} · ${w.title}</option>`).join('')}</select></label><div class="id7"></div><label>Band<select class="band7" aria-label="Band ${i+1}"></select></label><p class="fitnote"></p></div></article>`).join('')}</div>
${controls}</div></section>
<section class="wrap plate"><div class="overline">On the bench</div><h2 id="sectionHeading">Watch anatomy</h2><p id="compareNote"></p><div class="scroll" id="specs"></div>
<p class="fine">Sizes and asking prices summarise the 2023 listing archive, with USD assumed. The size is the most reported case diameter. Band changes are visual only. A reported strap or third-party conversion is no guarantee of fit. The eight views are simplified assemblies. The gears and bridges are illustrative, and the rear view is a cutaway. No manufacturer CAD or affiliation.</p>
<div class="band"><div class="overline">The archive · 2023</div><h2>Find a reference</h2><p>Explore all 11,334 brand and reference combinations. The five featured watches above have 3D views. The archive below is a searchable price catalogue.</p>
<div class="tools7"><select aria-label="Filter brand" id="brand"><option value="">All five brands</option>${watches.map(w=>`<option>${w.brand}</option>`).join('')}</select><input id="find" type="search" placeholder="Model or reference" aria-label="Model or reference"><button id="prev">Previous</button><button id="next">Next</button><span id="total" aria-live="polite"></span></div>
<div class="scroll"><table><thead><tr><th>Brand</th><th>Reported model</th><th>Reference</th><th>Listings</th><th>Median ask</th></tr></thead><tbody id="records7"></tbody></table></div></div>
<h3>Reference and band notes</h3><div id="notes"></div><p class="fine">Data from <a href="https://www.kaggle.com/datasets/philmorekoung11/luxury-watch-listings">Philmore Koung</a>. Sparse or inconsistent listing labels can split one watch across multiple codes. Medians are hidden below ten listings.</p></section>`;
function paint(i){
 const w=watches[slots[i]],root=$('#bench'+i),el=s=>root.querySelector(s);
 el('.pick').value=slots[i];el('.band7').replaceChildren(...w.bands.map((t,j)=>new Option(t,j)));el('.band7').value=bands[i];
 el('.id7').innerHTML=`<div class="cap">${w.brand}</div><h2>${w.title}</h2><small>REF. ${w.code}</small><p>${focus===-1?w.story:parts[focus]+' · '+(focus===5?w.bands[bands[i]]:w.info[focus])}</p>`;
 el('.fitnote').textContent=bands[i]===0?'Reference configuration':[
 'Alternative bracelet for this base reference.','Rubber strap offered by a third party for the 3861 Moonwatch.','Alternative from the 79030B range.',
 'One of 83 historical listings recorded rubber. Factory status and fit are unverified.','Owner-reported conversion with replacement end links. Fit is unverified.'][slots[i]];
}
function specs(){
 const list=slots.slice(0,dual?2:1).map(i=>watches[i]);
 $('#sectionHeading').textContent=dual?'Component comparison':'Watch anatomy';
 $('#compareNote').textContent=dual?'Select a row to isolate that part on both watches. The drawings use a common display size.':'Select a row to examine that part in 3D.';
 const row=(k,fn)=>`<tr><th>${k}</th>${list.map((v,i)=>`<td>${fn(v,i)}</td>`).join('')}</tr>`;
 $('#specs').innerHTML=`<table><thead>${row('Component',w=>w.brand+' · '+w.title)}</thead><tbody>${row('Reference',w=>w.code)}${row('Reported diameter',w=>w.stats[5]+' mm')}${parts.map((p,j)=>row(`<button data-part="${j}">${p}</button>`,(w,i)=>j===5?w.bands[bands[i]]:w.info[j])).join('')}${row('Historical median',w=>usd(w.stats[4])+' · '+w.stats[3]+' listings')}</tbody></table>`;
 all('[data-part]').forEach(b=>{b.setAttribute('aria-pressed',Number(b.dataset.part)===focus);b.onclick=()=>{focus=Number(b.dataset.part)===focus?-1:Number(b.dataset.part);back=false;amount=0;zoom=1;refresh();if(b.closest('table')||!b.isConnected)$('#benches').scrollIntoView({block:'start'})}})
}
function refresh(){
 $('#benches').classList.toggle('double',dual);$('#bench1').hidden=!dual;$('#syncBox').hidden=!dual;
 $('#one').setAttribute('aria-pressed',!dual);$('#two').setAttribute('aria-pressed',dual);
 $('#rear').textContent=back?'Dial side':'Case back';$('#explode').textContent=amount?'Reassemble':'Exploded view';$('#sep').value=amount;$('#zoom').value=Math.round(zoom*100);
 for(let i=0;i<(dual?2:1);i++){
  if(!viewers[i])viewers[i]=makeWatch($('#bench'+i),angle=>{if(dual&&$('#sync').checked)viewers[1-i]?.rotate(angle)});
  viewers[i].update(slots[i],watches[slots[i]].bands[bands[i]],focus,amount,back,zoom);
  paint(i)
 }
 specs()
}
all('.bench').forEach((el,i)=>{
 el.querySelector('.pick').onchange=e=>{slots[i]=+e.target.value;bands[i]=0;refresh()};
 el.querySelector('.band7').onchange=e=>{bands[i]=+e.target.value;if(focus!==5)focus=-1;refresh()}
});
$('#one').onclick=()=>{dual=false;refresh()};$('#two').onclick=()=>{dual=true;refresh()};
function explode(n){focus=-1;amount=n;back=false;zoom=1;refresh()}
$('#sep').oninput=e=>explode(+e.target.value);$('#explode').onclick=()=>explode(amount?0:100);
$('#zoom').oninput=e=>{zoom=+e.target.value/100;viewers.forEach(v=>v.zoom(zoom))};
$('#rear').onclick=()=>{focus=-1;amount=0;back=!back;zoom=1;refresh()};
$('#reset7').onclick=()=>explode(0);
$('#notes').innerHTML=watches.map(w=>`<p><a href="${w.url}">${w.brand} · ${w.code} ↗</a>${w.strap?` &nbsp; <a href="${w.strap}">${w.brand==='Patek Philippe'?'Owner conversion':'Bracelet / strap source'} ↗</a>`:''}</p>`).join('');
let page7=0;
function search(){
 const q=$('#find').value.toLowerCase().trim(),brand=$('#brand').value;
 const list=catalog.filter(r=>(!brand||r[0]===brand)&&r.slice(0,3).join(' ').toLowerCase().includes(q));
 $('#records7').replaceChildren();for(const [b,c,f,n,p] of list.slice(page7,page7+10)){
 const tr=document.createElement('tr');for(const value of [b,f||'Unknown',c,n,usd(p)])tr.insertCell().textContent=value;$('#records7').append(tr)}
 $('#total').textContent=list.length?`${page7+1}–${Math.min(page7+10,list.length)} of ${list.length.toLocaleString('en-US')}`:'No matches';$('#prev').disabled=!page7;$('#next').disabled=page7+10>=list.length
}
$('#prev').onclick=()=>{page7-=10;search()};$('#next').onclick=()=>{page7+=10;search()};$('#brand').onchange=$('#find').oninput=()=>{page7=0;search()};
search();refresh();
