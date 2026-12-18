// Mod paper picks (tools/mod-paper.js) and the nightly Mod alert (tools/nightly-picks.js): node test/mod-paper.test.js
const assert=require('assert'),fs=require('fs'),os=require('os'),path=require('path'),vm=require('vm');
const R=require('../tools/record-picks.js'),MP=require('../tools/mod-paper.js'),NP=require('../tools/nightly-picks.js');R.boot();
const P=vm.runInThisContext('PB'),B=vm.runInThisContext('BT');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'modpaper-')),w=(f,rows)=>fs.writeFileSync(path.join(dir,f),rows.map(r=>JSON.stringify(r)).join('\n')+'\n');
// a Mod account: Wesley's unlock in the bet file
fs.writeFileSync(path.join(dir,'sports-algo-bets.json'),JSON.stringify({premiumName:'Wesley Hon',premiumCodeHash:'x'}));assert.strictEqual(MP.isMod(dir),true);
fs.writeFileSync(path.join(dir,'sports-algo-bets.json'),JSON.stringify({premiumName:'Someone'}));assert.strictEqual(MP.isMod(dir),false,'not mod');
// Quarter Pace: only OVER/UNDER PAPER rows, once each, settled from the final row
w('2026-12-16.jsonl',[
 {type:'break',date:'2026-12-16',gid:'1',game:'Warriors @ Pacers',stage:'halftime',at:'2026-12-17T01:00:00Z',live_total:226.5,over_pct:52,under_pct:50,over_prob:.5,verdict:'PASS'},
 {type:'break',date:'2026-12-16',gid:'1',game:'Warriors @ Pacers',stage:'endQ3',at:'2026-12-17T01:30:00Z',away_score:80,home_score:90,clk:'End of 3rd',live_total:227.5,over_pct:48,under_pct:53.5,over_prob:.4,fair_total:220,edge_points:-7.5,raw_over_prob:.1,verdict:'UNDER PAPER'},
 {type:'break',date:'2026-12-16',gid:'1',game:'Warriors @ Pacers',stage:'endQ3',at:'2026-12-17T01:30:00Z',live_total:227.5,over_pct:48,under_pct:53.5,over_prob:.4,raw_over_prob:.1,verdict:'UNDER PAPER'},
 {type:'break',date:'2026-12-16',gid:'2',game:'Suns @ Pistons',stage:'endQ3',at:'2026-12-17T01:40:00Z',live_total:220.5,over_pct:52.6,under_pct:49,over_prob:.62,raw_over_prob:.9,verdict:'OVER PAPER'},
 {type:'break',date:'2026-12-16',gid:'3',game:'Old @ Row',stage:'endQ3',at:'2026-12-17T01:45:00Z',live_total:220.5,over_pct:52.6,under_pct:49,over_prob:.9,verdict:'OVER PAPER'},
 {type:'final',gid:'1',game:'Warriors @ Pacers',away_score:110,home_score:125,total:235}]);
