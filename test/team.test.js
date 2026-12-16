// Team page data: a team's ESPN schedule from its side (loader.js parseSchedule) and the all-league team search
// (js/shared/standings.js). Run: node test/team.test.js
const assert=require('assert');
global.GL=require('../js/core/loader.js').GL;
const T=(id,loc,name,ab)=>({id,location:loc,name,abbreviation:ab,displayName:`${loc} ${name}`,logos:[{href:`https://x/${ab}.png`}]});
const E=(id,date,me,op,o={})=>({id,date,seasonType:{type:o.post?3:2},timeValid:o.tbd?false:true,competitions:[{neutralSite:!!o.neutral,notes:o.note?[{type:'event',headline:o.note}]:[],venue:{fullName:'Arena'},
 status:{type:{state:o.state||'post',completed:(o.state||'post')==='post',name:o.canc?'STATUS_POSTPONED':'STATUS_FINAL',detail:o.det||'Final',shortDetail:o.det||'Final'}},
 competitors:[{homeAway:o.home?'home':'away',team:me,score:o.us!=null?{value:o.us,displayValue:String(o.us)}:undefined,winner:o.us>o.them,curatedRank:{current:99}},
  {homeAway:o.home?'away':'home',team:op,score:o.them!=null?{value:o.them}:undefined,winner:o.them>o.us,curatedRank:{current:o.rk||99}}]}]});
const CAR=T('7','Carolina','Hurricanes','CAR'),NYR=T('13','New York','Rangers','NYR'),TBD=T('-2','TBD','TBD','TBD');
const reg={team:{id:'7',location:'Carolina',name:'Hurricanes',abbreviation:'CAR',displayName:'Carolina Hurricanes',color:'cc0000',recordSummary:'2-1-1',standingSummary:'1st in Metropolitan Division'},season:{displayName:'2026-27'},events:[
 E('3','2026-11-05T00:00Z',CAR,NYR,{home:true,us:2,them:3,det:'Final/OT'}),
 E('1','2026-11-01T00:00Z',CAR,NYR,{home:true,us:4,them:1}),
 E('2','2026-11-03T00:00Z',CAR,NYR,{us:2,them:5,rk:7}),
 E('4','2026-11-07T00:00Z',CAR,NYR,{neutral:true,us:3,them:2,note:'NHL Global Series',det:'Final/SO'}),
 E('5','2026-11-09T00:00Z',CAR,NYR,{canc:true,det:'Postponed',state:'post'}),
 E('6','2026-12-20T00:00Z',CAR,NYR,{state:'pre',det:'12/19 - 7:00 PM EST',tbd:true})]};
const post={events:[E('9','2027-04-20T00:00Z',CAR,TBD,{state:'pre',post:true,note:'First Round'}),E('6','2026-12-20T00:00Z',CAR,NYR,{state:'pre'})]};
const d=GL.parseSchedule(reg,post,'nhl','7');
assert.deepStrictEqual(d.games.map(g=>g.id),['1','2','3','4','5','6','9'],'oldest first, postseason merged, no duplicates');
assert.deepStrictEqual(d.games.map(g=>g.res),['W','L','L','W',null,null,null]);
assert.strictEqual(d.games[2].ot,true);assert.strictEqual(d.games[3].ot,true);assert.strictEqual(d.games[0].ot,false);
assert.deepStrictEqual([d.games[0].home,d.games[1].home,d.games[3].neutral],[true,false,true]);
assert.deepStrictEqual([d.games[0].us,d.games[0].them,d.games[1].opp.rank,d.games[0].opp.rank],[4,1,7,null]);
assert.strictEqual(d.games[4].canc,true);assert.strictEqual(d.games[4].done,false);
assert.strictEqual(d.games[5].tbd,true);assert.strictEqual(d.games[3].note,'NHL Global Series');
assert.strictEqual(d.games[6].post,true);assert.strictEqual(d.games[6].opp.id,'','an undecided opponent has no team page');
assert.deepStrictEqual([d.team.disp,d.team.rec,d.team.c,d.team.season,d.games[0].opp.abbr,d.games[0].opp.logo],['Carolina Hurricanes','2-1-1','cc0000','2026-27','NYR','https://x/NYR.png']);
assert.strictEqual(GL.teamUrl('nba','2'),'team.html?sp=nba&id=2');
// the search: abbreviation first, then names starting with it, then anywhere; across leagues
global.SDW=null;const {SDW}=require('../js/shared/standings.js');
const all=[{sp:'nba',disp:'Boston Celtics',loc:'Boston',name:'Celtics',abbr:'BOS'},{sp:'cbb',disp:'Boston College Eagles',loc:'Boston College',name:'Eagles',abbr:'BC'},
 {sp:'nfl',disp:'Denver Broncos',loc:'Denver',name:'Broncos',abbr:'DEN'},{sp:'nba',disp:'Golden State Warriors',loc:'Golden State',name:'Warriors',abbr:'GS'},{sp:'cbb',disp:'Boston University Terriers',loc:'Boston University',name:'Terriers',abbr:'BU'}]
 .map(t=>Object.assign(t,{k:[t.disp,t.loc,t.name,t.abbr].map(s=>s.toLowerCase())}));
assert.deepStrictEqual(SDW.find(all,'bos').map(t=>t.abbr),['BOS','BC','BU']);
assert.deepStrictEqual(SDW.find(all,'den').map(t=>t.abbr),['DEN','GS']);
assert.deepStrictEqual(SDW.find(all,'gs').map(t=>t.abbr),['GS']);
assert.deepStrictEqual(SDW.find(all,'').length,0);
process.stdout.write('Team tests passed\n');

// NBA whole league: both conferences in one table, by win %, then wins, then fewer losses; GB from the leader
{const assert=require('assert');const R=(disp,rec)=>({disp,rec});
 const W=SDW.wholeLeague([{name:'Eastern',rows:[R('Celtics','20-5'),R('Knicks','18-7'),R('Wizards','5-20')]},{name:'Western',rows:[R('Thunder','21-4'),R('Lakers','18-6'),R('Jazz','5-21')]}]);
 assert.deepStrictEqual(W.map(x=>x.r.disp),['Thunder','Celtics','Lakers','Knicks','Wizards','Jazz']);
 assert.deepStrictEqual(W.map(x=>x.gb),[0,1,2.5,3,16,16.5]);
 assert.strictEqual(W[1].c.name,'Eastern');assert.strictEqual(W[3].i,1);// keeps its conference and place there
 assert.deepStrictEqual(SDW.wholeLeague([{name:'E',rows:[R('A','10-10'),R('B','9-9'),R('C','0-0')]}]).map(x=>x.r.disp),['A','B','C']);// same win %: more wins first
 console.log('Whole league tests passed')}
