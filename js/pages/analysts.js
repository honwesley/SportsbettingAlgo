// Sports Algo Building Site: Analysts (Wesley 2026-12-17). Each Mod model that clears the bar (tested win % more than
// 0.5 points above the 52% break-even: 50¢ + the 2¢ fee) is an "analyst" that backs lines in the nightly newsletter.
// Numbers come from the research files named on each card; update them here when a model is re-tested.
// The paper record is read from this browser's Mod paper picks (sa-paper, loaded from Logs/sports-algo-paper.json).
(()=>{
const BE=52;
const ANALYSTS=[
 {letter:'A',name:'Reset-Line Gap',model:'Quarter Pace',when:'Live, at each quarter break',
  what:'At a break, the "reset line" is what is banked plus the close\'s pace for the quarters left. When the live total sits well above it, the Under wins more often (and the Over when it sits below). Ladder legs on Kalshi alternate totals count here too.',
  rows:[['End of Q1, line 4.5 above reset',60.5,'4,331'],['Halftime, line 3 above reset',57.3,'4,331'],['End of Q3, line 3 above reset',63.0,'4,331']],
  tested:'Held out 2023–26 (fit on 2016–22) · model/intra-game/results/qp-reset-curve.md',
  caveat:'Graded against a stand-in live line: no historical live lines exist. Real books move off the reset for reasons (injuries, fouls), so this overstates the edge until recorded breaks confirm it.',
  paper:b=>/^qp-/.test(b.id)},
 {letter:'B',name:'Q3 Blowout Under',model:'Quarter Pace research',when:'Live, end of Q3',
  what:'After Q3, a 20+ point blowout where Q3 scored 8–15 under the close\'s quarter pace: take the Under.',
  rows:[['Held-out breaks (2023–26)',64.5,'76'],['Discovery breaks (2016–22)',62.0,'150']],
  tested:'Held out 2023–26 · model/intra-game/results/qp-research-2026-12-17.md',
  caveat:'Small sample, and it was the only survivor of about 3,000 slices tested, where one lucky survivor is expected. Paper only until it earns a record.',
  paper:b=>/^qpb-/.test(b.id)},
 {letter:'C',name:'Line Move',model:'Line Move',when:'Pregame, from the opener',
  what:'Predicts which way the total moves from the opener to the close. Taking that side at the opener when the predicted move is 1.5+ points.',
  rows:[['Predicted move 1.5+ (ROI +2.9%)',53.5,'655'],['Predicted move 2+ (ROI +5.4%)',54.8,'333']],
  tested:'Walk-forward 2023-24 on · line-move-picks.json backtest',
  caveat:'Measured as ROI holding the opener; the win % shown is that ROI at a 52¢ cost. Openers only exist from 2023-24.',
  paper:b=>/^mod-/.test(b.id)&&tags(b).includes('Line Move')},
 {letter:'D',name:'Strength of Teams',model:'Strength of Teams',when:'Pregame',
  what:'Top / middle / bottom tier matchups by record. The priced combos are top vs top Under and bottom home vs top Over.',
  rows:[['All games, lean 2+ (walk-forward)',53.1,'2,225'],['Top vs top Under',53.5,'1,084'],['Bottom home vs top Over',55.1,'799']],
  tested:'Walk-forward from 2017-18; combos over 2016–26 closing totals · wesley-tests/strength-of-teams',
  caveat:'The combo rates are all seasons, not held out. 2025-26 so far is 51.8%, under break-even.',
  paper:b=>/^mod-/.test(b.id)&&tags(b).includes('Strength of Teams')},
];
const OUT=[['Combined Net','52.4% at lean 2+ (n=2,845)',52.4],['Weak top-home Over (Strength of Teams combo)','52.2% (n=732)',52.2],
 ['The Straddle','best forward edge −2.6 pts after fees',null],['In-Range','−7.3¢ a pair in the forward check',null],['Team Scoring','~50% directional',null],['13 hypotheses re-test','none beat the close',null]];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const tags=b=>String(b&&b.notes||'').split(' · ')[0].split(' + ');
const sg=v=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1);
const money=v=>(v<0?'−':'')+'$'+Math.abs(v).toFixed(2);
let PAPER=[];try{const v=JSON.parse(localStorage.getItem('sa-paper')||'[]');PAPER=Array.isArray(v)?v.filter(b=>b&&/^(qp|qpb|mod)-/.test(String(b.id))&&!b.drop):[]}catch(e){}
function paperLine(a){const L=PAPER.filter(a.paper);if(!L.length)return`<div class="an-paper"><span>Paper</span><span>No paper picks in this browser yet. Load <code>Logs/sports-algo-paper.json</code> on Profile → Paper picks.</span></div>`;
 const w=L.filter(b=>b.res==='win').length,l=L.filter(b=>b.res==='loss').length,p=L.filter(b=>b.res==='push').length,o=L.filter(b=>!b.res).length,pnl=L.reduce((s,b)=>s+(+b.pnl||0),0),st=L.filter(b=>b.res).reduce((s,b)=>s+(+b.stake||0),0);
 return`<div class="an-paper"><span>Paper</span><b>${w}-${l}${p?'-'+p:''}</b><span>${L.length} pick${L.length===1?'':'s'}${o?` · ${o} open`:''}</span><b class="${pnl>0?'pos':pnl<0?'neg':''}">${pnl>=0?'+':''}${money(pnl)}</b><span>${st?`ROI ${sg(pnl/st*100)}%`:''}</span></div>`}
const best=a=>Math.max(...a.rows.map(r=>r[1]))-BE,low=a=>Math.min(...a.rows.map(r=>r[1]))-BE;
document.getElementById('anList').innerHTML=ANALYSTS.filter(a=>best(a)>0.5).map(a=>`<article class="an-card">
 <div class="an-top"><span class="an-av">${a.letter}</span><span class="an-nm"><small>Analyst ${a.letter} · ${esc(a.model)}</small><b>${esc(a.name)}</b></span>
  <span class="an-edge"><b>${low(a).toFixed(1)===best(a).toFixed(1)?sg(best(a)):`${sg(low(a))} to ${sg(best(a))}`}</b><small>edge, points</small></span></div>
 <p class="an-what">${esc(a.what)}</p>
 <table class="an-tbl"><thead><tr><th>Slice</th><th style="text-align:right">Win %</th><th style="text-align:right">Games</th><th style="text-align:right">Edge</th></tr></thead><tbody>
 ${a.rows.map(r=>`<tr><td>${esc(r[0])}</td><td class="n">${r[1].toFixed(1)}%</td><td class="n">${r[2]}</td><td class="e"${r[1]-BE>0.5?'':' style="color:var(--mute)"'}>${sg(r[1]-BE)}</td></tr>`).join('')}</tbody></table>
 <div class="an-row"><span class="an-chip">${esc(a.when)}</span><span class="an-chip paper">Paper tracked</span></div>
 ${paperLine(a)}
 <p class="an-note"><b>Tested:</b> ${esc(a.tested)}</p><p class="an-note"><b>Careful:</b> ${esc(a.caveat)}</p></article>`).join('');
document.getElementById('anOut').innerHTML=OUT.map(([n,t,v])=>`<li><b>${esc(n)}</b><span>${esc(t)}</span><span class="x">${v==null?'no edge':sg(v-BE)}</span></li>`).join('');
})();
