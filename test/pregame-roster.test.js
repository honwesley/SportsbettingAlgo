// Pregame player bets in the lab: ESPN team rosters as player choices before the box score exists (PS.rosterPlayers),
// and a bet made from the roster settling from the box score by the same ESPN athlete id. Run: node test/pregame-roster.test.js
const assert=require('assert');const {PS}=require('../js/core/players.js');const ATH=require('../js/core/athlete.js');
const P=(id,name,pos,group,inj)=>({id,name,pos,group,inj:inj||'',jersey:'1'});
// football: only skill positions, no practice squad or season-ending injuries, starters first
const nfl=ATH.rank('nfl',[P('1','Josh Allen','QB','Offense'),P('2','Backup QB','QB','Offense'),P('3','Left Tackle','OT','Offense'),P('4','Edge Guy','DE','Defense'),
 P('5','Kicker','PK','Special teams'),P('6','James Cook','RB','Offense','Questionable'),P('7','Squad WR','WR','Practice squad'),P('8','Hurt TE','TE','Injured reserve / out','IR')],
 [{name:'Offense',slots:[{abbr:'QB',key:'qb',players:[{id:'1'},{id:'2'}]},{abbr:'RB',key:'rb',players:[{id:'6'}]}]}],{});
const F=PS.rosterPlayers('nfl',nfl,'a');
assert.deepStrictEqual(F.map(p=>p.id),['1','6','2'],'QB1, RB1, then QB2; no linemen, defense, kicker, practice squad or IR');
assert.ok(F.every(p=>p.side==='a'&&p.roster&&!p.dnp));assert.strictEqual(F[0].starter,true);assert.strictEqual(F[1].inj,'Questionable');
// basketball keeps every position, flags players listed Out
const B=PS.rosterPlayers('nba',ATH.rank('nba',[P('20','Jalen Brunson','PG',''),P('21','Big Man','C','','Out')],[],{}),'h');
assert.strictEqual(B.length,2);assert.strictEqual(B.find(p=>p.id==='21').out,true);assert.ok(B.every(p=>p.side==='h'));
assert.deepStrictEqual(PS.rosterPlayers('nba',null,'a'),[]);
// a pregame bet picked from the roster (pid + name) settles from the final box score
const J={header:{competitions:[{status:{type:{completed:true}},competitors:[{id:'9',homeAway:'home'}]}]},boxscore:{players:[{team:{id:'9'},statistics:[{name:'main',keys:['points','rebounds','assists'],
 athletes:[{athlete:{id:'20',displayName:'Jalen Brunson'},stats:['31','4','7']},{athlete:{id:'21',displayName:'Big Man'},didNotPlay:true,stats:[]}]}]}]}};
const rule=p=>({m:'prop',pid:p.id,pname:p.name,stat:'points',L:25.5,p:'o'});
assert.strictEqual(PS.outcome(rule(B.find(p=>p.id==='20')),J),'win');
assert.strictEqual(PS.outcome(rule(B.find(p=>p.id==='21')),J),'void','listed Out and did not play: void');
console.log('pregame-roster: all passed');
