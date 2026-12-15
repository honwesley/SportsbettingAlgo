// Team page roster: ESPN depth chart and team leaders parsing, and ordering a roster by importance (js/core/athlete.js).
// Run: node test/roster.test.js
const assert=require('assert');
const ATH=require('../js/core/athlete.js');
const A=(id,name,inj)=>({id,displayName:name,injuries:inj?[{status:'Out',type:{abbreviation:inj}}]:[]});
const S=(abbr,parent,...a)=>({position:{abbreviation:abbr,displayName:abbr,parent:{abbreviation:parent}},athletes:a});
const dc=ATH.parseDepth({depthchart:[
 {name:'Base 4-3 D',positions:{lde:S('LDE','DE',A('20','Nick Bosa')),mlb:S('MLB','LB',A('21','Fred Warner'),A('22','Backup LB'))}},
 {name:'Special Teams',positions:{pk:S('PK','ST',A('30','Kicker')),kr:S('KR','ST',A('12','WR Two'),A('11','RB One'))}},
 {name:'3WR 1TE',positions:{wr1:S('WR','OFF',A('10','WR One'),A('12','WR Two')),qb:S('QB','OFF',A('1','Brock Purdy'),A('2','Mac Jones','Q')),rb:S('RB','OFF',A('11','RB One'))}}]});
assert.strictEqual(dc.length,3);assert.strictEqual(dc[1].special,true);assert.strictEqual(dc[2].slots[1].players[1].inj,'Q');
const P=(id,name,pos,group,inj)=>({id,name,pos,group,inj:inj||''});
const roster=[P('3','QB Three','QB','Offense'),P('2','Mac Jones','QB','Offense'),P('12','WR Two','WR','Offense'),P('30','Kicker','PK','Special teams'),
 P('22','Backup LB','LB','Defense'),P('1','Brock Purdy','QB','Offense'),P('10','WR One','WR','Offense'),P('11','RB One','RB','Offense'),
 P('20','Nick Bosa','DE','Defense'),P('21','Fred Warner','LB','Defense'),P('40','Hurt Guy','WR','Injured reserve / out','IR'),P('41','Squad Guy','CB','Practice squad')];
const lead=ATH.parseLeaders({categories:[{name:'passingYards',leaders:[{value:3000,athlete:{$ref:'http://x/athletes/1?lang=en'}},{value:300,athlete:{$ref:'http://x/athletes/3'}}]},{name:'foulsPerGame',leaders:[{value:3,athlete:{$ref:'http://x/athletes/22'}}]}]});
assert.deepStrictEqual(lead,{1:2,3:0.2},'weighted share of the team best; unweighted categories ignored');
const R=ATH.rank('nfl',roster,dc,lead),ids=R.map(p=>p.id);
assert.deepStrictEqual(ids.slice(0,3),['1','11','10'],'starters by position: QB, RB, WR');
assert.ok(ids.indexOf('1')<ids.indexOf('2')&&ids.indexOf('2')<ids.indexOf('3'),'Purdy above QB2 above QB3');
assert.strictEqual(R.find(p=>p.id==='12').tier,1,'a kick returner who is WR2 stays second string');
assert.strictEqual(R.find(p=>p.id==='30').tier,0,'the kicker starts');
assert.deepStrictEqual(ids.slice(-2),['41','40'],'practice squad, then out for the season, last');
assert.strictEqual(R.find(p=>p.id==='1').depthTxt,'Starter · QB');assert.strictEqual(R.find(p=>p.id==='2').depthTxt,'2nd · QB');
assert.deepStrictEqual(['1','20','30'].map(id=>R.find(p=>p.id===id).unit),['off','def','st']);
// college: no depth chart, so season numbers first, then position
const C=ATH.rank('cfb',[P('5','Backup','QB','Offense'),P('6','Lineman','OT','Offense'),P('7','Star','QB','Offense')],[],{7:2,5:.1});
assert.deepStrictEqual(C.map(p=>p.id),['7','5','6']);
const pd=ATH.pseudoDepth('cfb',C);assert.strictEqual(pd[0].name,'Offense');assert.deepStrictEqual(pd[0].slots.map(s=>s.abbr),['QB','OT']);assert.deepStrictEqual(pd[0].slots[0].players.map(p=>p.id),['7','5']);
// basketball and hockey units
assert.deepStrictEqual(['PG','SF','C','G'].map(pos=>ATH.unitOf('nba',{pos})),['g','f','c','g']);
assert.deepStrictEqual(['C','D','G'].map(pos=>ATH.unitOf('nhl',{pos})),['f','d','g']);
assert.deepStrictEqual(['SP','RP','SS'].map(pos=>ATH.unitOf('mlb',{pos})),['p','p','h']);
console.log('roster tests passed');
// the core API's shape: ids only, ranked; names and injuries from the roster; players not on the roster dropped
const core=ATH.parseDepth({items:[{name:'Depth Chart',positions:{pg:{position:{abbreviation:'PG'},athletes:[{athlete:{$ref:'http://x/seasons/2027/athletes/9?lang=en'},rank:2},{athlete:{$ref:'http://x/athletes/8'},rank:1},{athlete:{$ref:'http://x/athletes/77'},rank:3}]}}}]},[{id:'8',name:'Steph',inj:''},{id:'9',name:'Backup',inj:'Out'}]);
assert.deepStrictEqual(core[0].slots[0].players,[{id:'8',name:'Steph',inj:''},{id:'9',name:'Backup',inj:'Out'}]);
console.log('core depth chart test passed');
// baseball: the rotation in order
const M=ATH.rank('mlb',[P('b','B','SP'),P('a','A','SP'),P('c','C','SS')],ATH.parseDepth({items:[{name:'Depth Chart',positions:{p:{position:{abbreviation:'P'},athletes:[{id:'a',rank:2},{id:'b',rank:1}]},ss:{position:{abbreviation:'SS'},athletes:[{id:'c',rank:1}]}}}]},[P('a','A','SP'),P('b','B','SP'),P('c','C','SS')]));
assert.deepStrictEqual(M.map(p=>p.id+':'+p.depthTxt),['b:Rotation 1','a:Rotation 2','c:Starter · SS']);
console.log('rotation test passed');
// headshots: CBB roster rows often have no ESPN href — derive, then combiner, then .jpg; initials behind
assert.deepStrictEqual(ATH.headshots('cbb',{id:'123',name:'A B'}),[
 'https://a.espncdn.com/i/headshots/mens-college-basketball/players/full/123.png',
 'https://a.espncdn.com/combiner/i?img=/i/headshots/mens-college-basketball/players/full/123.png&w=200&h=145',
 'https://a.espncdn.com/i/headshots/mens-college-basketball/players/full/123.jpg']);
assert.strictEqual(ATH.headshots('cbb',{id:'123',head:'https://x/y.png'})[0],'https://x/y.png','ESPN href first');
assert.deepStrictEqual(ATH.headshots('cbb',{name:'No Id'}),[],'no id, no urls');
assert.strictEqual(ATH.initials('Jalen Brunson Jr.'),'JB');
const av=ATH.avatarHTML('cbb',{id:'123',name:'A B'});assert.ok(av.includes('>AB<')&&av.includes('onerror="ATH.imgFallback(this)"'),'initials + fallback chain');
const img={dataset:{next:'u2|u3'},src:'u1',closest:()=>({classList:{add(){}}})};ATH.imgFallback(img);assert.strictEqual(img.src,'u2');assert.strictEqual(img.dataset.next,'u3');
console.log('headshot fallback tests passed');
