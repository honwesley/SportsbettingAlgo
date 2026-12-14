// Sports Algo lab, part 6 of 7: Bet tracker, bet ticket, settling, the bet file.
// The lab is split across js/pages/lab/*.js. They share one scope and must load in the order lab.html lists them.
// ---------- Bet tracker (bets.js): log bets, settle them from the final score, see how the model is really doing ----------
let BETS=BT.load(),BTD=BT.loadDel();const BTV={f:'all',sure:null,swept:0,flash:null,lim:20,day:null,src:'mine'};
// the Bets tab shows your bets or, read-only, the paper picks (every line Live Picks and the recorder took; js/core/paper.js)
const btPaper=()=>BTV.src==='paper',btSrc=()=>btPaper()?PB.shown(PB.load()):BETS;
// the tracker shows one day at a time (today to start); every day and the all-time numbers are on the Profile page
const dayKey=v=>ptKey(v);
const btToday=()=>dayKey(Date.now());
const btShift=(k,n)=>ptShift(k,n);
const btSave=()=>{BT.save(BETS);BT.saveDel(BTD);btRender();bfQueue()};
function btBtn(id,txt,label){const f=BTV.flash,on=f&&f.label===label&&Date.now()-f.t<5000;return `<button type="button" class="btn sm${on?' done':''}" id="${id}">${on?(f.dup?'Already logged':'Logged ✓ · see Bets'):txt}</button>`}
function btState(){const N=R.N,v=id=>$(id).value.trim()||'0';const per=$('period').selectedOptions[0];
 if(isMLB()){const p=$('period').value,o=+$('outs').value||0,b=+$('bases').value&7,top=$('half').value!=='bot',n=+p||0;return `${N.a} ${v('as')}, ${N.h} ${v('hs')} · ${p==='0'?'Pregame':p==='99'?'Final':o>=3?`${top?'Mid':'End'} ${ORDN(n)}`:`${top?'Top':'Bot'} ${ORDN(n)} · ${o} out${o===1?'':'s'}${b?` · on ${[b&1?'1st':'',b&2?'2nd':'',b&4?'3rd':''].filter(Boolean).join(', ')}`:''}`}`}
 if(isMMA())return `${per?per.text:''}${+$('period').value>0&&+$('period').value<=mmaR()?' · '+($('clock').value||'5:00')+' left':''}${(+v('as')||+v('hs'))?` · your card ${N.h} ${v('hs')}, ${N.a} ${v('as')}`:''}`.trim();return `${N.a} ${v('as')}, ${N.h} ${v('hs')} · ${per?per.text:''}${isHT()?'':' '+($('clock').value||'')}`.trim()}
function btAdd(x,rule,label,ct,src,tk){const I=R.I,N=R.N,now=Date.now(),gid=rule&&rule.m==='parlay'?null:LF.id&&LF.sp===st.sport?LF.id:null;
 if(!rule||!x||!isFinite(x.cost))return;
 const dup=BETS.some(b=>b.label===label&&b.gid===gid&&Math.abs(b.listed-x.listed)<1e-9&&now-Date.parse(b.at)<120e3);
 if(!dup){const stake=Math.round(Math.max(0,(I.bank||0)*(x.kelly||0)*(I.kelly||0))*100)/100;
  BETS.unshift({id:now.toString(36)+Math.random().toString(36).slice(2,6),at:new Date(now).toISOString(),sp:st.sport,gid,gt:gid?LF.t:null,away:N.a,home:N.h,label,rule,
   listed:x.listed,cost:x.cost,mp:x.mp,fair:isFinite(x.fair)?x.fair:null,edge:x.edge,power:isFinite(x.power)?x.power:x.score,stake:tk?tk.stake:stake,qty:tk?tk.qty:undefined,mdl:tk&&tk.mdl===false?false:true,state:btState(),pre:!!gid&&(LF.st==='pre'||(LF.st==='wait'&&Date.parse(LF.t)>now)),mode:st.mode,ct:ct||null,src:src||'rec',mod:new Date(now).toISOString()});
  BT.save(BETS);bfQueue();if(KS.raw&&gid)btMarket(KS.raw)}
 BTV.flash={label,t:now,dup};btRender();update();setTimeout(()=>{if(BTV.flash&&BTV.flash.t===now){BTV.flash=null;update()}},5100)}
$('slip').addEventListener('click',e=>{if(!e.target.closest('#logBet'))return;const b=R.cur,I=R.I;if(!b)return;
 btTicket({...b},BT.ruleFromSide(b.key,b.yes,I.spLine,I.totLine,st.mode==='yn'),b.label,st.mode==='yn'?(b.yes?'yes':'no'):null,'rec')});
$('rOut').addEventListener('click',e=>{if(!e.target.closest('#logRate')||!R.rate)return;const{x,desc,m,pk,line,side,yn,lo,hi}=R.rate;
 btTicket({...x,listed:R.I.rPrice,power:x.score},BT.ruleFromRate(m,pk,line,side,yn,lo,hi),desc,yn?side:null,'rate')});
