// Bet tracker: rules, settling, totals. Run: node test/bets.test.js
const assert=require('assert');const {BT}=require('../js/core/bets.js');
const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<e,`${a} vs ${b}`);
// sportsbook spread: Kings -1.5 (home line s=-1.5)
let r=BT.ruleFromSide('spH',true,-1.5,6.5,false);assert.deepStrictEqual(r,{m:'sp',p:'h',L:-1.5,ex:'push'});
assert.strictEqual(BT.outcome(r,1,3),'win');assert.strictEqual(BT.outcome(r,2,3),'loss');
// away +1.5 side
r=BT.ruleFromSide('spA',false,-1.5,6.5,false);assert.strictEqual(BT.outcome(r,2,3),'win');assert.strictEqual(BT.outcome(r,1,3),'loss');
// whole-number line pushes in sportsbook mode, and in Yes/No the YES loses, the NO wins
assert.strictEqual(BT.outcome(BT.ruleFromSide('spH',true,-3,0,false),20,23),'push');
assert.strictEqual(BT.outcome(BT.ruleFromSide('spH',true,-3,0,true),20,23),'loss');
assert.strictEqual(BT.outcome(BT.ruleFromSide('spA',false,-3,0,true),20,23),'win');
// totals
assert.strictEqual(BT.outcome(BT.ruleFromSide('ov',true,0,6.5,true),3,4),'win');
assert.strictEqual(BT.outcome(BT.ruleFromSide('un',false,0,6.5,true),3,4),'loss');
assert.strictEqual(BT.outcome(BT.ruleFromSide('un',false,0,7,true),3,4),'win');
// moneyline, tie pushes
assert.strictEqual(BT.outcome(BT.ruleFromSide('mlA',false,0,0,true),4,2),'win');
assert.strictEqual(BT.outcome(BT.ruleFromSide('mlH',true,0,0,false),17,17),'push');
// Rate a Line: NO on "Kings -2" = Sharks +2, wins on exactly 2
r=BT.ruleFromRate('sp','h',-2,'no',true);assert.deepStrictEqual(r,{m:'sp',p:'a',L:2,ex:'win'});assert.strictEqual(BT.outcome(r,1,3),'win');
r=BT.ruleFromRate('tot','o',220.5,'yes',true);assert.strictEqual(BT.outcome(r,110,111),'win');
// profit at the price with fee
near(BT.pnl('win',10,.5),10);near(BT.pnl('win',48,.48),52);assert.strictEqual(BT.pnl('loss',10,.4),-10);assert.strictEqual(BT.pnl('push',10,.4),0);
// summary and calibration
const L=[{stake:10,cost:.5,mp:.62,edge:.05,listed:.48,mk:{p:.52}},{stake:10,cost:.5,mp:.64,edge:.04,listed:.48,mk:{p:.45}},{stake:20,cost:.4,mp:.55,edge:.06,listed:.38},{stake:5,cost:.5,mp:.6,listed:.48}];
BT.settle(L[0],'win',{as:1,hs:3});BT.settle(L[1],'loss');BT.settle(L[2],'win');
const S=BT.summary(L);assert.deepStrictEqual([S.w,S.l,S.p,S.open],[2,1,0,1]);near(S.profit,10-10+30);near(S.roi,30/40);near(S.beat,.5);near(S.avgMove,(.04-.03)/2);near(S.risk,5);
const C=BT.calibration(L);assert.deepStrictEqual(C.map(x=>[x.name,x.n,x.actual]),[['50–60%',1,1],['60–70%',2,.5]]);
assert.ok(BT.csv(L).split('\n').length===5);
BT.reopen(L[0]);assert.strictEqual(L[0].res,undefined);
console.log('All bet tracker tests passed');
// the bet file: round trip, stats, merge
{const B=[{id:'a',at:'2026-12-09T20:00:00Z',sp:'nhl',gid:'777',gt:'2026-12-10T03:30Z',away:'Sharks',home:'Kings',label:'YES · Kings −1.5',rule:{m:'sp',p:'h',L:-1.5,ex:'lose'},ct:'yes',mode:'yn',listed:.46,cost:.48,mp:.544,fair:.455,edge:.064,power:8.2,stake:30.75,state:'Sharks 1, Kings 2 · 2nd period 12:00',src:'rec'},
  {id:'b',at:'2026-12-09T20:05:00Z',sp:'nhl',gid:'777',away:'Sharks',home:'Kings',label:'NO on “Over 6.5”',rule:{m:'tot',p:'u',L:6.5,ex:'win'},ct:'no',mode:'yn',listed:.5,cost:.52,mp:.6,edge:.08,power:7,stake:20,src:'rate'},
  {id:'c',at:'2026-12-09T20:06:00Z',sp:'nba',away:'Heat',home:'Magic',label:'Heat moneyline',rule:{m:'ml',p:'a',ex:'push'},mode:'book',listed:.4,cost:.42,mp:.5,edge:.08,stake:10,src:'rec'}];
 BT.settle(B[0],'win',{as:1,hs:4});B[0].auto=true;BT.settle(B[1],'loss',{as:1,hs:4});
 const F=BT.toFile(B,[{id:'z',deleted_at:'2026-12-01T00:00:00Z'}]);
 assert.strictEqual(F.format,'sports-algo-bets');assert.strictEqual(F.bets.length,3);
 const p0=F.bets[0];assert.deepStrictEqual([p0.market,p0.side,p0.line,p0.on_exact_line,p0.contract,p0.mode,p0.result.outcome,p0.result.settled_by,p0.result.final.home],['spread','home',-1.5,'lose','yes','yes_no','win','auto',4]);
 near(p0.to_win,33.31,1e-9);near(p0.reward_to_risk,1.0833,1e-9);assert.strictEqual(F.bets[2].result,null);assert.strictEqual(F.bets[2].line,null);
 // summary
 assert.deepStrictEqual([F.summary.wins,F.summary.losses,F.summary.open],[1,1,1]);near(F.summary.win_rate,.5);near(F.summary.profit,33.31-20,1e-6);
 near(F.summary.break_even_win_rate,(30.75+20)/(30.75/.48+20/.52),1e-4);near(F.summary.profit_factor,33.31/20,1e-4);near(F.summary.max_drawdown,20,1e-9);
 near(F.summary.expected_profit,30.75*(.544/.48-1)+20*(.6/.52-1),1e-3);
 // JSON round trip gives the same bets back
 const back=BT.fromFile(JSON.stringify(F));assert.strictEqual(back.bets.length,3);assert.strictEqual(back.deleted.length,1);
 const b0=back.bets.find(b=>b.id==='a');assert.deepStrictEqual(b0.rule,{m:'sp',p:'h',L:-1.5,ex:'lose'});assert.strictEqual(b0.res,'win');assert.strictEqual(b0.pnl,33.31);assert.strictEqual(BT.outcome(b0.rule,1,4),'win');
 assert.deepStrictEqual(BT.toFile(back.bets).bets.map(x=>JSON.stringify({...x})),BT.toFile(B).bets.map(x=>JSON.stringify({...x})));
 assert.throws(()=>BT.fromFile({format:'other',bets:[]}));
 // merge: newer edit wins, a removal sticks, new bets on either side kept
 const local=JSON.parse(JSON.stringify(B)),file=JSON.parse(JSON.stringify(B));file[2].stake=25;file[2].mod='2026-12-09T21:00:00Z';
 local.push({id:'d',at:'2026-12-09T21:30:00Z',label:'new here'});
 const M=BT.merge(local,[{id:'b',deleted_at:'2099-01-01T00:00:00Z'}],file,[]);
 assert.deepStrictEqual(M.bets.map(b=>b.id).sort(),['a','c','d']);assert.strictEqual(M.bets.find(b=>b.id==='c').stake,25);assert.strictEqual(M.deleted.length,1);
 console.log('Bet file tests passed')}
