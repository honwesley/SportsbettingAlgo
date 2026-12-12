// The lab's Game by period card (js/core/periods.js): period labels, points per period, the spread and total
// checked after each period, who scored. Run: node test/periods.test.js
const assert=require('assert');const {QP}=require('../js/core/periods.js');
const comp=(ha,id,ab,ls)=>({homeAway:ha,score:String(ls.reduce((a,b)=>a+b,0)),linescores:ls.map(v=>({displayValue:String(v)})),team:{id,abbreviation:ab}});
const J=(a,h,pc,ex={})=>({header:{competitions:[{status:{type:{state:'post',completed:true}},competitors:[comp('home','2','HOM',h),comp('away','1','AWY',a)]}]},pickcenter:pc,...ex});
// basketball: the home team is a 2.5-point underdog (ESPN's spread is the home team's) and wins by 10
let q=QP.parse(J([21,19,19,25],[28,25,18,23],[{spread:2.5,overUnder:213.5}],{plays:[{scoringPlay:true,scoreValue:3,team:{id:'2'},period:{number:1},participants:[{athlete:{id:'9'}}]},{scoringPlay:true,scoreValue:1,team:{id:'2'},period:{number:4},participants:[{athlete:{id:'9'}}]},{scoringPlay:true,scoreValue:2,team:{id:'1'},period:{number:2},participants:[{athlete:{id:'7'}}]}]}),'nba');
assert.deepStrictEqual(q.per,['Q1','Q2','Q3','Q4']);
let t=QP.track(q),L=t[3];assert.strictEqual(L.fav,'a');assert.strictEqual(L.lead,-10);assert.strictEqual(L.cover,-12.5);assert.strictEqual(L.sum,178);assert.strictEqual(L.ou,'under');
assert.strictEqual(t[0].lead,-7);assert.deepStrictEqual(q.players.h[0].per,[3,0,0,1]);assert.strictEqual(q.players.a[0].tot,2);
// football: the home team is a 6.5-point favorite; overtime is OT
q=QP.parse(J([10,0,0,0,3],[14,16,0,6,0],[{spread:-6.5,overUnder:50.5}],{scoringPlays:[{team:{id:'1'},period:{number:1},clock:{displayValue:'13:32'},text:'TD',awayScore:7,homeScore:0}]}),'nfl');
assert.strictEqual(q.per[4],'OT');L=QP.track(q)[4];assert.strictEqual(L.fav,'h');assert.strictEqual(L.cover,26-3-6.5);assert.strictEqual(L.ou,'under');assert.strictEqual(q.plays[0].side,'a');
// labels: college halves, hockey periods and shootout, innings
assert.deepStrictEqual([0,1,2].map(i=>QP.label('cbb',i,3)),['H1','H2','OT']);
assert.deepStrictEqual([0,1,2,3,4].map(i=>QP.label('nhl',i,5)),['P1','P2','P3','OT','SO']);
assert.strictEqual(QP.label('mlb',9,10),'10');
// no line: nothing to check
assert.deepStrictEqual(QP.check({line:null},3,4),{});
console.log('periods: all checks passed');