// ---------- the bet ticket: price, stake and contracts before a bet is logged ----------
// A contract pays $1 if it wins. Any two of price, stake and contracts set the third: the field you
// touched longest ago is the one worked out (it's marked "auto").
const TK={a:null,order:['s','p'],p0:NaN};
const TKF={p:'tkP',s:'tkS',c:'tkC'};
function btTicket(x,rule,label,ct,src){const own=src==='other'||src==='parlay';if(!rule||!x||(!own&&!isFinite(x.cost)))return;const I=R.I,N=R.N;
 const stake=Math.round(Math.max(0,(I.bank||0)*(x.kelly||0)*(I.kelly||0))*100)/100;
 TK.a={x,rule,label,ct,src};TK.order=['s','p'];TK.p0=isFinite(x.listed)?Math.round(x.listed*1000)/10:NaN;
 $('tktB').textContent=label;$('tktG').textContent=src==='parlay'?`Parlay · ${rule.legs.length} legs`:`${N.a} @ ${N.h} · ${btState().split(' · ').slice(1).join(' · ')||GL.NAME[st.sport]}`;
 $('tkP').value=isFinite(TK.p0)?TK.p0:'';$('tkS').value=stake>0?stake.toFixed(2):'';$('tkC').value='';
 $('tkHint').textContent=own?'Enter the price you got. The model doesn’t price this, so it’s logged as your own pick.':`The listed price. Change it to what you actually paid.${I.fee>0?` The ${(I.fee*100).toFixed(1)}¢ fee only counts toward the edge, not what you paid.`:''}`;
 $('tkM').closest('.tkt-mp').hidden=own;tkPick(x);if(own)$('tkM').checked=false;tkCalc();setTimeout(()=>{if(own&&!isFinite(TK.p0)){$('tkP').focus()}},0);const d=$('tkt');if(typeof d.showModal==='function')d.showModal();else d.setAttribute('open','');setTimeout(()=>{if(isFinite(TK.p0)){$('tkS').focus();$('tkS').select()}},0)}
// Model pick: on when the lab is following this game and the model backs the bet; off (with the reason) otherwise
function tkPick(x){const here=LF.id&&LF.sp===st.sport,fresh=here&&(LF.st==='pre'||LF.st==='wait'||(LF.st==='live'&&LF.on&&Date.now()-LF.last<180e3));let why='';
 if(!here)why="Off: no game is loaded in the lab, so the model's numbers may not be this game's. Turn it on if you typed in the score and went by the model.";
 else if(LF.st==='final')why='Off: this game is over.';
 else if(!fresh)why="Off: the live feed is paused or out of date, so the model may be working from an old score.";
 else if(isFinite(x.edge)&&x.edge<=0)why="Off: the model doesn't back this bet (no edge at this price).";
 $('tkM').checked=!why;$('tkMWhy').textContent=why||'On: the lab is following this game, so this is graded as the model’s pick.'}
$('tkM').addEventListener('change',()=>{$('tkMWhy').textContent=$('tkM').checked?'Counts toward the model stats.':'Your own pick: counts for P&L, left out of the model stats.'});
function tkCalc(){const auto=['p','s','c'].find(k=>!TK.order.includes(k)),v=k=>num($(TKF[k]).value);let p=v('p')/100,s=v('s'),c=v('c');
 if(auto==='c')$('tkC').value=p>0&&s>=0&&isFinite(s)?+(s/p).toFixed(2):'';
 else if(auto==='s')$('tkS').value=p>0&&isFinite(c)?(c*p).toFixed(2):'';
 else $('tkP').value=c>0&&isFinite(s)?+(s/c*100).toFixed(2):'';
 for(const k of['p','s','c'])$(TKF[k]).closest('label').classList.toggle('auto',k===auto);
 p=v('p')/100;s=v('s');c=v('c');const ok=p>0&&p<1&&s>0&&c>0;$('tkGo').disabled=!ok;
 $('tkO').innerHTML=ok?`<span>If it wins <b class="pos">+${money(c-s)}</b><small>pays ${money(c)}</small></span><span>If it loses <b class="neg">${money(-s)}</b><small>${pct(s/c)} · ${toAm(s/c)} per contract</small></span>`:'<span class="cap">Enter a price from 0 to 100¢ and a stake or number of contracts.</span>'}
$('tktF').addEventListener('input',e=>{const k=Object.keys(TKF).find(k=>TKF[k]===e.target.id);if(!k)return;TK.order=[k,...TK.order.filter(x=>x!==k)].slice(0,2);tkCalc()});
$('tkX').addEventListener('click',()=>$('tkt').close());
$('tktF').addEventListener('submit',e=>{e.preventDefault();const A=TK.a;if(!A)return;const p=num($('tkP').value)/100,s=num($('tkS').value),c=num($('tkC').value);if(!(p>0&&p<1&&s>0&&c>0))return;
 const I=R.I,paid=Math.round(s/c*1e4)/1e4,x={...A.x,listed:paid,cost:paid};
 if(isFinite(x.mp))x.edge=x.mp-paid-(I.fee||0); // the fee is only a margin for the edge; P&L uses what you paid
 $('tkt').close();if(A.src==='parlay')plSet([]);btAdd(x,A.rule,A.label,A.ct,A.src,{stake:Math.round(s*100)/100,qty:Math.round(c*1e4)/1e4,mdl:$('tkM').checked})});
