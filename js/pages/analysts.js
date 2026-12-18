// Sports Algo Building Site: Analysts (Wesley 2026-12-17). Each Mod model that clears the bar (tested win % more than
// 0.5 points above the 52% break-even: 50¢ + the 2¢ fee) is an "analyst" that backs lines in the nightly newsletter.
// Numbers come from the research files named on each card; update them here when a model is re-tested.
// The paper record is read from this browser's Mod paper picks (sa-paper, loaded from Logs/sports-algo-paper.json).
(()=>{
const BE=52;
// head: the headline number, always from real lines (actual book lines, held out or walk-forward). real:false means no
// real-line test exists yet. desk: on the desk only if head clears 0.5 on real lines; else "Watching" (no real test yet)
// or "Not on the desk (yet)" (a real test that fell short). rows: the supporting slices; real:false rows are stand-in tests.
const ANALYSTS=[
 {letter:'C',name:'Line Move',model:'Line Move',when:'Pregame, from the opener',
  what:'Predicts which way the total moves from the opener to the close. Taking that side at the opener when the predicted move is 1.5+ points.',
  head:{label:'Predicted 1.5+, held at the opener',win:53.5,n:'655',real:true},
  rows:[['Predicted move 1.5+ (ROI +2.9%)',53.5,'655',true],['Predicted move 2+ (ROI +5.4%)',54.8,'333',true]],
  tested:'Walk-forward on real openers and closes, 2023-24 on · line-move-picks.json backtest',
  caveat:'Measured as ROI holding the opener; the win % is that ROI at a 52¢ cost. Openers only exist from 2023-24.',
  paper:b=>/^mod-/.test(b.id)&&tags(b).includes('Line Move')},
 {letter:'D',name:'Strength of Teams',model:'Strength of Teams',when:'Pregame',
  what:'Top / middle / bottom tier matchups by record. The priced combos are top vs top Under and bottom home vs top Over.',
  head:{label:'All games, lean 2+, walk-forward vs the close',win:53.1,n:'2,225',real:true},
  rows:[['All games, lean 2+ (walk-forward)',53.1,'2,225',true],['Top vs top Under',53.5,'1,084','in'],['Bottom home vs top Over',55.1,'799','in']],
  tested:'Walk-forward from 2017-18 on real closing totals · wesley-tests/strength-of-teams',
  caveat:'The combo rows use every season, so they were seen while the combos were picked. 2025-26 so far is 51.8%, under break-even.',
  paper:b=>/^mod-/.test(b.id)&&tags(b).includes('Strength of Teams')},
 {letter:'B',name:'Q3 Blowout Under',model:'Quarter Pace research',when:'Live, end of Q3',
  what:'After Q3, a 20+ point blowout where Q3 scored 8–15 under the close\'s quarter pace: take the Under.',
  head:{label:'Real Kalshi prices ~90 s after Q3, 2025-26 on (ROI −18%)',win:45.0,be:55,n:'20',real:true},
  status:'short',statusLabel:'Real prices: not an edge',
  rows:[['Real Kalshi prices, avg cost 55¢ (ROI −18%)',45.0,'20',true,55],['Held-out 2023–26 vs a stand-in line',64.5,'76',false],['Discovery 2016–22 vs a stand-in line',62.0,'150',false]],
  rowsNote:'Real-price rows compare the win % with the average price paid (Robinhood fee included), not with 52%.',
  tested:'Kalshi 1-minute order books, 1,523 games Oct 2025 – Dec 2026, priced ~90 s after the quarter · model/intra-game/results/kalshi-backtest.md',
  caveat:'Failed on real prices: 9 of 20 won while paying 55¢. The stand-in rows were the one survivor of about 3,000 slices.',
  paper:b=>/^qpb-/.test(b.id)},
 {letter:'A',name:'Reset-Line Gap',model:'Quarter Pace',when:'Live, at each quarter break',
  what:'At a break, the "reset line" is what is banked plus the close\'s pace for the quarters left. When the live total sits well above it, take the Under (below it, the Over). Ladder legs on Kalshi alternate totals count here too.',
  head:{label:'Real Kalshi prices after Q3, gap 3+ (ROI +13.6%, but +14% to −2% by price minute, ~0% in 2026-27)',win:69.7,be:61.4,n:'142',real:true},
  status:'short',statusLabel:'Not proven: after Q3 at ⅛ Kelly',
  rows:[['After Q3, gap 3+ (ROI +13.6%)',69.7,'142',true,61.4],['Halftime, gap 3+ (ROI −9.3%)',50.6,'690',true,55.7],['After Q1, gap 4+ (ROI −0.4%)',62.3,'61',true,62.6],['Recorded breaks 12-14 to 12-16, 5-8',38.5,'13',true]],
  rowsNote:'Kalshi rows compare the win % with the average price paid (Robinhood fee included), not with 52%. The after-Q3 edge swings from +14% to −2% depending on the minute the price is read, and is about 0% in 2026-27.',
  tested:'Kalshi 1-minute order books, 1,523 games Oct 2025 – Dec 2026, priced ~90 s after each quarter, at the live rule thresholds · model/intra-game/results/kalshi-backtest.md',
  caveat:'Halftime and after Q1 lose on real prices. After Q3 looks good but depends on the minute the price is read and is flat this season, so after Q3 is staked at ⅛ Kelly on a +2.5 pt edge over the price (the median of the variants); Q1 and halftime stay at $0.',
  paper:b=>/^qp-/.test(b.id)},
];
const OUT=[['Combined Net','52.4% at lean 2+, walk-forward (n=2,845)',52.4],['Weak top-home Over (Strength of Teams combo)','52.2% (n=732)',52.2],
 ['The Straddle','best forward edge −2.6 pts after fees',null],['In-Range','−7.3¢ a pair in the forward check',null],['Team Scoring','~50% directional',null],['13 hypotheses re-test','none beat the close',null]];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const tags=b=>String(b&&b.notes||'').split(' · ')[0].split(' + ');
const sg=v=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1);
const money=v=>(v<0?'−':'')+'$'+Math.abs(v).toFixed(2);
let PAPER=[];try{const v=JSON.parse(localStorage.getItem('sa-paper')||'[]');PAPER=Array.isArray(v)?v.filter(b=>b&&/^(qp|qpb|mod)-/.test(String(b.id))&&!b.drop):[]}catch(e){}
function paperLine(a){const L=PAPER.filter(a.paper);if(!L.length)return`<div class="an-paper"><span>Paper</span><span>No paper picks in this browser yet. Load <code>Logs/sports-algo-paper.json</code> on Profile → Paper picks.</span></div>`;
 const w=L.filter(b=>b.res==='win').length,l=L.filter(b=>b.res==='loss').length,p=L.filter(b=>b.res==='push').length,o=L.filter(b=>!b.res).length,pnl=L.reduce((s,b)=>s+(+b.pnl||0),0),st=L.filter(b=>b.res).reduce((s,b)=>s+(+b.stake||0),0);
 return`<div class="an-paper"><span>Paper</span><b>${w}-${l}${p?'-'+p:''}</b><span>${L.length} pick${L.length===1?'':'s'}${o?` · ${o} open`:''}</span><b class="${pnl>0?'pos':pnl<0?'neg':''}">${pnl>=0?'+':''}${money(pnl)}</b><span>${st?`ROI ${sg(pnl/st*100)}%`:''}</span></div>`}
const statusOf=a=>a.status||(!a.head.real||a.head.win==null?'watch':a.head.win-BE>0.5?'desk':'short');
const card=a=>{const h=a.head,e=h.win==null?null:h.win-(h.be??BE),st=statusOf(a);
 return`<article class="an-card${st==='desk'?'':' an-dim'}">
 <div class="an-top"><span class="an-av">${a.letter}</span><span class="an-nm"><small>Analyst ${a.letter} · ${esc(a.model)}</small><b>${esc(a.name)}</b></span>
  <span class="an-edge"><b${e==null?' style="color:var(--mute)"':e<=0.5?' style="color:var(--bad,#ef4444)"':''}>${e==null?'—':sg(e)}</b><small>${e==null?'no real-line test yet':`pts over ${h.be??BE}${h.be!=null?'¢ avg price':'% break-even'} · ${esc(h.label)} · n=${h.n}`}</small></span></div>
 <p class="an-what">${esc(a.what)}</p>
 <table class="an-tbl"><thead><tr><th>Slice</th><th style="text-align:right">Win %</th><th style="text-align:right">Games</th><th style="text-align:right">Pts over break-even</th></tr></thead><tbody>
 ${a.rows.map(r=>`<tr${r[3]===true?'':' class="an-proxy"'}><td>${esc(r[0])}${r[3]===true?'':` <span class="an-chip">${r[3]==='in'?'not held out':'stand-in line'}</span>`}</td><td class="n">${r[1].toFixed(1)}%</td><td class="n">${r[2]}</td><td class="e"${r[3]===true&&(r[1]-(r[4]??BE))>0.5?'':(r[1]-(r[4]??BE))<=0.5?' style="color:var(--bad,#ef4444)"':' style="color:var(--mute)"'}>${sg((r[1]-(r[4]??BE)))}</td></tr>`).join('')}</tbody></table>${a.rowsNote?`<p class="an-note">${esc(a.rowsNote)}</p>`:''}
 <div class="an-row"><span class="an-chip ${st}">${a.statusLabel?esc(a.statusLabel):st==='desk'?'Real lines: clears 0.5':st==='watch'?'Watching: no real-line test yet':'Real lines: short so far'}</span><span class="an-chip">${esc(a.when)}</span><span class="an-chip paper">Paper tracked</span></div>
 ${paperLine(a)}
 <p class="an-note"><b>Tested:</b> ${esc(a.tested)}</p><p class="an-note"><b>Careful:</b> ${esc(a.caveat)}</p></article>`};
// letters follow the page order: desk first, then watching, then short
['desk','watch','short'].flatMap(k=>ANALYSTS.filter(a=>statusOf(a)===k)).forEach((a,i)=>{a.letter='ABCDEFGHIJ'[i]});
const grp=k=>ANALYSTS.filter(a=>statusOf(a)===k);
// Wesley 2026-12-17: every analyst sits on the desk; the status chip says how its real-line record stands
document.getElementById('anList').innerHTML=['desk','watch','short'].flatMap(grp).map(card).join('');
document.getElementById('anOut').innerHTML=OUT.map(([n,t,v])=>`<li><b>${esc(n)}</b><span>${esc(t)}</span><span class="x">${v==null?'no edge':sg(v-BE)}</span></li>`).join('');
})();