const q=MP.qpCalls('2026-12-16',dir);assert.strictEqual(q.length,2,'two paper calls, the PASS and the repeat left out');
assert.deepStrictEqual([q[0].id,q[0].side,q[0].L,q[0].price],['qp-nba-1-endQ3-u','u',227.5,.535]);assert.strictEqual(q[0].track,true,'a watcher verdict without D\'s Kalshi reset gap is tracked at $0');assert.deepStrictEqual(q[0].fin,{as:110,hs:125});
P.save([]);assert.strictEqual(MP.add(P,B,q,.02),2);assert.strictEqual(MP.add(P,B,q,.02),0,'a second pass adds nothing');
const L=P.load(),u=L.find(b=>b.id==='qp-nba-1-endQ3-u'),o=L.find(b=>b.id==='qp-nba-2-endQ3-o');
assert.strictEqual(u.label,'Under 227.5');assert.strictEqual(u.listed,.54,'whole cents');assert.strictEqual(u.cost,.56);assert.strictEqual(u.res,'loss','235 is over 227.5');assert.strictEqual(u.stake,0,'verdict call: tracked');
// D after Q3 (Wesley 2026-12-18): Kalshi main line 3+ off the reset -> staked, limit bid + 1¢, ⅛ Kelly on the price + Q3EDGE
{const lad=[{strike:224.5,over_ask:64,under_ask:38},{strike:226.5,over_ask:52,under_ask:50},{strike:228.5,over_ask:41,under_ask:61}];
 const r={type:'break',stage:'endQ3',clean:true,stale_line:false,gid:'7',game:'A @ B',at:'2026-12-18T02:00:00Z',away_score:80,home_score:90,reset_line:223.1,live_total:232.5,ladder:lad};
 const d=MP.dCall(r);assert.deepStrictEqual([d.side,d.L,d.gap,d.ask,d.bid,d.limit,d.src],['u',226.5,3.4,50,48,49,'Kalshi'],'main strike = mid nearest 50¢; Under at bid + 1¢');
 assert.strictEqual(MP.dCall({...r,reset_line:224.1}),null,'gap under 3: no call');assert.strictEqual(MP.dCall({...r,stage:'halftime'}),null,'after Q3 only');
 assert.strictEqual(MP.dCall({...r,stale_line:true}),null,'stale: no call');assert.strictEqual(MP.dCall({...r,ladder:[]}),null,'Kalshi only, never the DraftKings total');
 assert.strictEqual(MP.dCall({...r,reset_line:229.9}).side,'o','line below the reset: Over');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'d-'));fs.writeFileSync(path.join(dir,'2026-12-17.jsonl'),JSON.stringify(r)+'\n'+JSON.stringify({type:'final',gid:'7',away_score:100,home_score:120})+'\n');
 const dq=MP.qpCalls('2026-12-17',dir);assert.deepStrictEqual(dq.map(c=>[c.id,c.track,c.kelly,c.price]),[['qp-nba-7-endQ3-u',false,.125,.49]]);assert.ok(Math.abs(dq[0].prob-(.49+.02+MP.Q3EDGE))<1e-9);
 P.save([]);MP.add(P,B,dq,.02);const z=P.load()[0];assert.ok(z.stake>0&&Number.isInteger(z.qty)&&Math.abs(z.stake-z.qty*z.cost)<1e-9&&MP.modPick(z)&&/D \(Reset-Line Gap\)/.test(z.notes),'staked, whole contracts');
 assert.strictEqual(z.res,'win','220 under 226.5');assert.strictEqual(MP.analystsOf(z),'D · Reset-Line Gap · end Q3')}
// ¼ Kelly: (p - c) / (1 - c) / 4 of the $100
assert.ok(!o.res,'no final yet: open');
assert.ok(!MP.modPick({id:'mod-nba-1-combinednet-u',at:'2026-12-17T03:51:52Z',gt:'2026-12-17T02:30Z'})&&MP.modPick({id:'mod-nba-1-combinednet-u',at:'2026-12-17T01:00:00Z',gt:'2026-12-17T02:30Z'}),'pregame pick logged after the tip is dropped');
assert.ok(L.every(MP.modPick)&&!MP.modPick({id:'p-nba-401910115-yysy24'}),'power-score ids are not Mod picks');
// the file: power-score picks out, Mod ones in, and it reads back
const f=B.fromFile(P.toFile(L,null,null,null));assert.strictEqual(f.bets.length,2);assert.ok(/^Quarter Pace/.test(f.bets.find(b=>b.id===u.id).notes));
// pregame Mod signals: DraftKings' latest total, no-vig price
fs.mkdirSync(path.join(dir,'pg'));fs.writeFileSync(path.join(dir,'pg','2026-12-17.jsonl'),[
 {sp:'nba',gid:'9',t:'2026-12-17T08:00:00Z',tot:'228.5',ov:'-110',un:'-110'},{sp:'nba',gid:'9',t:'2026-12-17T09:00:00Z',tot:'229',ov:'-115',un:'-105'}].map(x=>JSON.stringify(x)).join('\n')+'\n');
const sig=[{strategy:'Strength of Teams',pick:{gid:'9',game:'MIL @ HOU',side:'under',line:228.5,prob:.535,tip:'2026-12-18T01:00Z'}},
 {strategy:'Line Move',pick:{gid:'9',game:'MIL @ HOU',side:'over',line:229,prob:NaN,tip:'2026-12-18T01:00Z'}},{strategy:'Line Move',pick:{gid:'77',game:'A @ B',side:'over',line:220,prob:NaN}}];