function btSettleGame(sp,gid,as,hs,j,x){const n=BT.settleGame(sp,gid,as,hs,j,x);if(n){BETS=BT.load();BTD=BT.loadDel();btRender();bfQueue()}return n}
// where the market went after the bet: the last price before the start for pregame bets, the price 5 minutes later for live bets
function btMarket(d){if(!KS.ev||(!d&&!KS.dk))return;let n=0;const now=Date.now();
 for(const b of BETS){if(b.res||b.gid!==LF.id||b.sp!==LF.sp||!b.rule)continue;const q=KS.src==='dk'?dkQuote(KS.dk,b.rule):KX.quote(d,KS.ev,b.rule);if(!isFinite(q))continue;
  if(b.pre){if((LF.st==='pre'||LF.st==='wait')&&(!b.mk||b.mk.p!==q)){b.mk={p:q,at:new Date(now).toISOString(),k:'start'};b.mod=b.mk.at;n++}}
  else if(!b.mk&&now-Date.parse(b.at)>=5*60e3){b.mk={p:q,at:new Date(now).toISOString(),k:'5m'};b.mod=b.mk.at;n++}}
 if(n)btSave()}
// the closing line next to a pregame bet (BT.clv): the line or no-vig price it closed at and how far the bet beat it
function btClose(b){const v=BT.clv(b);if(!v)return'';const c=v.close,m=b.rule.m,sg=x=>(x>0?'+':x<0?'−':'')+Math.abs(x);
 const at=m==='ml'?`${pct(c.f)} no-vig`:m==='tot'?String(c.L):sg(c.L);
 const by=v.pts!=null&&Math.abs(v.pts)>1e-9?`${sg(v.pts)} pt${Math.abs(v.pts)===1?'':'s'}`:isFinite(v.pp)?`${pp(v.pp)} pts of price`:'even';
 const word=v.beat===true?'Beat the close':v.beat===false?'Worse than the close':'Matched the close';
 return `<span class="${v.beat===true?'up':v.beat===false?'dn':''}" title="${esc(word)}: ${esc(c.src||'the book')} closed at ${esc(at)}${isFinite(c.p)&&m!=='ml'?` (${toAm(c.p)})`:''}, the last pregame line. Points beat the close on a better line; on the same line, the no-vig close price against what you paid.">${v.beat===true?'✓ ':''}Close ${esc(at)} (${by})</span>`}
