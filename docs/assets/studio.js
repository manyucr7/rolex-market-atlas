const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
$('#menu').onclick=e=>e.currentTarget.setAttribute('aria-expanded',$('nav').classList.toggle('open'));
const libraryCodes=new Set(archiveMix.codes);
const parts=['Bezel','Hands','Dial','Movement','Case','Band','Crown & pushers','Crystal'];
const watches=[
 ['Rolex','GMT-Master II · Pepsi','126710BLRO','Follow the arrow hand around the 24-hour ring to read a second time zone. The red and blue halves make it easy to spot day and night.',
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
const originalLooks=[
 {shape:0,date:3,dual:true,lens:true},{shape:1,chrono:3,manual:true},{shape:2},{shape:3,date:3},{shape:4,date:3,lines:true}
];
watches.forEach((w,i)=>w.look=originalLooks[i]);
for(const w of window.studioExtras){
 w.stats=catalog.find(r=>r[0]===w.brand&&r[1]===w.code);
 watches.push(w);
}
// The original archive studies use the reported diameter. Later editions carry nominal sizes.
const legacyFamily={
 '126710BLRO':'GMT-Master II','79030B':'Black Bay 58','16610':'Submariner','126334':'Datejust',
 '124300':'Oyster Perpetual','116500LN':'Daytona','25407N':'Pelagos','79250BA':'Black Bay',
 '210.90.42.20.01.001':'Seamaster Diver 300M'
};
for(const w of watches){
 if(w.code==='210.90.42.20.01.001'){w.set='nttd';w.title='No Time To Die · 007'}
 if(w.code==='116500LN')w.title='Daytona · Panda 2016';
 if(w.code==='16610')w.title='Submariner Date · aluminium';
 if(w.code==='79030B')w.title='Black Bay 58 · Navy';
 w.family??=legacyFamily[w.code]||['Royal Oak Offshore','Royal Oak','Speedmaster'].find(f=>w.title.startsWith(f))||w.title;
}
const brands=[...new Set(watches.map(w=>w.brand))];
const favourites=[
 ['126610LV','Starbucks'],['116610LV','Hulk'],['126710BLRO','Pepsi'],['126710BLNR','Batman'],
 ['M7939G1A0NRU-0003','Black Bay 58 GMT'],['310.30.42.50.01.002','Moonwatch'],
 ['310.32.42.50.02.001','Silver Snoopy'],['210.90.42.20.01.001','007'],
 ['15500ST.OO.1220ST.01','Royal Oak'],['5711/1A-010','Nautilus']
];
function indexOfCode(code){return watches.findIndex(w=>w.code===code)}
const ordered=[...new Set([...favourites.map(([code])=>watches[indexOfCode(code)]),...watches.filter(w=>w.mm),...watches])];
const families=brand=>[...new Set(ordered.filter(w=>w.brand===brand).map(w=>w.family))];
const references=(brand,family)=>ordered.filter(w=>w.brand===brand&&w.family===family);
const peers=w=>w.set?ordered.filter(item=>item.set===w.set):[];
function listings(brand,code){
 const url=new URL('https://www.chrono24.com/search/index.htm');
 url.searchParams.set('query',brand+' '+code);
 return url.href;
}
const usd=p=>p==null?'Under 10 rows':p.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const params=new URLSearchParams(location.search);
const initial=(key,fallback)=>indexOfCode(params.get(key))<0?indexOfCode(fallback):indexOfCode(params.get(key));
const slots=[initial('ref','126610LV'),initial('compare','116610LV')],bands=[0,0],viewers=[];
let dual=indexOfCode(params.get('compare'))>=0,focus=-1,back=false,amount=0,zoom=1;
if(!dual&&slots[0]===slots[1])slots[1]=indexOfCode('126610LV');
function lightSwitch(i){
 return `<div class="lighting" role="group" aria-label="Watch ${i+1} lighting">
 <button type="button" class="sun" title="Daylight" aria-label="Daylight for watch ${i+1}" aria-pressed="true">
 <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg></button>
 <button type="button" class="moon" title="Night lighting" aria-label="Night lighting for watch ${i+1}" aria-pressed="false">
 <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.7 14.1A9 9 0 0 1 9.9 3.3 9 9 0 1 0 20.7 14.1Z"/></svg></button>
 </div>`;
}
const controls=`<div class="deck"><div class="pieces"><button data-part="-1" aria-pressed="true">Whole watch</button>${parts.map((p,i)=>`<button data-part="${i}">${p}</button>`).join('')}</div>
<div class="tools7"><button id="explode">Exploded view</button><label>Separate <input type="range" id="sep" min="0" max="100" value="0"></label><button id="rear">Case back</button><label>Zoom <input type="range" id="zoom" min="70" max="210" value="100"></label><button id="reset7">Reset view</button><label id="syncBox" hidden><input type="checkbox" id="sync" checked> Link rotation</label></div></div>`;
$('#main').innerHTML=`<section class="room"><div class="wrap"><div class="row"><div><div class="cap">05 / Watch studio</div><h1>Five brands, <i>side by side.</i></h1></div><div class="switch"><button aria-pressed="true" id="one">Single</button><button aria-pressed="false" id="two">Compare</button></div></div>
<p class="preface">${watches.length} references. Drag to rotate, change the band or isolate a component. Switch between daylight and night to see the glow of the hands and markers.</p>
<div class="shortlist" role="group" aria-label="Popular watches for the first slot">${favourites.map(([c,name])=>`<button data-ref="${c}">${name}</button>`).join('')}<a href="#catalogue">Search all ↓</a></div>
<div id="benches">${slots.map((v,i)=>`<article id="bench${i}" class="bench" ${i?'hidden':''}><div class="art">${lightSwitch(i)}<div class="watch" tabindex="0" aria-label="Rotate watch ${i+1} with arrow keys"></div><span class="tag">3D STUDY &nbsp; / &nbsp; DRAG TO ROTATE</span></div><div class="readout"><label>${i?'B':'A'} · Brand<select class="brandPick" aria-label="Brand ${i+1}">${brands.map(b=>`<option>${b}</option>`).join('')}</select></label>
<label>Model family<select class="familyPick" aria-label="Model family ${i+1}"></select></label>
<label>Reference · nickname<select class="pick" aria-label="Reference ${i+1}"></select></label>
<label class="strapChoice">Band style<select class="band7" aria-label="Band ${i+1}"></select></label>
<p class="fitnote"></p><div class="id7" aria-live="polite"></div>
<div class="links7"><a class="listing" target="_blank" rel="noopener noreferrer">Search Chrono24 ↗</a><a class="library7" hidden>Compare markets ↗</a><a class="source7" target="_blank" rel="noopener noreferrer">Reference notes ↗</a></div></div></article>`).join('')}</div>
${controls}</div></section>
<section class="wrap plate"><div class="overline">On the bench</div><h2 id="sectionHeading">Watch anatomy</h2><p id="compareNote"></p><div class="scroll" id="specs"></div>
<p class="fine">The going price is the median asking price for that reference, rounded to the nearest $100. It’s a snapshot of listings, not a confirmed sale price. Differences in condition, sellers and location make the two samples unsuitable for measuring price changes.</p>
<p class="fine">Case sizes are nominal where available, otherwise the most reported size in the 2023 archive. Historical medians use exact brand and reference matches, with USD assumed. Each illustration shows one possible dial. Band options are a selection of factory, archive and illustrative pairings. Chrono24 opens a separate search. Results can vary and do not feed the historical medians. A reported strap or third-party conversion is no guarantee of fit. Dials, brand marks and movements are simplified illustrations. The night glow is simulated and may differ from the actual watch. The eight views are simplified assemblies. The gears and bridges are illustrative, and the rear view is a cutaway. No manufacturer CAD or affiliation.</p>
<section id="mixStudy" class="band"></section><div class="band" id="catalogue"><div class="overline">Studio &amp; 2023 archive</div><h2>Find a reference</h2><p>Search by nickname, model or reference. I’ve included all ${catalog.length.toLocaleString('en-US')} archived references alongside the 3D collection. The count and median come from 2023. Where the archive has no usable median, ≈ marks a dated resale estimate for a Studio watch.</p>
<div class="tools7"><select aria-label="Filter brand" id="brand"><option value="">All five brands</option>${brands.map(b=>`<option>${b}</option>`).join('')}</select><input id="find" type="search" placeholder="Hulk, Black Bay, 126610LV…" aria-label="Model or reference"><button id="prev">Previous</button><button id="next">Next</button><span id="total" aria-live="polite"></span></div>
<div class="scroll"><table><thead><tr><th>Brand</th><th>Model or nickname</th><th>Reference</th><th>2023 listings</th><th>Asking price</th><th>Studio</th><th>External search</th></tr></thead><tbody id="records7"></tbody></table></div></div>
<details><summary>Additional band sources</summary><div id="notes"></div></details><p class="fine">Archive data from <a href="https://www.kaggle.com/datasets/philmorekoung11/luxury-watch-listings">Philmore Koung</a>. Sparse or inconsistent listing labels can split one watch across multiple codes. 2023 medians are hidden below ten listings. Resale estimates use separate samples from Chrono24 or the Watch Library.</p></section>`;
function paint(i){
 const w=watches[slots[i]],root=$('#bench'+i),el=s=>root.querySelector(s);
 el('.brandPick').value=w.brand;
 const family=el('.familyPick'),pick=el('.pick'),strap=el('.band7');
 family.replaceChildren(...families(w.brand).map(t=>new Option(t,t)));
 family.value=w.family;
 pick.replaceChildren(...references(w.brand,w.family).map(item=>new Option(
  item.code+' · '+(item.set?item.title+' · '+item.bands[0]:item.title),item.code)));
 pick.value=w.code;
 el('.listing').href=listings(w.brand,w.code);
 el('.listing').setAttribute('aria-label','Search Chrono24 for '+w.brand+' '+w.code+' (new tab)');
 el('.library7').hidden=!libraryCodes.has(w.code);
 el('.library7').href='references.html?code='+w.code;
 el('.source7').hidden=!w.url;
 if(w.url)el('.source7').href=w.url;
 strap.replaceChildren(...(w.set?peers(w).map(item=>new Option(item.bands[0],item.code)):w.bands.map((t,j)=>new Option(t,j))));
 strap.value=w.set?w.code:bands[i];strap.disabled=strap.options.length===1;
 el('.id7').innerHTML=`<div class="cap">${w.brand}</div><h2>${w.title}</h2><small>REF. ${w.code}</small><p>${focus===-1?w.story:parts[focus]+' · '+(focus===5?w.bands[bands[i]]:w.info[focus])}</p>`;
 el('.fitnote').textContent=w.set?'Changing the band also changes the reference number.':w.code==='126710BLNR'?('Collectors call this bracelet pairing '+(bands[i]?'Batgirl.':'Batman.')):slots[i]>=5 ?
 (w.bands.length===1?'One band shown for this reference.':w.mm?'Selected band for this reference.':w.bands[bands[i]].includes('archive')?'Reported in the archive. Fit is unverified.':'Illustrative pairing · check fit before buying.') :
 bands[i]===0?'Reference configuration':[
 'Alternative bracelet for this base reference.','Rubber strap offered by a third party for the 3861 Moonwatch.','Alternative from the 79030B range.',
 'One of 83 historical listings recorded rubber. Factory status and fit are unverified.','Owner-reported conversion with replacement end links. Fit is unverified.'][slots[i]];
}
function resale(w){
 return w && w.stats?.[4]==null ? window.resaleAsks?.[w.brand+'|'+w.code] : null;
}
const estimate=q=>'≈ '+usd(Math.round(q.median/100)*100);
function askingPrice(w){
 const quote=resale(w);
 if(quote)return `<a class="resaleLink" href="#mixStudy"><strong>${estimate(quote)}</strong> · ${quote.source==='Chrono24'?'Chrono24':'US'} resale ask <small>${quote.date} ↓</small></a>`;
 if(w.stats?.[4]!=null)return `${usd(w.stats[4])} · 2023 median · ${w.stats[3].toLocaleString('en-US')} listings`;
 return `<a href="${listings(w.brand,w.code)}" target="_blank" rel="noopener noreferrer">Check Chrono24 ↗</a>`;
}
function resaleCard(w,q,name){
 const chrono=q.source==='Chrono24';
 const source=chrono?`<a href="${listings(w.brand,w.code)}" target="_blank" rel="noopener noreferrer">Check Chrono24 listings ↗</a>`:
  `<a href="references.html?code=${w.code}">See US and international prices ↗</a>`;
 const reason=w.stats?'The 2023 archive has fewer than 10 listings for this reference.':'This reference is missing from the 2023 archive.';
 return `<article class="panel resaleCard">${name}
  <div class="overline">${chrono?'Chrono24':'US'} resale ask · ${q.date}</div>
  <div class="big">${estimate(q)}</div>
  <p>${q.count<10?'Small sample · ':''}Rounded median of ${q.count} ${chrono?'Chrono24':'US'} listings${chrono?`, ranging from ${usd(q.low)} to ${usd(q.high)}`:' from Timepiece Hunter'}.</p>
  <small>${reason} This estimate covers the reference as a whole. Condition, dial and accessories can affect the price.</small>
  <p>${source}</p></article>`;
}
function mixPanel(list){
 const ask=v=>v.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:Number.isInteger(v)?0:2});
 const cards=list.map(w=>{
  const key=w.brand+'|'+w.code,rows=archiveMix.rows[key];
  const name=`<div class="overline">${w.brand} · ${w.code}</div><h3>${w.title}</h3>`;
  const quote=resale(w);
  if(quote)return resaleCard(w,quote,name);
  if(!rows)return `<article class="panel">${name}<p>${w.stats?'Fewer than ten listings. The price and condition breakdown are withheld.':'No exact brand and reference match in the 2023 archive.'}</p></article>`;
  const n=w.stats[3],rest=n-rows.reduce((s,r)=>s+r[1],0);
  return `<article class="panel">${name}<div class="big">${ask(w.stats[4])}</div>
   <p>2023 median ask across ${n.toLocaleString('en-US')} listings</p>
   <div class="mixLegend">Condition &amp; share <span>Median ask</span></div>
   ${rows.map(([condition,count,amount])=>`<div class="priceRow"><span>${condition} · ${count} (${(100*count/n).toFixed(1)}%)</span><strong>${amount==null?'—':usd(amount)}</strong></div><div class="meter"><i style="width:${100*count/n}%"></i></div>`).join('')}
   ${rest?'<small>Small condition groups account for '+rest+' more listing'+(rest===1?'':'s')+'.</small>':''}</article>`
 });
 const [a,b]=list;
 let caption='Listing prices can vary with the mix of conditions, configurations and sellers.';
 if(b&&a.stats?.[4]!=null&&b.stats?.[4]!=null){
  const gap=b.stats[4]-a.stats[4];
  caption=gap===0?'The two archive medians are equal.':`${b.code} was ${ask(Math.abs(gap))} (${(100*Math.abs(gap)/a.stats[4]).toFixed(1)}%) ${gap>0?'above':'below'} ${a.code}. The gap reflects the whole listing mix. It cannot isolate the value of a particular feature.`;
 }
 const estimates=list.filter(resale).length, mixed=estimates>0 && estimates<list.length;
 if(estimates)caption=(mixed?'I only calculate a price gap when both watches have a 2023 median. ':'')+
  'Each estimate is the median asking price rounded to the nearest $100. These snapshots exclude extra costs and don’t track live offers or completed sales.';
 const archiveNote='The 2023 archive assumes USD. Bars show the share of listings in each condition. Groups below five are pooled. Archive medians require at least ten listings and cover all configurations under each code.';
 return `<div class="overline">${estimates?'Price guide · USD':'2023 archive · USD assumed'}</div>
  <h2>${mixed?'Archive and resale asking prices':estimates?'Estimated resale price':'Asking prices by condition'}</h2><p>${caption}</p>
  <div class="mixGrid">${cards.join('')}</div>${estimates<list.length?`<p class="fine">${archiveNote}</p>`:''}`
}

