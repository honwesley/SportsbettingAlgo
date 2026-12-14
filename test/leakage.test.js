// Leakage tests for the game tables and the first pregame features (model/build/*.js). A feature for a game may
// only use games that finished BEFORE its kickoff. Run: node test/leakage.test.js
const assert=require('assert'),C=require('../model/build/common.js'),F=require('../model/build/features.js'),N=require('../model/build/nfl.js'),B=require('../model/build/cfb.js');
// a small league: 4 teams, games on three dates, two at the same kickoff
const g=(id,t,h,a,hs,as,sp)=>C.finish({game_id:id,sport:'x',season:2025,week:1,season_type:'regular',kickoff_utc:t,home_team:h,away_team:a,completed:hs!=null,home_score:hs,away_score:as,spread_home:sp??null,total_line:40});
const rows=[g('1','2025-09-01T17:00Z','A','B',30,10,-3),g('2','2025-09-01T17:00Z','C','D',14,21),g('3','2025-09-08T17:00Z','A','C',20,20),g('4','2025-09-15T17:00Z','B','D',null,null)];
// the contract: every column is pregame or result, and pregame() drops every result column
assert.strictEqual(C.COLS.length,new Set(C.NAMES).size);for(const k of C.RESULT)assert.ok(!(k in C.pregame(rows[0])),k);
for(const k of['home_score','away_score','completed','margin_home','home_cover','went_over'])assert.ok(C.RESULT.includes(k),k);
// derived results
assert.deepStrictEqual([rows[0].margin_home,rows[0].home_cover,rows[0].went_over,rows[1].went_over,rows[2].home_cover],[20,1,'push',0,null]);
assert.strictEqual(C.finish({home_score:20,away_score:17,completed:true,spread_home:-3,total_line:37}).home_cover,'push');
// features: nothing for week 1 (not even from the other game at the same kickoff), then only earlier games
let f=F.priorForm(rows);assert.deepStrictEqual([f.get('1').home_g,f.get('2').home_g,f.get('2').away_g],[0,0,0]);
assert.strictEqual(f.get('3').home_margin,20);assert.strictEqual(f.get('3').away_margin,-7);assert.strictEqual(f.get('4').home_margin,-20);
// the leakage test: change every result from a time on, and nothing before it may move
function scramble(rs,t){return rs.map(r=>r.kickoff_utc<t?r:C.finish(Object.assign({},r,{completed:true,home_score:99,away_score:0})))}
for(const t of rows.map(r=>r.kickoff_utc)){const a=F.priorForm(rows),b=F.priorForm(scramble(rows,t));
 for(const r of rows)if(r.kickoff_utc<=t)assert.deepStrictEqual(b.get(r.game_id),a.get(r.game_id),`game ${r.game_id} saw a result from ${t}`)}
// asOf hides later results
const v=F.asOf(rows,'2025-09-08T17:00Z');assert.ok(v[0].completed);assert.ok(!v[2].completed&&v[2].home_score===undefined);
// validation catches bad rows
assert.ok(C.validate([rows[0],rows[0]]).length);assert.ok(C.validate([Object.assign({},rows[0],{ml_home:5})])[0].why[0].includes('American'));
assert.strictEqual(C.validate(rows).length,0);
// NFL: nflverse's spread_line sign flips to a sportsbook home line; Eastern time to UTC across daylight saving
const nf=N.rowOf({game_id:'2024_01_BAL_KC',season:'2024',week:'1',game_type:'REG',gameday:'2024-09-05',gametime:'20:20',home_team:'KC',away_team:'BAL',location:'Home',spread_line:'3',total_line:'46',home_moneyline:'-148',away_moneyline:'124',home_score:'27',away_score:'20'});
assert.deepStrictEqual([nf.spread_home,nf.kickoff_utc,nf.home_cover,nf.season_type],[-3,'2024-09-06T00:20Z',1,'regular']);
assert.strictEqual(N.etToUtc('2024-12-25','13:00'),'2024-12-25T18:00Z');
assert.strictEqual(N.rowOf({game_id:'x',season:'2026',week:'18',game_type:'REG',gameday:'2027-01-03',gametime:'',home_team:'A',away_team:'B',home_score:'',away_score:'',spread_line:''}).completed,false);
assert.strictEqual(N.rowOf({game_id:'y',season:'2025',week:'22',game_type:'SB',gameday:'2026-02-08',gametime:'18:30',home_team:'A',away_team:'B',location:'Neutral',home_score:'1',away_score:'0',spread_line:''}).neutral,true);
// college: median across books, so one stale book can't move the line; moneyline by book order
const l=B.lineOf([{provider:'ESPN Bet',spread:-1.5,overUnder:58.5,homeMoneyline:-115,awayMoneyline:-105},{provider:'DraftKings',spread:3,overUnder:62.5,homeMoneyline:136,awayMoneyline:-162},{provider:'Bovada',spread:3,overUnder:62.5}]);
assert.deepStrictEqual([l.spread_home,l.total_line,l.ml_home,l.line_books,l.line_spread_range],[3,62.5,136,3,4.5]);
assert.deepStrictEqual(B.lineOf([]),{});
// a swapped moneyline (favorite on the wrong side of the spread) is dropped; the next book's is used, or none
const sw=B.lineOf([{provider:'consensus',spread:12,overUnder:44,homeMoneyline:-520,awayMoneyline:375},{provider:'Bovada',spread:12,homeMoneyline:400,awayMoneyline:-550}]);
assert.deepStrictEqual([sw.spread_home,sw.ml_home,sw.ml_away],[12,400,-550]);
assert.strictEqual(B.lineOf([{provider:'consensus',spread:12,homeMoneyline:-520,awayMoneyline:375}]).ml_home,null);
assert.strictEqual(B.lineOf([{provider:'consensus',spread:-0.5,homeMoneyline:105,awayMoneyline:-125}]).ml_home,105,'a pick-em can go either way');
const cg=B.rowOf({id:1,season:2025,week:1,seasonType:'regular',startDate:'2025-08-23T16:00:00.000Z',completed:true,neutralSite:true,homeTeam:'K',awayTeam:'I',homeId:1,awayId:2,homeClassification:'fbs',awayClassification:'fbs',homePoints:21,awayPoints:24,homePostgameWinProbability:0.05,homePostgameElo:1666},null);
assert.deepStrictEqual([cg.kickoff_utc,cg.margin_home,cg.neutral,cg.spread_home],['2025-08-23T16:00Z',-3,true,null]);
assert.ok(!('homePostgameElo' in cg)&&!('homePostgameWinProbability' in cg),'postgame fields never enter the table');
// CSV round trip
const fs=require('fs'),os=require('os'),path=require('path'),tmp=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'sa-lk-')),'g.csv');
fs.writeFileSync(tmp,C.toCsv([Object.assign({},rows[0],{home_team:'Texas A&M, "Aggies"'})]));const back=C.readGames(tmp)[0];
assert.deepStrictEqual([back.home_team,back.margin_home,back.completed,back.spread_home],['Texas A&M, "Aggies"',20,true,-3]);
console.log('leakage: all checks passed');