// settle bets on games that aren't open in the lab
async function btSweep(){if(Date.now()-BTV.swept<60e3)return;BTV.swept=Date.now();await BT.sweep()}
function btRender(){const box=$('btList');if(!box)return;const open=BETS.filter(b=>!b.res).length;$('btCount').textContent=open;$('btCount').hidden=!open;
 if($('p_bets').hidden)return;
 const PP=btPaper(),SRC=btSrc(),word=PP?'paper pick':'bet';document.querySelectorAll('#btSrc button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.src===BTV.src));$('bf').style.display=PP?'none':'';
 // This game: every bet (or paper pick) on the game loaded in the lab, whatever day; parlays count if a leg is on it
 const G=typeof LF!=='undefined'&&LF.id?{sp:LF.sp,id:String(LF.id)}:null,onG=b=>G&&(b.sp===G.sp&&String(b.gid)===G.id||BT.isParlay(b)&&b.rule.legs.some(l=>l.sp===G.sp&&String(l.gid)===G.id));
 if(BTV.f==='game'&&!G)BTV.f='all';$('btGameF').disabled=!G;$('btGameF').title=G?`Bets on ${names().a} vs ${names().h}, any day`:'Load a game to see its bets';
 if(!BTV.day)BTV.day=btToday();const GM=BTV.f==='game',today=BTV.day===btToday(),DAY=GM?SRC.filter(onG):SRC.filter(b=>BT.dayOf(b)===BTV.day);
 if(document.activeElement!==$('btDate'))$('btDate').value=BTV.day;$('btNext').disabled=today;$('btToday').hidden=today;
 const dl=new Date(BTV.day+'T20:00Z').toLocaleDateString([],{weekday:'long',month:'short',day:'numeric'});
 const otherOpen=SRC.filter(b=>!b.res&&BT.dayOf(b)!==BTV.day),od=[...new Set(otherOpen.map(b=>BT.dayOf(b)))].sort().reverse();
 $('btDayH').innerHTML=GM?`<b>${esc(names().a)} vs ${esc(names().h)}</b> · ${DAY.length} ${word}${DAY.length===1?'':'s'} on this game`:`<b>${today?'Today':esc(dl)}</b> · ${DAY.length} ${word}${DAY.length===1?'':'s'}${PP?(D=>` · started <b>${D.start}</b>, ${D.word} <b>${D.end}</b> <b class="${D.cls}">(${D.pct})</b>`)(PB.dayLine(PB.day(BTV.day,SRC),today)):''}${otherOpen.length?` · <span class="bt-oth">${otherOpen.length} open from ${od.slice(0,3).map(k=>`<button type="button" data-day="${k}">${esc(new Date(k+'T20:00Z').toLocaleDateString([],{month:'short',day:'numeric'}))}</button>`).join(', ')}</span>`:''} · <a href="profile.html${PP?'?paper':''}">Every day on your profile →</a>`;
 const S=BT.summary(DAY),done=S.w+S.l+S.p,cls=v=>v>0?'pos':v<0?'neg':'';
 const T=BT.stats(DAY),sg=v=>v>0?'+'+money(v):money(v),rrTxt=v=>isFinite(v)?v.toFixed(2)+' : 1':'—';
 $('btSum').innerHTML=SRC.length?`<div><small>P&amp;L</small><strong class="${cls(T.profit)}">${done?sg(T.profit):'—'}</strong><span>${done?`ROI ${isFinite(T.roi)?pp(T.roi)+'%':'—'} on ${money(T.staked)}`:'Nothing settled yet'}</span></div>
  <div><small>Win rate</small><strong class="${isFinite(T.win_rate)&&isFinite(T.break_even_win_rate)?cls(T.win_rate-T.break_even_win_rate):''}">${pct(T.win_rate)}</strong><span>${T.wins}–${T.losses}${T.pushes?'–'+T.pushes:''}${isFinite(T.break_even_win_rate)?` · break-even ${pct(T.break_even_win_rate)}`:''}</span></div>
  <div title="Average profit per $1 staked when a bet wins. Profit factor is money won divided by money lost."><small>Reward : Risk</small><strong>${rrTxt(T.avg_reward_to_risk)}</strong><span>profit factor ${isFinite(T.profit_factor)?T.profit_factor.toFixed(2):T.profit_factor===Infinity?'∞':'—'}</span></div>
  <div title="What the model expected these bets to make, given their prices. Actual minus expected is luck (or a model that's off)."><small>Model expected</small><strong class="${cls(T.expected_profit)}">${isFinite(T.expected_profit)?sg(T.expected_profit):'—'}</strong><span>${isFinite(T.expected_profit)&&done?(T.profit>=T.expected_profit?`actual ${money(T.profit-T.expected_profit)} above`:`actual ${money(T.expected_profit-T.profit)} below`):'avg edge '+(isFinite(T.avg_edge)?pp(T.avg_edge)+' pts':'—')}</span></div>
  <div title="The biggest drop from a high point in running profit."><small>Max drawdown</small><strong class="${T.max_drawdown>0?'neg':''}">${done?money(-T.max_drawdown).replace('$0.00','$0'):'—'}</strong><span>${S.open} open${S.risk?` · ${money(S.risk)} at risk`:''}</span></div>
  <div title="Kalshi's price for your side after you bet: the last price before the start for pregame bets, the price 5 minutes later for live bets."><small>Beat the market</small><strong>${isFinite(S.beat)?pct(S.beat):'—'}</strong><span>${S.mvN?`avg ${pp(S.avgMove)} pts · ${S.mvN} bet${S.mvN>1?'s':''}`:'Kalshi price after you bet'}</span></div>
  <div title="Pregame bets against the sportsbook's closing line (DraftKings via ESPN, the last line before the start): a better line, or the same line at a better price than the no-vig close. Over many bets, beating the close is the surest sign of real edge."><small>Beat the close</small><strong class="${isFinite(S.beatClose)?cls(S.beatClose-.5):''}">${isFinite(S.beatClose)?pct(S.beatClose):'—'}</strong><span>${S.clN?`${S.cl} of ${S.clN} pregame bet${S.clN>1?'s':''}${isFinite(S.avgClvPts)?` · avg ${S.avgClvPts>=0?'+':'−'}${Math.abs(S.avgClvPts).toFixed(1)} pts`:''}`:'Pregame bets, once the game starts'}</span></div>`:'';
 const C=[];
 $('btCal').innerHTML=C.length?`<p class="bt-calh">Model vs results</p><table class="bt-cal"><thead><tr><th>Model said</th><th>Bets</th><th>Model avg</th><th>Won</th></tr></thead><tbody>${C.map(c=>`<tr><td>${c.name}</td><td>${c.n}</td><td>${pct(c.model)}</td><td class="${c.actual>=c.model?'pos':'neg'}">${pct(c.actual)}</td></tr>`).join('')}</tbody></table><p class="cap">${done<50?`Only ${done} settled. This starts to mean something after about 50 to 100 bets.`:'If Won keeps landing under Model avg, the model is too confident.'}</p>`:'';
 document.querySelectorAll('#btF button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===BTV.f));
 const list=DAY.filter(b=>BTV.f==='open'?!b.res:BTV.f==='done'?!!b.res:true);
 $('btPrev').closest('.bt-day').style.opacity=GM?'.45':'';
 if(!list.length){box.innerHTML=`<p class="bt-empty">${GM?`No ${word}s on this game yet.`:DAY.length?'Nothing here.':PP?`No paper picks on ${today?'this day yet':esc(dl)}. Live Picks and the recorder take them while games are on.`:today?'No bets yet today. Press <b>Log this bet</b> on the Recommended Bet, or <b>Log this line</b> in Rate a Line.':`No bets on ${esc(dl)}.`}</p>`;return}
 const when=s=>{const d=new Date(s);return isNaN(d)?'':d.toLocaleDateString([],{month:'short',day:'numeric'})+', '+d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})};
 const more=list.length-BTV.lim;
 box.innerHTML=list.slice(0,BTV.lim).map(b=>{const res=b.res,tag=!res?'<span class="bt-r">Open</span>':res==='void'?'<span class="bt-r">Void</span>':`<span class="bt-r ${res}">${res==='win'?'Won':res==='loss'?'Lost':'Push'} ${(b.pnl||0)>0?'+'+money(b.pnl):money(b.pnl||0)}</span>`;
  const mv=b.mk&&isFinite(b.mk.p)?b.mk.p-b.listed:NaN;
  const q=BT.qtyOf(b);
  const k=[`<span>Price ${pct(b.cost)} · ${toAm(b.cost)}</span>`,res?`<span>${+q.toFixed(2)} contracts · stake ${money(+b.stake||0)}</span>`:`<span>To win ${money(q-(+b.stake||0))}</span>`,`<span>Model ${pct(b.mp)}</span>`,isFinite(b.edge)?`<span>Edge ${pp(b.edge)}</span>`:'',
   isFinite(mv)?`<span class="${mv>0?'up':mv<0?'dn':''}" title="${b.mk.k==='start'?'Last Kalshi price before the start':'Kalshi price 5 minutes after the bet'}">${b.mk.k==='start'?'At start':'5 min later'} ${pct(b.mk.p)} (${pp(mv)})</span>`:'',btClose(b)].join('');
  const act=PP?`<span class="cap">${b.fin?b.fin.how?`${esc(b.fin.hs>b.fin.as?b.home:b.fin.as>b.fin.hs?b.away:'No winner')} · ${esc(b.fin.how)}`:`Final ${esc(b.away)} ${b.fin.as}, ${esc(b.home)} ${b.fin.hs}`:res?'':'Settles itself from the final score'}</span>`:!res?`<span class="bt-q"><label>Price ¢<input class="bt-in" data-k="p" inputmode="decimal" value="${+(b.cost*100).toFixed(2)}"></label><label>Stake $<input class="bt-in" data-k="s" inputmode="decimal" value="${+b.stake||0}"></label><label>Contracts<input class="bt-in" data-k="c" inputmode="decimal" value="${+q.toFixed(2)}"></label></span><button data-act="win">Won</button><button data-act="loss">Lost</button><button data-act="push">Push</button>`
   :`<span class="cap">${b.fin?b.fin.how?`${esc(b.fin.hs>b.fin.as?b.home:b.fin.as>b.fin.hs?b.away:'No winner')} · ${esc(b.fin.how)}`:`Final ${esc(b.away)} ${b.fin.as}, ${esc(b.home)} ${b.fin.hs}`:'Settled by hand'}</span><button data-act="reopen">Reopen</button>`;
  const legs=BT.isParlay(b)?`<ol class="bt-legs">${b.rule.legs.map((l,i)=>`<li class="${l.res||''}"><span>${esc(l.label)}${l.away&&l.home?(l.gid&&l.sp?`<button type="button" class="bt-go sm" data-act="leggame" data-leg="${i}" title="Open this game in the lab">${esc(`${l.away} @ ${l.home}`)} <i aria-hidden="true">›</i></button>`:`<small>${esc(`${l.away} @ ${l.home}`)}</small>`):''}</span><em>${l.res?{win:'Won',loss:'Lost',push:'Push'}[l.res]||l.res:'Open'}</em>${b.res&&!l.res?'':`<span class="bt-lg">${['win','loss','push'].map(r=>`<button type="button" data-act="leg" data-leg="${i}" data-r="${r}" aria-pressed="${l.res===r}" title="Mark this leg ${r==='win'?'won':r==='loss'?'lost':'pushed'}">${r==='win'?'✓':r==='loss'?'✗':'P'}</button>`).join('')}</span>`}</li>`).join('')}</ol>`:'';
  return `<div class="bt" data-id="${b.id}"><div class="bt-h"><b>${esc(b.label)}</b>${PP?`<span class="pk on" title="A paper pick: recorded by Live Picks or the recorder, ${isFinite(b.power)?`power ${b.power}`:''}">Paper${isFinite(b.power)&&b.power!=null?` · ${b.power}`:''}</span>`:''}<button type="button"${PP?' hidden':''} class="pk${BT.isModel(b)?' on':''}" data-act="pk" aria-pressed="${BT.isModel(b)}" title="${BT.isModel(b)?'Counts toward the model stats. Click if you didn’t go by the model.':'Your own pick: left out of the model stats. Click if you went by the model.'}">${BT.isModel(b)?'Model pick':'Own pick'}</button>${tag}</div><div class="bt-m">${BT.isParlay(b)?`Parlay · ${b.rule.legs.length} legs`:b.gid&&b.sp?`<button type="button" class="bt-go" data-act="game" title="Open this game in the lab">${(GL.NAME[b.sp]||b.sp).toUpperCase()} · ${esc(b.away)} @ ${esc(b.home)} <i aria-hidden="true">›</i></button>`:`${(GL.NAME[b.sp]||b.sp).toUpperCase()} · ${esc(b.away)} @ ${esc(b.home)}`} · ${when(b.at)}${b.state?` · ${esc(b.state.split(' · ').slice(1).join(' · '))}`:''}</div>${legs}<div class="bt-k">${k}</div><div class="bt-a">${act}${PP?'':`<button class="del${BTV.sure===b.id?' sure':''}" data-act="del">${BTV.sure===b.id?'Remove?':'Remove'}</button>`}</div></div>`}).join('')+(more>0?`<button type="button" class="btn sm bt-more" id="btMore">Show ${Math.min(20,more)} more (${more} left)</button>`:'')}
