// Paper picks (js/core/paper.js): recording once per line, ¼ Kelly from a $100 day, settling. Run: node test/paper.test.js
const assert=require('assert');
const store={};global.localStorage={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
Object.assign(global,require('../js/core/model.js'));
global.GL=require('../js/core/loader.js').GL;global.BT=require('../js/core/bets.js').BT;global.ptKey=t=>new Date(new Date(t).getTime()-8*36e5).toISOString().slice(0,10);
const {SCAN}=require('../js/core/scan.js');const {PB}=require('../js/core/paper.js');
const s=SCAN.settings(null),N={h:'Hornets',a:'Knicks'},g={id:'n9',t:'2026-12-11T00:00:00Z'};
const r={state:'in',period:3,clock:'5:40',hs:66,as:70};
const run=live=>SCAN.run('nba',r,{spH:'+4.5',tot:'214.5',mlH:'+165',mlA:'-197'},live,s,N);
const o=run({mlH:'+120',mlA:'-140',spH:'+2.5',spHo:'-110',spAo:'-110',tot:'205.5',ov:'-110',un:'-110'});
assert.ok(o.picks.length>0,'the test game should have suggested lines');
const now=Date.parse('2026-12-11T01:00:00Z');
let n=PB.record('nba',g,o,r,N,'book',undefined,now);assert.strictEqual(n,o.picks.length);
let L=PB.load();assert.strictEqual(L.length,n);
// stakes: ¼ Kelly of $100, never more than the cash left
let cash=100;for(const b of L.slice().reverse()){const want=Math.round(Math.min(cash,100*o.picks.find(x=>x.label===b.label).kelly*.25)*100)/100;assert.ok(Math.abs(b.stake-want)<.011,`${b.stake} vs ${want}`);cash-=b.stake}
assert.ok(L.every(b=>b.src==='paper'&&b.mdl===true&&b.rule&&b.gid==='n9'&&b.state.startsWith('Knicks 70, Hornets 66')));
// the same line again (even at a new price) isn't recorded twice
assert.strictEqual(PB.record('nba',g,run({mlH:'+125',mlA:'-145',spH:'+2.5',spHo:'-110',spAo:'-110',tot:'205.5',ov:'-110',un:'-110'}),r,N,'book',undefined,now+60e3),
 run({mlH:'+125',mlA:'-145',spH:'+2.5',spHo:'-110',spAo:'-110',tot:'205.5',ov:'-110',un:'-110'}).picks.filter(x=>!L.some(b=>b.label===x.label)).length);
// the day: $100 bankroll, open stakes riding
let D=PB.day('2026-12-10');assert.strictEqual(D.bank,100);assert.ok(Math.abs(D.risk-PB.load().reduce((t,b)=>t+b.stake,0))<1e-9);
// settle: final 110-104 Knicks
assert.strictEqual(PB.settleGame('nba','n9',110,104),PB.load().length);
L=PB.load();assert.ok(L.every(b=>b.res&&b.fin&&b.auto));
for(const b of L)assert.strictEqual(b.res,BT.outcome(b.rule,110,104));
D=PB.day('2026-12-10');assert.ok(Math.abs(D.bank-(100+L.reduce((t,b)=>t+b.pnl,0)))<1e-9);assert.strictEqual(D.risk,0);
// a new day starts over at $100
assert.strictEqual(PB.day('2026-12-11').bank,100);
// the file: same format as the bet file, marked as paper, and it reads back
const f=PB.toFile(L);assert.strictEqual(f.format,BT.FORMAT);assert.strictEqual(f.kind,'paper');assert.strictEqual(f.paper.bankroll_per_day,100);
const back=BT.fromFile(JSON.stringify(f));assert.strictEqual(back.bets.length,L.length);
// the stale-feed rules applied after the fact: last minute, over 25 pts of edge, flip-flops; stakes replayed
{const pk=(id,at,label,rule,edge,state,stake,res,setAt)=>({id,at,mod:at,setAt,sp:'nba',gid:'77',gt:'2026-12-11T03:00:00Z',away:'Jazz',home:'Lakers',label,rule,listed:.5,cost:.52,mp:.6,edge,stake,state,res,pnl:+BT.pnl(res,stake,.52).toFixed(2),src:'paper'});
 const L=[pk('a','2026-12-11T03:30:00Z','Lakers −4.5',{m:'sp',p:'h',L:-4.5},.08,'Jazz 50, Lakers 55 · 3rd qtr 6:00',10,'loss','2026-12-11T05:30:00Z'),
  pk('b','2026-12-11T03:32:00Z','Jazz +4.5',{m:'sp',p:'a',L:4.5},.07,'Jazz 52, Lakers 55 · 3rd qtr 5:00',10,'win','2026-12-11T05:30:00Z'),        // flip within 5 min
  pk('c','2026-12-11T03:40:00Z','Over 220.5',{m:'tot',p:'o',L:220.5},.31,'Jazz 60, Lakers 61 · 3rd qtr 1:00',10,'win','2026-12-11T05:30:00Z'),   // over 25 pts
  pk('d','2026-12-11T05:20:00Z','Jazz +1.5',{m:'sp',p:'a',L:1.5},.4,'Jazz 110, Lakers 111 · 4th qtr 0:20',10,'win','2026-12-11T05:30:00Z'),     // last minute (and big edge)
  pk('e','2026-12-11T03:50:00Z','Lakers moneyline',{m:'ml',p:'h'},.05,'Jazz 62, Lakers 61 · 3rd qtr 0:30',8,'win','2026-12-11T05:30:00Z')];
 const out=PB.guardFix(L,'2026-12-12T00:00:00Z'),why=Object.fromEntries(out.list.map(b=>[b.id,b.drop||'']));
 assert.deepStrictEqual(why,{a:'',b:'the other side of a line taken in the last 5 min',c:'over 25 pts of edge',d:'last minute of the game',e:''});
 assert.ok(out.dropped.every(b=>b.res==='void'&&b.pnl===0&&b.rev===1));
 assert.strictEqual(PB.shown(out.list).length,2);assert.strictEqual(PB.day('2026-12-10',out.list).n,2);
 // removed stays removed: an old copy with them as wins, merged either way round
 for(const M of[PB.mergePaper(L,out.list),PB.mergePaper(out.list,L)])assert.deepStrictEqual(PB.shown(M).map(b=>b.id).sort(),['a','e']);
 // and through the file format
 const back=BT.fromFile(JSON.stringify(PB.toFile(out.list))).bets;assert.strictEqual(back.filter(b=>b.drop).length,3);assert.ok(back.find(b=>b.id==='b').rev===1)}
console.log('Paper pick tests passed');
