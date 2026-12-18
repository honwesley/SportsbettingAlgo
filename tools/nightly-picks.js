#!/usr/bin/env node
// Sports Algo: the one Mod alert of the night (Wesley 2026-12-16). At midnight Pacific the Mac sends one notification
// (and the ntfy phone push, when "phone" is on in Logs/alerts.json): a newsletter of the day's pregame Mod picks, one line
// per pick, each backed by the Mod models that call it:
// Strength of Teams (straddle / inside combos), Muse's listed bets, Line Move (line direction), Combined Net, and any
// Mod model added to tools/mod-signals.js later. It also goes to your Telegram bot (tools/telegram.js), or without one by iMessage to text_to in Logs/alerts.json, with the PDF
// attached (the only text sent; "newsletter_text": false stops it). Quarter Pace calls are live, so they aren't in it.
// Line Move and Combined Net only show up once their files (line-move-picks.json, combined-net-picks.json) have the day.
//
// Try it:      node tools/nightly-picks.js --dry         (prints it, sends nothing)
// Send now:    node tools/nightly-picks.js --force       (even if tonight's already went out)
// Schedule it: bash tools/install-nightly.sh             (every night at 12:00 AM; undo with --remove)
// The PDF (its path ends the alert): page 1 the picks (game, line, models, price), page 2 yesterday's Mod paper results.
// Saved in Logs/newsletters/<day>.pdf. With terminal-notifier installed (brew install terminal-notifier), clicking the
// notification opens it.
// Options: --day 2026-12-17 (that day)   Off: "nightly": false in Logs/alerts.json
const fs=require('fs'),path=require('path'),vm=require('vm');
const R=require('./record-picks.js'),AL=require('./alerts.js'),MS=require('./mod-signals.js');
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0&&process.argv[i+1]&&!process.argv[i+1].startsWith('--')?process.argv[i+1]:d};
const DRY=process.argv.includes('--dry'),FORCE=process.argv.includes('--force');
const LOGS=path.dirname(R.FILE),ALERTS=path.join(LOGS,'alerts.json'),SENT=path.join(LOGS,'mod','nightly-sent.json');
const SITE='https://honwesley.github.io/SportsbettingAlgo/picks.html';
// which day: today (Pacific); a run in the last hour before midnight is about tomorrow
function dayFor(now,ptKey,ptShift){const h=+new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',hour:'numeric',hourCycle:'h23'}).format(now);
 const today=ptKey(now);return h>=23?ptShift(today,1):today}
const dayName=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});
// a newsletter: one line per pick (game and side), backed by every Mod model that calls it, e.g.
// "MIA @ MEM Under 228.5 · backed by Strength of Teams, Combined Net · take ask ≤ 49.5¢"
// the same game however a model spells it (WSH / WAS, spaces): one line per game and side
const ALIAS={WSH:'WAS',GS:'GSW',NY:'NYK',NO:'NOP',SA:'SAS',UTAH:'UTA'};
const gameKey=g=>String(g).toUpperCase().split('@').map(t=>{t=t.trim();return ALIAS[t]||t}).join('@');
// the newsletter's lines: one per game and side, with every model that backs it
function group(sigs){const by=new Map();
 for(const s of sigs){const k=s.pick||{},side=k.side==='over'?'Over':k.side==='under'?'Under':'',key=k.game&&side?gameKey(k.game)+':'+side:k.gid?k.gid+':'+side:String(s.title);
  const take=String(s.body||'').split('\n').find(l=>/^Take ask/.test(l));let c=by.get(key);
  if(!c){c={game:k.game||String(s.title).replace(/^Mod pick · /,'').replace(/ \((Line Move|Combined Net)\)$/,''),side,line:null,models:[],take:null,gid:k.gid||null,tip:k.tip||null,prob:NaN};by.set(key,c)}
  if(!c.models.includes(s.strategy))c.models.push(s.strategy);if(!isFinite(c.prob)&&isFinite(k.prob))c.prob=k.prob;if(!c.gid&&k.gid)c.gid=k.gid;if(!c.tip&&k.tip)c.tip=k.tip;
  // the line shown: a model's that quotes one (Strength of Teams, the listed bets) before Combined Net's model total
  if(k.line!=null&&(c.line==null||(take&&!c.take)))c.line=k.line;if(take&&!c.take)c.take=take.split(' · ')[0].replace('Take ask','take ask').replace(/(\d+(?:\.\d+)?)¢/,(x,v)=>Math.floor(+v)+'¢')} // whole cents, rounded down like every limit
 return[...by.values()]}
