// Football first touchdown: who scored it, from ESPN's scoring plays, and settling "first touchdown" bets. Run: node test/firsttd.test.js
const assert=require('assert');const {PS}=require('../js/core/players.js');
const box=[{team:{id:'1',abbreviation:'BUF'},statistics:[
  {name:'passing',keys:['completions/passingAttempts','passingYards','passingTouchdowns'],athletes:[{athlete:{id:'10',displayName:'Josh Allen'},stats:['20/30','250','2']}]},
  {name:'rushing',keys:['rushingAttempts','rushingYards','rushingTouchdowns'],athletes:[{athlete:{id:'10',displayName:'Josh Allen'},stats:['6','40','1']},{athlete:{id:'11',displayName:'James Cook'},stats:['15','80','0']}]},
  {name:'receiving',keys:['receptions','receivingYards','receivingTouchdowns'],athletes:[{athlete:{id:'12',displayName:'Dalton Kincaid'},stats:['5','60','1']},{athlete:{id:'13',displayName:'Backup Guy'},didNotPlay:true,stats:[]}]}]},
 {team:{id:'2',abbreviation:'MIA'},statistics:[
  {name:'rushing',keys:['rushingAttempts','rushingYards','rushingTouchdowns'],athletes:[{athlete:{id:'20',displayName:"De'Von Achane"},stats:['12','70','1']}]}]}];
const hdr=done=>({competitions:[{status:{type:{completed:done}},competitors:[{id:'1',homeAway:'away'},{id:'2',homeAway:'home'}]}]});
const fg={type:{text:'Field Goal Good',abbreviation:'FG'},scoringType:{name:'field-goal',abbreviation:'FG'},team:{id:'2'},period:{number:1},clock:{displayValue:'9:12'},text:'Jason Sanders 45 Yd Field Goal'};
const td1={type:{text:'Passing Touchdown',abbreviation:'TD'},scoringType:{name:'touchdown',abbreviation:'TD'},team:{id:'1'},period:{number:1},clock:{displayValue:'3:05'},text:'Dalton Kincaid 12 Yd pass from Josh Allen (Tyler Bass Kick)'};
const td2={type:{text:'Rushing Touchdown',abbreviation:'TD'},scoringType:{name:'touchdown',abbreviation:'TD'},team:{id:'2'},period:{number:2},clock:{displayValue:'1:00'},text:"De'Von Achane 3 Yd Run (Jason Sanders Kick)"};
const J={header:hdr(true),boxscore:{players:box},scoringPlays:[fg,td1,td2]};
// the field goal doesn't count; the receiver (not the passer) scored the first touchdown
let ft=PS.firstTD(J);assert.strictEqual(ft.id,'12');assert.strictEqual(ft.side,'a');assert.strictEqual(ft.period,1);assert.strictEqual(ft.clock,'3:05');
const P=PS.parse(J);assert.strictEqual(P.find(p=>p.id==='12').v.firstTD,1);assert.strictEqual(P.find(p=>p.id==='10').v.firstTD,0);
const R=(pid,pname,p='o')=>({m:'prop',pid,pname,stat:'firstTD',L:0.5,p});
assert.strictEqual(PS.outcome(R('12','Dalton Kincaid'),J),'win');
assert.strictEqual(PS.outcome(R('20',"De'Von Achane"),J),'loss');   // scored, but not first
assert.strictEqual(PS.outcome(R('10','Josh Allen'),J),'loss');      // threw it, didn't score it
assert.strictEqual(PS.outcome(R('10','Josh Allen','u'),J),'win');   // "No" side
assert.strictEqual(PS.outcome(R('13','Backup Guy'),J),'void');      // did not play
assert.strictEqual(PS.label('nfl',R('12','Dalton Kincaid')),'Dalton Kincaid scores the first touchdown');
assert.ok(PS.props('nfl').some(p=>p[0]==='firstTD'));assert.ok(!PS.props('nba').some(p=>p[0]==='firstTD'));
// ESPN's own scorer when it gives one beats the text
ft=PS.firstTD({...J,scoringPlays:[{...td1,text:'Something odd',participants:[{athlete:{id:'12'},type:'scorer'}]}]});assert.strictEqual(ft.id,'12');
// abbreviated names in the text ("J.Cook 5 yd run") match the scoring team's player
ft=PS.firstTD({...J,scoringPlays:[{...td2,team:{id:'1'},text:'J.Cook 5 yd run (Tyler Bass kick)'}]});assert.strictEqual(ft.id,'11');
// live with no touchdown yet: undecided; final with none: everyone loses the Yes side
const L0={header:hdr(false),boxscore:{players:box},scoringPlays:[fg]};
assert.strictEqual(PS.firstTD(L0),null);assert.strictEqual(PS.outcome(R('12','Dalton Kincaid'),L0),null);
const F0={...L0,header:hdr(true)};assert.strictEqual(PS.outcome(R('12','Dalton Kincaid'),F0),'loss');assert.strictEqual(PS.outcome(R('12','Dalton Kincaid','u'),F0),'win');
// once a touchdown is in, the bet is decided even mid-game
assert.strictEqual(PS.outcome(R('12','Dalton Kincaid'),{...L0,scoringPlays:[fg,td1]}),'win');
// basketball box scores get no firstTD
assert.ok(!('firstTD' in PS.parse({header:hdr(true),boxscore:{players:[{team:{id:'1'},statistics:[{keys:['points'],athletes:[{athlete:{id:'9',displayName:'A B'},stats:['10']}]}]}]}})[0].v));
console.log('First touchdown tests passed');

// touchdown count (2026-12-18): rushing + receiving TDs with a line, 1.5 = 2+; a QB's passing TDs don't count
{const j={header:hdr(true),boxscore:{players:box}};const r=(pid,pname,L,p)=>({m:'prop',pid,pname,stat:'tds',L,p});
 assert.strictEqual(PS.outcome(r('10','Josh Allen',1.5,'o'),j),'loss','Allen: 1 rushing TD, his 2 passing TDs not counted');
 assert.strictEqual(PS.outcome(r('10','Josh Allen',0.5,'o'),j),'win');assert.strictEqual(PS.outcome(r('12','Dalton Kincaid',1.5,'u'),j),'win');
 assert.strictEqual(PS.label('nfl',r('11','James Cook',1.5,'o')),'James Cook 2+ touchdowns (rush + rec)');assert.ok(PS.props('nfl').some(p=>p[0]==='tds'));
 console.log('Touchdown count tests passed')}

// interceptions thrown (2026-12-18): from the passing table only
{const b2=JSON.parse(JSON.stringify(box));b2[0].statistics[0].keys.push('interceptions');b2[0].statistics[0].athletes[0].stats.push('2');
 b2[1].statistics.push({name:'interceptions',keys:['interceptions','interceptionYards'],athletes:[{athlete:{id:'21',displayName:'Jalen Ramsey'},stats:['2','30']}]});
 const j={header:hdr(true),boxscore:{players:b2}},r={m:'prop',pid:'10',pname:'Josh Allen',stat:'intThrown',L:1.5,p:'o'};
 assert.strictEqual(PS.outcome(r,j),'win');assert.strictEqual(PS.outcome({...r,L:0.5,p:'u'},j),'loss');assert.strictEqual(PS.outcome({...r,pid:'21',pname:'Jalen Ramsey'},j),null,'a defender has no passing table');
 assert.strictEqual(PS.label('nfl',r),'Josh Allen over 1.5 interceptions thrown');console.log('Interceptions tests passed')}