// final score from ESPN's game summary
{const S=(state,completed,a,h,name='STATUS_FINAL')=>({header:{competitions:[{status:{type:{state,completed,name}},competitors:[{homeAway:'home',score:String(h)},{homeAway:'away',score:String(a)}]}]}});
 assert.deepStrictEqual(BT.finalFrom(S('post',true,61,53)),{as:61,hs:53});
 assert.strictEqual(BT.finalFrom(S('in',false,40,38,'STATUS_IN_PROGRESS')),null);
 assert.strictEqual(BT.finalFrom(S('post',true,0,0,'STATUS_POSTPONED')),null);
 assert.strictEqual(BT.settleGame('nba','1',NaN,3),0);
 console.log('Final score tests passed')}
// contracts: a win pays $1 each, so profit is contracts − stake (fees and whole-contract rounding included)
{const b={id:'c1',at:'2026-12-10T01:00:00Z',sp:'nba',gid:'9',away:'A',home:'H',label:'H ML',rule:{m:'ml',p:'h',ex:'push'},listed:.41,cost:.43,mp:.5,stake:10.75,qty:25};
 BT.settle(b,'win',null);near(b.pnl,14.25,1e-9);BT.reopen(b);BT.settle(b,'loss',null);near(b.pnl,-10.75,1e-9);BT.reopen(b);BT.settle(b,'push',null);near(b.pnl,0,1e-9);
 // without contracts: stake ÷ price
 const o={...b,qty:undefined};delete o.res;BT.settle(o,'win',null);near(o.pnl,Math.round(10.75*(1-.43)/.43*100)/100,1e-9);
 // file round trip keeps contracts; to_win is contracts − stake
 const p=BT.toPublic({...b,res:undefined,pnl:undefined});assert.strictEqual(p.contracts,25);assert.strictEqual(p.to_win,14.25);
 const back=BT.fromPublic(p);assert.strictEqual(back.qty,25);assert.strictEqual(BT.qtyOf(back),25);
 const old=BT.fromPublic({...p,contracts:undefined});near(BT.qtyOf(old),10.75/.43,1e-9);
 assert.ok(/,contracts,/.test(BT.csv([b]).split('\n')[0]));
 console.log('Contract tests passed')}
