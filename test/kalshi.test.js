const {KX}=require('../js/core/kalshi.js');const assert=require('assert');
const M=(t,e,y,ya,na,extra={})=>({ticker:t,event_ticker:e,yes_sub_title:y,yes_ask_dollars:ya,no_ask_dollars:na,yes_bid_dollars:(1-na).toFixed(4),no_bid_dollars:(1-ya).toFixed(4),status:'active',...extra});
const game=[M('KXNHLGAME-26DEC09SJLA-LA','KXNHLGAME-26DEC09SJLA','Los Angeles','0.6600','0.3500'),M('KXNHLGAME-26DEC09SJLA-SJ','KXNHLGAME-26DEC09SJLA','San Jose','0.3500','0.6600'),
 M('KXNHLGAME-26DEC09MTLUTA-UTA','KXNHLGAME-26DEC09MTLUTA','Utah','0.55','0.49'),M('KXNHLGAME-26DEC09MTLUTA-MTL','KXNHLGAME-26DEC09MTLUTA','Montreal','0.49','0.55'),
 M('KXNHLGAME-26DEC11SJLA-LA','KXNHLGAME-26DEC11SJLA','Los Angeles','0.6','0.4'),M('KXNHLGAME-26DEC11SJLA-SJ','KXNHLGAME-26DEC11SJLA','San Jose','0.4','0.6')];
const g={date:'2026-12-10T03:30Z',h:{abbr:'LA',loc:'Los Angeles',short:'Kings'},a:{abbr:'SJ',loc:'San Jose',short:'Sharks'}};
assert.strictEqual(KX.dateCode(g.date),'26DEC09');
let ev=KX.findEvent(game,g);assert.deepStrictEqual([ev.event,ev.h,ev.a],['KXNHLGAME-26DEC09SJLA','LA','SJ']);
ev2=KX.findEvent(game,{date:'2026-12-10T02:00Z',h:{abbr:'UTAH',loc:'Utah',short:'Mammoth'},a:{abbr:'MTL',loc:'Montreal'}});assert.strictEqual(ev2.h,'UTA');
// NBA two LA teams
const nba=[M('KXNBAGAME-26DEC13LACLAL-LAC','KXNBAGAME-26DEC13LACLAL','Los Angeles C','0.4','0.62'),M('KXNBAGAME-26DEC13LACLAL-LAL','KXNBAGAME-26DEC13LACLAL','Los Angeles L','0.62','0.4')];
ev=KX.findEvent(nba,{date:'2026-12-14T03:30Z',h:{abbr:'LAL',loc:'Los Angeles',short:'Lakers'},a:{abbr:'LAC',loc:'LA',short:'Clippers'}});assert.deepStrictEqual([ev.h,ev.a],['LAL','LAC']);
// CBB names
const cbb=[M('KXNCAAMBGAME-26DEC09KSUMIA-KSU','KXNCAAMBGAME-26DEC09KSUMIA','Kansas St.','0.3','0.72'),M('KXNCAAMBGAME-26DEC09KSUMIA-MIA','KXNCAAMBGAME-26DEC09KSUMIA','Miami (FL)','0.72','0.3')];
ev=KX.findEvent(cbb,{date:'2026-12-10T00:00Z',h:{abbr:'MIA',loc:'Miami',short:'Miami'},a:{abbr:'KSU',loc:'Kansas State',short:'Kansas St'}});assert.deepStrictEqual([ev.h,ev.a],['MIA','KSU']);
assert.strictEqual(KX.findEvent(cbb,{date:'2026-12-10T00:00Z',h:{abbr:'DUKE',loc:'Duke'},a:{abbr:'UNC',loc:'North Carolina'}}),null);
// build
ev=KX.findEvent(game,g);
const E='KXNHLSPREAD-26DEC09SJLA',T='KXNHLTOTAL-26DEC09SJLA';
const spread=[M(E+'-LA2',E,'Los Angeles wins by over 1.5 goals','0.44','0.57',{floor_strike:1.5,strike_type:'greater'}),M(E+'-LA3',E,'Los Angeles wins by over 2.5 goals','0.32','0.70',{floor_strike:2.5}),M(E+'-SJ2',E,'San Jose wins by over 1.5 goals','0.17','0.84',{floor_strike:1.5})];
const total=[5.5,6.5,7.5].map((s,i)=>M(T+'-'+(s+.5),T,`Over ${s} goals scored`,['0.61','0.49','0.29'][i],['0.40','0.52','0.72'][i],{floor_strike:s,strike_type:'greater'}));
let b=KX.build(ev,game,spread,total);
assert.strictEqual(b.ml.h.yes,.66);assert.strictEqual(b.ml.a.yes,.35);
assert.deepStrictEqual([b.sp.side,b.sp.s,b.sp.yes,b.sp.no],['h',1.5,.44,.57]);
assert.deepStrictEqual([b.tot.s,b.tot.yes,b.tot.no],[6.5,.49,.52]);
// sticky: keep 5.5 while between 20 and 80
b=KX.build(ev,game,spread,total,{tot:T+'-6'});assert.strictEqual(b.tot.s,5.5);
// determined market dropped
total[1].status='determined';b=KX.build(ev,game,spread,total);assert.notStrictEqual(b.tot.s,6.5);
console.log('kalshi tests ok', KX.link('nhl',ev));
// quote: price now for a tracked bet's side
{const d={game,spread,total:total.map(m=>({...m,status:'active'}))};
 assert.strictEqual(KX.quote(d,ev,{m:'ml',p:'h'}),.66);
 assert.strictEqual(KX.quote(d,ev,{m:'sp',p:'h',L:-1.5}),.44);   // YES Kings -1.5
 assert.strictEqual(KX.quote(d,ev,{m:'sp',p:'a',L:1.5}),.57);    // Sharks +1.5 = NO on Kings -1.5
 assert.strictEqual(KX.quote(d,ev,{m:'tot',p:'u',L:6.5}),.52);
 assert.ok(isNaN(KX.quote(d,ev,{m:'sp',p:'h',L:-4.5})));
 console.log('quote ok')}

// totalLadders (2026-12-18): one game's open total strikes, found through the winner series
{const assert=require('assert'),{KX}=require('../js/core/kalshi.js');const gm=[{event_ticker:'KXNBAGAME-26DEC18LALMIN',ticker:'KXNBAGAME-26DEC18LALMIN-LAL',yes_sub_title:'Los Angeles L',status:'active'},{event_ticker:'KXNBAGAME-26DEC18LALMIN',ticker:'KXNBAGAME-26DEC18LALMIN-MIN',yes_sub_title:'Minnesota',status:'active'}],
 tot=[225.5,223.5,227.5].map(k=>({event_ticker:'KXNBATOTAL-26DEC18LALMIN',ticker:'KXNBATOTAL-26DEC18LALMIN-'+Math.ceil(k),floor_strike:k,strike_type:'greater'}));
 const f0=global.fetch;global.fetch=async u=>({ok:true,json:async()=>({markets:/KXNBATOTAL/.test(u)?tot:gm})});
 KX.totalLadders('nba',[{id:'9',t:'2026-12-19T01:00Z',h:{abbr:'MIN',loc:'Minnesota',name:'Timberwolves'},a:{abbr:'LAL',loc:'Los Angeles',name:'Lakers'}}]).then(m=>{global.fetch=f0;
  assert.deepStrictEqual(m.get('9'),[223.5,225.5,227.5]);console.log('kalshi ladders ok')}).catch(e=>{console.error(e);process.exit(1)})}