$('btSrc').addEventListener('click',e=>{const b=e.target.closest('button[data-src]');if(!b||b.dataset.src===BTV.src)return;BTV.src=b.dataset.src;BTV.lim=20;BTV.sure=null;btRender()});
window.addEventListener('sa-paper',()=>{if(btPaper())btRender()});
$('btList').addEventListener('click',e=>{if(e.target.closest('#btMore')){BTV.lim+=20;btRender();return}const a=e.target.closest('[data-act]');if(!a)return;const id=a.closest('.bt').dataset.id,act=a.dataset.act;
 // paper picks are read-only here: only their game links work
 if(btPaper()){const p=btSrc().find(x=>x.id===id);if(p&&act==='game'&&p.gid){if(typeof LF!=='undefined'&&LF.id&&String(LF.id)===String(p.gid)){setTab('state');window.scrollTo({top:0,behavior:'smooth'});return}a.classList.add('busy');a.innerHTML='Opening…';GL.openBet(p)}return}
 const b=BETS.find(x=>x.id===id);if(!b)return;
 if(act==='del'){if(BTV.sure===id){BETS=BETS.filter(x=>x.id!==id);BTD.push({id,deleted_at:new Date().toISOString()});BTV.sure=null}else{BTV.sure=id;setTimeout(()=>{if(BTV.sure===id){BTV.sure=null;btRender()}},4000)}btSave();return}
 BTV.sure=null;
 // the bet's game (or a parlay leg's): the one already loaded just switches to Current State; another one opens in the lab
 if(act==='game'||act==='leggame'){const t=act==='game'?b:b.rule&&b.rule.legs[+a.dataset.leg];if(!t||!t.gid)return;
  if(typeof LF!=='undefined'&&LF.id&&String(LF.id)===String(t.gid)){setTab('state');window.scrollTo({top:0,behavior:'smooth'});return}
  a.classList.add('busy');a.innerHTML='Opening…';GL.openBet(t);return}
 if(act==='leg'){const i=+a.dataset.leg,l=b.rule.legs[i];BT.setLeg(b,i,l&&l.res===a.dataset.r?null:a.dataset.r);btSave();return}if(act==='pk'){b.mdl=!BT.isModel(b);b.mod=new Date().toISOString();btSave();return}if(act==='reopen')BT.reopen(b);else BT.settle(b,act,null);btSave()});