const sc=MP.signalCalls('2026-12-17',sig,path.join(dir,'pg'),Date.parse('2026-12-17T09:30:00Z'));
assert.strictEqual(sc.length,2,'no DraftKings total for game 77: not logged yet');
const two=MP.signalCalls('2026-12-17',[sig[0],{strategy:'Combined Net',pick:Object.assign({},sig[0].pick,{prob:NaN})}],path.join(dir,'pg'),Date.parse('2026-12-17T09:30:00Z'));
assert.strictEqual(two.length,1,'two models, same game and side: one pick');assert.strictEqual(two[0].strategy,'Strength of Teams + Combined Net');assert.strictEqual(two[0].L,228.5,'Under 229 moves to the 228.5 strike');assert.ok(Math.abs(two[0].prob-MP.moveP(.535,'u',229,228.5))<1e-12&&two[0].prob<.535,'win chance moves with the strike');assert.ok(/^Strength of Teams \+ Combined Net · /.test(two[0].notes));
assert.strictEqual(MP.signalCalls('2026-12-17',sig,path.join(dir,'pg'),Date.parse('2026-12-18T01:05:00Z')).length,0,'after the tip: never logged');
assert.strictEqual(MP.signalCalls('2026-12-17',[{strategy:'Combined Net',pick:{gid:'9',game:'MIL @ HOU',side:'over',line:229,prob:NaN,tip:null}}],path.join(dir,'pg'),Date.parse('2026-12-17T09:30:00Z')).length,0,'no tip time: not logged');
assert.strictEqual(MP.pregameLine('2026-12-17','9',path.join(dir,'pg'),'2026-12-17T08:30:00Z').L,228.5,'the last line before the tip');assert.deepStrictEqual(sc.map(c=>c.side+c.L).sort(),['o230.5','u228.5'],'picks only at even .5 strikes, the harder side');
assert.ok(Math.abs(sc[0].price-MP.moveP((105/205)/((105/205)+(115/215)),'u',229,228.5))<1e-9,'under, no vig, moved to the 228.5 strike');assert.deepStrictEqual(sc.map(c=>c.id),['mod-nba-9-u','mod-nba-9-o']);
P.save([]);MP.add(P,B,sc,.02);const lm=P.load().find(b=>b.id==='mod-nba-9-o');
// a model that calls it on a later pass joins the tags; nothing new is logged
assert.strictEqual(MP.add(P,B,MP.signalCalls('2026-12-17',[{strategy:'Combined Net',pick:sig[1].pick}],path.join(dir,'pg'),Date.parse('2026-12-17T09:40:00Z')),.02),0);
assert.deepStrictEqual(MP.tagsOf(P.load().find(b=>b.id==='mod-nba-9-o')),['Line Move','Combined Net']);
assert.ok(Number.isInteger(lm.qty)&&lm.stake<=2&&lm.stake>1.4,'no win chance: flat 2% of $100, whole contracts');assert.strictEqual(lm.pre,true);
// the nightly alert: a newsletter, one line per pick, backed by every model that calls it
const m=NP.compose('2026-12-17',[{title:'Mod pick · MIA @ MEM Under 228.5',strategy:'Strength of Teams',body:'x\nTake ask ≤ 49.5¢ · breakeven 51.5¢',pick:{gid:'5',game:'MIA @ MEM',side:'under',line:228.5}},
 {title:'Mod pick · MIA @ MEM Under 229.5 (Combined Net)',strategy:'Combined Net',body:'',pick:{gid:'5',game:'MIA @ MEM',side:'under',line:229.5}},
 {title:'Mod pick · MIL @ HOU Over (Line Move)',strategy:'Line Move',body:'',pick:{gid:'6',game:'MIL @ HOU',side:'over',line:null}}],['Combined Net']);
