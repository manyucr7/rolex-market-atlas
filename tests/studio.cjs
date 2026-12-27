// Run with node tests/studio.cjs. Exercise both selector panels without WebGL.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const nodes=new Map();
function node(id){
 if(!nodes.has(id))nodes.set(id,{
  value:'',options:[],dataset:{},classList:{toggle(){}},
  querySelector:s=>node(id+s),replaceChildren(...options){this.options=options},
  setAttribute(){},insertCell(){return node('td')},append(){},scrollIntoView(){}
 });
 return nodes.get(id);
}
const panels=[node('#bench0'),node('#bench1')];
const context=vm.createContext({
 URL,URLSearchParams,location:new URL('https://example.org/studio.html'),
 history:{replaceState(a,b,url){context.location=url}},
 document:{querySelector:node,querySelectorAll:s=>s==='.bench'?panels:[],createElement:node},
 Option:class{constructor(text,value){Object.assign(this,{text,value})}},
 makeWatch:panel=>({lighting(dark){panel.night=dark},update(index,band,focus,amount,back,zoom,w){assert.ok(w.bands.includes(band))}})
});
context.window=context;
for(const asset of ['catalog','editions','models','mix','markets-data','resale','studio']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../docs/assets/'+asset+'.js'),'utf8'),context,{filename:asset});
}
const {watches,ordered,libraryCodes,records,peers}=vm.runInContext('({watches,ordered,libraryCodes,records,peers})',context);
assert.equal(new Set(watches.map(w=>w.code)).size,watches.length);
assert.equal(ordered.length,watches.length);
assert.deepEqual(new Set(libraryCodes),new Set(watches.filter(w=>w.brand==='Rolex'&&context.comparisons.library.some(r=>r.Code===w.code)).map(w=>w.code)));
assert.equal(records.length,context.catalog.length+watches.filter(w=>!w.stats).length);
assert.equal(node('#bench0.pick').value,'126610LV');
node('#two').onclick();
assert.equal(node('#bench1.pick').value,'116610LV');
node('#bench0.moon').onclick();
assert.equal(panels[0].night,true);
assert.ok(!panels[1].night);
node('#bench1.moon').onclick();
node('#bench0.sun').onclick();
assert.equal(panels[0].night,false);
assert.equal(panels[1].night,true);
const choose=(id,value)=>node(id).onchange({target:{value}});
for(const panel of ['#bench0','#bench1']){
 const visited=new Set();
 for(const brand of new Set(ordered.map(w=>w.brand))){
  choose(panel+'.brandPick',brand);
  for(const {value:family} of node(panel+'.familyPick').options){
   choose(panel+'.familyPick',family);
   for(const {value:code} of node(panel+'.pick').options){
    choose(panel+'.pick',code);
    const w=watches.find(w=>w.code===code);
    visited.add(code);
    assert.equal(w.brand,brand);assert.equal(w.family,family);
    assert.equal(w.info.length,8);assert.ok(w.mm||w.stats?.[5]);
    assert.equal(node(panel+'.library7').hidden,!libraryCodes.has(code));
    assert.equal(new URL(node(panel+'.listing').href).searchParams.get('query'),brand+' '+code);
    for(const {value} of node(panel+'.band7').options){
     choose(panel+'.band7',value);
     const actual=node(panel+'.pick').value;
     assert.equal(actual,w.set?value:code);
     assert.equal(context.location.searchParams.get(panel==='#bench0'?'ref':'compare'),actual);
    }
   }
  }
 }
 assert.equal(visited.size,watches.length);
}
const tudor=watches.find(w=>w.code==='M7939G1A0NRU-0003');
assert.equal(tudor.mm,39);
assert.equal(peers(tudor).map(w=>w.bands[0]).join(','),'Five-link steel,Three-link steel,Black rubber');
const {resale,askingPrice,mixPanel}=vm.runInContext('({resale,askingPrice,mixPanel})',context);
const missing=watches.filter(w=>!w.stats);
assert.equal(missing.length,13);
assert.equal(watches.filter(resale).length,15);
const {priceReveal}=vm.runInContext('({priceReveal})',context);
assert.equal(Object.keys(context.resaleAsks).length,watches.length);
for(const w of watches){
 const reveal=priceReveal(w,0);
 const q=context.resaleAsks[w.brand+'|'+w.code],card=mixPanel([w]);
 if(w.stats?.[4]!=null){
  assert.equal(resale(w),null);
  assert.match(askingPrice(w),/2023 median/);
  assert.match(reveal,/See the price/);
  assert.doesNotMatch(reveal,/ open>/);
  assert.ok(reveal.includes('≈ $'+(Math.round(q.median/100)*100).toLocaleString('en-US')));
  assert.ok(reveal.includes(q.date) && reveal.includes(q.source));
  assert.ok(reveal.includes(q.count.toLocaleString('en-US')+' listings'));
 }else{
  assert.doesNotMatch(reveal,/See the price/);
  assert.equal(resale(w),q);
  assert.ok(askingPrice(w).includes(q.date));
  assert.ok(card.includes(q.source) && card.includes(q.date));
  assert.ok(!card.includes('Bars show'));
 }
 assert.ok(q.count>=5 && q.median>0);
 if(q.source==='Chrono24'){
  assert.ok(q.low<=q.median && q.median<=q.high);
  assert.ok((resale(w)?card:reveal).includes(encodeURIComponent(w.code)));
 }else if(q.source==='WatchCharts'){
  assert.match(q.path,/^watch_model\/\d+-[a-z0-9-]+\/overview$/);
  assert.ok(reveal.includes('https://watchcharts.com/'+q.path));
  assert.ok(reveal.includes(q.since));
 }else{
  assert.equal(q.source,'Timepiece Hunter');
  assert.equal(w.brand,'Rolex');
  const us=context.comparisons.library.find(r=>r.Code===w.code && r.Benchmark==='US' && r.Snapshot===q.date);
  assert.equal(q.median,us.PriceUSD);
  assert.equal(q.count,us.Listings);
 }
}
assert.equal(resale({...tudor,brand:'Omega'}),undefined);
const hulk=watches.find(w=>w.code==='116610LV');
assert.match(mixPanel([hulk,tudor]),/only calculate a price gap/);
assert.doesNotMatch(mixPanel([hulk,tudor]),/above|below 116610LV/);
assert.match(mixPanel([hulk,watches.find(w=>w.code==='126610LV')]),/above|below/);
node('#one').onclick();
choose('#bench0.pick','126610LV');
assert.match(node('#specs').innerHTML,/\$18,448 · 2023 median · 400 listings/);
assert.match(node('#specs').innerHTML,/≈ \$15,400/);
node('#two').onclick();
choose('#bench1.pick',hulk.code);
const buttonCount=()=>node('#specs').innerHTML.split('See the price').length-1;
assert.equal(buttonCount(),2);
choose('#bench1.pick',tudor.code);
assert.equal(buttonCount(),1);
choose('#bench0.pick',tudor.code);
assert.equal(buttonCount(),0);
assert.doesNotMatch(node('#specs').innerHTML,/Curious about/);
node('#one').onclick();
choose('#bench0.pick',tudor.code);
assert.doesNotMatch(node('#specs').innerHTML,/Curious about/);
for(const [w,price] of peers(tudor).map((w,i)=>[w,['$5,100','$4,600','$4,300'][i]])){
 choose('#bench0.band7',w.code);
 for(const key of ['#specs','#mixStudy']){
  assert.ok(node(key).innerHTML.includes('≈ '+price));
  assert.ok(node(key).innerHTML.includes(w.code));
 }
}
node('#find').value='Hulk';node('#find').oninput();
assert.match(node('#total').textContent,/of 1$/);
console.log(watches.length,'references across both panels,',watches.filter(w=>w.stats).length,'archive matches,',records.length,'unique records');
console.table([...new Set(watches.map(w=>w.brand))].map(brand=>({brand,count:watches.filter(w=>w.brand===brand).length})));