// Other bets never settle from a score; parlays settle leg by leg
{assert.strictEqual(BT.outcome({m:'other'},3,2),null);assert.strictEqual(BT.outcome({m:'parlay',legs:[]},3,2),null);
 const mk=()=>({id:'p1',at:'2026-12-10T01:00:00Z',sp:'nba',away:'',home:'',label:'Parlay',stake:10,qty:40,cost:.25,listed:.25,mdl:false,src:'parlay',
  rule:{m:'parlay',legs:[{label:'LA −1.5',sp:'nhl',gid:'7',away:'San Jose',home:'Los Angeles',rule:{m:'sp',p:'h',L:-1.5,ex:'push'}},
   {label:'Rutgers wins',sp:'cbb',gid:'8',away:'Michigan',home:'Rutgers',rule:{m:'ml',p:'h',ex:'push'}},{label:'Brunson over 25.5 pts',rule:{m:'other'}}]}});
 const store={};global.localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
 BT.save([mk()]);assert.strictEqual(BT.settleGame('nhl','7',2,5),1);let b=BT.load()[0];assert.strictEqual(b.rule.legs[0].res,'win');assert.ok(!b.res);
 BT.settleGame('cbb','8',70,74);b=BT.load()[0];assert.strictEqual(b.rule.legs[1].res,'win');assert.ok(!b.res);
 BT.setLeg(b,2,'win');assert.strictEqual(b.res,'win');near(b.pnl,30,1e-9);
 BT.setLeg(b,2,'loss');assert.strictEqual(b.res,'loss');near(b.pnl,-10,1e-9);
 // round trip keeps the legs and their results
 const back=BT.fromPublic(BT.toPublic(b));assert.strictEqual(back.rule.legs.length,3);assert.strictEqual(back.rule.legs[0].res,'win');assert.strictEqual(back.rule.legs[2].rule.m,'other');assert.strictEqual(back.res,'loss');
 // a lost leg settles the parlay right away
 BT.save([mk()]);BT.settleGame('nhl','7',5,2);b=BT.load()[0];assert.strictEqual(b.res,'loss');
 // own picks stay out of the model's numbers
 const S=BT.stats([{id:'m',res:'win',pnl:5,stake:5,cost:.5,mp:.7,edge:.2},{id:'o',mdl:false,res:'loss',pnl:-5,stake:5,cost:.5,mp:.1,edge:-.4}]);
 near(S.avg_edge,.2,1e-9);near(S.profit,0,1e-9);assert.strictEqual(S.model_picks,1);
 console.log('Parlay and pick tests passed')}