assert.strictEqual(m.title,'Mod picks · Thu, Dec 17');assert.strictEqual(m.n,2);
assert.ok(m.body.includes('• MIA @ MEM Under 228.5 · backed by Strength of Teams, Combined Net · take ask ≤ 49¢'),m.body);
assert.ok(m.body.includes('• MIL @ HOU Over · backed by Line Move')&&m.body.includes('Combined Net: not posted'),m.body);
assert.ok(/No pregame Mod picks/.test(NP.compose('2026-12-17',[]).body));
assert.strictEqual(NP.compose('2026-12-17',[{title:'a',strategy:'Strength of Teams',pick:{gid:null,game:'WAS @ BOS',side:'over',line:218.5}},{title:'b',strategy:'Combined Net',pick:{gid:'7',game:'WSH @ BOS',side:'over',line:219}}]).n,1,'same game spelled two ways: one line');
// the PDF link ends the alert; the PDF has the picks and yesterday's results
assert.ok(NP.compose('2026-12-17',[],[],'file:///x/2026-12-17.pdf').body.endsWith('\nPDF: file:///x/2026-12-17.pdf'));
{const G=NP.group([{title:'a',strategy:'Strength of Teams',body:'x\nTake ask ≤ 49.5¢ · b',pick:{gid:'5',game:'MIA @ MEM',side:'under',line:228.5,prob:.531}}]);
 const doc=NP.pdfDoc('2026-12-17','2026-12-16',G,g=>({t:'<=49¢',c:49}),L),buf=doc.bytes(),t=buf.toString('latin1');
 assert.ok(t.startsWith('%PDF-1.4')&&t.trimEnd().endsWith('%%EOF')&&/\/Count 2/.test(t),'two pages');assert.ok(t.includes('(MIA @ MEM)')&&t.includes('(B \xb7 Strength of Teams)')&&t.includes('(Yesterday'));
 for(const h of['GAME','BET','ANALYST','PRICE','STAKE','RESULT','P&L'])assert.strictEqual(t.split('('+h+')').length-1,2,h+' on both pages');
 assert.strictEqual(t.split('(THE ANALYSTS)').length-1,2,'the analyst key on every page');assert.ok(t.includes('(A \xb7 Line Move)')&&t.includes('(D \xb7 Reset-Line Gap)'));
 {const BK=MP.BANK,c=.51,q=Math.floor(BK*.25*(.531-c)/(1-c)/c);assert.ok(t.includes('($'+(q*c).toLocaleString('en-US',{minimumFractionDigits:2})+')'),'page 1 stake: ¼ Kelly, whole contracts')}
 const x=+t.match(/startxref\n(\d+)/)[1];assert.ok(t.slice(x).startsWith('xref'),'xref offset');}
