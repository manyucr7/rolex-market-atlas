// Listed in browsing order within each collection. Nicknames are collector shorthand.
// The exact code controls both the archive match and the external search.
window.collectorEditions = function(model){
 const extra=[];
 const R='Rolex',T='Tudor',O='Omega',A='Audemars Piguet',P='Patek Philippe';
 const steel='Steel bracelet',oyster='Oyster · steel',five='Five-link steel',integrated='Integrated steel',rubber='Black rubber';
 const black='#161d21',green='#127451',navy='#174579',blue='#245da6',white='#efeee7',grey='#777e82',red='#942637',gold='#ecbe68',rose='#ce936e',khaki='#676f50';
 const rolex='https://www.rolex.com/watches/',tudor='https://www.tudorwatch.com/en/watches/',ap='https://www.audemarspiguet.com/us/en/watch-collection/',pp='https://www.patek.com/en/collection/';
 const nick='https://www.watchfinder.co.uk/articles/feature-essential-guide-to-rolex-nicknames';
 const speedy='https://www.sothebys.com/en/articles/the-omega-speedmaster-a-complete-collectors-guide';
 const bond='https://www.fratellowatches.com/sunday-morning-showdown-omega-seamaster-professional-300m-2254-50-vs-2531-80/';
 function add(brand,family,code,title,mm,bands,shape,face,bezel,dial,movement,look,story,url){
  const watch=model(brand,title,code,bands,shape,face,story,bezel,dial,movement,look,url);
  watch.family=family; watch.mm=mm; extra.push(watch);
  return watch;
 }
 // Rolex
 function sub(code,title,mm,face,ring,dial,bezel,story,material='Steel',suffix=''){
  const date=!['124060','114060'].includes(code);
  const mixed=material.includes('yellow');
  add(R,'Submariner',code,title,mm,[mixed?'Oyster · steel and yellow gold':material==='White gold'?'Oyster · white gold':oyster],2,face,
   bezel+' · 60 minutes',dial+(date?' · date at three':' · no date'),'dive watch',
   {ring,date:date?3:0,lens:date,material,centre:mixed?gold:null},story,
   suffix?rolex+'submariner/m'+code.toLowerCase()+suffix:nick);
 }
 sub('126610LV','Starbucks',41,black,green,'Black','Green ceramic','A green bezel around a black dial. The Hulk has a green dial as well.','Steel','-0002');
 sub('116610LV','Hulk',40,'#178257','#087044','Sunburst green','Green ceramic','The dial and bezel are both green. Compare the sunburst finish with the black dial on the Starbucks.');
 sub('16610LV','Kermit',40,black,'#489851','Black','Green aluminium','The anniversary Submariner pairs a lighter green aluminium insert with a black dial.');
 sub('124060','No Date',41,black,black,'Black','Black ceramic','The uninterrupted hour markers and plain crystal make this the cleanest of the modern Submariners.','Steel','-0001');
 sub('126610LN','Submariner Date',41,black,black,'Black','Black ceramic','The familiar black dive watch with the magnifier at three. Compare it with the No Date.','Steel','-0001');
 sub('116610LN','Black ceramic · 40 mm',40,black,black,'Black','Black ceramic','The 40 mm predecessor of the modern black Submariner Date.');
 sub('114060','No Date · 40 mm',40,black,black,'Black','Black ceramic','A black ceramic insert and no date window on the earlier 40 mm case.');
 sub('126613LB','Bluesy',41,blue,navy,'Blue','Blue ceramic','Blue spans the dial and bezel. The centre links pick up the yellow gold of the case details.','Steel and yellow gold','-0002');
 sub('116619LB','Smurf',40,blue,blue,'Blue','Blue ceramic','A white gold case with a blue dial and bezel. Compare it with the black dial on the later white gold model.','White gold');
 sub('126619LB','Cookie Monster',41,black,blue,'Black','Blue ceramic','A blue bezel surrounds the black dial of this white gold Submariner.','White gold','-0003');
 function gmt(code,title,ring,half,accent,story,options={}){
  const {bands=[oyster,'Jubilee · steel'],...look}=options;
  add(R,'GMT-Master II',code,title,40,bands,0,black,'Two-tone · 24 hours',
   look.left?'Black · date at nine':'Black · date at three','dual time',
   {ring,half,accent,dual:true,date:look.left?9:3,lens:true,...look},story,nick);
 }
 gmt('126710BLNR','Batman / Batgirl',black,blue,'#338ce3','Collectors call the Oyster version Batman and the Jubilee version Batgirl. Both use the same base reference.');
 gmt('126710GRNR','Bruce Wayne',black,'#626569',green,'A grey lower half and green 24-hour hand distinguish this from the blue and black GMT.');
 gmt('126720VTNR','Sprite',black,green,'#55a664','The crown and date are on the left. The green half of the bezel matches the 24-hour hand.',{left:true});
 gmt('126711CHNR','Root Beer',black,'#87472e',rose,'The black and brown bezel sits above a steel and rose gold bracelet.',{material:'Steel and rose gold',centre:rose,bands:['Oyster · steel and rose gold']});
 gmt('16710','Coke',black,red,'#f16451','The red and black insert gives this configuration its nickname. Other inserts share this reference.',{bands:[oyster]});
 gmt('116710BLNR','Batman · original',black,blue,blue,'The first blue and black ceramic GMT in this collection came on an Oyster bracelet.',{bands:[oyster]});
 gmt('126713GRNR','Grey and black · two-tone',black,grey,gold,'Yellow gold runs down the centre of the Jubilee bracelet.',{material:'Steel and yellow gold',centre:gold,bands:['Jubilee · steel and yellow gold']});
 for(const [code,title,face,ring,look,strap] of [
  ['126500LN','Panda · 2023',white,black,{light:true,panda:true},oyster],
  ['116520','Steel bezel',black,'#999fa3',{silver:true},oyster],
  ['126506','Ice blue', '#a9d5df','#603329',{light:true,material:'Platinum',panda:true},'Oyster · platinum'],
  ['126519LN','Ghost','#c7caca',black,{light:true,material:'White gold'},'Oysterflex · black rubber']]){
  add(R,'Daytona',code,title,40,[strap],1,face,'Tachymeter',title+' · three counters','chronograph',
   {ring,chrono:3,...look},'The outer scale measures speed over a known distance. Three counters sit inside the hour track.',
   code==='126500LN'?rolex+'cosmograph-daytona/m126500ln-0001':nick);
 }
 for(const [code,title,mm,face,detail,look,bands] of [
  ['126300','Datejust 41',41,grey,'Slate · smooth bezel',{date:3,lens:true},[oyster,'Jubilee · steel']],
  ['126234','Datejust 36',36,green,'Mint green · fluted bezel',{fluted:true,date:3,lens:true},['Jubilee · steel',oyster]],
  ['126333','Datejust 41 · two-tone',41,'#cfad6a','Champagne · fluted bezel',{fluted:true,date:3,lens:true,light:true,centre:gold,material:'Steel and yellow gold'},['Jubilee · steel and yellow gold','Oyster · steel and yellow gold']],
  ['124270','Explorer 36',36,black,'Black · 3, 6 and 9',{numerals:'369'},[oyster]],
  ['224270','Explorer 40',40,black,'Black · 3, 6 and 9',{numerals:'369'},[oyster]],
  ['126000','Oyster Perpetual 36',36,'#5ab9b7','Turquoise blue · double batons',{double:true},[oyster]],
  ['228238','Day-Date 40',40,'#d2a755','Champagne · day and date',{light:true,fluted:true,date:3,lens:true,day:true,material:'Yellow gold',metal:gold},['President · yellow gold']],
  ['116400GV','Milgauss · Z-Blue',40,'#237da9','Blue · orange seconds hand',{bolt:true,accent:'#ff7721',crystal:'Green sapphire'},[oyster]]]){
  const family=title.startsWith('Datejust')?'Datejust':title.split(/ · | [0-9]/)[0];
  add(R,family,code,title,mm,bands,5,face,look.fluted?'Fluted':'Smooth',detail,look.day?'day and date':look.date?'time and date':'time only',look,
   detail+'. This is one dial configuration for the base reference.',code==='116400GV'?nick:rolex+family.toLowerCase().replaceAll(' ','-'));
 }
 add(R,'Explorer II','226570','Polar',42,[oyster],0,white,'Fixed steel · 24 hours','White · orange arrow','dual time',
  {light:true,ring:'#b6bcc1',date:3,lens:true,dual:true,accent:'#ff7620'},'The orange arrow and white dial make this easy to distinguish from the earlier red-hand Polar.',rolex+'explorer');
 add(R,'Sea-Dweller','126600','Single Red',43,[oyster],2,black,'Black · 60 minutes','Black · date at three','dive watch',
  {ring:black,date:3,lens:true,redLine:true},'The red line on the dial recalls the first Sea-Dweller. The 43 mm case is larger than a Submariner.',rolex+'sea-dweller');

 // Tudor. Configurations with their own factory codes remain individually addressable.
 const BB='Black Bay 58 GMT', steel3='Three-link steel';
 const tud=(line,code)=>tudor+line+'/'+code.toLowerCase();
 for(const [suffix,band] of [['0003',five],['0001',steel3],['0002',rubber]]){
  const code='M7939G1A0NRU-'+suffix;
  add(T,BB,code,BB,39,[band],0,black,'Black and burgundy · 24 hours','Satin black · gilt details','MT5450-U · dual time',
   {ring:'#101418',half:'#812936',warm:true,accent:'#ecc17a',date:3,dual:true},
   'A burgundy and black 24-hour bezel, gilt markers and a snowflake hour hand in a 39 mm case.',tud('black-bay-58',code)).set='bb58gmt';
 }
 function bay(family,code,title,mm,band,face,ring,dial,look={},line='black-bay-58'){
  add(T,family,code,title,mm,[band],2,face,'60-minute dive scale',dial,'dive watch',{ring,...look},
   dial+'. The snowflake hour hand stands apart from the narrow minute hand.',code==='M79000-0001'?'https://www.tudorwatch.com/en/watch-family/daring-watches/m79000-0001':tud(line,code));
 }
 bay('Black Bay 58','M79030N-0001','Black Bay 58 · gilt',39,steel3,black,black,'Black with gold accents',{warm:true});
 bay('Black Bay 58','M7939A1A0RU-0001','Black Bay 58 · burgundy',39,five,'#8b3343','#7c1c31','Burgundy dial and bezel');
 bay('Black Bay 54','M79000N-0001','Black Bay 54',37,steel3,black,black,'Black with gilt accents',{warm:true},'black-bay-54');
 bay('Black Bay 54','M79000-0001','Lagoon Blue',37,five,'#68bee6','#b7c6ca','Lagoon blue · mirrored bezel',{bezelInk:black},'black-bay-54');
 bay('Black Bay','M7941A1A0NU-0003','Monochrome',41,five,black,black,'Black with silver accents',{},'black-bay');
 bay('Pelagos','M25707B-0001','Pelagos FXD',42,'Navy fabric',navy,navy,'Navy blue · fixed bars',{material:'Titanium',metal:'#acb3ba',square:true,countdown:true},'pelagos-fxd');
 bay('Pelagos','M2543C1A7NU-0001','Pelagos Ultra',43,'Titanium bracelet',black,black,'Matte black · date at three',{material:'Titanium',metal:'#aab3b9',date:3,square:true},'pelagos');
 add(T,'Black Bay Chrono','M79360N-0019','Black Bay Chrono · Pink',41,[five],1,'#efadbc','Black tachymeter','Pink · black counters','chronograph',
  {date:6,chrono:2,light:true},'Two black counters flank the centre of the pink dial. The date sits at six.',tud('black-bay-chrono','M79360N-0019'));
 add(T,'Black Bay GMT','M79833MN-0001','Black Bay GMT S&G',41,['Steel and yellow gold'],0,black,'Black and brown · 24 hours','Black · gilt markers','dual time',
  {dual:true,date:3,ring:black,half:'#855040',warm:true,centre:gold,accent:gold,material:'Steel and yellow gold'},
  'Brown and black divide the 24-hour scale on this two-tone GMT.',tud('black-bay-gmt','M79833MN-0001'));
 add(T,'Black Bay Pro','M79470-0001','Black Bay Pro',39,[steel3],0,black,'Fixed steel · 24 hours','Black · yellow arrow','dual time',
  {dual:true,date:3,ring:'#b4bdc1',bezelInk:black,accent:'#ffbd25'},'The fixed steel bezel pairs with a bright yellow 24-hour hand.',tud('black-bay-pro','M79470-0001'));

 // Omega
 const speed='Speedmaster',seam='Seamaster Diver 300M';
 for(const [code,title,face,band,mm,look] of [
  ['310.30.42.50.04.001','White Moonwatch',white,steel,42,{light:true,whiteCounters:true}],
  ['310.32.42.50.02.001','Silver Snoopy Award · 50th',white,'Blue fabric',42,{light:true,ring:navy,counterColour:navy}],
  ['310.30.42.50.01.001','Moonwatch · Hesalite',black,steel,42,{crystal:'Hesalite'}],
  ['311.30.40.30.01.001','Calibre 321 · Ed White',black,steel,39.7,{warm:true}],
  ['311.30.42.30.01.005','Moonwatch · Calibre 1861',black,steel,42,{crystal:'Hesalite'}],
  ['3570.50.00','Speedmaster Professional · classic',black,steel,42,{crystal:'Hesalite'}]
 ]){
  add(O,speed,code,title,mm,[band],1,face,'Tachymeter',title+' · three counters','chronograph',
   {chrono:3,manual:true,...look},title+' pairs a hand-wound movement with three counters and an outer speed scale.',
   title==='White Moonwatch'?'https://www.fratellowatches.com/hands-on-with-the-white-dial-omega-speedmaster-daniel-craig/':speedy);
 }
 const diverSource='https://www.omegawatches.com/watches/seamaster/diver-300-m/catalog';
 for(const [suffix,colour,face,ring,strap] of [
  ['03','Blue',blue,navy,'Blue rubber'],['01','Black',black,black,rubber],
  ['04','White',white,black,rubber],['10','Green',green,'#154633','Green rubber']
 ]){
  for(const [type,band] of [['30',steel],['32',strap]]){
   add(O,seam,'210.'+type+'.42.20.'+suffix+'.001','Diver 300M · '+colour,42,[band],2,face,
    'Ceramic · 60 minutes',colour+' wave dial · date at six','dive watch',{ring,light:face===white,date:6,waves:true},
    'Horizontal waves flow around the applied markers. The date sits at six on this generation.',diverSource).set='wave'+suffix;
  }
 }
 add(O,seam,'210.30.42.20.03.002','James Bond · 60th Anniversary',42,['Steel mesh'],2,navy,
  'Blue · 60 at twelve','Blue wave dial · no date','dive watch',{ring:navy,waves:true,sixty:true},
  'The number 60 takes the place of the usual triangle at twelve. The mesh bracelet echoes the titanium 007 edition.',diverSource);
 add(O,seam,'210.92.42.20.01.001','No Time To Die · 007',42,['Striped fabric'],2,'#47382d','Brown · 60 minutes','Brown · no date','dive watch',
  {ring:'#443329',warm:true,material:'Titanium',metal:'#aaa79e'},'The striped fabric version of the titanium Bond diver.',diverSource).set='nttd';
 for(const [code,title,face,ring] of [['2531.80','Bond · blue wave',blue,navy],['2254.50','Peter Blake',black,black]]){
  add(O,seam,code,title,41,[steel],2,face,'Aluminium · 60 minutes','Wave dial · date at three','dive watch',{ring,waves:true,date:3},
   'The date at three distinguishes this older generation from the modern ceramic models.',bond);
 }
 for(const [suffix,face,colour] of [['01',black,'Black'],['03',navy,'Blue']]){
  add(O,'Seamaster 300','234.30.41.21.'+suffix+'.001','Seamaster 300 · '+colour,41,[steel],2,face,
   '60-minute scale',colour+' · no date','dive watch',{ring:face,warm:true,numerals:'quarter',accent:'#f6d79e'},
   'Warm numerals mark the quarters on this vintage-inspired Seamaster.','https://www.omegawatches.com/watches/seamaster/seamaster-300/catalog');
 }
 add(O,'Seamaster Planet Ocean','215.30.44.21.01.001','Planet Ocean · Black',43.5,[steel],2,black,'Black · 60 minutes','Black · date at three','dive watch',
  {ring:black,date:3,numerals:'quarter',accent:'#f6f6f2'},'A black dive bezel and prominent Arabic numerals frame the dial.');
 add(O,'Seamaster Aqua Terra','220.10.38.20.03.003','Aqua Terra Shades · Atlantic blue',38,[steel],5,'#528fac','Smooth','Atlantic blue · date at six','time and date',
  {date:6},'This 38 mm version has a clean sunburst dial in place of the horizontal deck lines.');

 // Audemars Piguet
 for(const [code,title,face,look] of [
  ['16202ST.OO.1240ST.02','Jumbo Extra-Thin',navy,{two:true}],
  ['15510ST.OO.1320ST.06','Bleu Nuit',navy,{}],
  ['15510ST.OO.1320ST.08','Silver dial',white,{light:true}],
  ['15510ST.OO.1320ST.09','Khaki green',khaki,{}],
  ['15500ST.OO.1220ST.03','Black dial',black,{}],
  ['26240ST.OO.1320ST.05','Royal Oak Chronograph · Blue',navy,{chrono:3,counterColour:navy}]
 ]){
  add(A,'Royal Oak',code,title,look.two?39:41,[integrated],3,face,'Octagon · eight screws',title+' · grid dial',
   look.chrono?'chronograph':'time and date',{date:look.chrono?4.5:3,...look},
   look.two?'Two central hands leave the blue dial uninterrupted by a seconds hand.':'The recessed grid changes the way the dial catches the light inside the eight-sided bezel.',ap+'royal-oak/'+code);
 }
 add(A,'Royal Oak Offshore','15720ST.OO.A052CA.01','Offshore Diver · Khaki',42,['Khaki green rubber',rubber],3,khaki,
  'Internal dive scale','Khaki green · date at three','dive watch',{inner:true,date:3},'The crown at ten adjusts the inner ring. The black strap is an alternative to the matching green rubber.',ap+'royal-oak-offshore/15720ST.OO.A052CA.01');
 add(A,'Royal Oak Offshore','26420SO.OO.A002CA.01','Offshore Chronograph · Black',43,[rubber],3,black,
  'Black ceramic','Black · three counters','flyback chronograph',{darkRim:true,chrono:3,date:4.5},'A black ceramic bezel and black rubber strap frame the steel case.',ap+'royal-oak-offshore/26420SO.OO.A002CA.01');

 // Patek Philippe
 const nautilus='Nautilus',aquanaut='Aquanaut';
 for(const [code,title,face,mm,material,look] of [
  ['5711/1A-014','Olive green','#5c7444',40,'Steel',{}],
  ['5711/1A-011','White dial',white,40,'Steel',{light:true}],
  ['5811/1G-001','Blue sunburst',blue,41,'White gold',{}],
  ['5712/1A-001','Moon phases',navy,40,'Steel',{moonReserve:true}]
 ]){
  add(P,nautilus,code,title,mm,[material==='Steel'?integrated:'Integrated white gold'],4,face,'Rounded octagon',title+' · horizontal ridges',
   look.moonReserve?'moon phases and power reserve':'time and date',{lines:true,date:look.moonReserve?0:3,material,...look},
   look.moonReserve?'The date and moon sit together below the centre. The small seconds display balances them on the right.':'Horizontal ridges cross the dial between the two shoulders of the case.',
   code.endsWith('014')?'https://static.patek.com/pdf/pressreleases/en/2021_PatekPhilippe_New_Nautilus_Models.pdf':code.startsWith('5811')?pp+'nautilus/5811-1g-001':pp+'nautilus');
 }
 for(const [code,title,mm,face,material,bands,look] of [
  ['5168G-010','Jumbo · Khaki',42.2,khaki,'White gold',['Khaki green composite'],{}],
  ['5168G-001','Jumbo · Blue',42.2,navy,'White gold',['Blue composite'],{}],
  ['5167R-001','Rose gold',40,'#6f4933','Rose gold',['Brown composite'],{metal:rose}],
  ['5164A-001','Travel Time · Steel',40.8,black,'Steel',['Black composite'],{dual:true,pilot:true}],
  ['5164R-001','Travel Time · Rose gold',40.8,'#714931','Rose gold',['Brown composite'],{dual:true,pilot:true,metal:rose}],
  ['5968A-001','Chronograph · Orange',42.2,black,'Steel',['Orange composite','Black composite'],{chrono:1,accent:'#ff7525'}]
 ]){
  add(P,aquanaut,code,title,mm,bands,4,face,'Rounded octagon',title+' · embossed dial',look.dual?'travel time':look.chrono?'chronograph':'time and date',
   {date:look.dual?0:3,numerals:'arabic',grid:true,material,...look},
   look.dual?'The second hour hand follows home time while the local hand jumps in hourly steps.':look.chrono?'A single counter records elapsed minutes at six.':'The strap picks up the texture and colour of the dial.',
   code==='5164A-001'?pp+'aquanaut':pp+'aquanaut/'+code.toLowerCase());
 }
 return extra;
};