function compose(day,sigs,missing=[],pdf=null){const G=group(sigs);
 const L=G.map(c=>`• ${c.side?`${c.game} ${c.side}${c.line!=null?' '+c.line:''}`:c.game} · backed by ${c.models.join(', ')}${c.take?' · '+c.take:''}`);
 const title=`Mod picks · ${dayName(day)}`;
 const body=(L.length?L.join('\n'):'No pregame Mod picks for today yet.')+(missing.length?`\n(${missing.join(' and ')}: not posted for today yet)`:'')+'\nPrices and limits on Mod picks.'+(pdf?`\nPDF: ${pdf}`:'');
 return{title,body,n:L.length}}
// ---------- the PDF: page 1 tonight's picks (game, line, models, price), page 2 yesterday's Mod paper results ----------
const PURPLE='#7b2ff7',PINK='#ff2e63',INK='#1d1d24',SUB='#6b6b78',RULE='#e4e1ee',ZEBRA='#f7f5fc';
const c1=v=>isFinite(v)?Math.round(v*100)+'¢':'—',money=v=>(v<0?'-':'')+'$'+Math.abs(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const tipPT=t=>{try{return new Date(t).toLocaleTimeString('en-US',{timeZone:'America/Los_Angeles',hour:'numeric',minute:'2-digit'})+' PT'}catch(e){return''}};
function head(p,title,sub){p.rect(0,0,612,74,PURPLE).rect(0,70,612,4,PINK);p.text(40,40,title,{size:22,bold:true,color:'#ffffff'}).text(40,60,sub,{size:10,color:'#e9dcff'})}
// cols: [label, x, width, align]; rows: arrays of cells (strings); a cell {t, color, bold}
// cols: [label, x, width, align]; rows: arrays of cells (strings); a cell {t, color, bold}. o.next(): a new page when
// the rows run past the bottom (the header is drawn again there). Returns {y, p}: where it ended.
function table(p,y,cols,rows,o={}){const hdr=()=>{p.rect(36,y,540,22,'#efeaf9');for(const[c,x,w,al]of cols)p.text(al==='right'?x+w:x,y+15,c,{size:8.5,bold:true,color:SUB,align:al});y+=22};hdr();
 rows.forEach((r,i)=>{if(o.next&&y+24>676){p=o.next();y=40;hdr()}if(i%2)p.rect(36,y,540,24,ZEBRA);r.forEach((cell,j)=>{const[,x,w,al]=cols[j],v=typeof cell==='object'&&cell?cell:{t:cell};
   p.text(al==='right'?x+w:x,y+16,v.t==null?'':v.t,{size:v.size||9.5,bold:!!v.bold,color:v.color||INK,max:w,align:al})});y+=24;p.line(36,y,576,y,RULE)});
 if(!rows.length){p.text(44,y+18,o.empty||'Nothing yet.',{size:10,color:SUB});y+=28}return{y,p}}
// the analyst key at the bottom of every page: who A, B, C, D are (and Combined Net, which backs picks off the desk)
function keyFooter(p){const MP=require('./mod-paper.js');let y=680;p.line(36,y,576,y,RULE);y+=14;p.text(40,y,'THE ANALYSTS',{size:8,bold:true,color:SUB});
 for(const a of MP.ANALYSTS){y+=13;p.text(40,y,`${a.letter} · ${a.name}`,{size:8,bold:true,color:PURPLE}).text(150,y,a.key,{size:7.5,color:INK,max:426})}
 y+=13;p.text(40,y,MP.OFFDESK.name,{size:8,bold:true,color:SUB}).text(150,y,MP.OFFDESK.key,{size:7.5,color:SUB,max:426})}
// one set of columns for both pages (Wesley 2026-12-17): Game, Bet, Analyst, Price, Stake, Result, P&L
const COLS=[['GAME',44,92],['BET',140,66],['ANALYST',210,176],['PRICE',388,44,'right'],['STAKE',438,52,'right'],['RESULT',498,36],['P&L',530,40,'right']];
function pdfDoc(day,yd,G,price,results){const{PDF}=require('./pdf-lite.js'),d=new PDF(),MP=require('./mod-paper.js'),BK=MP.BANK;
 // page 1: tonight's picks, staked ¼ Kelly from the bankroll on the analysts' real-line win chance, whole contracts
 let p=d.page();head(p,`Mod picks · ${dayName(day)}`,`One line per pick, backed by every analyst that calls it · ¼ Kelly from ${money(BK).replace('.00','')} · made ${new Date().toLocaleString('en-US',{timeZone:'America/Los_Angeles',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})} PT`);
 const stake=c=>{const pr=price(c);if(!pr||!isFinite(pr.c)||!isFinite(c.prob))return{t:'—',color:SUB};const cost=pr.c/100+.02,f=Math.max(0,(c.prob-cost)/(1-cost))*.25,q=Math.floor(BK*f/cost+1e-9);
  return q<1?{t:'no edge',color:SUB}:money(q*cost)};
 let{y}=table(p,96,COLS,G.map(c=>{const pr=price(c);return[{t:c.game,bold:true},`${c.side}${c.line!=null?' '+c.line:''}`,c.models.map(MP.analystOfModel).join(' + '),pr?pr.t:'—',stake(c),{t:'Open',color:SUB},{t:'—',color:SUB}]}),{empty:'No pregame Mod picks for today yet.',next:()=>d.page()});
 p.text(40,y+20,'Price: the take-ask cap where the analyst has one, else DraftKings\' no-vig price ("DK"). Stake: at that price plus the 2¢ fee. Check the live ask on Mod picks.',{size:8,color:SUB,max:532});
 // page 2: yesterday's Mod paper results
 p=d.page();const R=results,K=R.filter(b=>+b.stake>0),T=R.length-K.length,w=K.filter(b=>b.res==='win').length,l=K.filter(b=>b.res==='loss').length,pu=K.filter(b=>b.res==='push').length,open=K.filter(b=>!b.res).length,pnl=R.reduce((s,b)=>s+(+b.pnl||0),0),staked=R.reduce((s,b)=>s+(+b.stake||0),0);
 head(p,`Yesterday · ${dayName(yd)}`,`Mod paper results · ¼ Kelly from ${money(BK).replace('.00','')} (after Q3: 1/8) on real-line edges · ${w}-${l}${pu?'-'+pu:''}${open?` · ${open} open`:''} · ${pnl>=0?'+':''}${money(pnl)} on ${money(staked)} staked${T?` · ${T} tracked at $0`:''}`);
 // a ladder (one Quarter Pace call over several strikes) reads as one call, then its legs
 const col=b=>b.res==='win'?'#14804a':b.res==='loss'?'#c62a47':SUB,cap=r=>r?r[0].toUpperCase()+r.slice(1):'Open';
 const rows=[],done=new Set();
 for(const b of R){const k=MP.ladderOf(b);
  if(!k){rows.push([{t:`${b.away} @ ${b.home}`,bold:true},b.label,MP.analystsOf(b),c1(+b.cost),+b.stake>0?money(+b.stake):{t:'track',color:SUB},{t:cap(b.res),color:+b.stake>0?col(b):SUB,bold:true},+b.stake>0?{t:b.res?(b.pnl>0?'+':'')+money(+b.pnl||0):'—',color:col(b)}:{t:'—',color:SUB}]);continue}
  if(done.has(k))continue;done.add(k);const L=R.filter(z=>MP.ladderOf(z)===k),lp=L.reduce((s,z)=>s+(+z.pnl||0),0),ls=L.reduce((s,z)=>s+(+z.stake||0),0),lw=L.filter(z=>z.res==='win').length,ll=L.filter(z=>z.res==='loss').length,lo=L.some(z=>!z.res);
  const lc=lo?SUB:lp>0?'#14804a':lp<0?'#c62a47':SUB;
  rows.push([{t:`${b.away} @ ${b.home}`,bold:true},`${b.rule.p==='o'?'Over':'Under'} ladder`,MP.analystsOf(b)+` · ${L.length} legs`,'',ls>0?money(ls):{t:'track',color:SUB},{t:lo?'Open':`${lw}-${ll}`,color:lc,bold:true},{t:lo?'—':(lp>0?'+':'')+money(lp),color:lc,bold:true}]);
  for(const z of L)rows.push([{t:'   leg',color:SUB},z.label,{t:'Kalshi alternate total',color:SUB},c1(+z.cost),+z.stake>0?money(+z.stake):{t:'track',color:SUB},{t:cap(z.res),color:col(z)},{t:z.res?(z.pnl>0?'+':'')+money(+z.pnl||0):'—',color:col(z)}])}
 ({y,p}=table(p,96,COLS,rows,{empty:'No Mod paper picks yesterday.',next:()=>d.page()}));
 if(y+46>676){p=d.page();y=40}
 y+=10;p.rect(36,y,540,30,'#f1ecfb');p.text(44,y+19,`Bankroll  ${money(BK)} to ${money(BK+pnl)}`,{size:11,bold:true,color:INK}).text(568,y+19,`${pnl>=0?'+':''}${money(pnl)}  (${staked?((pnl/staked)*100).toFixed(1):'0.0'}% ROI)`,{size:11,bold:true,color:pnl>=0?'#14804a':'#c62a47',align:'right'});
 for(const pg of d.pages)keyFooter(pg);
 return d}
async function main(){R.boot();const GL=vm.runInThisContext('GL'),ptKey=vm.runInThisContext('ptKey'),ptShift=vm.runInThisContext('ptShift');
 const{c}=AL.config(ALERTS);if(c.nightly===false&&!FORCE){console.log('The nightly Mod alert is off ("nightly": false in Logs/alerts.json).');return}
 const day=arg('day',dayFor(new Date(),ptKey,ptShift));
 let sent={};try{sent=JSON.parse(fs.readFileSync(SENT,'utf8'))||{}}catch(e){}
 if(sent[day]&&!FORCE&&!DRY){console.log(`Tonight's Mod alert for ${day} already went out.`);return}
 let games=[];try{games=(await GL.fetchDay('nba',day)).games||[]}catch(e){console.log("Couldn't reach ESPN for the NBA scoreboard: "+e.message)}
 let rows=[];try{rows=(await GL.standingsFull('nba')||[]).flatMap(x=>x.rows||[])}catch(e){}
 const lm=MS.readLineMove(),cn=MS.readCombinedNet(),has=(f)=>((f&&f.games)||[]).some(x=>MS.ptDay(x.kickoff)===day);
 const sigs=MS.signals({day,games,rows,lineMove:lm,combinedNet:cn});
 const missing=[!has(lm)?'Line Move':'',!has(cn)?'Combined Net':''].filter(Boolean);
 // the PDF: Logs/newsletters/<day>.pdf
 const MP=require('./mod-paper.js'),BT=vm.runInThisContext('BT'),yd=ptShift(day,-1),PDFF=path.join(LOGS,'newsletters',day+'.pdf');
 const price=g=>{if(g.take){const v=+(g.take.match(/(\d+)¢/)||[])[1];return{t:isFinite(v)?'<='+v+'¢':g.take,c:v}}const pg=g.gid&&MP.pregameLine(day,g.gid,MP.PGDIR,g.tip);if(!pg)return null;
  const v=Math.round((g.side==='Over'?pg.over:pg.under)*100);return{t:`DK ${v}¢`,c:v}};
 let results=[];try{results=R.readFile().bets.filter(b=>MP.modPick(b)&&BT.dayOf(b)===yd).sort((a,b)=>String(a.at).localeCompare(String(b.at)))}catch(e){console.log("Couldn't read the paper file: "+e.message)}
 let pdf=null;try{pdfDoc(day,yd,group(sigs),price,results).save(PDFF);pdf=PDFF;console.log('PDF: '+PDFF)}catch(e){console.log('PDF not made: '+e.message)}
 const m=compose(day,sigs,missing,pdf?'file://'+encodeURI(pdf):null);console.log(m.title+'\n'+m.body);if(DRY)return;
 // terminal-notifier (brew install terminal-notifier), when it's there, makes the notification open the PDF on a click
 const TN=['/opt/homebrew/bin/terminal-notifier','/usr/local/bin/terminal-notifier'].find(f=>{try{return fs.existsSync(f)}catch(e){return false}});
 let ok=false;if(c.mac){let r=false;
  if(TN&&pdf&&process.platform==='darwin')r=await new Promise(res=>require('child_process').execFile(TN,['-title',m.title,'-message',m.body.replace(/\nPDF: .*$/,'\nClick to open the PDF'),'-open','file://'+encodeURI(pdf),'-sound','Glass'],e=>res(!e)));
  if(!r)r=await AL.mac(m.title,m.body);console.log(r?'Mac notification sent.':'Mac notification not sent.');ok=ok||r}
 // Telegram (tools/telegram.js, Logs/telegram.json): the newsletter and the PDF from your bot. Once it's set up, no iMessage.
 const TG=require('./telegram.js'),tg=TG.config();
 if(tg){const t=await TG.send(tg,m.title+'\n'+m.body.replace(/\nPDF: .*$/,''));console.log(t===true?'Sent to Telegram.':'Telegram message not sent: '+t);ok=ok||t===true;
  if(pdf){const f=await TG.sendFile(tg,pdf,`Mod picks · ${dayName(day)} · page 2: yesterday's results`);console.log(f===true?'PDF sent to Telegram.':'Telegram PDF not sent: '+f)}}
 // else the newsletter by iMessage to text_to (the only text that goes out; "newsletter_text": false turns it off), the PDF attached
 else if(c.text_to&&c.newsletter_text!==false){const r=await AL.text(c.text_to,m.title+'\n'+m.body.replace(/\nPDF: .*$/,pdf?'\nPDF attached.':''));
  console.log(r===true?`Texted ${c.text_to}.`:`Text not sent: ${r}${/not allowed|-1743/i.test(String(r))?' (allow Terminal to control Messages: System Settings → Privacy & Security → Automation)':''}`);ok=ok||r===true;
  if(r===true&&pdf){const f=await AL.textFile(c.text_to,pdf);console.log(f===true?'PDF sent by iMessage.':`PDF not sent by iMessage: ${f}`)}}
 if(c.phone&&c.ntfy_topic){const r=await AL.phone(c,m.title,m.body,3,SITE);console.log(r?'Sent to ntfy.':'ntfy push failed.');ok=ok||r}
 if(ok){sent[day]=new Date().toISOString();for(const k of Object.keys(sent))if(k<ptShift(day,-14))delete sent[k];fs.mkdirSync(path.dirname(SENT),{recursive:true});fs.writeFileSync(SENT,JSON.stringify(sent,null,1)+'\n')}
 else process.exitCode=1}
if(require.main===module)main().catch(e=>{console.error(e.message||e);process.exitCode=1});
module.exports={compose,dayFor,group,pdfDoc};