assert.strictEqual(MP.modelsLabel({id:'qp-nba-401910120-endQ3-u',notes:'Quarter Pace · end of Q3 · x'}),'Quarter Pace · end Q3');assert.strictEqual(MP.modelsLabel({id:'qp-nba-1-halftime-o',notes:'Quarter Pace · halftime'}),'Quarter Pace · halftime');
assert.strictEqual(MP.modelsLabel({id:'mod-nba-1-u',notes:'Strength of Teams + Combined Net · x'}),'Strength of Teams + Combined Net');
assert.strictEqual(MP.analystsOf({id:'mod-nba-1-u',notes:'Line Move + Strength of Teams + Combined Net · x'}),'A · Line Move + B · Strength of Teams + Combined Net');
assert.strictEqual(MP.analystsOf({id:'qp-nba-1-endQ3-u'}),'D · Reset-Line Gap · end Q3');assert.strictEqual(MP.analystsOf({id:'qpb-nba-1-endQ3-u'}),'C · Q3 Blowout Under');assert.strictEqual(MP.BANK,2000);
P.setBank(500);assert.strictEqual(P.BANK,500);P.save([]);MP.add(P,B,sc,.02);{const z=P.load().find(b=>b.id==='mod-nba-9-o');assert.ok(z.stake<=10&&z.stake>9.4&&Number.isInteger(z.qty),'Mod: flat 2% of $500')}P.setBank(0);assert.strictEqual(P.BANK,100);
// the ladder: each leg a paper pick at the model's stake; in the PDF one call, then its legs
{const d2=fs.mkdtempSync(path.join(os.tmpdir(),'ladder-'));fs.writeFileSync(path.join(d2,'2026-12-18.jsonl'),[
 {type:'break',date:'2026-12-18',gid:'8',game:'Heat @ Hawks',stage:'endQ3',clean:true,at:'2026-12-19T02:00:00Z',away_score:80,home_score:82,clk:'End of 3rd',live_total:230.5,over_pct:51,under_pct:51,over_prob:.5,raw_over_prob:.5,verdict:'PASS',
  ladder_paper:[{strike:226.5,side:'under',ask:40,prob:.47,cost:.42,stake_pct:1.5},{strike:222.5,side:'under',ask:25,prob:.31,cost:.27,stake_pct:1}]},
 {type:'break',date:'2026-12-18',gid:'9',game:'A @ B',stage:'endQ3',clean:false,at:'2026-12-19T02:00:00Z',raw_over_prob:.5,verdict:'PASS',ladder_paper:[{strike:200.5,side:'over',ask:40,prob:.5,cost:.42,stake_pct:1}]},
 {type:'final',gid:'8',game:'Heat @ Hawks',away_score:110,home_score:114,total:224}].map(x=>JSON.stringify(x)).join('\n')+'\n');
 const lq=MP.qpCalls('2026-12-18',d2);assert.deepStrictEqual(lq.map(c=>c.id),['qp-nba-8-endQ3-u-k226.5','qp-nba-8-endQ3-u-k222.5'],'clean breaks only');
 P.setBank(500);P.save([]);MP.add(P,B,lq,.02);const LL=P.load(),k1=LL.find(b=>b.id==='qp-nba-8-endQ3-u-k226.5'),k2=LL.find(b=>b.id==='qp-nba-8-endQ3-u-k222.5');
 assert.strictEqual(k1.stake,0,'ladder legs tracked at $0 too');assert.strictEqual(k1.cost,.42);assert.strictEqual(k1.res,'win','224 under 226.5');assert.strictEqual(k2.res,'loss');
 assert.strictEqual(MP.ladderOf(k1),'qp-nba-8-endQ3-u');assert.strictEqual(MP.modelsLabel(k1),'Quarter Pace · end Q3 · ladder');
 const t=NP.pdfDoc('2026-12-19','2026-12-18',[],()=>null,LL).bytes().toString('latin1');assert.ok(t.includes('(Under ladder)')&&t.includes('(1-1)')&&t.includes('(Kalshi alternate total)'),'ladder grouped');P.setBank(0)}
// Q3 blowout Under: its own signal, flat 2%, not when the line is stale
{const d3=fs.mkdtempSync(path.join(os.tmpdir(),'q3b-'));fs.writeFileSync(path.join(d3,'2026-12-18.jsonl'),[
 {type:'break',date:'2026-12-18',gid:'4',game:'Nets @ Celtics',stage:'endQ3',clean:true,at:'2026-12-19T02:00:00Z',away_score:60,home_score:85,raw_over_prob:.5,verdict:'PASS',signal_q3_blowout:{side:'under',line:212.5,price_pct:52,stale_line:false,note:'margin 25'}},
 {type:'break',date:'2026-12-18',gid:'5',game:'X @ Y',stage:'endQ3',clean:true,at:'2026-12-19T02:00:00Z',raw_over_prob:.5,verdict:'PASS',signal_q3_blowout:{side:'under',line:212.5,price_pct:52,stale_line:true}}].map(x=>JSON.stringify(x)).join('\n')+'\n');
 const bq=MP.qpCalls('2026-12-18',d3);assert.deepStrictEqual(bq.map(c=>c.id),['qpb-nba-4-endQ3-u']);P.save([]);MP.add(P,B,bq,.02);const z=P.load()[0];
 assert.strictEqual(MP.tagsOf(z)[0],'Q3 Blowout Under');assert.ok(MP.modPick(z));assert.strictEqual(MP.modelsLabel(z),'Q3 Blowout Under');assert.strictEqual(z.stake,0)}