// player-stat bets settle from the box score
{const {PS}=require('../js/core/players.js');global.PS=PS;
 const J={header:{competitions:[{competitors:[{id:'1',homeAway:'away'},{id:'2',homeAway:'home'}]}]},boxscore:{players:[
  {team:{id:'1',abbreviation:'NY'},statistics:[{keys:['minutes','points','fieldGoalsMade-fieldGoalsAttempted','threePointFieldGoalsMade-threePointFieldGoalsAttempted','rebounds','assists'],athletes:[{athlete:{id:'9',displayName:'Jalen Brunson'},stats:['36','27','10-20','3-8','4','7']},{athlete:{id:'8',displayName:'Bench Guy'},didNotPlay:true,stats:[]}]}]},
  {team:{id:'2',abbreviation:'CHA'},statistics:[{keys:['minutes','points','rebounds','assists'],athletes:[{athlete:{id:'5',displayName:'LaMelo Ball'},stats:['34','25','6','9']}]}]}]}};
 const P=PS.parse(J);assert.strictEqual(P.find(p=>p.id==='9').side,'a');assert.strictEqual(P.find(p=>p.id==='9').v.threes,3);assert.strictEqual(P.find(p=>p.id==='9').v.pra,38);
 assert.strictEqual(PS.outcome({m:'prop',pid:'9',pname:'Jalen Brunson',stat:'points',L:25.5,p:'o'},J),'win');
 assert.strictEqual(PS.outcome({m:'prop',pid:null,pname:'Lamelo Ball',stat:'assists',L:9,p:'o'},J),'push');
 assert.strictEqual(PS.outcome({m:'prop',pid:'5',pname:'LaMelo Ball',stat:'pra',L:40.5,p:'u'},J),'win');
 assert.strictEqual(PS.outcome({m:'prop',pid:'8',pname:'Bench Guy',stat:'points',L:5.5,p:'o'},J),'void');
 assert.strictEqual(PS.outcome({m:'prop',pid:'77',pname:'Nobody',stat:'points',L:5.5,p:'o'},J),null);
 BT.save([{id:'pp',at:'2026-12-10T01:00:00Z',sp:'nba',gid:'55',away:'NY',home:'CHA',label:'Brunson over 25.5 points',rule:{m:'prop',pid:'9',pname:'Jalen Brunson',stat:'points',L:25.5,p:'o'},stake:5,cost:.5,listed:.5,qty:10,mdl:false},
  {id:'pl',at:'2026-12-10T01:00:00Z',sp:'nba',away:'',home:'',label:'Parlay',stake:5,cost:.25,listed:.25,qty:20,mdl:false,rule:{m:'parlay',legs:[{label:'NY wins',sp:'nba',gid:'55',rule:{m:'ml',p:'a',ex:'push'}},{label:'Ball under 40.5 PRA',sp:'nba',gid:'55',rule:{m:'prop',pid:'5',pname:'LaMelo Ball',stat:'pra',L:40.5,p:'u'}}]}}]);
 BT.settleGame('nba','55',110,104,J);const L=BT.load();assert.strictEqual(L.find(b=>b.id==='pp').res,'win');assert.strictEqual(L.find(b=>b.id==='pl').res,'win');near(L.find(b=>b.id==='pl').pnl,15,1e-9);
 const back=BT.fromPublic(BT.toPublic(L.find(b=>b.id==='pp')));assert.strictEqual(back.rule.m,'prop');assert.strictEqual(back.rule.pname,'Jalen Brunson');assert.strictEqual(back.rule.L,25.5);
 const bl=BT.fromPublic(BT.toPublic(L.find(b=>b.id==='pl')));assert.strictEqual(bl.rule.legs[1].rule.m,'prop');assert.strictEqual(bl.rule.legs[1].rule.stat,'pra');
 console.log('Player stat tests passed')}
