'use strict';
const data=window.ATLAS, page=document.body.dataset.page;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], main=$('main');
const dollars=v=>v.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const pct=(n,signed=false)=>(n<0?'−':signed&&n>0?'+':'')+(Math.abs(n)*100).toFixed(2)+'%';
const uniq=(rows,f)=>[...new Set(rows.map(r=>r[f]))];
const dates=uniq(data.Pairs,'Snapshot').reverse(),codes=uniq(window.comparisons?.library||[],'Code').sort().reverse();
const query=new URLSearchParams(location.search);
const pick=(id,title,items,d=items[0])=>`<label>${title}<select id="${id}">${items.map(x=>`<option ${x===d?'selected':''}>${x}</option>`).join('')}</select></label>`;
const dateField=()=>pick('when','Snapshot',dates,dates[Number(query.get('month')==='nov')]);
const cards=items=>`<div class="stats">${items.map(([title,value,desc],i)=>`<div class="stat ${i===2?'em':''}"><b>${title}</b><strong>${value}</strong><small>${desc}</small></div>`).join('')}</div>`;
const table=(heads,rows)=>`<div class="scroll"><table><thead><tr>${heads.map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const intro=(cap,title,desc)=>`<section class="hero"><div class="wrap intro"><div class="cap">${cap}</div><h1>${title}</h1><p>${desc}</p></div></section>`;
const art=`<div class="art"><div class="watch" tabindex="0" aria-label="Illustrative mechanical watch. Drag or use the arrow keys to rotate."></div><span class="tag">3D ILLUSTRATION &nbsp; / &nbsp; DRAG TO ROTATE</span></div>`;
const download=`<a href="Rolex-Market-Atlas.twbx" class="btn" download>Download workbook (.twbx) ↓</a>`;
const viewURL='https://public.tableau.com/views/Rolex-Market-Atlas/01Markets';
const clear=`<button class="clear" id="clear">Clear selection</button>`;
$('#menu').onclick=e=>e.currentTarget.setAttribute('aria-expanded',$('#nav').classList.toggle('open'));
function mount(title,desc,controls,draw){
 main.innerHTML+=`<section id="explore" class="wrap plate"><div class="toolbar"><div><h2>${title}</h2><p>${desc}</p></div><div class="tools">${controls}<button id="reset">Reset</button></div></div><div id="result"></div></section>`;
 const selects=$$('.tools select');
 selects.forEach(s=>s.onchange=draw);
 $('#reset').onclick=()=>{selects.forEach(s=>s.selectedIndex=[...s.options].findIndex(o=>o.defaultSelected));draw()};
 draw();
}
function bars(items,pretty,cap=0){
 let min=Math.min(0,...items.map(f=>f[1])), max=Math.max(cap,0,...items.map(f=>f[1]));
 let unit=100/(max-min||1),zero=-min*unit;
 return `<div class="bars">${items.map(([label,value,amber=false,hint=''],i)=>`<button class="bar" data-i="${i}" aria-pressed="false" title="${hint}"><span>${label}</span><span class="track" style="--zero:${zero}%"><i class="${amber?'amber':''}" style="left:${zero+Math.min(0,value)*unit}%;width:${Math.abs(value)*unit}%"></i></span><b>${pretty(value)}</b></button>`).join('')}</div>`
}
function scatter(rows,x,y,colour,label){
 const max=Math.max(...rows.map(r=>r[x])),step=max>100000?50000:max>40000?20000:max>16000?10000:5000;
 const ceil=Math.ceil(max/step)*step, vals=rows.map(r=>r[y]*100);
 const jump=Math.max(...vals)>100?50:Math.min(...vals)<-55?20:10;
 const floor=Math.min(0,Math.floor(Math.min(...vals)/jump)*jump),top=Math.max(jump,Math.ceil(Math.max(...vals)/jump)*jump);
 const xx=v=>58+462*v/ceil,yy=v=>20+(top-v)*254/(top-floor);
 let s=`<svg class="chart" viewBox="0 0 550 331" role="group" aria-label="${label}">`;
 for(let v=floor;v<=top;v+=jump)s+=`<path d="M58 ${yy(v)}H525" stroke="${v?'#dfe3de':'#839992'}" /><text x="48" y="${yy(v)+4}" text-anchor="end">${v}%</text>`;
 for(let v=0;v<=ceil;v+=step)s+=`<text x="${xx(v)}" y="298" text-anchor="middle">$${v/1000}k</text>`;
 s+=`<text x="290" y="326" text-anchor="middle">${label}</text>`;
 rows.forEach((r,i)=>{s+=`<circle role="button" tabindex="0" aria-label="${r.Code} ${pct(r[y])}" data-index="${i}" cx="${xx(r[x])}" cy="${yy(r[y]*100)}" r="6.1" stroke="white" stroke-width=".7" fill="${colour(r)?'#087463':'#b3622b'}" opacity=".84"><title>${r.Code} · ${pct(r[y],true)}</title></circle>`});
 return s+'</svg>';
}
function dots(rows,tip,choose){
 $$('.chart circle').forEach((c,i)=>{
 c.onmouseenter=c.onfocus=()=>$('#detail').innerHTML=tip(rows[i]);
 c.onclick=()=>{choose(rows[i]);$('#detail').innerHTML=tip(rows[i])};
 c.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();c.onclick()}};
 })
}
function markBars(i){$$('.bar').forEach((b,n)=>b.setAttribute('aria-pressed',i===n))}
function tableaubox(){
 return `<section class="band" id="tableau"><div class="row"><div><div class="overline">Tableau edition</div><h2>Explore all four dashboards</h2></div><div class="flex">${viewURL?'<button id="load" class="primary">Open interactive view</button>':''}${download}</div></div><p><a href="https://public.tableau.com/app/profile/abhimanyu.lakra/viz/Rolex-Market-Atlas/01Markets">View on Tableau Public ↗</a> or download the package with its four extracts. The Tableau controls work independently of the charts above.</p><div id="embed"></div></section>`
}
const median=values=>{
 const a=values.slice().sort((x,y)=>x-y),i=Math.floor(a.length/2);
 return (a[i]+a[a.length-1-i])/2
};
function basketStory(rows){
 const r=rows[0],market=r.Market,all=comparisons.all[r.Snapshot];
 const before=[all[market],all['United States']], after=[median(rows.map(t=>t.LocalUSD)),median(rows.map(t=>t.USUSD))];
 const max=Math.max(...before,...after),scale=v=>100*v/max;

 const pair=(title,prices,counts,gap,i)=>`<article class="basket" data-basket="${i}">
  <div class="row"><strong>${title}</strong><b>${pct(gap,true)}</b></div>
  ${prices.map((v,j)=>`<div class="priceRow"><span>${j?'United States':market} <small>· ${counts[j]} refs</small></span><strong>${dollars(v)}</strong></div>
  <div class="meter"><i class="${j?'us':''}" style="width:${scale(v)}%"></i></div>`).join('')}</article>`;
 return `<section class="panel story"><div class="row"><div><div class="overline">Inside the comparison · ${r.Snapshot}</div>
 <h3>${r.AllGap*r.MatchedGap<0?'The price ranking reverses':'How much does the watch mix matter?'}</h3></div>
 <div class="seg"><button data-pick="0" aria-pressed="false">All available</button><button data-pick="1" aria-pressed="true">Shared only</button></div></div>
 <div class="basketGrid">${pair('All available',before,[r.LocalCodes,r.USCodes],r.AllGap,0)}${pair('Shared only',after,[r.Matched,r.Matched],r.MatchedGap,1)}</div>
 <div id="basketNote" class="note" aria-live="polite"></div>
 <small>Median of reference asking prices · USD · same scale for both panels. Each reference counts once. <a href="methods.html">How I compared prices ↗</a></small></section>`
}
function bindBaskets(rows){
 const r=rows[0],all=comparisons.all[r.Snapshot],a=all[r.Market],b=all['United States'];
 const move=(v,x)=>v===x?'stayed at '+dollars(v):(x>v?'rose by ':'fell by ')+dollars(Math.abs(v-x));
 function pickBasket(k){
  $$('[data-pick]').forEach((button,i)=>button.setAttribute('aria-pressed',i===k));
  $$('[data-basket]').forEach((box,i)=>box.classList.toggle('active',i===k));
  $('#basketNote').textContent=k?
   `With the same ${r.Matched} references on both sides, the local median ${move(a,median(rows.map(t=>t.LocalUSD)))}. The US median ${move(b,median(rows.map(t=>t.USUSD)))}. Only the selection changed. Both prices come from the same date.`:
   `The full comparison includes ${r.LocalCodes-r.Matched} references unique to ${r.Market} and ${r.USCodes-r.Matched} unique to the US. Differences in the watches on offer can move the median even if individual asking prices stay the same.`
 }
 $$('[data-pick]').forEach((button,i)=>button.onclick=()=>pickBasket(i));pickBasket(1)
}

function markets(){
 main.innerHTML=`<section class="hero"><div class="wrap cover"><div class="copy"><div class="cap">Rolex market study &nbsp; / &nbsp; Abhimanyu Lakra</div><h1>Same watch, <i>different price.</i></h1><p></p><div class="flex"><a href="#explore" class="btn primary">Compare markets ↓</a><a href="studio.html" class="sub">Watch Studio ↗</a><a href="#tableau" class="sub">Tableau edition ↓</a></div></div>${art}</div></section>`;
 const markets=uniq(data.Pairs,'Market').sort();
 mount('Market comparison','Local asking prices relative to the US · USD',dateField()+pick('market','Compare with US',markets,'Hong Kong'),()=>{
 const market=$('#market').value, when=$('#when').value;
 const rows=data.Pairs.filter(r=>r.Market===market&&r.Snapshot===when).sort((a,b)=>a.Gap-b.Gap),r=rows[0];
 const relative=n=>n===0?'level with':pct(Math.abs(n))+(n>0?' higher than':' lower than');
 const country=['United Kingdom','Netherlands','United Arab Emirates'].includes(market)?'the '+market:market;
 $('.copy p').textContent=`On ${when}, the median asking price in ${country} was ${relative(r.AllGap)} the US median. Comparing only the ${r.Matched} shared Rolex references put it ${relative(r.MatchedGap)} the US median.`;
 const families=[...new Map(rows.map(row=>[row.Family,row])).values()].sort((a,b)=>a.FamilyGap-b.FamilyGap);
 const tip=t=>`<b>${t.Family} · ${t.Code}</b> &nbsp; ${pct(t.Gap,true)}<br>${market} ${dollars(t.LocalUSD)} · ${t.LocalListings} listings / ${t.LocalSources} sources<br>US ${dollars(t.USUSD)} · ${t.USListings} listings / ${t.USSources} sources`;
 const base=`${market} had lower asking prices for <b>${r.Cheaper} of ${r.Matched}</b> shared references on ${when}. Select a dot for its prices and coverage.`;
 $('#result').innerHTML=basketStory(rows)+cards([['All available',pct(r.AllGap,true),`${r.LocalCodes} local vs ${r.USCodes} US codes`],['Matched baskets',pct(r.MatchedGap,true),'Ratio of matched medians − 1'],['Typical gap',pct(r.TypicalGap,true),'Median of individual gaps'],['Lower locally',`${r.Cheaper} / ${r.Matched}`,'Matched reference codes']])+
 `<div class="pair"><div class="panel"><h3>Where prices diverge</h3><p>Each dot is one matched reference. Zero means equal asking prices.</p><div class="legend"><span>Lower locally</span><span>Higher locally</span></div>${scatter(rows,'USUSD','Gap',v=>v.Gap<0,'US median asking price · USD')}<div class="note" id="detail" aria-live="polite">${base}</div></div>
 <div class="panel"><div class="row"><h3>Gap by family</h3>${clear}</div><p>Select a family to highlight its dots. Each bar shows its median gap. A single code can represent an entire family.</p>${bars(families.map(t=>[t.Family,t.FamilyGap,t.FamilyGap>0,t.FamilyN+' references']),n=>pct(n,true))}</div></div>
 <div class="panel"><div class="row"><h3>Matched references</h3><input id="search" type="search" aria-label="Find a reference or family" placeholder="Search family or code"></div><div id="records"></div></div>
 ${tableaubox()}<div class="grid3">${[['references','01','Compare a reference','Check how the country spread changes after an extra cost.'],['activity','02','Follow dealer inventory','Compare two dealer samples and active stock age.'],['condition','03','Test the 10% rule','Change the minimum sample size and test a pricing rule.']].map(([path,n,title,p])=>`<a class="panel" href="${path}.html"><span class="overline">${n} &nbsp; ↗</span><h3>${title}</h3><p>${p}</p></a>`).join('')}</div>`;
 bindBaskets(rows);
 let active=-1;
 function list(){
 const term=$('#search').value.trim().toLowerCase();
 const filtered=rows.filter(t=>(active<0||t.Family===families[active].Family)&&(t.Family+' '+t.Code).toLowerCase().includes(term));
 $('#records').innerHTML=filtered.length?table(['Family / reference',market,'US','Gap','Local listings','Local sources'],filtered.map(t=>[t.Family+' · '+(codes.includes(t.Code)?`<a href="references.html?code=${t.Code}&market=${encodeURIComponent(market)}&month=${when===dates[0]?'dec':'nov'}">${t.Code} ↗</a>`:t.Code),dollars(t.LocalUSD),dollars(t.USUSD),pct(t.Gap,true),t.LocalListings,t.LocalSources])):'No matches. Clear the family selection or search again.'
 }
 function focus(i){
 active=i;markBars(i);
 const family=families[i];
 $$('.chart circle').forEach((c,j)=>c.style.opacity=(!family||rows[j].Family===family.Family)?.9:.11);
 $('#detail').innerHTML=family?`<b>${family.Family}</b> · ${family.FamilyN} matched code(s) · ${pct(family.FamilyGap,true)} typical gap. The headline still covers the full market.`:base;
 list()
 }
 $$('.bar').forEach((b,i)=>b.onclick=()=>focus(active===i?-1:i));
 $('#clear').onclick=()=>{$('#search').value='';focus(-1)};
 $('#search').oninput=list;list();
 dots(rows,tip,t=>focus(families.findIndex(v=>v.Family===t.Family)));
 if($('#load'))$('#load').onclick=()=>{
   const box=$('#embed');
   // Desktop browsers can otherwise request the 1080px dashboard inside a narrow frame.
   const device=box.parentElement.clientWidth<1080?'phone':'desktop';
   box.innerHTML=`<iframe title="Rolex Market Atlas in Tableau Public" src="${viewURL}?:embed=yes&:tabs=yes&:showVizHome=no&:device=${device}"></iframe><a href="${viewURL}">Open directly on Tableau Public ↗</a>`;
   $('#load').hidden=true;
   box.scrollIntoView({block:'start'});
 };
 });
}
function references(){
 const aliases={'126710BLRO':'Pepsi','126710BLNR':'Batman','126610LV':'Starbucks','116610LV':'Hulk','16610LV':'Kermit','116500LN':'Panda'};
 const fallback='126710BLRO',requested=query.get('code'),start=codes.includes(requested)?requested:fallback;
 const initialMonth=query.has('month')?query.get('month'):comparisons.library.some(x=>x.Code===start&&x.Snapshot===dates[0])?'dec':'nov';
 const controls=pick('when','Snapshot',dates,dates[Number(initialMonth==='nov')])+pick('ref','Reference',codes,start);
 main.innerHTML=intro('02 / Watch Library','One code, <i>many markets.</i>','Compare the same Rolex across countries and see how much of the asking-price gap survives shipping, duties and other costs.');
 mount('Country medians','US quote and at least one other market on the same date · USD',controls,()=>{
  const day=$('#when').value, available=comparisons.library.filter(t=>t.Snapshot===day);
  const families=new Map(available.map(t=>[t.Code,t.Family]));
  const prior=$('#ref').value, code=families.has(prior)?prior:fallback;
  const items=[...families].sort(([a,f],[b,g])=>f.localeCompare(g)||a.localeCompare(b));
  $('#ref').replaceChildren(...items.map(([c,f])=>{
   const option=new Option(f+' · '+c+(aliases[c]?' · '+aliases[c]:''),c);
   option.defaultSelected=c===start;return option
  }));
  $('#ref').value=code;
  const rows=available.filter(t=>t.Code===code).sort((a,b)=>a.PriceUSD-b.PriceUSD);
  const us=rows.find(t=>t.Benchmark==='US'),r=rows[0],high=rows.at(-1);
  const link=comparisons.illustrated.includes(code)?`<a href="studio.html?ref=${code}">See this reference in 3D ↗</a>`:'';
  $('#result').innerHTML=`<div class="overline">${families.size} eligible references · ${day}</div>`+
  (code!==prior&&prior?`<p role="status">${prior} has no comparable quote on this date. Showing ${code}.</p>`:'')+
  cards([['Lowest median',dollars(r.PriceUSD),r.Market],['Highest median',dollars(high.PriceUSD),high.Market],['Spread',dollars(high.PriceUSD-r.PriceUSD),'Before extra costs'],['Coverage',rows.length,'Markets with a quote']])+
  `<div class="pair"><section class="panel"><h3>${r.Family} · ${code}</h3><p>Choose a market to compare with the amber US benchmark. ${link}</p>${bars(rows.map(t=>[t.Market,t.PriceUSD,t.Benchmark==='US']),dollars)}<p>Each bar represents a reported median. Missing markets lack a comparable quote.</p></section>
  <section class="panel"><div class="overline">Cost comparison</div><h3 id="scenario"></h3><p id="evidence"></p>
  <div id="breakeven" class="limit"></div>
  <label for="fee">Extra costs on the local ask &nbsp; <strong id="charge"></strong></label>
  <input type="range" id="fee" min="0" max="100" step="0.01" value="0">
  <div class="flex"><button id="parity">Apply break-even rate</button><button id="zero">Clear costs</button></div>
  <div class="overline costCaption">Adjusted asking price</div><div class="big" id="total"></div>
  <div class="note" id="vs" aria-live="polite"></div><p>Illustrative costs only. Condition, accessories, taxes and final sale prices can differ.</p></section></div>
  <div class="panel"><h3>Coverage behind each median</h3>${table(['Market','Median ask','Listings','Sources','vs US'],rows.map(t=>[t.Market,dollars(t.PriceUSD),t.Listings,t.Sources,pct(t.PriceUSD/us.PriceUSD-1,true)]))}</div>`;
  let i=rows.findIndex(t=>t.Benchmark!=='US'&&t.Market===query.get('market'));
  if(i<0)i=rows.findIndex(t=>t.Benchmark!=='US');
  const fee=$('#fee');
  function update(exact=false){
   const t=rows[i],diff=us.PriceUSD-t.PriceUSD,rate=diff/t.PriceUSD;
   fee.max=Math.max(50,Math.ceil(rate*100/10)*10+10);
   if(exact)fee.value=rate*100;
   const cost=exact?rate:Number(fee.value)/100,total=exact?us.PriceUSD:t.PriceUSD*(1+cost);
   markBars(i);$('#charge').textContent=pct(cost);$('#scenario').textContent=t.Market+' vs US';
   const support=q=>q.Listings+' listings from '+q.Sources+(q.Sources===1?' source':' sources');
   $('#evidence').textContent=`${dollars(t.PriceUSD)} locally (${support(t)}) against ${dollars(us.PriceUSD)} in the US (${support(us)}).`+
    (Math.min(t.Sources,us.Sources)===1?' At least one median relies on a single source.':'');
   $('#breakeven').innerHTML=diff>0?`<div class="overline">Break-even extra costs</div><strong>${dollars(diff)} · ${pct(rate)}</strong><small>of the local price before it reaches the US median</small>`:
    `<strong>${diff?'Already '+dollars(-diff)+' higher':'Already at parity'}</strong><small>There is no room for extra costs at this asking price.</small>`;
   $('#parity').disabled=diff<=0;
   $('#total').textContent=dollars(total);
   const remaining=Math.round((us.PriceUSD-total)*100)/100;
   $('#vs').textContent=remaining===0?'The adjusted price equals the US median.':Math.abs(remaining)<1?'Within $1 of the US median.':dollars(Math.abs(remaining))+(remaining>0?' below':' above')+' the US benchmark after '+dollars(total-t.PriceUSD)+' in extra costs.';
  }
  $$('.bar').forEach((b,j)=>{b.disabled=rows[j]===us;b.onclick=()=>{i=j;update()}});
  $('#parity').onclick=()=>update(true);$('#zero').onclick=()=>{fee.value=0;update()};fee.oninput=()=>update();update()
 });
 $('#reset').onclick=()=>{$('#when').value=dates[Number(initialMonth==='nov')];$('#ref').replaceChildren(new Option(start,start));$('#when').onchange()};
}

function activity(){
 main.innerHTML=intro('03 / Dealer activity','Which watches get marked <i>sold?</i>','A dealer is a business that lists watches for sale, including certified pre-owned sellers. For each Rolex family, I checked how many new listings dealers marked sold or out of stock within 14 days.');
 let selected='GMT-Master II';
 mount('How dealers report sales','A listing that simply disappears doesn’t count as sold.',dateField(),()=>{
 const day=$('#when').value,coverage=dealerCoverage[day];
 const rows=data.Dealers.filter(t=>t.Snapshot===day).sort((a,b)=>b.WideRate-a.WideRate);
 const counts=coverage.counts['All models'];
 const top=rows[0],leading=rows.reduce((a,b)=>a.StrictRate>b.StrictRate?a:b);
 const insight=leading===top?`${top.Family} leads both comparisons.`:`${top.Family} leads across all eligible dealers. ${leading.Family} leads among regular reporters.`;
 const source='https://github.com/timepiecehunter/used-rolex-prices/tree/a0721b27f9f8c6a45bed5bbcda3a1460c5884eee';
 $('#result').innerHTML=`<div class="panel dealersGuide">
 <div class="dealerKeys"><div><h3><span class="dot"></span>All eligible dealers</h3><p>I counted new listings from ${counts.wider} dealers that Timepiece Hunter tracks. A dealer can mark a watch sold or simply take it off the website. Only a sold or out-of-stock label counts here.</p></div>
 <div><h3><span class="dot amber"></span>Regular reporters</h3><p>I then kept just ${counts.stricter} of those ${counts.wider} dealers. They marked at least as many new listings sold as they took down without explanation. How much does the rate change when I count only their listings?</p></div></div>
 <details><summary>Which sellers and listings qualify?</summary>
 <p>The study excludes marketplaces. Each eligible dealer had marked at least 10 listings sold since tracking began. It excludes dealers where more than 30% of listings flagged sold or removed later reappeared.</p>
 <p>Regular reporters also marked at least three new listings sold. The rule applies across their new listings, so a dealer can qualify even if a particular Rolex family has few sale labels.</p>
 <p>For this snapshot, Timepiece Hunter first saw the new listings between ${coverage.start} and ${coverage.end}. Each had a full 14 days of follow-up. The chart includes families with at least 50 new listings across eligible dealers. Dealer counts vary by family. <a href="${source}">Study notes ↗</a></p></details></div>
 <div class="pair dealerPair"><div class="panel"><h3>Share marked sold in 14 days</h3><p>Select a watch family to see the dealers and listings behind each rate.</p>
 <p class="legend"><span>All eligible dealers</span><span>Regular reporters</span></p>
 <div class="bars">${rows.map(t=>{
  const l=t.WideRate/0.6*100,h=t.StrictRate/0.6*100;
  return `<button class="bar" aria-label="${t.Family}, all eligible dealers ${pct(t.WideRate)}, regular reporters ${pct(t.StrictRate)}" aria-pressed="false"><span>${t.Family}</span><span class="linkline"><i style="left:${Math.min(l,h)}%;width:${Math.abs(h-l)}%"></i><b style="left:${l}%"></b><b style="left:${h}%"></b></span><span class="num">${pct(t.WideRate)}<span>${pct(t.StrictRate)}</span></span></button>`}).join('')}</div>
 <div class="dealerAxis"><span>0%</span><span>30%</span><span>60%</span></div>
 </div><div id="family" class="panel" aria-live="polite"></div></div>
 <div class="takeaway"><div class="overline">Across ${rows.length} watch families · ${day}</div><h3>${insight}</h3>
 <p>Regular reporters show a higher rate for ${rows.filter(t=>t.StrictRate>t.WideRate).length} of ${rows.length} families. This may reflect how often dealers update their listings, how quickly they sell, or both. A sale label can include a reservation. It doesn’t confirm a purchase or the price paid.</p></div>
 <div class="panel"><h3>How long has the current stock been listed?</h3><p>This separate count covers watches still advertised on ${day}. Age measures days on the market so far. It can’t tell us how long a sale will take.</p>${table(['Family','Median age','Active listings','All eligible dealers · 14 days','Regular reporters · 14 days'],[...rows].sort((a,b)=>b.Days-a.Days).map(t=>[t.Family,t.Days+' days',t.ActiveN,pct(t.WideRate),pct(t.StrictRate)]))}</div>`;
 function choose(i){
  const t=rows[i],delta=(t.StrictRate-t.WideRate)*100,n=coverage.counts[t.Family];
  selected=t.Family;
  markBars(i);
  $('#family').innerHTML=`<div class="overline">Reading the numbers · ${day}</div><h2>${t.Family}</h2>
  <p><span class="dot"></span>All ${n.wider} eligible dealers listing this family</p><div class="big negative">${pct(t.WideRate)}</div><b>${t.WideSold} of ${t.WideN}</b> new listings marked sold
  <p><span class="dot amber"></span>Only the ${n.stricter} regular reporters among them</p><div class="big positive">${pct(t.StrictRate)}</div><b>${t.StrictSold} of ${t.StrictN}</b> new listings marked sold
  <div class="note"><b>Why does the rate change?</b><br>The second view leaves out ${t.WideN-t.StrictN} listings, of which ${t.WideSold-t.StrictSold} were marked sold. That makes the rate ${Math.abs(delta).toFixed(2)} percentage points ${delta<0?'lower':'higher'}. The ${t.StrictN} listings are already included in the first count.</div>
  <p>Separately, ${t.ActiveN.toLocaleString('en-US')} active listings had a median age of ${t.Days} days.</p>`
 }
 $$('.bar').forEach((b,i)=>b.onclick=()=>choose(i));
 const current=rows.findIndex(t=>t.Family===selected);
 choose(current<0?rows.findIndex(t=>t.Family==='GMT-Master II'):current);
 });
 const reset=$('#reset').onclick;
 $('#reset').onclick=()=>{selected='GMT-Master II';reset()};
}

function exact(n,k){let term=2**-n,sum=term;for(let j=1;j<=Math.min(k,n-k);j++){term*=(n-j+1)/j;sum+=term}return Math.min(1,2*sum)}
function condition(){
 main.innerHTML=intro('04 / Historical study · 2023 release','What is <i>unworn</i> worth?','Choose a sample size, then move the pricing threshold. Each code gets one vote, whether it has 20 or 200 listings per condition.');
 mount('Condition laboratory','Unworn vs Very good · USD assumed',pick('cut','Minimum listings',uniq(data.Condition,'MinimumRows'),'20 per condition'),()=>{
 const rows=data.Condition.filter(t=>t.MinimumRows===$('#cut').value),r=rows[0];
 $('#result').innerHTML=`<div class="takeaway" id="premiumStory" aria-live="polite"></div><div id="cards"></div><div class="pair"><div class="panel"><h3>Gap by reference</h3><p>Teal dots clear the selected threshold. Hover or tap to inspect a code.</p><div id="dist"></div><div class="note" id="detail" aria-live="polite"></div></div>
 <section class="panel"><div class="overline">Two-sided sign test</div><h2>Does a majority clear <i style="color:var(--teal)" id="rule"></i>?</h2><label for="threshold">Example pricing threshold</label><input id="threshold" type="range" min="0" max="25" step="1" value="10"><div class="big" id="pval"></div><p id="meaning" aria-live="polite"></p><div class="note" id="sensitivity"></div><p>Exploratory only. The calculation assumes independent signs. Related references and sellers may violate that assumption.</p></section></div>
 <div class="panel"><h3>Evidence by reference</h3><p>Ordered by gap. Compare listing counts before interpreting extremes.</p>${table(['Reference','Unworn','Very good','Gap','Unworn n','Very good n'],rows.map(v=>[v.Code,dollars(v.UnwornUSD),dollars(v.GoodUSD),pct(v.Premium,true),v.UnwornN,v.GoodN]))}</div>`;
 function update(){
 const t=Number($('#threshold').value)/100,ok=v=>v.Premium>t+1e-10,k=rows.filter(ok).length,n=rows.filter(v=>Math.abs(v.Premium-t)>1e-10).length,p=exact(n,k);
 const pepsi=rows.find(v=>v.Code==='126710BLRO');
 const rule=Math.round(t*100)+'%';
 $('#premiumStory').innerHTML=`<div class="overline">Unworn vs very good · ${r.MinimumRows}</div>
 <h3>${r.Positive} of ${rows.length} references have higher unworn asking prices. ${k} clear ${rule}.</h3>
 <p>${pepsi?`For the GMT-Master II Pepsi, the gap is ${pct(pepsi.Premium)} (${dollars(pepsi.UnwornUSD-pepsi.GoodUSD)}). `:''}${k===rows.length?'Every reference clears this threshold, but the premium varies by reference.':`Applying a flat ${rule} premium would overstate the gap for ${n-k} references. Check the specific watch before adjusting an offer.`}</p>`;
 $('#rule').textContent=Math.round(t*100)+'%';
 $('#cards').innerHTML=cards([['Eligible codes',r.Eligible,'Both conditions covered'],['Positive gaps',r.Positive,'Higher Unworn median'],['Typical gap',pct(r.TypicalPremium),'Median across references'],['Above '+Math.round(t*100)+'%',k+' / '+n,'Ties excluded']]);
 $('#dist').innerHTML=scatter(rows,'GoodUSD','Premium',ok,'Very good median · USD');
 const tip=v=>`<b>${v.Code} · ${pct(v.Premium,true)}</b><br>Unworn ${dollars(v.UnwornUSD)} (n = ${v.UnwornN})<br>Very good ${dollars(v.GoodUSD)} (n = ${v.GoodN})`;
 $('#detail').innerHTML=tip(rows.find(t=>t.Code==='126710BLRO')||r);dots(rows,tip,()=>{});
 $('#pval').textContent='p = '+(p<.001?p.toExponential(2):p.toFixed(3));
 $('#meaning').textContent=`${k} above, ${n-k} below, ${rows.length-n} tied. ${p<.05?'Under equal odds, a split this uneven would be unusual at the 5% level. More codes fall '+(k>n/2?'above':'below')+' the threshold.':'At the 5% level, this split is compatible with equal odds. This does not prove the threshold is correct.'}`;
 $('#sensitivity').textContent=r.Eligible===91?'At 20 per group, the middle 95% of 20,000 resampled medians were between 8.69% and 13.04%. This describes sensitivity to the mix of references.':'The original bootstrap range applies only to 20 listings per group. Changing the rule changes the set of eligible references.'
 }
 $('#threshold').oninput=update;update();
 });
}
({index:markets,references,activity,condition})[page]();
if($('.watch')){const s=document.createElement('script');s.src='assets/watch.js?v=5';document.body.append(s)}