assert.ok(!MP.modPick({id:'qp-nba-1-endQ3-u',mp:.99})&&MP.modPick({id:'qp-nba-1-endQ3-u',mp:.6})&&MP.modPick({id:'qp-nba-1-endQ3-u-k225.5',mp:.9}),'uncalibrated main-line QP out; ladder legs stay');
console.log('mod paper ok');

// D's Telegram alert (2026-12-18): one call per game, ⅛ Kelly contracts on $2,000, limit = bid + 1¢
{const fs=require('fs'),os=require('os'),path=require('path'),MP=require('../tools/mod-paper.js'),assert=require('assert');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dal-')),r={type:'break',stage:'endQ3',clean:true,stale_line:false,gid:'7',game:'Mavericks @ 76ers',at:'2026-12-18T02:00:00Z',away_score:80,home_score:90,reset_line:223.1,ladder:[{strike:226.5,over_ask:52,under_ask:50}]};
 fs.writeFileSync(path.join(dir,'2026-12-17.jsonl'),[r,{...r,at:'2026-12-18T02:01:00Z'},{...r,stage:'halftime'}].map(x=>JSON.stringify(x)).join('\n'));
 const c=MP.dCalls('2026-12-17',dir);assert.strictEqual(c.length,1);assert.strictEqual(c[0].limit,49);assert.strictEqual(c[0].n,25);
 const t=MP.dAlertText(c[0]);assert(/UNDER 226\.5/.test(t)&&/Limit 49¢/.test(t)&&/25 contracts/.test(t)&&/80–90 \(170\)/.test(t));
 console.log('d alert ok')}

// Kalshi strikes (2026-12-18): even + .5, a pick at the harder one, a ladder wins when given
{const MP=require('../tools/mod-paper.js'),assert=require('assert');
 assert.strictEqual(MP.strikeOf(219.5,'over'),220.5);assert.strictEqual(MP.strikeOf(219.5,'u'),218.5);assert.strictEqual(MP.strikeOf(222.5,'o'),222.5);assert.strictEqual(MP.strikeOf(220,'u'),218.5);
 assert.deepStrictEqual(MP.strikeOf(219.5),[218.5,220.5]);assert.deepStrictEqual(MP.strikeOf(222.5),[222.5]);assert.strictEqual(MP.strikeOf(225,'o',[223.5,225.5,227.5]),225.5);
 assert.ok(MP.moveP(.5,'u',225.5,224.5)<.5&&MP.moveP(.5,'o',225.5,226.5)<.5);console.log('strikes ok')}

// each game's Kalshi ladder (2026-12-18): a game listed at odd .5 strikes uses them; an open pregame pick off its ladder is re-logged
{const MP=require('../tools/mod-paper.js'),assert=require('assert'),fs=require('fs'),os=require('os'),path=require('path');
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'lad-'));fs.writeFileSync(path.join(d,'2026-12-18.jsonl'),JSON.stringify({sp:'nba',gid:'5',t:'2026-12-18T20:00:00Z',tot:'224.5',ov:'-110',un:'-110'})+'\n');
 const sg=[{strategy:'Strength of Teams',pick:{gid:'5',game:'LAL @ MIN',side:'under',line:224.5,prob:.531,tip:'2026-12-19T01:00Z'}}],now=Date.parse('2026-12-18T21:00:00Z');
 assert.strictEqual(MP.signalCalls('2026-12-18',sg,d,now)[0].L,224.5,'no ladder: even .5');
 const lad=new Map([['5',[221.5,223.5,225.5,227.5]]]);assert.strictEqual(MP.signalCalls('2026-12-18',sg,d,now,lad)[0].L,223.5,'odd ladder: the harder strike on it');
 const b={id:'mod-nba-5-u',gid:'5',gt:'2026-12-19T01:00Z',pre:true,rule:{L:224.5}};assert.strictEqual(MP.offLadder(b,lad,now),true);assert.strictEqual(MP.offLadder({...b,rule:{L:223.5}},lad,now),false);
 assert.strictEqual(MP.offLadder(b,lad,Date.parse('2026-12-19T02:00Z')),false,'after the tip: kept');assert.strictEqual(MP.offLadder(b,new Map(),now),false,'no ladder: kept');
 console.log('ladders ok')}