function priceReveal(w,i){
 if(w.stats?.[4]==null)return '<small>Resale ask shown above</small>';
 const q=window.resaleAsks?.[w.brand+'|'+w.code];
 const search=`<a href="${listings(w.brand,w.code)}" target="_blank" rel="noopener noreferrer">Check Chrono24 ↗</a>`;
 if(!q)return search;
 const chrono=q.source==='Chrono24';
 const tracker=q.source==='WatchCharts';
 const source=chrono?'Chrono24 sample':tracker?'WatchCharts':'US · Timepiece Hunter';
 const link=tracker?`<a href="https://watchcharts.com/${q.path}" target="_blank" rel="noopener noreferrer">View on WatchCharts ↗</a>`:
  chrono?search:`<a href="references.html?code=${w.code}">Compare markets ↗</a>`;
 const prior=$('#quote'+i);
 const keepOpen=prior?.open && prior.dataset.refCode===w.code;
 return `<details class="askReveal" id="quote${i}" data-ref-code="${w.code}"${keepOpen?' open':''}>
  <summary><span>See the price</span><span>Hide price</span><span class="askName"> for ${w.brand} ${w.code}</span></summary>
  <div class="askDetails">
   <strong>${estimate(q)}</strong>
   <small>${q.date} · USD</small>
   <div>${source}</div>
   <div>Median ask · ${q.count.toLocaleString('en-US')} listings</div>
   ${tracker?`<div>Seen since ${q.since}</div>`:''}
   ${chrono?`<div>${usd(q.low)} – ${usd(q.high)}</div>`:''}
   ${q.count<10?'<small>Small sample</small>':''}
   ${link}
  </div>
 </details>`;
}
function specs(){
 const list=slots.slice(0,dual?2:1).map(i=>watches[i]);
 $('#mixStudy').innerHTML=mixPanel(list);
 $('#sectionHeading').textContent=dual?'Component comparison':'Watch anatomy';
 $('#compareNote').textContent=dual?'Select a row to isolate that part on both watches. The drawings use a common display size.':'Select a row to examine that part in 3D.';
 const row=(k,fn)=>`<tr><th>${k}</th>${list.map((v,i)=>`<td>${fn(v,i)}</td>`).join('')}</tr>`;
 const reveal=list.some(w=>w.stats?.[4]!=null)?row('Curious about the going price?',priceReveal):'';
 $('#specs').innerHTML=`<table class="${dual?'paired':'single'}"><thead>${row('Component',w=>w.brand+' · '+w.title)}</thead><tbody>${row('Reference',w=>w.code)}${row('Case diameter',w=>(w.mm??w.stats[5])+' mm')}${parts.map((p,j)=>row(`<button data-part="${j}">${p}</button>`,(w,i)=>j===5?w.bands[bands[i]]:w.info[j])).join('')}${row('Asking price',askingPrice)}${reveal}</tbody></table>`;
 all('[data-part]').forEach(b=>{b.setAttribute('aria-pressed',Number(b.dataset.part)===focus);b.onclick=()=>{focus=Number(b.dataset.part)===focus?-1:Number(b.dataset.part);back=false;amount=0;zoom=1;refresh();if(b.closest('table')||!b.isConnected)$('#benches').scrollIntoView({block:'start'})}})
}
function refresh(){
 $('#benches').classList.toggle('double',dual);$('#bench1').hidden=!dual;$('#syncBox').hidden=!dual;
 $('#one').setAttribute('aria-pressed',!dual);$('#two').setAttribute('aria-pressed',dual);
 $('#rear').textContent=back?'Dial side':'Case back';$('#explode').textContent=amount?'Reassemble':'Exploded view';$('#sep').value=amount;$('#zoom').value=Math.round(zoom*100);
 for(let i=0;i<(dual?2:1);i++){
  if(!viewers[i])viewers[i]=makeWatch($('#bench'+i),angle=>{if(dual&&$('#sync').checked)viewers[1-i]?.rotate(angle)});
  viewers[i].update(slots[i],watches[slots[i]].bands[bands[i]],focus,amount,back,zoom,watches[slots[i]]);
  paint(i)
 }
 specs();
 for(const b of all('[data-ref]'))b.setAttribute('aria-pressed',b.dataset.ref===watches[slots[0]].code);
 if(location.protocol.startsWith('http')){
  const url=new URL(location.href);
  url.searchParams.set('ref',watches[slots[0]].code);
  if(dual)url.searchParams.set('compare',watches[slots[1]].code);else url.searchParams.delete('compare');
  history.replaceState(null,'',url);
 }
}
function choose(i,code){
 slots[i]=indexOfCode(code);bands[i]=0;refresh()
}
function showWatch(i,code){
 dual=i===1||dual;focus=-1;amount=0;zoom=1;back=false;
 choose(i,code);$('#benches').scrollIntoView({block:'start'})
}
all('[data-ref]').forEach(button=>button.onclick=()=>showWatch(0,button.dataset.ref));
all('.bench').forEach((el,i)=>{
 const day=el.querySelector('.sun'),night=el.querySelector('.moon');
 function illuminate(dark){
  day.setAttribute('aria-pressed',!dark);night.setAttribute('aria-pressed',dark);
  el.querySelector('.art').classList.toggle('night',dark);
  viewers[i].lighting(dark);
 }
 day.onclick=()=>illuminate(false);
 night.onclick=()=>illuminate(true);
 el.querySelector('.brandPick').onchange=e=>choose(i,ordered.find(w=>w.brand===e.target.value).code);
 el.querySelector('.familyPick').onchange=e=>choose(i,references(watches[slots[i]].brand,e.target.value)[0].code);
 el.querySelector('.pick').onchange=e=>choose(i,e.target.value);
 el.querySelector('.band7').onchange=e=>{
  if(focus!==5)focus=-1;
  if(watches[slots[i]].set)choose(i,e.target.value);
  else {bands[i]=+e.target.value;refresh()}
 }
});
$('#one').onclick=()=>{dual=false;refresh()};$('#two').onclick=()=>{if(!dual&&slots[0]===slots[1]){slots[1]=indexOfCode(watches[slots[0]].code==='116610LV'?'126610LV':'116610LV');bands[1]=0}dual=true;refresh()};
function explode(n){focus=-1;amount=n;back=false;zoom=1;refresh()}
$('#sep').oninput=e=>explode(+e.target.value);$('#explode').onclick=()=>explode(amount?0:100);
$('#zoom').oninput=e=>{zoom=+e.target.value/100;viewers.forEach(v=>v.zoom(zoom))};
$('#rear').onclick=()=>{focus=-1;amount=0;back=!back;zoom=1;refresh()};
$('#reset7').onclick=()=>explode(0);
$('#notes').innerHTML=watches.filter(w=>w.strap).map(w=>`<p><a href="${w.url}">${w.brand} · ${w.code} ↗</a>${w.strap?` &nbsp; <a href="${w.strap}">${w.brand==='Patek Philippe'?'Owner conversion':'Bracelet / strap source'} ↗</a>`:''}</p>`).join('');
const simplify=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const featured=new Map(ordered.map(w=>[w.brand+'|'+w.code,w]));
const records=[...ordered.map(w=>w.stats||[w.brand,w.code,w.family,null,null]),
 ...catalog.filter(r=>!featured.has(r[0]+'|'+r[1]))].map(row=>{
 const w=featured.get(row[0]+'|'+row[1]);
 return {row,w,key:simplify([...row.slice(0,3),w?.family,w?.title,w?.code].join(' '))};
});
let page7=0;
function search(){
 const q=$('#find').value.trim().split(/\s+/).map(simplify),brand=$('#brand').value;
 const list=records.filter(({row,key})=>(!brand||row[0]===brand)&&q.every(token=>key.includes(token)));
 $('#records7').replaceChildren();for(const {row:[b,c,f,n,p],w} of list.slice(page7,page7+10)){
 const tr=document.createElement('tr');
 const label=w?(w.title.startsWith(w.family)?w.title:w.family+' · '+w.title):f;
 const quote=resale(w);
 const price=quote?`${estimate(quote)} · resale · ${quote.date}`:n?usd(p):'—';
 for(const value of [b,label||'Unknown',c,n??'—',price])tr.insertCell().textContent=value;
 const cell=tr.insertCell();
 if(w)for(const [i,title] of ['View 3D','Compare'].entries()){
  const button=document.createElement('button');button.textContent=title;
  button.onclick=()=>showWatch(i,c);cell.append(button);
 }
 const link=document.createElement('a');
 link.href=listings(b,c);link.target='_blank';link.rel='noopener noreferrer';link.textContent='Chrono24 ↗';
 link.setAttribute('aria-label','Search Chrono24 for '+b+' '+c+' (new tab)');
 tr.insertCell().append(link);$('#records7').append(tr)}
 $('#total').textContent=list.length?`${page7+1}–${Math.min(page7+10,list.length)} of ${list.length.toLocaleString('en-US')}`:'No matches';$('#prev').disabled=!page7;$('#next').disabled=page7+10>=list.length
}
$('#prev').onclick=()=>{page7-=10;search()};$('#next').onclick=()=>{page7+=10;search()};$('#brand').onchange=$('#find').oninput=()=>{page7=0;search()};
search();refresh();