// an open bet's price, stake or contracts: price or stake keeps the price and works out contracts; contracts works out the stake
$('btList').addEventListener('change',e=>{if(!e.target.classList.contains('bt-in'))return;const b=BETS.find(x=>x.id===e.target.closest('.bt').dataset.id),v=num(e.target.value),k=e.target.dataset.k;if(!b||!isFinite(v)||v<0)return;
 if(k==='p'){if(!(v>0&&v<100))return;const c=v/100;b.cost=c;b.listed=c;if(isFinite(b.mp))b.edge=b.mp-c-(R.I.fee||0);b.qty=(+b.stake||0)/c}
 else if(k==='s'){b.stake=v;b.qty=b.cost>0?v/b.cost:undefined}
 else if(k==='c'){b.qty=v;b.stake=Math.round(v*b.cost*100)/100}
 b.mod=new Date().toISOString();btSave()});
$('btPrev').addEventListener('click',()=>{if(BTV.f==='game')BTV.f='all';BTV.day=btShift(BTV.day||btToday(),-1);BTV.lim=20;btRender()});
$('btNext').addEventListener('click',()=>{if(BTV.f==='game')BTV.f='all';const n=btShift(BTV.day||btToday(),1);if(n<=btToday()){BTV.day=n;BTV.lim=20;btRender()}});
$('btToday').addEventListener('click',()=>{if(BTV.f==='game')BTV.f='all';BTV.day=btToday();BTV.lim=20;btRender()});
$('btDate').addEventListener('change',()=>{if(BTV.f==='game')BTV.f='all';const v=$('btDate').value;if(/^\d{4}-\d{2}-\d{2}$/.test(v)){BTV.day=v>btToday()?btToday():v;BTV.lim=20;btRender()}});
$('btDayH').addEventListener('click',e=>{const b=e.target.closest('button[data-day]');if(b){BTV.day=b.dataset.day;BTV.lim=20;btRender()}});
$('btF').addEventListener('click',e=>{const b=e.target.closest('button[data-f]');if(b){BTV.f=b.dataset.f;BTV.lim=20;btRender()}});
$('btCsv').addEventListener('click',()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([BT.csv(btSrc())],{type:'text/csv'}));a.download=`sports-algo-${btPaper()?'paper':'bets'}_${new Date().toISOString().slice(0,10)}.csv`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)});
window.addEventListener('storage',e=>{if(e.key===BT.KEY){BETS=BT.load();BTD=BT.loadDel();btRender()}});
window.addEventListener('sa-bets',e=>{BETS=BT.load();BTD=BT.loadDel();btRender();const d=e.detail||{};if(d.file&&BFS){BF.dir=null;BF.h=d.file;BF.rem=null;bfSync()}else if(d.dir&&BFS&&!BF.h)bfInit();else bfQueue()});

