// Visual studies tied to exact brand/reference pairs in the archive.
// A dial is one example. The archive median pools configurations of the reference.
window.studioExtras = (() => {
 const navy='#143561', black='#121a22', green='#075448', grey='#5b6773', white='#f3f0e8';
 const steel='Steel bracelet', integrated='Integrated steel', rubber='Black rubber', leather='Leather · brown';
 const rolex='Rolex', omega='Omega', tudor='Tudor', ap='Audemars Piguet', pp='Patek Philippe';
 const oak='https://www.audemarspiguet.com/us/en/watch-collection/royal-oak';
 const patek='https://www.patek.com/en/collection/';
 function model(brand,title,code,bands,shape,face,story,bezel,dial,movement,look={},url){
  const {material='Steel',chrono,manual,dual,calendar}=look;
  const hands=chrono?'Time and stopwatch hands':dual?'Two time zones':calendar?'Time and calendar indications':look.two?'Hour and minute hands':'Hour, minute and seconds hands';
  const profile=shape===3?'octagonal bezel':shape===4?'rounded octagon':'round';
  const crown=look.left?'Left-side crown':chrono?'Crown and timing pushers':look.inner?'Time and dive scale crowns':look.pilot?'Crown and local time pushers':'Winding crown';
  return {brand,title,code,bands,story,url,info:[bezel,hands,dial,(manual?'Manual':'Automatic')+' · '+movement,material+' · '+profile,bands.join(' / '),crown,look.crystal||(look.lens?'Sapphire · date magnifier':'Sapphire')],look:{shape,face,...look}};
 }
 return [
 model(rolex,'Datejust 41','126334',['Jubilee · steel','Oyster · steel'],5,navy,
 'Switch between the two bracelets. The narrow centre links of the Jubilee pick up the fine ridges on the bezel.',
 'Fluted white gold','Blue · date at three','time and date',{fluted:true,date:3,lens:true},'https://www.rolex.com/en-us/watches/datejust/m126334-0017'),
 model(rolex,'Explorer II','16570',[steel],0,white,
 'The red arrow makes one circuit in a day. Read it against the fixed steel scale, even when it’s hard to tell day from night.',
 'Fixed steel · 24 hours','White · red arrow','dual time',{dual:true,light:true,ring:'#afb6bc',date:3,lens:true}),
 model(rolex,'Cosmograph Daytona','116500LN',[steel],1,white,
 'Look just below the centre line for the running seconds at six. The other two counters record elapsed time.',
 'Black tachymeter','White · three black rings','chronograph',{chrono:3,light:true,panda:true}),
 model(rolex,'Oyster Perpetual 41','124300',[steel],5,green,
 'Compare this green dial with the Datejust. Without a date window, the hour markers run uninterrupted around the dial.',
 'Smooth','Green · double batons','time only',{double:true}),
 model(rolex,'Submariner Date','16610',[steel],2,black,
 'The first fifteen minutes have individual marks. The raised lens over the date is easiest to spot from the side.',
 'Black · 60 minutes','Black · date at three','dive watch',{date:3,lens:true,ring:black}),
 model(omega,'Seamaster Diver 300M 007','210.90.42.20.01.001',['Titanium mesh'],2,'#47382d',
 'Warm markers stand out against a brown dial. Compare the mesh with the solid links on the Planet Ocean.',
 'Brown · 60 minutes','Brown · no date','dive watch',{material:'Titanium',metal:'#a1a099',ring:'#443329',warm:true}),
 model(omega,'Seamaster Planet Ocean','215.30.44.21.03.001',[steel],2,navy,
 'Look for the orange numerals on the deep blue dial, then compare its reported diameter with the Aqua Terra.',
 'Blue · 60 minutes','Blue · orange numerals','dive watch',{numerals:'quarter',accent:'#ff8135',date:3,ring:navy}),
 model(omega,'Seamaster Aqua Terra','220.10.41.21.10.001',[steel],5,green,
 'The horizontal lines recall a boat’s deck. Moving the date to six keeps the sides of the dial symmetrical.',
 'Polished','Green · horizontal ridges','time and date',{lines:true,date:6}),
 model(omega,'Constellation','168.005',[leather,steel],5,'#eee2c4',
 'The outer edge of this vintage dial slopes away from the centre. Compare the effect on leather and steel.',
 'Smooth','Champagne · faceted edge','time and date',{light:true,facets:true,date:3,crystal:'Acrylic · vintage example'}),
 model(omega,'Speedmaster Reduced','3510.50',[steel],1,'#333840',
 'Compare the two Speedmasters. The Reduced is smaller and winds itself. Rotate the cutaway to see the winding rotor.',
 'Black tachymeter','Black · three counters','chronograph',{chrono:3,crystal:'Hesalite'}),
 model(tudor,'Black Bay Chrono','79360N',[steel,leather],1,white,
 'Only two counters sit across the white dial, leaving room for the date at six.',
 'Black tachymeter','White · black counters','chronograph',{chrono:2,light:true,date:6}),
 model(tudor,'Black Bay GMT','79830RB',[steel,leather],0,'#262427',
 'The burgundy and navy halves divide the day. Compare the snowflake hour hand with the Rolex GMT.',
 'Burgundy and navy · 24 hours','Black · date at three','dual time',{dual:true,date:3,ring:'#1e344e',half:'#742635'}),
 model(tudor,'Pelagos 39','25407N',['Titanium bracelet',rubber],2,black,
 'Square hour markers echo the snowflake hand. Switch to rubber to see the contrast with the grey titanium case.',
 'Black · 60 minutes','Black · square markers','dive watch',{material:'Titanium',metal:'#a8aeb2',square:true,ring:black},'https://media.tudorwatch.com/image/upload/fl_attachment/v1/tudorwatch/pressroom/products/pelagos-39/pdf/tudor-pelagos39-en.pdf'),
 model(tudor,'Black Bay Bronze','79250BA',[leather,'Slate fabric'],2,grey,
 'The bronze case frames a slate dial. Look for numbers at three, six and nine in place of the usual bars.',
 'Slate · 60 minutes','Grey · Arabic quarters','dive watch',{material:'Bronze',metal:'#d2a16a',ring:'#373c40',numerals:'369',warm:true}),
 model(tudor,'Royal','28500',[integrated],5,navy,
 'Follow the repeating notches around the bezel and compare the Roman numerals with the Pelagos markers.',
 'Notched','Blue · Roman numerals','time and date',{notched:true,numerals:'roman',date:3}),
 model(ap,'Royal Oak Chronograph','26331ST.OO.1220ST.01',[integrated],3,navy,
 'Three silver counters interrupt the blue grid. Look between four and five for the small date window.',
 'Octagon · eight screws','Blue · silver counters','chronograph',{chrono:3,silver:true,date:4.5},oak+'/26331ST.OO.1220ST.01'),
 model(ap,'Royal Oak Jumbo','15202ST.OO.1240ST.01',[integrated],3,'#234466',
 'There’s no sweeping seconds hand. The two hands leave more of the fine blue grid exposed.',
 'Octagon · eight screws','Blue · fine grid','time and date',{two:true,date:3},oak+'/15202ST.OO.1240ST.01'),
 model(ap,'Royal Oak Offshore Chronograph','26420SO.OO.A600CA.01',['Taupe rubber',rubber],3,'#ad866b',
 'The dark bezel echoes the three counters. Try the lighter strap to bring out the smoked brown dial.',
 'Black ceramic · eight screws','Smoked brown · black counters','flyback chronograph',{chrono:3,darkRim:true,date:4.5},oak+'-offshore/26420SO.OO.A600CA.01'),
 model(ap,'Royal Oak Offshore Diver','15720ST.OO.A027CA.01',['Blue rubber',rubber],3,navy,
 'A second crown at ten controls the inner dive scale. The eight screws on the outside stay in place.',
 'Octagon · internal dive scale','Blue · date at three','dive watch',{inner:true,date:3},oak+'-offshore/15720ST.OO.A027CA.01'),
 model(ap,'Royal Oak Perpetual Calendar','26574ST.OO.1220ST.02',[integrated],3,'#284789',
 'Four displays share the grid. The moon sits at six and a separate hand tracks the week.',
 'Octagon · eight screws','Blue · four displays','perpetual calendar',{calendar:'four'},oak+'/26574ST.OO.1220ST.02'),
 model(pp,'Aquanaut','5167A-001',[rubber,'Steel bracelet · archive'],4,'#343a40',
 'Compare the grid on this dial with the horizontal ridges on the Nautilus. Both sit inside a rounded frame.',
 'Rounded octagon','Black · embossed grid','time and date',{grid:true,numerals:'arabic',date:3},patek+'aquanaut/5167a-001'),
 model(pp,'Calatrava Pilot Travel Time','5524G-001',[leather],5,navy,
 'The extra hour hand tracks home time. Two buttons on the left adjust local time in one-hour steps.',
 'Smooth','Blue · Arabic numerals','travel time',{material:'White gold',pilot:true,dual:true,numerals:'arabic'},patek+'complications/5524g-001'),
 model(pp,'Annual Calendar','5205G-013',['Leather · black'],5,'#234f80',
 'Three windows curve across the top of the dial. The annual calendar needs a correction at the end of February.',
 'Polished','Blue · three windows and moon','annual calendar',{material:'White gold',calendar:'annual'},patek+'complications/5205g-013'),
 model(pp,'Chronograph','5172G-001',['Leather · blue'],5,navy,
 'The two counters sit slightly below the centre. Turn it over to see how manual winding leaves the gears in view.',
 'Polished','Blue · twin counters','chronograph',{material:'White gold',manual:true,chrono:2,numerals:'arabic'},patek+'complications/5172g-001'),
 model(pp,'Perpetual Calendar','5320G-001',[leather],5,'#f7e8c8',
 'Read the day and month together at twelve. The display at six combines the date and moon phase.',
 'Polished','Cream · twin windows and moon','perpetual calendar',{material:'White gold',calendar:'twin',light:true,numerals:'arabic'},'https://static.patek.com/pdf/pressreleases/en/2017_PatekPhilippe_Perpetual_Calendar_Ref_5320G.pdf')
 ].concat(window.collectorEditions(model));
})();
