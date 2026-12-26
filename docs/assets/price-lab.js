'use strict';
(() => {
 const D=window.priceStudy, el=id=>document.getElementById(id);
 const money=(n,d=0)=>n.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:d,maximumFractionDigits:d});
 const unique=(rows,name)=>[...new Set(rows.map(r=>r[name]))];
 const set=(id,items,value)=>{
   const select=el(id);
   select.replaceChildren(...items.map(([key,label])=>new Option(label,key)));
   if(items.some(([key])=>String(key)===String(value))) select.value=value;
 };
 const pair=(name,text)=>`<div class="labPair"><span>${name}</span><b>${text}</b></div>`;
 el('menu').onclick=e=>e.currentTarget.setAttribute('aria-expanded',el('nav').classList.toggle('open'));
 let mode='archive';

 const references=new Map(D.cells.map(r=>[r.reference,r.family+' · '+r.reference]));
 set('ref',[...references].sort((a,b)=>a[1].localeCompare(b[1])),'126710BLRO');
 function changeReference(){
   const conditions=unique(D.cells.filter(r=>r.reference===el('ref').value),'condition');
   set('condition',conditions.map(c=>[c,c]),el('condition').value||'Very good');
   changeCondition();
 }
 function matches(){
   return D.cells.filter(r=>r.reference===el('ref').value&&r.condition===el('condition').value)
     .sort((a,b)=>a.production_year-b.production_year);
 }
 function changeCondition(){
   const years=matches().map(r=>[r.production_year,r.production_year]);
   const wanted=Number(el('year').value)||2022;
   set('year',years,years.some(([y])=>y===wanted)?wanted:years.at(-1)[0]);
   price();
 }
 let includeYear=false;
 function selectEstimate(value){
   includeYear=value;
   el('baseMode').setAttribute('aria-pressed',!value);
   el('blendMode').setAttribute('aria-pressed',value);
   price();
 }
 el('baseMode').onclick=()=>selectEstimate(false);
 el('blendMode').onclick=()=>selectEstimate(true);
 function price(){
   const cells=matches(), r=cells.find(x=>x.production_year===Number(el('year').value));
   el('quote').innerHTML=`<div class="cap">${includeYear?"Year blend":"Condition median"} · 2023</div><strong>${money(includeYear?r.estimate:r.base)}</strong>
     <p>${r.reference} · ${r.condition} · ${includeYear?r.production_year:'All production years'}</p>`+
     (includeYear?'':pair('Year blend · '+r.production_year,money(r.estimate)))+
     pair('Year blend range',money(r.low)+' – '+money(r.high))+
     (includeYear?pair('Condition median, all years',money(r.base)):'')+
     pair('Same year / comparable listings',r.year_count+' / '+r.comparables);
   el('yearCaption').textContent=r.family+' · '+r.condition+' · USD';
   const max=Math.max(...cells.map(x=>x.estimate));
   el('yearBars').replaceChildren(...cells.map(x=>{
     const b=document.createElement('button');
     b.className='yearBar';
     b.setAttribute('aria-pressed',x===r);
     b.innerHTML=`${x.production_year}<span><i style="width:${100*x.estimate/max}%"></i></span><b>${money(x.estimate)}</b>`;
     b.onclick=()=>{el('year').value=x.production_year;selectEstimate(true);el('yearBars').children[cells.indexOf(x)].focus({preventScroll:true})};
     return b;
   }));
 }
 el('ref').onchange=changeReference;
 el('condition').onchange=changeCondition;
 el('year').onchange=()=>selectEstimate(true);
 changeReference();

 const series=unique(D.weeks,'item_name');
 set('watch',series.map(v=>[v,v.replace(/^Rolex /,'')]),series.find(v=>v.includes('126710BLRO')));
 const dates=unique(D.weeks,'date').slice(3);
 set('week',dates.map(d=>[d,d+' 2026']),dates.at(-1));
 function forecast(){
   const method=el('method').value;
   const rows=D.weeks.filter(r=>r.item_name===el('watch').value);
   const index=rows.findIndex(r=>r.date===el('week').value),r=rows[index];
   const past=rows.slice(0,index+1);
   const prices=past.map(r=>r.ask_usd);
   const low=Math.min(...prices)-200, high=Math.max(...prices)+200;
   const mobile=matchMedia('(max-width:600px)').matches;
   const width=mobile?398:610, start=mobile?83:76;
   const X=i=>start+i*(width-start-28)/8, Y=v=>20+164*(high-v)/(high-low);
   let svg=`<svg viewBox="0 0 ${width} 224" role="img" aria-label="Weekly asking prices and forecasts through ${r.date}">`;
   for(let j=0;j<=4;j++){
     const n=low+(high-low)*j/4;
     svg+=`<path d="M${start-5} ${Y(n)}H${width-12}" stroke="#d7e1db"/><text x="${start-10}" y="${Y(n)+4}" text-anchor="end">${money(n)}</text>`;
   }
   rows.forEach((x,i)=>{
     if(i%2===0) svg+=`<text x="${X(i)}" y="214" text-anchor="middle">${x.date}</text>`;
   });
   svg+=`<path d="M${X(index)} 10V190" stroke="#bc8747" stroke-dasharray="3 3"/>`;
   for(const [field,colour,skip] of [['ask_usd','#076e60',0],[method,'#a05321',3]]){
     const pts=past.map((t,j)=>[X(j),Y(t[field]),t[field],t.date]).slice(skip);
     svg+=`<polyline fill="none" stroke="${colour}" stroke-width="2.5" stroke-dasharray="${skip?'6 4':'none'}" points="${pts.map(([x,y])=>x+','+y).join(' ')}"/>`;
     pts.forEach(([x,y,v,date])=>{
       const marker=skip?`<rect x="${x-4}" y="${y-4}" width="8" height="8" transform="rotate(45 ${x} ${y})"`:`<circle cx="${x}" cy="${y}" r="4.5"`;
       svg+=marker+` fill="${colour}"><title>${date} · ${money(v,2)}</title>${skip?'</rect>':'</circle>'}`;
     });
   }
   el('linePlot').innerHTML=svg+'</svg>';
   const diff=Math.abs(r[method]-r.ask_usd);
   el('weeklyQuote').innerHTML=`<div class="cap">One-week forecast</div><strong>${money(r[method],2)}</strong>
     <p>${method} · Week of ${r.date} 2026</p>`+pair('Observed median',money(r.ask_usd,2))+
     pair('Absolute error',money(diff,2)+' · '+(100*diff/r.ask_usd).toFixed(2)+'%')+
     pair('Observed '+r.asof,r.sample_size+' listings');
 }
 for(const key of ['watch','method','week'])el(key).onchange=forecast;
 forecast();

 function breakdown(){
  const key=el('groupBy').value,split=el('sample').value,groups=window.modelErrors[split][key];
  const max=Math.max(...groups.flatMap(g=>[g.base,g.year]));
  const signed=v=>v<0?'−'+money(-v,2):v>0?'+'+money(v,2):'$0';
  const hardest=groups.reduce((a,b)=>a.year>b.year?a:b);
  el('byline').textContent=`${split} sample · ${hardest.label} had the largest average miss for the year blend at ${money(hardest.year)}, across ${hardest.n.toLocaleString('en-US')} listings. Larger dollar errors can reflect higher watch prices.`;
  el('groupRows').innerHTML=groups.map(g=>`<tr><th scope="row">${g.label}</th><td>${g.n.toLocaleString('en-US')}</td>
    <td><div class="errorBar"><i style="width:${100*g.base/max}%"></i></div>${money(g.base)}</td>
    <td><div class="errorBar year"><i style="width:${100*g.year/max}%"></i></div>${money(g.year)}</td>
    <td>${signed(g.gain)}</td><td>${signed(g.low)} to ${signed(g.high)}</td></tr>`).join('');
 }
 el('groupBy').onchange=breakdown;

 function scores(){
   const historical=mode==='archive', split=el('sample').value, rows=D[mode][split];
   el('scoreTitle').textContent=historical?'Historical listing estimates':'One-week forecasts';
   el('scoreCaption').textContent=(historical?'All 83 study references. ':'All five weekly series. ')+
     (split==='Test'?'Held-out observations measure performance after model selection.':'Validation observations determine the selected method.')+
     ' Lower errors indicate closer estimates.';
   el('scores').innerHTML=rows.map(r=>`<tr><td>${r.method}</td><td>${r.n.toLocaleString('en-US')}</td><td>${money(r.MAE,2)}</td><td>${money(r['Median AE'],2)}</td><td>${r.MAPE.toFixed(2)}%</td></tr>`).join('');
   const notes=historical?
    {Test:'Adding year reduced the average miss from $3,217 to $3,206 on the same 1,523 test listings. That saves $11.05 per listing, about 0.34%. Reference and condition alone give a useful first estimate. The year blend remains available for exploring individual years.',
     Validation:'Adding production year reduced the average miss by $7.38 per listing. The year blend had the smallest average error in three of four validation folds.'}:
    {Test:'The previous week’s price missed by $831.70 on average. The three-week median did better over these two weeks, a small sample for comparing forecasts.',
     Validation:'The previous week’s price had the lowest average error over four validation weeks. It remained the selected method for the final two weeks.'};
   el('finding').textContent=notes[split];
   el('accuracy').hidden=!historical;
   if(historical)breakdown();
 }
 el('sample').onchange=scores;
 function display(next){
   mode=next;
   for(const name of ['archive','weekly']){
     el(name+'View').hidden=name!==mode;
     el(name+'Mode').setAttribute('aria-pressed',name===mode);
   }
   scores();
 }
 function route(){display(location.hash==='#weekly'?'weekly':'archive')}
 el('archiveMode').onclick=()=>{location.hash='archive'};
 el('weeklyMode').onclick=()=>{location.hash='weekly'};
 window.addEventListener('hashchange',route);
 route();
})();