// ---------- The bet file: every bet and result in sports-algo-bets.json (BETS_FORMAT.md) ----------
// In Chrome and Edge the file lives in Documents/SportbettingAlgo/Logs (kept out of git) and saves itself after every change;
// it's made there if it doesn't exist yet. Other browsers use Download and Load.
const BF={dir:null,h:null,st:'',err:'',last:0,timer:null,busy:false,again:false};
const BFS=BT.canFolder;
const bfKV=(()=>{let p;const db=()=>p||(p=new Promise((res,rej)=>{const r=indexedDB.open('lll',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
 return{get:k=>db().then(d=>new Promise((res,rej)=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})),
  set:(k,v)=>db().then(d=>new Promise((res,rej)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>res();t.onerror=()=>rej(t.error)}))}})();
function bfTake(o){const M=BT.merge(BETS,BTD,o.bets,o.deleted);BETS=M.bets;BTD=M.deleted;BT.save(BETS);BT.saveDel(BTD)}
// read the file, fold in anything new from it (another tab or device), then write the combined record back
async function bfSync(){if(!BF.h)return;if(BF.busy){BF.again=true;return}BF.busy=true;
 try{const t=await(await BF.h.getFile()).text();if(t.trim())bfTake(BT.fromFile(t));
  const w=await BF.h.createWritable();await w.write(JSON.stringify(BT.toFile(BETS,BTD),null,2)+'\n');await w.close();BF.last=Date.now();BF.st='ok';BF.err=''}
 catch(e){BF.st='err';BF.err=e&&e.name==='NotAllowedError'?'reconnect':e&&e.name==='NotFoundError'?'Your bet file isn’t where it was (moved or renamed). Press Connect bet file and choose it again (Documents/SportbettingAlgo/Logs).':e&&e.message||'Could not save the bet file.';if(BF.err==='reconnect')BF.st='reconnect'}
 BF.busy=false;btRender();bfUI();if(BF.again){BF.again=false;bfSync()}}
function bfQueue(){if(!BF.h)return;clearTimeout(BF.timer);BF.timer=setTimeout(bfSync,400)}
async function bfUse(dir){BF.dir=dir;BF.h=await PCHIP.fileOf({kind:'dir',h:dir});await bfSync()} // your profile folder: its files, read and written as one
// connect: reconnect the remembered file (one click), or pick it (Chrome asks once whether the site may save to it)
async function bfConnect(fresh){try{const r=fresh?null:await PCHIP.remembered();
  if(r){let p=await r.h.queryPermission({mode:'readwrite'});if(p!=='granted')p=await r.h.requestPermission({mode:'readwrite'});
   if(p==='granted'){if(r.kind==='file'){BF.dir=null;BF.h=r.h;await bfSync()}else await bfUse(r.h);return}}
  const f=await PCHIP.pickFile();BF.dir=f.dir||null;BF.h=f.h;if(f.write)await bfSync();else{BF.st='reconnect';bfUI()}}catch(e){if(!(e&&e.name==='AbortError')){BF.st='err';BF.err=e&&e.name==='NotFoundError'?'Your bet file isn’t where it was (moved or renamed). Choose it again: Documents/SportbettingAlgo/Logs.':e&&e.name==='SecurityError'?"The browser blocked folder access here. Open the site in its own Chrome tab and try again.":e&&e.name==='NotAllowedError'?"Folder access wasn't allowed. Press Connect bet file and choose Allow.":`Could not use that folder (${e&&e.message||'unknown error'}).`}bfUI()}}
async function bfInit(){if(!BFS){bfUI();return}try{const r=await PCHIP.remembered();if(r){if(r.kind==='dir')BF.dir=r.h;const p=await r.h.queryPermission({mode:'readwrite'});if(p==='granted'){if(r.kind==='file'){BF.dir=null;BF.h=r.h;await bfSync()}else await bfUse(r.h)}else{BF.st='reconnect';BF.rem=r}}}catch(e){}bfUI()}
// the bet-file row: one clear state at a time, with only the buttons that state needs
function bfUI(){const t=$('bfTxt');if(!t)return;const ago=s=>s<5?'just now':s<60?s+'s ago':Math.round(s/60)+' min ago';t.className='bf-t';
 const show=(save,con,load,dl)=>{$('bfSave').hidden=!save;$('bfCon').hidden=!con;$('bfLoad').hidden=!load;$('bfDl').hidden=!dl;$('bfCon').classList.toggle('bf-save',!save&&con)};
 if(!$('bfSave').classList.contains('done'))$('bfSaveTxt').textContent='Save now';
 if(BT.FRAMED){t.className='bf-t err';t.innerHTML=`This copy is running inside a preview, which can't open or save files on your computer, and its bets are kept apart from the real site's. Use the site itself for your bet file: <a href="${BT.SITE}lab.html" target="_blank" rel="noopener">honwesley.github.io/SportsbettingAlgo</a>.`;$('bfSaveTxt').textContent='Open the site ↗';show(true,false,false,false);return}
 if(!BFS){t.innerHTML=`${esc(BT.browserName)} can't save into a file by itself. <b>Save now</b> downloads <b>${BT.FILE}</b> (move it into SportbettingAlgo/Logs to replace the old one) and <b>Load file</b> brings one in. Open the site in Chrome to save automatically.`;show(true,false,true,false);return}
 if(BF.st==='ok'){t.innerHTML=`<span class="bf-on"></span>Saving automatically to ${BF.h&&BF.h.kind==='folder'?`your <b>${esc(BF.h.name)}</b> folder (one file per part of your profile)`:`<b>${esc(BF.h&&BF.h.name||BT.FILE)}</b>${BF.dir&&BF.dir.name?` in <b>${esc(BF.dir.name)}</b>`:''}`} · last saved ${ago(Math.round((Date.now()-BF.last)/1000))}.`;$('bfCon').textContent='Use another file';show(true,true,false,false);return}
 if(BF.st==='reconnect'){const r=BF.rem;t.innerHTML=`Not saving yet. Press <b>Reconnect</b> to load <b>${esc(r?PCHIP.fileLabel(r):BF.h&&BF.h.name||BT.FILE)}</b> and save every bet into it. Chrome asks once each time you open the site.`;$('bfCon').textContent='Reconnect';show(false,true,false,false);return}
 if(BF.st==='err'){t.className='bf-t err';t.textContent=BF.err;$('bfCon').textContent='Connect bet file';show(false,true,false,true);return}
 t.innerHTML=`Not saving yet. Connect <b>${BT.FILE}</b> (in Documents/SportbettingAlgo/Logs): your bets load from it and every bet saves into it automatically.`;$('bfCon').textContent='Connect bet file';show(false,true,false,false)}
$('bfCon').addEventListener('click',()=>bfConnect(BF.st==='ok'||BF.st==='err'));
// Save: write every bet into sports-algo-bets.json right now. Connects the file first if it isn't (Chrome, Edge);
// other browsers download the file instead.
const bfDownload=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(BT.toFile(BETS,BTD),null,2)+'\n'],{type:'application/json'}));a.download=BT.FILE;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)};
$('bfSave').addEventListener('click',async()=>{const b=$('bfSave'),t=$('bfSaveTxt');if(BT.FRAMED){window.open(BT.SITE+'lab.html','_blank','noopener');return}if(b.disabled)return;b.disabled=true;t.textContent='Saving…';let ok=false;
 try{if(!BFS){bfDownload();ok=true}else{if(!BF.h||BF.st!=='ok')await bfConnect(false);else{clearTimeout(BF.timer);await bfSync()}ok=BF.st==='ok'}}catch(e){}
 b.disabled=false;t.textContent=ok?(BFS?`Saved ${BETS.length} bet${BETS.length===1?'':'s'} ✓`:'Downloaded ✓'):'Save now';b.classList.toggle('done',ok);
 if(ok)setTimeout(()=>{t.textContent='Save now';b.classList.remove('done')},4000)});
$('bfDl').addEventListener('click',()=>bfDownload());
$('bfLoad').addEventListener('click',()=>$('bfIn').click());
$('bfIn').addEventListener('change',async e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;
 try{const o=BT.fromFile(await f.text()),n0=BETS.length;bfTake(o);btRender();bfQueue();const t=$('bfTxt');t.className='bf-t';t.textContent=`Read ${o.bets.length} bet${o.bets.length===1?'':'s'} from ${f.name}: ${BETS.length-n0>0?BETS.length-n0+' added':'all were already here'}. ${BETS.length} in the tracker now.`}
 catch(x){const t=$('bfTxt');t.className='bf-t err';t.textContent=x instanceof SyntaxError?`${f.name} isn't valid JSON, so it can't be read.`:x.message||"That isn't a Sports Algo bet file."}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&BF.h&&BF.st==='ok')bfSync()});
setInterval(()=>{if(BF.st==='ok'&&!$('p_bets').hidden)bfUI()},5000);