// the closing line (ESPN odds record's close block): did a pregame bet beat it?
{const J={items:[{provider:{name:'Draft Kings - Live Odds'},spread:-9},{provider:{name:'Draft Kings'},
  close:{total:{alternateDisplayValue:'45.5'},over:{alternateDisplayValue:'-108'},under:{alternateDisplayValue:'-112'}},
  homeTeamOdds:{close:{pointSpread:{alternateDisplayValue:'+4.5'},spread:{alternateDisplayValue:'-108'},moneyLine:{alternateDisplayValue:'+190'}}},
  awayTeamOdds:{close:{pointSpread:{alternateDisplayValue:'-4.5'},spread:{alternateDisplayValue:'-112'},moneyLine:{alternateDisplayValue:'-230'}}}}]};
 const c=BT.closeFrom(J);assert.deepStrictEqual([c.src,c.spH,c.tot,c.mlH,c.mlA],['DraftKings',4.5,45.5,190,-230],'skips the live book, reads the close');
 assert.strictEqual(BT.closeFrom({items:[{provider:{name:'Draft Kings'}}]}),null);
 // home +3.5 when it closed +4.5: a point worse than the close
 let b={pre:true,cost:.5,rule:{m:'sp',p:'h',L:3.5}};b.cl=BT.closeFor(b.rule,c);assert.strictEqual(b.cl.L,4.5);let v=BT.clv(b);assert.strictEqual(v.pts,-1);assert.strictEqual(v.beat,false);
 // away −3.5 when it closed −4.5: a point better
 b={pre:true,cost:.5,rule:{m:'sp',p:'a',L:-3.5}};b.cl=BT.closeFor(b.rule,c);v=BT.clv(b);assert.strictEqual(v.pts,1);assert.strictEqual(v.beat,true);
 // under 46.5 that closed 45.5: +1; over 44.5: +1
 b={pre:true,cost:.5,rule:{m:'tot',p:'u',L:46.5}};b.cl=BT.closeFor(b.rule,c);assert.strictEqual(BT.clv(b).pts,1);
 b={pre:true,cost:.5,rule:{m:'tot',p:'o',L:44.5}};b.cl=BT.closeFor(b.rule,c);assert.strictEqual(BT.clv(b).pts,1);
 // same line: graded on price, the no-vig close against what was paid
 b={pre:true,cost:.48,rule:{m:'tot',p:'o',L:45.5}};b.cl=BT.closeFor(b.rule,c);v=BT.clv(b);assert.strictEqual(v.pts,0);near(v.pp,b.cl.f-.48);assert.strictEqual(v.beat,true);
 // moneyline: home +190 closes at a no-vig 33.1%; paying 30% beat it, paying 36% didn't
 b={pre:true,cost:.30,rule:{m:'ml',p:'h'}};b.cl=BT.closeFor(b.rule,c);near(b.cl.f,(100/290)/((100/290)+(230/330)),1e-12);assert.strictEqual(BT.clv(b).beat,true);
 b.cost=.36;assert.strictEqual(BT.clv(b).beat,false);
 // only started pregame ml/spread/total bets want a close
 const now=Date.parse('2026-12-14T00:00:00Z'),base={pre:true,gid:'1',sp:'nfl',gt:'2026-12-13T18:00Z',rule:{m:'sp',p:'h',L:-3}};
 assert.strictEqual(BT.wantsClose(base,now),true);assert.strictEqual(BT.wantsClose(Object.assign({},base,{pre:false}),now),false);
 assert.strictEqual(BT.wantsClose(Object.assign({},base,{gt:'2026-12-15T18:00Z'}),now),false);assert.strictEqual(BT.wantsClose(Object.assign({},base,{sp:'mma'}),now),false);
 assert.strictEqual(BT.wantsClose(Object.assign({},base,{cl:{L:-3}}),now),false);
 // kept in the bet file, and counted in the totals
 const x={id:'cl1',at:'2026-12-13T12:00:00Z',sp:'nfl',gid:'1',gt:'2026-12-13T18:00Z',away:'A',home:'B',label:'B −3',rule:{m:'sp',p:'h',L:-3,ex:'push'},listed:.5,cost:.5,stake:10,pre:true,cl:{L:-4,p:.52,f:.5,at:'2026-12-13T18:05:00Z',src:'DraftKings'}};
 const pub=BT.toPublic(x);assert.deepStrictEqual(pub.closing_line,{line:-4,price:.52,no_vig:.5,at:'2026-12-13T18:05:00Z',source:'DraftKings'});
 const back=BT.fromPublic(pub);assert.deepStrictEqual(back.cl,x.cl);
 const y=Object.assign({},x,{id:'cl2',rule:{m:'sp',p:'h',L:-5,ex:'push'}});const S2=BT.summary([x,y]);assert.strictEqual(S2.clN,2);near(S2.beatClose,.5);near(S2.avgClvPts,0);
 const T2=BT.stats([x,y]);near(T2.beat_close_rate,.5);assert.strictEqual(T2.beat_close_n,2);
 console.log('Closing line tests passed')}
