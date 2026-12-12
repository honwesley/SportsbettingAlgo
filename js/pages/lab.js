// Sports Algo lab: UI. Needs model.js, teams.js, loader.js and live.js loaded first.
{
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Example games (sample data). Odds are stored as probabilities and shown in the chosen format.
const PRESETS={
 nba:{awayName:'Knicks',homeName:'Celtics',as:78,hs:71,period:3,clock:'6:24',poss:'0',ytg:'75',runA:12,runH:2,runMin:4,preSp:'-4.5',preTot:'224.5',preMLh:.66,preMLa:.38,mlA:.81,mlH:.23,spLine:'+6.5',spA:.53,spH:.51,totLine:'234.5',ov:.50,un:.54,sdM:12.5,sdT:17.5},
 cbb:{awayName:'Duke',homeName:'North Carolina',as:41,hs:46,period:2,clock:'13:40',poss:'1',ytg:'75',runA:2,runH:9,runMin:3,preSp:'+1.5',preTot:'151.5',preMLh:.45,preMLa:.59,mlA:.22,mlH:.82,spLine:'-5.5',spA:.52,spH:.52,totLine:'139.5',ov:.50,un:.54,sdM:11,sdT:14},
 nfl:{awayName:'Chiefs',homeName:'Bills',as:17,hs:20,period:4,clock:'8:15',poss:'-1',ytg:'62',dd:'2, 6',runA:10,runH:0,runMin:9,preSp:'-2.5',preTot:'47.5',preMLh:.59,preMLa:.45,mlA:.33,mlH:.71,spLine:'-1.5',spA:.47,spH:.57,totLine:'45.5',ov:.50,un:.54,sdM:13.5,sdT:13},
 cfb:{awayName:'Ohio State',homeName:'Michigan',as:14,hs:10,period:2,clock:'3:10',poss:'1',ytg:'48',dd:'1, 10',runA:0,runH:0,runMin:0,preSp:'+7.5',preTot:'45.5',preMLh:.31,preMLa:.73,mlA:.73,mlH:.31,spLine:'+7.5',spA:.48,spH:.56,totLine:'50.5',ov:.51,un:.53,sdM:16,sdT:16.5},
 // NHL sample: Sharks at Kings, Wed. Dec. 9, 2026, pregame lines as posted the morning of the game
 // MMA sample: Lopes (blue) vs Oliveira (red), round 2 of 5. Rounds won is your own scorecard.
 mma:{awayName:'Diego Lopes',homeName:'Charles Oliveira',awayColor:'#1f4fd8',homeColor:'#c8102e',as:'0',hs:'1',period:2,clock:'3:10',poss:'0',rounds:'5',preSp:'',preTot:'2.5',preMLh:.6078,preMLa:.4348,mlA:.38,mlH:.64,spLine:'',totLine:'2.5',ov:.70,un:.33,dsY:.42,dsN:.61,sdM:1,sdT:1},
 // MLB: Yankees at Red Sox, top of the 6th, one out, runners on first and second, Red Sox up 3-2
 mlb:{awayName:'Yankees',homeName:'Red Sox',awayColor:'#1c3a6e',homeColor:'#bd3039',as:'2',hs:'3',period:'6',half:'top',outs:'1',bases:'3',clock:'',poss:'0',ytg:'',runA:'',runH:'',runMin:'',preSp:'-1.5',preTot:'9',preMLh:.53488,preMLa:.48780,mlA:.47619,mlH:.55556,spLine:'-1.5',spA:.64286,spH:.38462,totLine:'9.5',ov:.51220,un:.51220,sdM:4.3,sdT:4.4},
 nhl:{awayName:'Sharks',homeName:'Kings',awayColor:'#006d75',homeColor:'#a2aaad',as:'',hs:'',period:0,clock:'',poss:'0',ytg:'',runA:'',runH:'',runMin:'',preSp:'-1.5',preTot:'6.5',preMLh:.68553,preMLa:.35714,mlA:.35714,mlH:.68553,spLine:'-1.5',spA:.58678,spH:.45455,totLine:'6.5',ov:.48780,un:.55556,sdM:2.45,sdT:2.45}
};
// Hockey helpers: scoring unit word, power-play time ("1:30", "90" seconds or "1.5" minutes)
const isHK=()=>SPORTS[st.sport].poss==='hk',isMLB=()=>st.sport==='mlb',unit=()=>isHK()?'goals':isMLB()?'runs':'pts';
// MMA: one fight, no score (see the MMA notes in model.js); the red corner sits where the home team does
const isMMA=()=>st.sport==='mma',mmaR=()=>$('rounds').value==='5'?5:3;
const ppMin=v=>{const x=String(v||'').trim();if(!x)return 2;const n=x.includes(':')?parseClock(x):num(x)>5?num(x)/60:num(x);return isFinite(n)?Math.min(5,Math.max(0,n)):2};
// Grey for a team with no name (two shades so the charts still tell them apart)
const NOCOLOR={away:'#6e7581',home:'#aab1bc'};
// Empty game: what the page starts with, and what Clear game restores
const BLANK=sp=>({awayName:'',homeName:'',as:'',hs:'',period:0,clock:'',poss:'0',ytg:'',dd:'',runA:'',runH:'',runMin:'',preSp:'',preTot:'',spLine:'',totLine:'',sdM:SPORTS[sp].sdM,sdT:SPORTS[sp].sdT,awayColor:NOCOLOR.away,homeColor:NOCOLOR.home,rLine:'',rLo:'',rHi:'',rPrice:'',rounds:'3',half:'top',outs:'0',bases:'0',...(sp==='mma'?{awayColor:'#1f4fd8',homeColor:'#c8102e'}:{})});
const ODDS=['preMLh','preMLa','mlA','mlH','spA','spH','ov','un','dsY','dsN','rPrice'];
const FIELDS=['awayName','homeName','as','hs','period','clock','poss','ytg','runA','runH','runMin','preSp','preTot','spLine','totLine','sdM','sdT','mlTeam','spTeam','rMkt','rPick','rLine','rLo','rHi','rSide','awayColor','homeColor','dd','rounds','half','outs','bases'];
const SELS=['mlTeam','spTeam','rPick'];
const PREOFF=['clock','poss','ytg','dd','runA','runH','runMin','hs','as','half','outs'];
const fmtLine=v=>v>0?'+'+v:String(v);
const GLOBAL=['mom','thresh','bank','kelly','fee','maxp'];
const GDEF={mom:'40',thresh:'3',bank:'1000',kelly:'0.25',fee:'2',maxp:'70'};
let st={sport:'nba',fmt:'prob',mode:'book',tab:'state',runOn:false,preOn:false,theme:'dark',blowOn:true,hypOn:false,hypTeam:'h',hypPts:7,saved:{}};
try{const s=JSON.parse(localStorage.getItem('lll')||'null');if(s&&SPORTS[s.sport])st=Object.assign(st,s)}catch(e){}

function periods(){const c=SPORTS[st.sport];
 if(isMLB()){const cur=$('period').value;$('period').innerHTML=['<option value="0">Pregame</option>',...c.lab.map((l,i)=>`<option value="${i+1}">${l} inning</option>`),...[10,11,12,13,14,15].map(n=>`<option value="${n}">${n}th inning (extras)</option>`),'<option value="99">Final</option>'].join('');if($('period').querySelector(`option[value="${cur}"]`))$('period').value=cur;return}
 if(isMMA()){const R=mmaR(),cur=$('period').value;$('period').innerHTML=['<option value="0">Before the fight</option>',...c.lab.slice(0,R).map((l,i)=>`<option value="${i+1}">${l}</option>`),`<option value="${R+1}">Fight over</option>`].join('');if($('period').querySelector(`option[value="${cur}"]`))$('period').value=cur;return}$('period').innerHTML=['<option value="0">Pregame</option>',...c.lab.flatMap((l,i)=>[`<option value="${i+1}">${l}</option>`,...(i+1===c.per/2?['<option value="ht">Halftime</option>']:[])]),`<option value="${c.per+1}">Overtime</option>`].join('')}
// Halftime is stored as 'ht' and modeled as the end of the first half (clock 0:00, nobody has the ball)
const isHT=()=>$('period').value==='ht',perNum=()=>isHT()?SPORTS[st.sport].per/2:+$('period').value;
function snap(){const o={};FIELDS.forEach(k=>o[k]=$(k).value);ODDS.forEach(k=>{const p=toProb($(k).value,st.fmt);o[k]=isFinite(p)?p:''});return o}
function load(o){periods();const D={mlTeam:'h',spTeam:'h',rMkt:'sp',rPick:'h',rLine:o.spLine??'',rSide:'yes',awayColor:'#ff7d63',homeColor:'#7898ff'};
 FIELDS.forEach(k=>{$(k).value=o[k]??D[k]??''});
 if(o.rLo==null&&o.rHi==null&&o.rMkt==='tot'&&String(o.rLine??'')!=='')$(o.rPick==='u'?'rHi':'rLo').value=o.rLine;selects();SELS.forEach(k=>{$(k).value=o[k]??D[k]});
 if(st.mode!=='yn'&&$('spTeam').value==='a'){flip('spLine');$('spTeam').value='h'}
 ODDS.forEach(k=>{const v=o[k]??(k==='rPrice'?.5:null);$(k).value=v===''||v==null?'':fromProb(+v,st.fmt)})}
function flip(id){const v=num($(id).value);if(isFinite(v))$(id).value=fmtLine(-v)}
function opts(el,list){const h=list.map(([v,t])=>`<option value="${v}">${esc(t)}</option>`).join('');if(el.dataset.h!==h){const cur=el.value;el.innerHTML=h;el.dataset.h=h;if(list.some(x=>x[0]===cur))el.value=cur}}
function selects(){const N=names(),yn=st.mode==='yn';
 opts($('rMkt'),isMMA()?[['ml','Winner'],['tot','Total rounds'],['dist','Goes the distance']]:[['sp','Spread'],['ml','Moneyline'],['tot','Total']]);const m=$('rMkt').value;
 opts($('mlTeam'),[['h',`${N.h} wins`],['a',`${N.a} wins`]]);
 opts($('spTeam'),[['h',N.h],['a',N.a]]);
 opts($('rPick'),m==='dist'?[['y','Goes the distance'],['n','Ends inside the distance']]:m==='tot'?[['o','Over'],['u','Under']]:m==='ml'?[['h',`${N.h} wins`],['a',`${N.a} wins`]]:[['h',N.h],['a',N.a]]);
 $('l_rPick').textContent=yn?'Contract':'Pick';
 $('w_rLine').style.display=m==='ml'||m==='tot'||m==='dist'?'none':'';$('rPick').closest('label').style.display=m==='tot'?'none':'';$('w_rLo').style.display=$('w_rHi').style.display=m==='tot'?'':'none';
 $('l_rLine').textContent=m==='tot'?'Total line':`${$('rPick').value==='a'?N.a:N.h} line`}
function labels(){const yn=st.mode==='yn',N=names(),T=(id,t)=>{$(id).textContent=t},O=(id,v)=>{$(id).style.order=v},M=isMMA();
 document.body.classList.toggle('is-mma',M);document.body.classList.toggle('is-mlb',isMLB());document.querySelectorAll('.l_sc').forEach(e=>e.textContent=M?'Rounds won':isMLB()?'Runs':'Score');
 $('awayName').closest('label').querySelector('span').innerHTML=`<i class="dotA"></i>${M?'Blue corner':'Away team'}`;$('homeName').closest('label').querySelector('span').innerHTML=`<i class="dotH"></i>${M?'Red corner':'Home team'}`;
 $('awayName').placeholder=M?'Blue corner':'Away team';$('homeName').placeholder=M?'Red corner':'Home team';T('l_clock',M?'Time left in round':'Clock left in period');T('l_totH',M?'Total rounds':'Total');T('l_preTot',M?'Rounds line':'Total');
 T('l_runA',`${N.a} ${unit()}`);T('l_runH',`${N.h} ${unit()}`);T('l_poss',isHK()?'Power play':'Possession');T('l_ytg',isHK()?'PP time left':'Yards to goal');$('ytg').placeholder=isHK()?'2:00':'75';$('ytg').inputMode=isHK()?'text':'numeric';{const PH={nba:['+6.5','224.5','-4.5'],cbb:['+3.5','145.5','-3.5'],nfl:['+3.5','44.5','-3'],cfb:['+7','52.5','-7'],nhl:['+1.5','6.5','-1.5'],mlb:['+1.5','8.5','-1.5'],mma:['','2.5','']}[st.sport];$('spLine').placeholder=PH[0];$('totLine').placeholder=$('preTot').placeholder=PH[1];$('preSp').placeholder=PH[2]}T('l_preSp',`${N.h} ${isMLB()?'run line':'spread'}`);T('l_preMLa',`${N.a} moneyline`);T('l_preMLh',`${N.h} moneyline`);
 const po=$('poss').options;po[0].text=isHK()?'None':M?'Even / not sure':'Neither';po[1].text=N.a;po[2].text=N.h;if(M)T('l_poss','Winning this round');
 if(M){$('totLine').placeholder=$('preTot').placeholder='2.5'}
 if(!yn){T('l_mlA',N.a);T('l_mlH',N.h);T('l_spLine',`${N.h} line`);T('l_spA',`${N.a} price`);T('l_spH',`${N.h} price`);T('l_totLine','Line');T('l_ov','Over price');T('l_un','Under price');['w_mlA','w_mlH','w_spA','w_spH'].forEach(k=>O(k,''));return}
 const mc=$('mlTeam').value,sc=$('spTeam').value;
 T(mc==='h'?'l_mlH':'l_mlA','YES price');T(mc==='h'?'l_mlA':'l_mlH','NO price');O(mc==='h'?'w_mlH':'w_mlA',-1);O(mc==='h'?'w_mlA':'w_mlH','');
 T('l_spLine',`${sc==='a'?N.a:N.h} line`);T(sc==='h'?'l_spH':'l_spA','YES price');T(sc==='h'?'l_spA':'l_spH','NO price');O(sc==='h'?'w_spH':'w_spA',0);O(sc==='h'?'w_spA':'w_spH',1);
 T('l_totLine','Over line');T('l_ov','YES price');T('l_un','NO price')}
const HEX=/^#[0-9a-f]{6}$/i;
function colors(){const r=document.documentElement.style,a=$('awayColor').value,h=$('homeColor').value;r.setProperty('--away',HEX.test(a)?a:'#ff7d63');r.setProperty('--home',HEX.test(h)?h:'#7898ff')}
function preSummary(){const N=names(),sp=num($('preSp').value),t=num($('preTot').value),ph=toProb($('preMLh').value,st.fmt),pa=toProb($('preMLa').value,st.fmt),x=[];
 if(isFinite(sp))x.push(`${N.h} ${fmtLine(sp).replace('-','−')}`);if(isFinite(t))x.push(`total ${t}`);if(isFinite(ph))x.push(`${N.h} ML ${toAm(ph)}`);if(isFinite(pa))x.push(`${N.a} ML ${toAm(pa)}`);
 return x.length?`Hidden, still used: ${x.join(' · ')}`:'Hidden. None entered, so the model starts from the live lines.'}

// Quick entry: the whole current state on one line
let qDirty=false;
const NUMRE=/^[+-]?\d+(\.\d+)?$/;
function priceOrder(g){const yn=st.mode==='yn';
 if(g==='t')return['ov','un'];
 if(g==='ml')return yn&&$('mlTeam').value==='h'?['mlH','mlA']:['mlA','mlH'];
 return yn&&$('spTeam').value==='h'?['spH','spA']:['spA','spH']}
function quickNow(){const v=id=>$(id).value.trim(),c=SPORTS[st.sport],per=perNum(),ht=isHT(),P=[];
 P.push(`${v('as')||0}-${v('hs')||0}`);
 P.push(ht?'ht':per===0?'pre':per>c.per?'ot':(c.per===2?'h':c.per===3?'p':'q')+per);
 if(per!==0&&!ht)P.push(v('clock')||'0:00');
 const pr=g=>priceOrder(g).map(id=>v(id)||'-').join('/');
 if(v('mlA')||v('mlH'))P.push('ml',pr('ml'));
 if(v('spLine'))P.push('sp',v('spLine'),pr('sp'));
 if(v('totLine'))P.push('t',v('totLine'),pr('t'));
 const po=+$('poss').value;if(po&&per!==0&&!ht){P.push('poss',po>0?'h':'a');if(c.poss==='hk'&&v('ytg'))P.push(v('ytg'));if(c.poss==='fb'&&v('ytg')){P.push(v('ytg'));const d=parseDD(v('dd'));if(d)P.push(`${d.down},${isFinite(d.dist)?d.dist:'g'}`)}}
 if(st.runOn&&per!==0)P.push('run',`${v('runA')||0}-${v('runH')||0}`,v('runMin')||0);
 return P.join(' ')}
function parseQuick(str){const c=SPORTS[st.sport],t=str.trim().replace(/[−–]/g,'-').toLowerCase().replace(/\s*([,&])\s*/g,'$1').split(/\s+/).map(x=>x.replace(/^,+|,+$/g,'')).filter(Boolean),o={},bad=[];
 const okP=x=>x==='-'||isFinite(toProb(x,st.fmt));
 const pair=i=>{if(t[i]&&/[\/,]/.test(t[i])){const[a,b]=t[i].split(/[\/,]/);return[[a,b],1]}return[[t[i],t[i+1]],2]};
 const setPer=n=>{if(n>=0&&n<=c.per+1)o.period=String(n);else bad.push(`no period ${n} in ${c.name}`)};
 for(let i=0;i<t.length;i++){const x=t[i];let m;
  if((m=x.match(/^(\d+)-(\d+)$/))){o.as=m[1];o.hs=m[2];continue}
  if(/^\d{1,2}:\d{2}$/.test(x)){o.clock=x;continue}
  if(x==='pre'||x==='pregame'){o.period='0';continue}
  if(x==='ot'){o.period=String(c.per+1);continue}
  if(x==='ht'||x==='half'||x==='halftime'){o.period='ht';continue}
  if((m=x.match(/^[qhp]([1-4])$/))||(m=x.match(/^([1-4])(st|nd|rd|th)$/))){setPer(+m[1]);continue}
  if(/^[1-4]$/.test(x)&&o.period==null&&o.ml==null&&o.sp==null&&o.t==null){setPer(+x);continue}
  if(x==='ml'){const[p,n]=pair(i+1);if(p.every(okP)&&p[0]!=null&&p[1]!=null){o.ml=p;i+=n}else bad.push('ml needs two prices');continue}
  if(x==='sp'||x==='t'||x==='tot'||x==='total'||x==='ou'){const g=x==='sp'?'sp':'t',L=t[i+1]==='pk'?'0':t[i+1];
   if(!L||!NUMRE.test(L)){bad.push(`${x} needs a line`);continue}
   const[p,n]=pair(i+2);if(p[0]!=null&&p[1]!=null&&p.every(okP)){o[g]={line:L,p};i+=1+n}else{o[g]={line:L};i+=1}continue}
  if(x==='poss'||x==='p'||x==='pp'){const w=t[i+1];const map={h:1,home:1,a:-1,away:-1,n:0,none:0,neither:0};
   if(w in map){o.poss=String(map[w]);i++;if(t[i+1]&&(/^\d{1,2}$/.test(t[i+1])||c.poss==='hk'&&/^\d{1,2}(:\d{2}|\.\d+)?$/.test(t[i+1]))){o.ytg=t[i+1];i++}const d=parseDD(t[i+1]);if(d){o.dd=`${d.down}, ${isFinite(d.dist)?d.dist:'goal'}`;i++}}else bad.push('poss needs h, a or n');continue}
  if(parseDD(x)&&/[,&]/.test(x)){const d=parseDD(x);o.dd=`${d.down}, ${isFinite(d.dist)?d.dist:'goal'}`;continue}
  if(x==='run'){const m2=(t[i+1]||'').match(/^(\d+)-(\d+)$/);if(m2){o.run=[m2[1],m2[2],t[i+2]&&NUMRE.test(t[i+2])?t[i+2]:''];i+=t[i+2]&&NUMRE.test(t[i+2])?2:1}else bad.push('run needs away-home points');continue}
  bad.push(`“${x}”`)}
 return{o,bad}}
function describeQuick(o){const N=names(),x=[];
 if(o.as!=null)x.push(`${N.a} ${o.as}, ${N.h} ${o.hs}`);
 if(o.period!=null)x.push(o.period==='0'?'pregame':$('period').querySelector(`option[value="${o.period}"]`)?.text||'');
 if(o.clock)x.push(o.clock);
 if(o.ml)x.push('moneyline');if(o.sp)x.push(`spread ${o.sp.line}`);if(o.t)x.push(`total ${o.t.line}`);
 if(o.poss!=null)x.push(isHK()?'power play':'possession');if(o.dd)x.push(`down ${o.dd.replace(', ',' & ')}`);if(o.run)x.push('run');
 return x.join(' · ')}
function quickMsg(){const v=$('quick').value,m=$('qMsg');if(!v.trim()){m.className='cap';m.textContent='Type the current state and press Enter.';return}
 const{o,bad}=parseQuick(v);m.className=bad.length?'cap err':'cap';
 m.textContent=bad.length?`Can't read: ${bad.join(', ')}`:`Enter to set: ${describeQuick(o)}`}
let qPrev=null;
function qSnap(){const v={};[...FIELDS,...ODDS].forEach(k=>v[k]=$(k).value);return{v,runOn:st.runOn,sport:st.sport,fmt:st.fmt}}
function undoQuick(){if(!qPrev)return;if(qPrev.sport!==st.sport||qPrev.fmt!==st.fmt){qPrev=null;$('qUndo').disabled=true;return}
 const{v,runOn}=qPrev;st.runOn=runOn;$('period').value=v.period;selects();for(const k of[...FIELDS,...ODDS])$(k).value=v[k];
 qPrev=null;$('qUndo').disabled=true;qDirty=false;update();$('quick').value=quickNow();
 $('qStamp').textContent='Undone '+new Date().toLocaleTimeString([], {hour:'numeric',minute:'2-digit',second:'2-digit'});
 const m=$('qMsg');m.className='cap ok';m.textContent='Back to the state from before the last apply.'}
function applyQuick(){const{o,bad}=parseQuick($('quick').value);if(bad.length){quickMsg();return}
 const lfB=LIVEF.map(k=>$(k).value);setTimeout(()=>{LIVEF.forEach((k,i)=>{if($(k).value!==lfB[i])LF.held.add(k)});lfUI()},0);
 qPrev=qSnap();$('qUndo').disabled=false;
 const set=(id,v)=>{if(v!=null)$(id).value=v==='-'?'':v};
 set('as',o.as);set('hs',o.hs);set('period',o.period);set('clock',o.clock);set('poss',o.poss);set('ytg',o.ytg);set('dd',o.dd);
 if(o.ml){const[a,b]=priceOrder('ml');set(a,o.ml[0]);set(b,o.ml[1])}
 if(o.sp){set('spLine',o.sp.line);if(o.sp.p){const[a,b]=priceOrder('sp');set(a,o.sp.p[0]);set(b,o.sp.p[1])}}
 if(o.t){set('totLine',o.t.line);if(o.t.p){set('ov',o.t.p[0]);set('un',o.t.p[1])}}
 if(o.run){st.runOn=true;set('runA',o.run[0]);set('runH',o.run[1]);if(o.run[2])set('runMin',o.run[2])}
 qDirty=false;update();
 $('quick').value=quickNow();
 $('qStamp').textContent='Applied '+new Date().toLocaleTimeString([], {hour:'numeric',minute:'2-digit',second:'2-digit'});
 const m=$('qMsg');m.className='cap ok';m.textContent=`Set: ${describeQuick(o)}`}
function syncQuick(){if(!qDirty&&document.activeElement!==$('quick'))$('quick').value=quickNow()}
function scoreboard(){if(isMMA())return mmaBoard();if(isMLB())return mlbBoard();const N=names(),c=SPORTS[st.sport],per=perNum(),ht=isHT(),as=num($('as').value)||0,hs=num($('hs').value)||0,po=+$('poss').value;
 const clk=$('clock').value.trim()||'0:00',pre=per===0,hk=c.poss==='hk',over=(LF.st==='final'&&LF.id&&LF.sp===st.sport)||!pre&&(hk?(per>c.per?as!==hs:per===c.per&&parseClock(clk)<=0&&as!==hs):per>=c.per&&parseClock(clk)<=0);
 let ddChip='';const lab=pre?'Pregame':ht?'Halftime':per>c.per?'Overtime':c.lab[per-1].replace(' qtr',' Qtr').replace(' half',' Half').replace(' period',' Period');
 if(hk&&!pre&&!ht&&!over&&po!==0){const who=po>0?N.h:N.a;ddChip=`<span class="sb-dd"><b>Power Play</b><small>${esc(who)} · ${esc($('ytg').value.trim()||'2:00')}</small></span>`}
 if(c.poss==='fb'&&!pre&&!ht&&!over&&po!==0){const d=parseDD($('dd').value),y=Math.min(99,Math.max(1,num($('ytg').value)||75)),ord=['','1st','2nd','3rd','4th'],who=po>0?N.h:N.a;
  const dn=d?`${ord[d.down]} & ${!isFinite(d.dist)||d.dist>=y?'Goal':d.dist}`:'Ball';
  ddChip=`<span class="sb-dd"><b>${esc(dn)}</b><small title="${esc(who)} ball">${y} yd${y===1?'':'s'} to goal</small></span>`}
 const G=typeof LF!=='undefined'&&LF.id&&LF.sp===st.sport&&LF.game,rec=k=>G&&G[k]&&G[k].rec?`<small class="sb-rec" title="Season record">${esc(G[k].rec)}</small>`:'';
 const team=(k,name)=>`<span class="sb-team">${k==='a'?`<i style="background:var(--away)"></i>`:''}${!hk&&!pre&&!ht&&!over&&po===(k==='h'?1:-1)?'<i class="sb-ball" title="Has the ball"></i>':''}<span class="sb-nm"><span title="${esc(name)}">${esc(name)}</span>${rec(k)}</span>${k==='h'?`<i style="background:var(--home)"></i>`:''}</span>`;
 $('sb').innerHTML=`${team('a',N.a)}<b class="sb-pts ${as>hs?'ahead':''}">${pre?'–':as}</b><span class="sb-mid"><b>${over?'Final':lab}</b>${pre||over||ht?'':`<span>${esc(clk)}</span>`}</span><b class="sb-pts ${hs>as?'ahead':''}">${pre?'–':hs}</b>${team('h',N.h)}${ddChip}`}
// baseball: Top/Bot of the inning, outs and runners in the middle
const ORDN=n=>n+(['th','st','nd','rd'][(n%100-20)%10]||['th','st','nd','rd'][n%100]||'th');
function mlbBoard(){const N=names(),p=$('period').value,pre=p==='0',fin=p==='99'||(LF.st==='final'&&LF.id&&LF.sp===st.sport),n=+p||0,as=num($('as').value)||0,hs=num($('hs').value)||0,top=$('half').value!=='bot',outs=+$('outs').value||0,b=+$('bases').value&7;
 const lab=pre?'Pregame':fin?'Final':outs>=3?`${top?'Mid':'End'} ${ORDN(n)}`:`${top?'Top':'Bot'} ${ORDN(n)}`;
 const G=typeof LF!=='undefined'&&LF.id&&LF.sp===st.sport&&LF.game,rec=k=>G&&G[k]&&G[k].rec?`<small class="sb-rec" title="Season record">${esc(G[k].rec)}</small>`:'';
 const bat=k=>!pre&&!fin&&outs<3&&(k==='a')===top?'<i class="sb-ball" title="Batting"></i>':'';
 const team=(k,name)=>`<span class="sb-team">${k==='a'?`<i style="background:var(--away)"></i>`:''}${bat(k)}<span class="sb-nm"><span title="${esc(name)}">${esc(name)}</span>${rec(k)}</span>${k==='h'?`<i style="background:var(--home)"></i>`:''}</span>`;
 $('sb').innerHTML=`${team('a',N.a)}<b class="sb-pts ${as>hs?'ahead':''}">${pre?'–':as}</b><span class="sb-mid"><b>${lab}</b>${pre||fin||outs>=3?'':`<span class="sb-bb">${GL.bbSit({outs,b})}</span>`}</span><b class="sb-pts ${hs>as?'ahead':''}">${pre?'–':hs}</b>${team('h',N.h)}`}
// the runners diamond: click a base to put a runner on it (or take one off)
function bbDia(off){document.querySelectorAll('#bbDia button').forEach(x=>{x.disabled=off;x.setAttribute('aria-pressed',!off&&!!((+$('bases').value)&+x.dataset.b))})}
$('bbDia').addEventListener('click',e=>{const x=e.target.closest('button[data-b]');if(!x||x.disabled)return;$('bases').value=String((+$('bases').value)^+x.dataset.b);$('bases').dispatchEvent(new Event('input',{bubbles:true}));update()});
// Save and Load: the whole entry as text
const IO_KEYS=['runOn','preOn','hypOn','hypTeam','hypPts','blowOn'];
function exportEntry(){st.saved[st.sport]=snap();const g={};GLOBAL.forEach(k=>g[k]=$(k).value);
 const e={app:'sports-algo',v:1,live:LF.id?{sp:LF.sp,id:LF.id,t:LF.t}:undefined,saved:new Date().toISOString(),sport:st.sport,odds:st.fmt,market:st.mode,settings:g,switches:Object.fromEntries(IO_KEYS.map(k=>[k,st[k]])),game:st.saved[st.sport]};
 const others=Object.fromEntries(Object.entries(st.saved).filter(([k])=>k!==st.sport));if(Object.keys(others).length)e.otherSports=others;
 return JSON.stringify(e,null,1)}
function importEntry(text){let e;try{e=JSON.parse(String(text).trim())}catch(x){throw new Error('That is not a saved entry (could not read it).')}
 if(!e||!['sports-algo','live-line-lab'].includes(e.app)||!e.game||!SPORTS[e.sport])throw new Error('That text is not a Sports Algo entry.');
 const clean=o=>{const r={};for(const k of[...FIELDS,...ODDS])if(o&&o[k]!=null)r[k]=ODDS.includes(k)?(o[k]===''?'':+o[k]):String(o[k]);return r};
 qPrev=qSnap();$('qUndo').disabled=false;
 if(e.settings)GLOBAL.forEach(k=>{if(e.settings[k]!=null)$(k).value=String(e.settings[k])});
 if(e.switches)IO_KEYS.forEach(k=>{if(e.switches[k]!=null)st[k]=e.switches[k]});
 if(['prob','am','dec'].includes(e.odds))st.fmt=e.odds;if(['book','yn'].includes(e.market))st.mode=e.market;
 st.saved={};if(e.otherSports)for(const[k,v]of Object.entries(e.otherSports))if(SPORTS[k])st.saved[k]=clean(v);
 st.sport=e.sport;load({...BLANK(e.sport),...clean(e.game)});qDirty=false;pressed();update();
 if(e.live&&e.live.id&&e.live.sp===e.sport)lfSet(e.live.sp,String(e.live.id),e.live.t,true);else lfSet(null);
 return e}
function setMode(m){if(m===st.mode)return;if(m==='book'&&$('spTeam').value==='a'){flip('spLine');$('spTeam').value='h'}st.mode=m;pressed();update();kxRe()}
function save(){st.saved[st.sport]=snap();st.g={};GLOBAL.forEach(k=>st.g[k]=$(k).value);try{localStorage.setItem('lll',JSON.stringify(st))}catch(e){}
 // this tab's game, so a reload (or coming back to the tab) picks up where it was
 try{if(typeof LF!=='undefined')sessionStorage.setItem(TABKEY,JSON.stringify({sport:st.sport,snap:snap(),preOn:st.preOn,live:LF.id?{sp:LF.sp,id:LF.id,t:LF.t,held:[...LF.held],game:LF.game||null}:null,kson:typeof KS!=='undefined'?KS.on:true,pgSel:typeof PG!=='undefined'?PG.sel:null,at:Date.now()}))}catch(e){}}
const TABKEY='lll-tab';
function tabState(){try{const v=JSON.parse(sessionStorage.getItem(TABKEY)||'null');return v&&v.snap&&SPORTS[v.sport]?v:null}catch(e){return null}}
function pressed(){try{lfUI()}catch(e){}
{const F={prob:'Prob %',am:'American',dec:'Decimal'}[st.fmt],M=st.mode==='yn'?'Yes / No':'Sportsbook';$('hsum').textContent=`${F} · ${M}`;$('hsum').title='Change the odds format or market style'}
document.querySelectorAll('#sports button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===st.sport));
 document.querySelectorAll('#fmts button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===st.fmt));
 document.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===st.mode));
 {const L=st.theme==='light',b=$('themeBtn');b.innerHTML=L?'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="currentColor"/></svg>':'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></g></svg>';const t=L?'Switch to dark mode':'Switch to light mode';b.title=t;b.setAttribute('aria-label',t)}
 if(st.theme==='light')document.documentElement.dataset.mode='light';else delete document.documentElement.dataset.mode;
 $('work').classList.toggle('yn',st.mode==='yn');
 const ph={prob:'52',am:'-110',dec:'1.91'}[st.fmt];ODDS.forEach(k=>$(k).placeholder=ph);
 $('work').classList.toggle('fb',SPORTS[st.sport].poss==='fb');$('work').classList.toggle('hk',isHK())}
function setSport(s){qDirty=false;qPrev=null;$('qUndo').disabled=true;if(s!==st.sport)st.saved[st.sport]=snap();st.sport=s;load(st.saved[s]||BLANK(s));pressed();update()}
function setFmt(f){ODDS.forEach(k=>{const p=toProb($(k).value,st.fmt);if(isFinite(p))$(k).value=fromProb(p,f)});st.fmt=f;pressed();update()}

function read(){const c=SPORTS[st.sport],n=k=>num($(k).value),z=k=>{const v=n(k);return isFinite(v)?v:0};
 const pre=$('period').value==='0',ht=isHT(),run=!!st.runOn&&!pre;PREOFF.forEach(k=>{$(k).disabled=pre});if(ht)$('clock').disabled=$('poss').disabled=true;$('runTog').disabled=pre;$('runTog').setAttribute('aria-pressed',!!st.runOn);$('runTxt').textContent=st.runOn?'On':'Off';$('runBox').hidden=!st.runOn;$('preTog').setAttribute('aria-pressed',!!st.preOn);$('preTxt').textContent=st.preOn?'Shown':'Hidden';$('preBox').hidden=!st.preOn;$('preNote').textContent=st.preOn?'':preSummary();const gr=k=>run?z(k):0;$('ytg').disabled=$('dd').disabled=pre||ht||$('poss').value==='0';const dd=parseDD($('dd').value);$('dd').classList.toggle('bad',$('dd').value.trim()!==''&&!dd);const g=k=>pre?0:z(k);
 const I={rounds:mmaR(),hs:g('hs'),as:g('as'),period:perNum(),clock:pre||ht?0:parseClock($('clock').value),poss:pre||ht?0:+$('poss').value,ytg:Math.min(99,Math.max(1,n('ytg')||75)),pp:ppMin($('ytg').value),down:dd?dd.down:NaN,dist:dd?dd.dist:NaN,
  runH:gr('runH'),runA:gr('runA'),runMin:gr('runMin'),preSp:n('preSp'),preTot:n('preTot'),spLine:(st.mode==='yn'&&$('spTeam').value==='a'?-1:1)*n('spLine'),totLine:n('totLine'),
  mom:z('mom')/100,thresh:(isFinite(n('thresh'))?n('thresh'):3)/100,fee:Math.max(0,isFinite(n('fee'))?n('fee'):2)/100,maxP:(n('maxp')>0&&n('maxp')<100?n('maxp'):70)/100,bank:z('bank'),kelly:+$('kelly').value,sdM:n('sdM')>0?n('sdM'):c.sdM,sdT:n('sdT')>0?n('sdT'):c.sdT};
 ODDS.forEach(k=>{I[k]=toProb($(k).value,st.fmt);$(k).classList.toggle('bad',$(k).value.trim()!==''&&!isFinite(I[k]));
  const h=$('h_'+k);if(h)h.textContent=isFinite(I[k])?`${(I[k]*100).toFixed(1)}% · ${toAm(I[k])} · ${(1/I[k]).toFixed(2)}`:$(k).value.trim()?'Not a valid price':''});
 if(isMLB()){const p=$('period').value;I.half=$('half').value==='bot'?'bot':'top';I.outs=pre?0:+$('outs').value||0;I.bases=pre?0:+$('bases').value&7;I.final=p==='99';I.clock=0;I.poss=0;bbDia(pre||I.final||I.outs>=3)}
 I.blow=st.blowOn!==false;$('blowTog').setAttribute('aria-pressed',I.blow);$('blowTxt').textContent=I.blow?'On':'Off';
 return I}

const pct=p=>isFinite(p)?(p*100).toFixed(1)+'%':'—';
const pp=p=>isFinite(p)?(p>=0?'+':'−')+Math.abs(p*100).toFixed(1):'—';
const money=v=>(v<0?'−$':'$')+Math.abs(v).toFixed(Math.abs(v)<100?2:0);
const sgn=v=>(v>0?'+':v<0?'−':'')+Math.abs(v);
let R=null;
function names(){return{h:$('homeName').value.trim()||'Home',a:$('awayName').value.trim()||'Away'}}
function side(v,N,d=1){const x=Math.abs(v).toFixed(d);return Math.abs(v)<.05?'Even':v>0?`${N.h} by ${x}`:`${N.a} by ${x}`}

function update(){
 selects();labels();colors();scoreboard();
 const I=read(),cfg=SPORTS[st.sport],N=names(),r=model(I,cfg),P=price(I,r,N,{fee:I.fee,yn:st.mode==='yn',mlTeam:$('mlTeam').value,spTeam:$('spTeam').value}),Rc=recommend(P,I);
 R={I,cfg,N,r,P,Rc};
 $('momTxt').textContent=`${Math.round(I.mom*100)}% · ${I.mom===0?'off, pregame rates only':I.mom<.3?'light':I.mom<=.55?'standard':I.mom<.8?'heavy':'max'}`;
 ['lgH','gH'].forEach(k=>$(k).textContent=N.h);['lgA','gA'].forEach(k=>$(k).textContent=N.a);
 if(isMMA()){R.flags=0;slip();mmaStats();table();rateOut();mmaDraw()}else{checks();slip();stats();table();mom();ladder();rateOut();drawAll()}save();syncQuick();if(document.activeElement!==$('ioOut'))$('ioOut').value=exportEntry();
}

let slipKey=null;
function recLabel(text,list,cur){const{I}=R;
 const rows=list.map((x,k)=>`<tr class="${x===cur?'on':''}"><td><button type="button" class="sjump" data-key="${x.key}">${k+1}. ${esc(x.label)}</button></td><td><span class="pw" style="background:${pill(x.power)}">${x.power.toFixed(1)}</span></td><td class="pos">${pp(x.edge)}</td><td>${money(I.bank*x.kelly*I.kelly)}</td></tr>`).join('');
 const tot=list.reduce((a,x)=>a+I.bank*x.kelly*I.kelly,0);
 const body=list.length?`<table><thead><tr><th>Bet</th><th>Power</th><th>Edge</th><th>Stake</th></tr></thead><tbody>${rows}</tbody></table><p class="cap">${list.length} bet${list.length>1?'s':''} · ${money(tot)} total stake · edge in percentage points. Click a bet to show it.</p>`:`<p class="cap">No bets clear your ${(I.thresh*100).toFixed(1)}-point minimum edge right now.</p>`;
 return `<span class="srec" tabindex="0" aria-haspopup="true">${text} <i aria-hidden="true">ⓘ</i><span class="spop" role="tooltip">${body}</span></span>`}
function slip(){const{I,N,r,Rc}=R;
 // game over: no more bets to make, say how it ended and what got settled
 if(LF.st==='final'&&LF.id&&LF.sp===st.sport){const f=LF.fin||{as:num($('as').value),hs:num($('hs').value)},mm=isMMA(),w=f.as>f.hs?N.a:f.hs>f.as?N.h:null,mine=BETS.filter(b=>b.gid===LF.id&&b.sp===LF.sp),won=mine.filter(b=>b.res==='win').length,lost=mine.filter(b=>b.res==='loss').length,pl=mine.reduce((s,b)=>s+(+b.pnl||0),0);
  R.cur=null;slipKey=null;
  $('slip').innerHTML=`<div class="slip-h">${recLabel('Recommended Bet',[],null)}<span class="tag fin-tag">Final</span></div><div class="pick"><b>${mm?'Fight over':'Game over'}</b><span>${mm?`${w?`${esc(w)} won`:esc((f.x&&f.x.method)||'No winner')}${f.x&&f.x.how&&w?` · ${esc(f.x.how)}`:''}`:`${esc(N.a)} ${isFinite(f.as)?f.as:'–'}, ${esc(N.h)} ${isFinite(f.hs)?f.hs:'–'}${w?` · ${esc(w)} won`:''}`}</span></div>
  <p class="why">${mine.length?`Your ${mine.length} bet${mine.length>1?'s':''} on this game ${mine.length>1?'are':'is'} settled: ${won} won, ${lost} lost, ${pl>=0?'+':''}${money(pl)}. See the Bets tab.`:'No bets were logged on this game.'} Load another game from the header to keep going.</p>`;
  $('miniTxt').innerHTML=mm?`<b>Final</b> · ${esc(w||'No winner')}`:`<b>Final</b> · ${esc(N.a)} ${isFinite(f.as)?f.as:''}–${isFinite(f.hs)?f.hs:''} ${esc(N.h)}`;return}
 const list=Rc.best?[Rc.best,...Rc.others]:[];let i=Math.max(0,list.findIndex(x=>x.key===slipKey));const b=list[i]||null;R.cur=b;slipKey=b?b.key:null;let h;
 const nav=list.length>1?`<span class="snav"><button type="button" data-d="-1" aria-label="Previous recommended bet">‹</button><span>${i+1}/${list.length}</span><button type="button" data-d="1" aria-label="Next recommended bet">›</button></span>`:'';
 const fl=R.flags?`<p class="flags">${R.flags} line check${R.flags>1?'s':''} flagged · <a href="#checksSec">see below</a></p>`:'';
 if(b){const stake=I.bank*b.kelly*I.kelly,play=b.mp-I.thresh-I.fee;
  h=`<div class="slip-h">${recLabel(i===0?'Recommended Bet':`Recommended Bet, #${i+1} by Power`,list,b)}${nav}<span class="tag ${b.power>=8?'strong':''}">Power ${b.power.toFixed(1)}/10</span></div>
  <div class="pick"><b>${esc(b.label)}</b><span>${pct(b.listed)} · ${toAm(b.listed)}${I.fee>0?` <em class="feep" title="Price with the fee">${pct(b.cost)} · ${toAm(b.cost)}</em>`:''}</span></div>
  <div class="kv"><div><small>Model</small><strong>${pct(b.mp)}</strong></div><div><small>No-vig market</small><strong>${pct(b.fair)}</strong></div><div><small>Edge</small><strong class="pos">${pp(b.edge)} pts</strong></div><div><small>EV per $100</small><strong>${money(b.ev*100)}</strong></div><div><small>Stake</small><strong>${money(stake)}</strong></div><div><small>Playable to</small><strong>${play>0?`${pct(play)} · ${toAm(play)}`:'—'}</strong></div></div>
  <p class="why">${esc(why(b))}</p><div class="slip-act">${btBtn('logBet','Log this bet',b.label)}</div>${fl}`}
 else{const n=Rc.near;h=`<div class="slip-h">${recLabel('Recommended Bet',list,null)}<span class="tag">Pass</span></div>
  <div class="pick"><b>No bet</b>${n?`<span>closest: ${esc(n.label)}</span>`:''}</div>
  <p class="why">${Rc.count?esc(`No listed line beats the model by ${(I.thresh*100).toFixed(1)} points with positive EV${Rc.capped.length?` at ${Math.round(Rc.cap*100)}% or less`:''}.${Rc.capped.length?` ${Rc.capped[0].label} has ${pp(Rc.capped[0].edge)} pts of edge but costs ${pct(Rc.capped[0].listed)}, over your ${Math.round(Rc.cap*100)}% limit.`:''}${n?` Best is ${n.label} at ${pp(n.edge)} pts.`:''}`):'Enter live prices to price the bets. The projection already uses the score and clock.'}</p>${fl}`}
 $('slip').innerHTML=h;
 $('miniTxt').innerHTML=b?`Pick: <b>${esc(b.label)}</b> · ${pp(b.edge)} pts`:`<b>No bet</b> · ${esc(r.mma?`${r.wH>=.5?N.h:N.a} ${pct(Math.max(r.wH,1-r.wH))}`:side(r.meanM,N))}`;
}
function why(b){const{N,r,P,I}=R;
 if(r.mma){const fin=`${pct(r.pFin)} it ends in a finish, ${pct(r.pDec)} it goes to the judges`;
  if(b.grp==='tot')return `Model: ${fin}; over ${I.totLine} rounds ${pct(sumIf(r.D.pt,t=>t>I.totLine))}. Finish rate ${(r.lam*60).toFixed(1)}/hr from the ${r.tsrc==='typical'?'typical card':r.tsrc}.`;
  if(b.grp==='dist')return `Model: ${fin}.`;
  return `Model: ${N.h} ${pct(r.wH)} (${pct(r.fH)} by finish, ${pct(r.pDec*r.decH)} on the cards), ${N.a} ${pct(1-r.wH)}.${r.bh||r.ba?` Your card: ${N.h} ${r.bh}, ${N.a} ${r.ba}.`:''}`}
 if(r.mlb){if(b.grp==='tot')return `Model projects ${r.meanT.toFixed(1)} runs (SD ${r.sT.toFixed(1)}) against ${I.totLine}: over ${pct(sumIf(r.D.pt,t=>t>I.totLine))}. Expected runs per 9: ${N.h} ${(r.lamH*9).toFixed(2)}, ${N.a} ${(r.lamA*9).toFixed(2)}.`;
  return `Model: ${N.h} ${pct(r.wH)} to win, ${side(r.meanM,N)} on average (SD ${r.sM.toFixed(1)}); ${pct(r.pX)} chance of extra innings.`}
 if(b.grp==='tot')return `Pace is ${r.obsPace.toFixed(2)} ${unit()}/min vs ${r.pP.toFixed(2)} expected; model projects ${r.meanT.toFixed(1)} (SD ${r.sT.toFixed(1)}) against ${I.totLine}.`;
 const mk=b.grp==='ml'?P.mk.mML:P.mk.mSP;
 return `Model projects ${side(r.meanM,N)} (SD ${r.sM.toFixed(1)}); the ${b.grp==='ml'?'moneyline':'spread'} prices ${isFinite(mk)?side(mk,N):'unknown'}.`}
// Field goal make rate by kick distance (yards to goal + 17). Approximate averages:
// college (FBS/D1) and NFL kickers, interpolated between points.
const FG={cfb:[[18,.98],[20,.97],[25,.93],[30,.87],[35,.80],[40,.72],[45,.63],[50,.52],[55,.38],[60,.22],[65,.08],[70,.02]],
 nfl:[[18,.99],[25,.98],[30,.95],[35,.90],[40,.86],[45,.80],[50,.72],[55,.62],[60,.45],[65,.25],[70,.05]]};
function fgMake(d,sport){const t=FG[sport==='nfl'?'nfl':'cfb'];if(d<=t[0][0])return t[0][1];for(let i=1;i<t.length;i++){const[a,pa]=t[i-1],[b,pb]=t[i];if(d<=b)return pa+(pb-pa)*(d-a)/(b-a)}return 0}
// Which next scores can happen on one possession
function possiblePts(team){const fb=R.cfg.poss==='fb',p=R.I.poss,has=p===0?null:(p>0)===(team==='h');
 if(!fb)return[1,2,3]; // basketball: one possession; hockey: the next 1 to 3 goals
 if(has===null)return[2,3,6,7,8];
 return has?[3,6,7,8]:[2,6,7,8]}
function whyNot(team,v){const fb=R.cfg.poss==='fb';
 if(!fb)return R.cfg.poss==='hk'?'Pick 1 to 3 goals':R.cfg.poss==='mlb'?'Pick 1 to 3 runs':'Not possible on one basketball possession';
 if(v===1)return'A lone point can’t be scored on a possession';
 if(v===3)return'Only the team with the ball can kick a field goal';
 if(v===2)return'A safety only goes to the defense';
 return'Not possible'}
const winH=r=>{const p0=r.D.pm.get(0)||0;return sumIf(r.D.pm,m=>m>0)+p0/2};
function stats(){const{N,r,P,I}=R,be=r.D.best;
 $('stats').innerHTML=`<div class="stat"><small>${esc(N.h)} win</small><strong>${pct(P.wH)}</strong><div class="wp"><i style="width:${(P.wH*100).toFixed(1)}%"></i></div></div>
 <div class="stat"><small>Fair spread, ${esc(N.h)}</small><strong>${P.fairS===0?'PK':sgn(P.fairS)}</strong></div>
 <div class="stat"><small>Fair total</small><strong>${P.fairT}</strong></div>
 <div class="stat"><small>Projected final, ${esc(N.h)}–${esc(N.a)}</small><strong>${Math.round((r.meanT+r.meanM)/2)}–${Math.round((r.meanT-r.meanM)/2)}</strong></div>`;
 {const be2=r.D.best,done=r.tRem<=0,fh=done?I.hs:be2[0],fa=done?I.as:be2[1];
  $('mapBadge').innerHTML=`<small>${done?'Final score':'Most Likely Final'}</small><div class="mb-row"><i class="dotH"></i><span>${esc(N.h)}</span><b>${fh}</b></div><div class="mb-row"><i class="dotA"></i><span>${esc(N.a)}</span><b>${fa}</b></div>${done?'':`<small>${pct(r.D.max)} exact · avg ${Math.round((r.meanT+r.meanM)/2)}–${Math.round((r.meanT-r.meanM)/2)}</small>`}`}
 $('mapT').textContent=r.tRem<=0?`Final: ${N.h} ${I.hs}, ${N.a} ${I.as}`:`Most Likely Final: ${N.h} ${be[0]}, ${N.a} ${be[1]}`;
 // Next score: default "if X scores 7 next", or a hypothetical team + points
 const fb=R.cfg.poss==='fb',hk=R.cfg.poss==='hk',ot=r.D.ot??(r.D.pm.get(0)||0),inOT=I.period>R.cfg.per,over=r.tRem<=0;
 const nextModel=(team,pts)=>{const dh=team==='h'?pts:0,da=team==='a'?pts:0;
  // who gets the ball after: football safety -> scoring team receives; otherwise the other team
  const toScorer=fb&&pts===2,toHome=toScorer?team==='h':team!=='h';
  return model({...I,hs:I.hs+dh,as:I.as+da,poss:hk?0:toHome?1:-1,ytg:75,down:1,dist:10},R.cfg)};
 const cell=(l,v,sub='')=>`<div><small>${l}</small><b>${v}</b><small>${sub}</small></div>`;
 const chg=(x,y)=>`<span class="old">${pct(x)}</span><span class="arr">→</span><span class="${y>x+5e-4?'up':y<x-5e-4?'dn':''}">${pct(y)}</span>`;
 const wl=(dot,name,x,y)=>`<span class="wl"><i class="${dot}"></i><span class="nm">${esc(name)}</span>${chg(x,y)}</span>`;
 const tog=`<button type="button" class="tog" data-hyp="tog" aria-pressed="${!!st.hypOn}"><i></i><span>Hypothetical</span></button>`;
 let h=st.hypOn?'':`<div class="hyp-h"><span class="sub">Next score</span>${tog}</div>`;R.hyp=null;
 if(!st.hypOn){const po=I.poss,otc=R.cfg.poss==='mlb'?cell(I.period>9?'Extra innings':'Extra innings chance',I.period>9?'Under way':pct(r.pX)):hk&&inOT?cell('Overtime','Next goal wins',`then a shootout`):cell(inOT?'Another overtime':'Overtime chance',pct(ot));
  if(fb&&po!==0&&!over){const T=po>0?'h':'a',TN=T==='h'?N.h:N.a,w7=winH(nextModel(T,7)),w3=winH(nextModel(T,3)),dist=Math.round(I.ytg)+17,fg=fgMake(dist,st.sport);
   h+=`<div class="hyp-out fb4">`+cell(`If ${esc(TN)} scores a TD`,chg(P.wH,w7),`${esc(N.h)} win`)
    +cell(`If ${esc(TN)} kicks a FG`,chg(P.wH,w3),`${esc(N.h)} win`)
    +cell(`${dist}-yd FG make`,fg<.02?'&lt;2%':pct(fg),st.sport==='nfl'?'avg NFL kicker':'avg D1 kicker')+otc+`</div>`}
  else{const bb=R.cfg.poss==='mlb',pts=fb?7:hk||bb?1:6,unit=fb?'scores 7':hk?'scores':bb?'scores a run':`goes on a ${pts}-0 run`;
   const wh=over?NaN:winH(nextModel('h',pts)),wa=over?NaN:winH(nextModel('a',pts));
   h+=`<div class="hyp-out">`+cell(`If ${esc(N.h)} ${unit} next`,isFinite(wh)?chg(P.wH,wh):'—',`${esc(N.h)} win`)
    +cell(`If ${esc(N.a)} ${unit} next`,isFinite(wa)?chg(P.wH,wa):'—',`${esc(N.h)} win`)+otc+`</div>`
   if(fb&&!over)h+=I.period===0||isHT()?`<p class="cap hyp-hint">Touchdown, field goal and kicker odds appear once ${I.period===0?'the game is live':'the second half starts'} and a team has the ball.</p>`:`<p class="cap hyp-hint">Who has the ball? <button type="button" data-setposs="1"><i class="dotH"></i>${esc(N.h)}</button><button type="button" data-setposs="-1"><i class="dotA"></i>${esc(N.a)}</button> to see touchdown, field goal and kicker odds.</p>`}}
 else{const team=st.hypTeam==='a'?'a':'h',ok=possiblePts(team);let pts=+st.hypPts||7;if(!ok.includes(pts)){pts=ok.includes(7)?7:ok[0];st.hypPts=pts}
  const T=team==='h'?N.h:N.a;
  h+=`<div class="hyp-h on"><div class="hseg">${['h','a'].map(k=>`<button type="button" data-hteam="${k}" aria-pressed="${k===team}"><i class="${k==='h'?'dotH':'dotA'}"></i>${esc(k==='h'?N.h:N.a)}</button>`).join('')}</div>
   <div class="hpts">${[1,2,3,6,7,8].map(v=>`<button type="button" data-hpts="${v}" aria-pressed="${v===pts}" ${ok.includes(v)?'':`disabled title="${esc(whyNot(team,v))}"`}>+${v}</button>`).join('')}</div>${tog}</div>`;
  if(over||pts==null){h+=`<p class="cap">The game is over.</p>`}
  else{const r2=nextModel(team,pts),w2=winH(r2),sp=I.spLine,t=I.totLine,ot2=r2.D.ot??(r2.D.pm.get(0)||0);
   const cov=(rr)=>{const w=sumIf(rr.D.pm,m=>m+sp>0),l=sumIf(rr.D.pm,m=>m+sp<0);return w/(w+l)},ovr=(rr)=>{const w=sumIf(rr.D.pt,x=>x>t),l=sumIf(rr.D.pt,x=>x<t);return w/(w+l)};
   const nh=I.hs+(team==='h'?pts:0),na=I.as+(team==='a'?pts:0),nxt=pts===2&&fb?T:(team==='h'?N.a:N.h);
   R.hyp={best:r2.D.best,p:r2.D.max,T,pts,nh,na};
   h+=`<p class="cap hyp-what">If <b class="ink">${esc(T)} scores ${pts}${hk?` goal${pts>1?'s':''}`:''}</b> (${esc(N.h)} ${nh}, ${esc(N.a)} ${na}${fb?`, ${esc(nxt)} ball next`:''}). Grey ring on the map: new most likely final.</p><div class="hyp-out on">`
    +cell('Win chance',wl('dotH',N.h,P.wH,w2)+wl('dotA',N.a,1-P.wH,1-w2))
    +(isFinite(sp)?cell(`${esc(N.h)} ${sgn(sp)} covers`,chg(cov(r),cov(r2))):'')
    +(isFinite(t)?cell(`Over ${t}`,chg(ovr(r),ovr(r2))):'')
    +cell(inOT?'Another overtime':'Overtime chance',chg(ot,ot2))+`</div>`}}
 $('quad').innerHTML=h;
}
function table(){const{I,P,Rc}=R;
 $('tbl').tBodies[0].innerHTML=P.sides.map(s=>{const has=isFinite(s.listed),stake=has?I.bank*s.kelly*I.kelly:0;
  return `<tr class="${R.cur===s?'rec':''}"><td data-l="Bet">${esc(s.label)}${s.push>.01?` <small style="color:var(--mute)">push ${pct(s.push)}</small>`:''}</td><td data-l="Listed">${has?`${pct(s.listed)} · ${toAm(s.listed)}${I.fee>0?`<br><em class="feep" title="Price with the fee">${pct(s.cost)} · ${toAm(s.cost)}</em>`:''}`:'—'}</td><td data-l="No-vig">${pct(s.fair)}</td><td data-l="Model">${pct(s.mp)}</td><td data-l="Edge" class="${s.edge>=I.thresh?'pos':s.edge<0?'neg':''}">${pp(s.edge)}</td><td data-l="Power">${isFinite(s.power)?`<span class="pw" style="background:${pill(s.power)}">${s.power.toFixed(1)}</span>`:'—'}</td><td data-l="EV per $100" class="${s.ev>0?'pos':s.ev<0?'neg':''}">${has?money(s.ev*100):'—'}</td><td data-l="Stake">${s.over&&has?`<span class="overcap" title="Priced over your ${Math.round(I.maxP*100)}% limit, so never recommended">Over ${Math.round(I.maxP*100)}%</span>`:stake>0&&s.ev>0&&s.edge>=I.thresh?money(stake):'—'}</td></tr>`}).join('');
}
function checks(){const{I,N,r,P}=R,L=[],mk=P.mk,th=I.thresh;
 const pairs=[['Moneyline',mk.ml,P.sides.filter(s=>s.grp==='ml')],['Spread',mk.sp,P.sides.filter(s=>s.grp==='sp')],['Total',mk.tp,P.sides.filter(s=>s.grp==='tot')]];
 for(const[nm,m,ss]of pairs){if(!m)continue;
  if(m.both&&m.vig<0)L.push(['bad',`${nm}: the two sides add to ${pct(1+m.vig)}, under 100%. Either a price is mistyped or the books disagree enough for an arbitrage.`]);
  else if(m.both&&m.vig>.08)L.push(['warn',`${nm}: ${pct(m.vig)} margin on this market, heavier than the usual 4–6% live.`]);
  if(!m.both)L.push(['warn',`${nm}: only one side entered, so the margin cannot be removed and edges are overstated.`]);
  const off=ss.find(s=>isFinite(s.edge)&&s.edge>=th);
  if(off)L.push(['bad',`${nm} looks mispriced: listed ${pct(off.fair)} no-vig for ${off.label}, model says ${pct(off.mp)}. The market underrates this side by ${pp(off.edge)} pts.`]);
  else if(ss.some(s=>isFinite(s.edge)))L.push(['ok',`${nm} is in line with the model, within ${(th*100).toFixed(1)} pts.`])}
 if(isFinite(mk.mML)&&isFinite(mk.mSP)&&mk.sp){const d=mk.mML-mk.mSP;
  if(Math.abs(d)>Math.max(1,.12*r.sM))L.push(['warn',`Moneyline and spread disagree: the moneyline prices ${side(mk.mML,N)}, the spread prices ${side(mk.mSP,N)}. ${d<0?N.h:N.a} moneyline is the cheaper way to back ${d<0?N.h:N.a}.`]);
  else L.push(['ok',`Moneyline and spread agree with each other (${side(mk.mML,N)} vs ${side(mk.mSP,N)}).`])}
 if(r.pre&&r.pre.both&&isFinite(I.preSp)&&!isHK()&&!r.mlb){const pw=cdf(-I.preSp/r.sdM),d=r.pre.fa-pw;
  if(Math.abs(d)>.04)L.push(['warn',`Pregame lines disagree: the spread implied ${N.h} ${pct(pw)} to win, the moneyline ${pct(r.pre.fa)}.`])}
 if(r.el>0&&isFinite(I.totLine)&&!r.mlb){const pace=I.hs+I.as+r.obsPace*r.tRem;if(Math.abs(pace-I.totLine)>r.sT*.5)L.push(['warn',`At the current pace the game finishes near ${pace.toFixed(1)}, ${Math.abs(pace-I.totLine).toFixed(1)} from the live total of ${I.totLine}. The model shrinks pace toward the pregame total, projecting ${r.meanT.toFixed(1)}.`])}
 if(r.blow>0){const ld=r.curM>0?N.h:N.a,per=R.cfg.per===2?'2nd half':R.cfg.per===3?'3rd period':'4th quarter';L.push(['info',`Blowout: ${ld} leads by ${Math.abs(r.curM)} in the ${per}. The model expects the clock to run, with about ${Math.round((1-r.slow)*100)}% less scoring the rest of the way (projected total ${r.meanT.toFixed(1)}).`])}
 if(r.src==='none')L.push(['warn','No pregame or live spread or moneyline entered, so the model assumes an even game.']);
 else if(r.src.startsWith('live'))L.push(['info',`No pregame lines entered, so the model's baseline comes from the ${r.src}${r.tsrc==='live'?' and live total':''}. Edges come from momentum, possession, key numbers and disagreements between markets.`]);
 if(!L.length)L.push(['ok','Enter live prices to check them.']);
 R.flags=L.filter(x=>x[0]==='warn'||x[0]==='bad').length;
 $('checks').innerHTML=L.map(([c,t])=>`<li class="${c}">${esc(t)}</li>`).join('');
}
function mom(){const{N,r,I}=R;$('needle').style.transform=`rotate(${(r.momIdx*90).toFixed(1)}deg)`;
 if(r.el<=0){$('momC').innerHTML='<h3>Momentum</h3><p class="cap">Starts once the clock runs.</p>';return}
 const vs=r.curM-r.rP*r.el,lead=vs>=0?N.h:N.a,idx=Math.round(r.momIdx*100);
 $('momC').innerHTML=`<h3>Momentum</h3><p class="mi">${Math.abs(idx)} <span>${idx===0?'neutral':'toward '+esc(idx>0?N.h:N.a)}</span></p>
 <p class="cap" style="margin-top:4px">Moves margin <b class="ink">${Math.abs(r.shM).toFixed(1)} toward ${esc(r.shM>=0?N.h:N.a)}</b>, total <b class="ink">${r.shT>=0?'+':'−'}${Math.abs(r.shT).toFixed(1)}</b> at ${Math.round(I.mom*100)}% influence.</p>`;
 // (the Momentum Breakdown section was removed, Dec 2026: the gauge above keeps the headline)
}
const LAD=[{k:'pre',n:'Pregame',d:'The original pregame line, before anything happened.'},{k:'mkt',n:'Live market',d:'What the market prices right now, with the bookmaker margin removed.'},{k:'mod',n:'Model',d:'This model: score, clock, possession and momentum.'},{k:'nom',n:'No momentum',d:'The model with momentum switched off: score, clock and the baseline rate only.'}];
const ladHide=new Set();
function ladder(){const{N,r,P,I}=R,mk=P.mk,live=r.src.startsWith('live');
 $('ladLeg').innerHTML=LAD.map(x=>`<button type="button" class="lchip ${x.k}" data-k="${x.k}" aria-pressed="${!ladHide.has(x.k)}" title="${x.d}"><i></i>${x.n}</button>`).join('');
 const H=`<span class="h">${esc(N.h)}</span>`,A=`<span class="a">${esc(N.a)}</span>`,tm=v=>v>0?H:A;
 const sd=v=>Math.abs(v)<.05?'even':`${v>0?esc(N.h):esc(N.a)} by ${Math.abs(v).toFixed(1)}`;
 const row=o=>{const vals=LAD.map(x=>({...x,v:o.v[x.k]})).filter(x=>isFinite(x.v));if(!vals.length)return'';
  let lo=Math.min(...vals.map(x=>x.v),...(o.must||[])),hi=Math.max(...vals.map(x=>x.v),...(o.must||[]));const pad=Math.max(o.minPad,(hi-lo)*.18);lo=o.clamp?Math.max(o.clamp[0],lo-pad):lo-pad;hi=o.clamp?Math.min(o.clamp[1],hi+pad):hi+pad;
  const X=v=>((v-lo)/(hi-lo)*100);
  const shown=vals.filter(x=>!ladHide.has(x.k)).sort((a,b)=>X(a.v)-X(b.v)),lanes=[];
  for(const x of shown){let L=0;while(lanes[L]!=null&&X(x.v)-lanes[L]<24)L++;lanes[L]=X(x.v);x.lane=L}
  const nl=Math.max(1,lanes.length),top=nl*22+8,trackY=top+6;
  let h=`<div class="lplot" style="height:${trackY+40}px"><div class="ltrack" style="top:${trackY-6}px;background:${o.bg(X)}"></div>`;
  if(o.zero!=null&&o.zero>lo&&o.zero<hi)h+=`<i class="lzero" style="left:${X(o.zero)}%;top:${trackY-10}px"></i>`;
  const m=o.v.mkt,d=o.v.mod;
  if(isFinite(m)&&isFinite(d)&&!ladHide.has('mkt')&&!ladHide.has('mod'))h+=`<i class="lgap" style="left:${Math.min(X(m),X(d))}%;width:${Math.abs(X(d)-X(m))}%;top:${trackY-6}px" title="Gap between the market and the model"></i>`;
  for(const x of vals){const hid=ladHide.has(x.k)?' hide':'';const tip=`${x.n}: ${o.f(x.v)}. ${x.d}`;
   h+=`<button type="button" class="mk ${x.k}${hid}" style="left:${X(x.v)}%;top:${trackY}px" data-tip="${esc(tip)}" aria-label="${esc(tip)}"></button>`;
   if(!hid)h+=`<span class="llab ${x.k}${X(x.v)<18?' l':X(x.v)>82?' r':''}" style="left:${X(x.v)}%;top:${(nl-1-x.lane)*22}px">${esc(x.n)} · ${esc(o.short(x.v))}</span>`}
  h+=o.ticks(lo,hi).map(t=>`<span class="ltick${X(t)<10?' l':X(t)>90?' r':''}" style="left:${X(t)}%;top:${trackY+14}px">${esc(o.tl(t))}</span>`).join('');
  h+='</div>';
  return `<div class="lad"><div class="lad-h"><b>${o.t}</b>${o.edge}</div>${h}<p class="lsay">${o.say}</p></div>`};
 const tk=(lo,hi)=>ticks(lo,hi,400);
 // margin, home perspective
 const U=unit(),HF=isHK()?.15:.5,mM=isFinite(mk.mSP)?mk.mSP:mk.mML,pM=live?NaN:r.mu0,dM=r.meanM-mM,mv=mM-pM;
 const spT=isFinite(I.spLine)?(dM>0?`${esc(N.h)} ${sgn(I.spLine)}`:`${esc(N.a)} ${sgn(-I.spLine)}`):(dM>0?esc(N.h):esc(N.a));
 let sayM=isFinite(pM)&&isFinite(mM)?`Since pregame the market has moved <b>${Math.abs(mv).toFixed(1)} ${U} toward ${tm(mv)}</b> (${sd(pM)} → ${sd(mM)}). `:'';
 sayM+=isFinite(mM)?(Math.abs(dM)<HF?`The model's projection is within ${isHK()?'a few tenths of a goal':'half a point'} of the market (${sd(r.meanM)}).${R.cfg.poss==='fb'?' Any spread edge here comes from how often games land on key numbers like 3 and 7; see the priced bets below.':' Little or no edge on the spread.'}`:`The model has ${sd(r.meanM)}, <b>${Math.abs(dM).toFixed(1)} ${U} better for ${tm(dM)}</b> than the market, so the value is on <b class="y">${spT}</b>.`):`The model has ${sd(r.meanM)}. Enter a live spread or moneyline to compare.`;
 if(Math.abs(r.meanM-r.priorM)>=.3)sayM+=` Momentum accounts for ${Math.abs(r.meanM-r.priorM).toFixed(1)} ${U} of it.`;
 const awayC='color-mix(in srgb,var(--away) 55%,transparent)',homeC='color-mix(in srgb,var(--home) 55%,transparent)';
 const html=row({t:'Final Margin',v:{pre:pM,mkt:mM,mod:r.meanM,nom:r.priorM},minPad:isHK()?1:3,must:[0],zero:0,
  bg:X=>`linear-gradient(90deg,${awayC},transparent ${X(0)}%,${homeC})`,f:sd,short:v=>sd(v),ticks:tk,tl:t=>t===0?'Even':`${t>0?N.h:N.a} ${Math.abs(t)}`,
  edge:isFinite(mM)?(Math.abs(dM)<HF?'<span class="edge flat">In line</span>':`<span class="edge pos">Model ${Math.abs(dM).toFixed(1)} ${U} toward ${esc(dM>0?N.h:N.a)}</span>`):'',say:sayM})
 // total
 +(()=>{const mT=mk.tMk,pT=r.tsrc!=='pregame'?NaN:isHK()?I.preTot:r.T0,dT=r.meanT-mT,mv2=mT-pT;
  let say=isFinite(pT)&&isFinite(mT)?`Since pregame the market total has moved <b>${mv2>=0?'up':'down'} ${Math.abs(mv2).toFixed(1)}</b> (${pT.toFixed(1)} → ${mT.toFixed(1)}). `:'';
  say+=isFinite(mT)?(Math.abs(dT)<HF?`The model agrees with the market (${r.meanT.toFixed(1)}). No edge on the total.`:`The model projects <b>${r.meanT.toFixed(1)}</b>, ${Math.abs(dT).toFixed(1)} ${dT>0?'more':'fewer'} ${isHK()?'goals':'points'} than the market, so the value is on the <b class="y">${dT>0?'Over':'Under'} ${I.totLine}</b>.`):`The model projects ${r.meanT.toFixed(1)}. Enter a live total to compare.`;
  if(Math.abs(r.meanT-r.priorT)>=.3)say+=` Pace momentum accounts for ${Math.abs(r.meanT-r.priorT).toFixed(1)} ${U}.`;
  return row({t:'Final Total',v:{pre:pT,mkt:mT,mod:r.meanT,nom:r.priorT},minPad:isHK()?1:3,zero:isFinite(mT)?mT:null,
   bg:X=>isFinite(mT)?`linear-gradient(90deg,color-mix(in srgb,var(--mute) 30%,transparent) ${X(mT)}%,color-mix(in srgb,var(--ink) 35%,transparent) ${X(mT)}%)`:'var(--line)',
   f:v=>v.toFixed(1),short:v=>v.toFixed(1),ticks:tk,tl:t=>String(t),
   edge:isFinite(mT)?(Math.abs(dT)<HF?'<span class="edge flat">No edge</span>':`<span class="edge pos">Model ${Math.abs(dT).toFixed(1)} ${dT>0?'over':'under'}</span>`):'',say})})()
 // win probability
 +(()=>{const pW=r.pre?r.pre.fa*100:live?NaN:cdf(r.mu0/r.sdM)*100,mW=mk.ml?mk.ml.fa*100:NaN,w=P.wH*100,dW=w-mW;
  let say=isFinite(pW)&&isFinite(mW)?`${H} started at <b>${pW.toFixed(1)}%</b> and the market now has them at <b>${mW.toFixed(1)}%</b>. `:'';
  say+=isFinite(mW)?(Math.abs(dW)<1?`The model agrees (${w.toFixed(1)}%). No edge on the moneyline.`:`The model has ${w.toFixed(1)}%, so the moneyline value is on <b class="y">${esc(dW>0?N.h:N.a)}</b> (${Math.abs(dW).toFixed(1)} pts).`):`The model has ${H} at ${w.toFixed(1)}%. Enter live moneyline prices to compare.`;
  return row({t:`${esc(N.h)} Win Probability`,v:{pre:pW,mkt:mW,mod:w,nom:cdf(r.priorM/r.sM)*100},minPad:5,clamp:[0,100],must:[50],zero:50,
   bg:X=>`linear-gradient(90deg,${awayC},transparent ${X(50)}%,${homeC})`,f:v=>v.toFixed(1)+'%',short:v=>v.toFixed(1)+'%',ticks:tk,tl:t=>t+'%',
   edge:isFinite(mW)?(Math.abs(dW)<1?'<span class="edge flat">No edge</span>':`<span class="edge pos">Model ${Math.abs(dW).toFixed(1)} pts toward ${esc(dW>0?N.h:N.a)}</span>`):'',say})})();
 $('ladder').innerHTML=html;
}


const pill=x=>x>=6?'#5fd394':x<=4?'#ff9a90':'#e3e6ea';
const pcol=x=>x>=6?'var(--good)':x<=4?'var(--bad)':'var(--mute)';
function fillRate(lineOnly){const I=R?R.I:read(),m=$('rMkt').value,yn=st.mode==='yn',side=$('rSide').value;let pk=$('rPick').value;
 if(m==='tot'){const lo=$('rLo').value.trim(),hi=$('rHi').value.trim();if(lo&&hi)return;pk=hi&&!lo?'u':'o';
  if(lineOnly&&(lo||hi))return;if(isFinite(I.totLine))$(pk==='u'?'rHi':'rLo').value=String(I.totLine)}
 const homeSide=m==='tot'?pk!=='u':pk!=='a',useHome=yn&&side==='no'?!homeSide:homeSide;
 const line=m==='sp'?(pk==='a'?-I.spLine:I.spLine):m==='tot'?I.totLine:NaN;
 if(isFinite(line)&&m!=='tot')$('rLine').value=m==='sp'?fmtLine(line):String(line);
 if(lineOnly)return;
 const pr=m==='dist'?((pk!=='n')!==(yn&&side==='no')?I.dsY:I.dsN):m==='ml'?(useHome?I.mlH:I.mlA):m==='sp'?(useHome?I.spH:I.spA):(useHome?I.ov:I.un);
 if(isFinite(pr))$('rPrice').value=fromProb(pr,st.fmt)}
// Totals take an Over number, an Under number, or both. Both make a range: the bet is that the total lands between them.
function rateOut(){R.rate=null;const{I,N,r}=R,yn=st.mode==='yn',side=$('rSide').value;let m=$('rMkt').value,pk=$('rPick').value,line=num($('rLine').value),lo=NaN,hi=NaN;
 if(m==='tot'){lo=num($('rLo').value);hi=num($('rHi').value);if(isFinite(lo)&&isFinite(hi))m='rng';else if(isFinite(hi)){pk='u';line=hi}else{pk='o';line=lo}}
 if(m==='rng'&&!(lo<hi)){$('rOut').innerHTML=`<p class="cap" style="margin-top:8px">The Over number has to be below the Under number to make a range.</p>`;return}
 const S={mkt:m,pick:pk,line,side,price:I.rPrice,lo,hi},x=rate(r,S,yn,I.fee);
 const what=m==='ml'?`${pk==='a'?N.a:N.h} wins`:m==='sp'?`${pk==='a'?N.a:N.h} ${isFinite(line)?fmtLine(line).replace('-','−'):''}`:m==='rng'?`Total ${isMMA()?'rounds ':''}between ${lo} and ${hi}`:m==='dist'?(pk==='n'?'Ends inside the distance':'Goes the distance'):`${pk==='u'?'Under':'Over'} ${isFinite(line)?line:''}${isMMA()?' rounds':''}`;
 const desc=yn?`${side.toUpperCase()} on “${what}”`:what,three=rngChips(r,m,pk,line,lo,hi);
 if(!x){$('rOut').innerHTML=`<p class="cap" style="margin-top:8px">${m==='tot'?'Enter an Over number, an Under number, or both for a range.':`Enter a line to rate ${esc(desc)}.`}</p>`;return}
 if(!isFinite(x.score)){$('rOut').innerHTML=`${three}<div class="ro"><p class="cap">${esc(desc)}: model ${pct(x.mp)} (${toAm(x.mp)}). Enter your price to get a power score.</p></div>`;return}
 const sc=x.score,on=Math.round(sc),p8=x.mp-.06;
 $('rOut').innerHTML=`${three}<div class="ro"><div class="big">${sc.toFixed(1)}<small>/10</small></div><div><div class="vd" style="color:${pcol(sc)}">${verdict(sc)}</div><div class="pbar">${Array.from({length:10},(_,i)=>`<i style="${i<on?`background:${pcol(sc)}`:''}"></i>`).join('')}</div><small class="cap">${esc(desc)}</small></div>
 <div class="kv"><div><small>Model</small><strong>${pct(x.mp)}</strong></div>${I.fee>0?`<div><small>Price with fee</small><strong class="feep">${pct(x.cost)} · ${toAm(x.cost)}</strong></div>`:''}<div><small>Edge vs price</small><strong class="${x.edge>0?'pos':x.edge<0?'neg':''}">${pp(x.edge)} pts</strong></div><div><small>EV per $100</small><strong>${money(x.ev*100)}</strong></div></div>
 ${I.rPrice>I.maxP+1e-9?`<p class="overcap-n">Priced at ${pct(I.rPrice)}, over your ${Math.round(I.maxP*100)}% limit: you don't take lines this expensive.</p>`:''}<p class="cap">Fair price ${pct(x.mp)} (${toAm(x.mp)}).${p8>0?` Scores 8 at ${pct(p8)} (${toAm(p8)}) or better.`:''}${x.push>.005?` Push ${pct(x.push)}.`:''}${x.ev>0&&I.bank>0?` Stake ${money(I.bank*x.kelly*I.kelly)}.`:''}</p><div class="slip-act">${btBtn('logRate','Log this line',desc)}</div></div>`;R.rate={x,desc,m,pk,line,side,yn,lo,hi}}
// Over, inside and under chances for a total (the model's view, before any price); the one being rated is highlighted
function rngChips(r,m,pk,line,lo,hi){if(m!=='tot'&&m!=='rng')return'';const pt=r.D.pt,P=f=>sumIf(pt,f),am=p=>p>.005&&p<.995?` <i>${toAm(p)}</i>`:'';
 const c=(t,p,on,cls='')=>`<div class="rc ${cls}${on?' on':''}"><small>${t}</small><strong>${pct(p)}${am(p)}</strong></div>`;
 if(m==='rng')return`<div class="rchips">${c(`Over ${lo}`,P(t=>t>lo),false)}${c('Inside',P(t=>t>lo&&t<hi),true,'mid')}${c(`Under ${hi}`,P(t=>t<hi),false)}</div><div class="rbar"><i style="width:${(P(t=>t<=lo)*100).toFixed(2)}%"></i><b style="width:${(P(t=>t>lo&&t<hi)*100).toFixed(2)}%"></b><i style="flex:1"></i></div>`;
 if(!isFinite(line))return'';const ps=P(t=>t===line);
 return`<div class="rchips two">${c(`Over ${line}`,P(t=>t>line),pk!=='u')}${c(`Under ${line}`,P(t=>t<line),pk==='u')}${ps>.005?c('Push',ps,false):''}</div>`}
function ticks(lo,hi,W){const span=hi-lo,want=W<520?4:8,raw=span/want,s=[1,2,5,10,20,25,50].find(x=>x>=raw)||100;const t=[];for(let v=Math.ceil(lo/s)*s;v<=hi;v+=s)t.push(v);return t}
function bars(svg,map,line,kind,pre){const W=svg.clientWidth,H=svg.clientHeight;if(!W||!H)return;const{N}=R;
 const ks=[...map.keys()],mx=Math.max(...map.values());let lo=Math.min(...ks.filter(k=>map.get(k)>=mx*.01)),hi=Math.max(...ks.filter(k=>map.get(k)>=mx*.01));
 for(const v of[line,pre])if(isFinite(v)){const L=kind==='m'?-v:v;lo=Math.min(lo,Math.floor(L)-1);hi=Math.max(hi,Math.ceil(L)+1)}if(kind==='m'){lo=Math.min(lo,-1);hi=Math.max(hi,1)}
 const m={l:6,r:6,t:20,b:24},iw=W-m.l-m.r,ih=H-m.t-m.b,n=hi-lo+1,bw=iw/n,x=v=>m.l+(v-lo+.5)*bw,y=p=>m.t+ih-p/mx*ih;
 let s='';for(let v=lo;v<=hi;v++){const p=map.get(v)||0;if(!p)continue;let c,o=.9;
  if(kind==='m')c=isFinite(line)?(v+line>0?'var(--home)':v+line<0?'var(--away)':'var(--mute)'):(v>0?'var(--home)':v<0?'var(--away)':'var(--mute)');
  else{c=isFinite(line)?(v>line?'var(--ink)':v<line?'var(--mute)':'var(--mark)'):'var(--ink)';if(isFinite(line)&&v<line)o=.45}
  s+=`<rect data-v="${v}" x="${(x(v)-bw/2+Math.min(1,bw*.1)).toFixed(1)}" y="${y(p).toFixed(1)}" width="${Math.max(1,bw-Math.min(2,bw*.2)).toFixed(1)}" height="${(m.t+ih-y(p)).toFixed(1)}" fill="${c}" opacity="${o}"/>`}
 s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${m.t+ih}" y2="${m.t+ih}" stroke="var(--ink)"/>`;
 s+=ticks(lo,hi,W).map(v=>`<text x="${x(v)}" y="${H-6}" text-anchor="middle">${kind==='m'?(v>0?'+':'')+v:v}</text>`).join('');
 if(isFinite(line)){const lx=kind==='m'?x(-line):m.l+(line-lo+.5)*bw;s+=`<line x1="${lx}" x2="${lx}" y1="${m.t-4}" y2="${m.t+ih}" stroke="var(--ink)" stroke-dasharray="4 3"/><text x="${lx+(lx>W*.6?-4:4)}" y="${m.t-6}" text-anchor="${lx>W*.6?'end':'start'}" style="fill:var(--ink)">${kind==='m'?esc(N.h)+' '+sgn(line):'Total '+line}</text>`}
 if(isFinite(pre)){const px=kind==='m'?x(-pre):m.l+(pre-lo+.5)*bw,lx2=isFinite(line)?(kind==='m'?x(-line):m.l+(line-lo+.5)*bw):NaN,right=Math.abs(px-lx2)<2?px>W*.6:isFinite(lx2)?px<lx2:px>W*.6;s+=`<line x1="${px}" x2="${px}" y1="${m.t+10}" y2="${m.t+ih}" stroke="var(--cPre)" stroke-width="2" stroke-dasharray="1 3" stroke-linecap="round"/><text x="${px+(right?-4:4)}" y="${m.t+10}" text-anchor="${right?'end':'start'}" style="fill:var(--cPre)">Pregame ${kind==='m'?esc(N.h)+' '+sgn(+pre.toFixed(1)):+pre.toFixed(1)}</text>`}
 svg.innerHTML=s;svg._g={lo,hi,ml:m.l,mt:m.t,ih,bw,kind,map};if(svg._rg)rgShow(svg);else if(svg._hv!=null)hvShow(svg,svg._hv)}
// ---------- hover a margin or total chart: a line at that number and the model's chances either side ----------
// Totals snap to half points only (223.5), so there is never a push. Margins snap to whole and half points; on a whole number the rest is a push.
// On the margin chart a number is the home team's spread the other way round (margin 4.5 = home −4.5).
function hvProbs(map,s){let t=0,up=0,eq=0;for(const[v,p]of map){t+=p;if(v>s+1e-9)up+=p;else if(Math.abs(v-s)<1e-9)eq+=p}return t>0?{up:up/t,eq:eq/t,dn:Math.max(0,1-(up+eq)/t)}:null}
function hvShow(svg,s){const g=svg._g;if(!g||!R)return;const{N}=R,P=hvProbs(g.map,s);if(!P)return;const x=g.ml+(s-g.lo+.5)*g.bw;
 let l=svg.querySelector('.hv-l');if(!l){l=document.createElementNS('http://www.w3.org/2000/svg','line');l.setAttribute('class','hv-l');svg.appendChild(l)}
 l.setAttribute('x1',x);l.setAttribute('x2',x);l.setAttribute('y1',g.mt-4);l.setAttribute('y2',g.mt+g.ih);
 const tip=hvTip(svg);
 const am=p=>p>1/11&&p<10/11?` <i>${toAm(p)}</i>`:'',push=P.eq>.0005?`<span>Push ${pct(P.eq)}</span>`:'';
 tip.innerHTML=g.kind==='t'?`<b>Total ${s}</b><span>Over ${pct(P.up)}${am(P.up)}</span><span>Under ${pct(P.dn)}${am(P.dn)}</span>${push}`
  :s===0?`<b>Who wins</b><span>${esc(N.h)} ${pct(P.up)}${am(P.up)}</span><span>${esc(N.a)} ${pct(P.dn)}${am(P.dn)}</span>${P.eq>.0005?`<span>Tie ${pct(P.eq)}</span>`:''}`
  :`<b>${esc(N.h)} ${sgn(-s)}</b><span>${esc(N.h)} ${sgn(-s)} covers ${pct(P.up)}${am(P.up)}</span><span>${esc(N.a)} ${sgn(s)} covers ${pct(P.dn)}${am(P.dn)}</span>${push}`;
 tip.innerHTML+='<small>Drag across the chart for a range</small>';tip.classList.remove('rg');hvPlace(svg,tip,x+12,x-12)}
function hvTip(svg){const fig=svg.parentElement;let tip=fig.querySelector('.hv-tip');if(!tip){tip=document.createElement('div');tip.className='hv-tip';tip.setAttribute('role','status');fig.appendChild(tip)}return tip}
function hvPlace(svg,tip,right,left){const g=svg._g,w=svg.parentElement.clientWidth;tip.hidden=false;const tw=tip.offsetWidth,l=right+tw>w?left-tw:right;tip.style.left=Math.max(4,Math.min(w-tw-4,l))+'px';tip.style.top=(g.mt+6)+'px'}
function hvHide(svg){svg._hv=null;const l=svg.querySelector('.hv-l');if(l)l.remove();if(svg._rg)return;const t=svg.parentElement.querySelector('.hv-tip');if(t)t.hidden=true}
// Drag across a chart to pick a range. Its edges sit on half points, so every outcome is either in or out (no pushes).
// The range stays until a click without dragging, a new drag, or Escape.
function rgProb(map,a,b){let t=0,in_=0;for(const[v,p]of map){t+=p;if(v>a&&v<b)in_+=p}return t>0?in_/t:NaN}
function rgLabel(kind,a,b){const lo=a+.5,hi=b-.5,{N}=R;
 if(kind==='t')return lo===hi?`Total exactly ${lo}`:`Total ${lo} to ${hi}`;
 const by=(t,x,y)=>x===y?`${esc(t)} by exactly ${x}`:`${esc(t)} by ${x} to ${y}`;
 if(lo>=1)return by(N.h,lo,hi);if(hi<=-1)return by(N.a,-hi,-lo);if(lo===0&&hi===0)return 'Tie';
 if(lo===0)return `${esc(N.h)} by up to ${hi}, or a tie`;if(hi===0)return `${esc(N.a)} by up to ${-lo}, or a tie`;
 return `${esc(N.a)} by up to ${-lo} through ${esc(N.h)} by up to ${hi}`}
function rgShow(svg){const g=svg._g,rg=svg._rg;if(!g||!rg||!R)return;const X=e=>g.ml+(e-g.lo+.5)*g.bw,x1=X(rg.a),x2=X(rg.b),NS='http://www.w3.org/2000/svg';
 const l=svg.querySelector('.hv-l');if(l)l.remove();
 let band=svg.querySelector('.hv-r');if(!band){band=document.createElementNS(NS,'rect');band.setAttribute('class','hv-r');svg.insertBefore(band,svg.firstChild)}
 band.setAttribute('x',x1);band.setAttribute('width',Math.max(1,x2-x1));band.setAttribute('y',g.mt-4);band.setAttribute('height',g.ih+4);
 for(const[k,x]of[['a',x1],['b',x2]]){let e=svg.querySelector('.hv-re.'+k);if(!e){e=document.createElementNS(NS,'line');e.setAttribute('class','hv-re '+k);svg.appendChild(e)}e.setAttribute('x1',x);e.setAttribute('x2',x);e.setAttribute('y1',g.mt-4);e.setAttribute('y2',g.mt+g.ih)}
 svg.querySelectorAll('rect[data-v]').forEach(r=>{const v=+r.dataset.v;r.classList.toggle('hv-out',!(v>rg.a&&v<rg.b))});svg.classList.add('ranging');
 const p=rgProb(g.map,rg.a,rg.b),am=q=>q>1/11&&q<10/11?` <i>${toAm(q)}</i>`:'',tip=hvTip(svg);
 tip.innerHTML=`<b>${rgLabel(g.kind,rg.a,rg.b)}</b><span class="hv-yes">Yes, inside ${pct(p)}${am(p)}</span><span class="hv-no">No, outside ${pct(1-p)}${am(1-p)}</span><small>${rg.drag?'Release to keep it':'Click the chart to clear'}</small>`;
 tip.classList.add('rg');hvPlace(svg,tip,x2+10,x1-10)}
function rgClear(svg){svg._rg=null;svg.classList.remove('ranging');svg.querySelectorAll('.hv-r,.hv-re').forEach(e=>e.remove());svg.querySelectorAll('.hv-out').forEach(r=>r.classList.remove('hv-out'));const t=svg.parentElement.querySelector('.hv-tip');if(t)t.hidden=true}
for(const id of['mChart','tChart']){const svg=$(id);let D=null;
 const val=e=>{const g=svg._g,r=svg.getBoundingClientRect();return Math.max(g.lo-.5,Math.min(g.hi+.5,g.lo-.5+(e.clientX-r.left-g.ml)/g.bw))};
 const edge=c=>{const g=svg._g;return Math.max(g.lo-.5,Math.min(g.hi+.5,Math.round(c-.5)+.5))};
 const hover=e=>{const g=svg._g,c=val(e),s=g.kind==='t'?Math.min(g.hi+.5,Math.round(c-.5)+.5):Math.round(c*2)/2;svg._hv=s;hvShow(svg,s)};
 svg.addEventListener('pointerdown',e=>{if(!svg._g||e.button>0)return;D={x:e.clientX,e0:edge(val(e)),moved:false,had:!!svg._rg};try{svg.setPointerCapture(e.pointerId)}catch(_){}});
 svg.addEventListener('pointermove',e=>{if(!svg._g)return;
  if(D){if(!D.moved&&Math.abs(e.clientX-D.x)<5)return;D.moved=true;const c=val(e);let e1=edge(c);
   // always cover at least one outcome: an edge on the start point steps toward the pointer
   if(e1===D.e0)e1=D.e0+(c>=D.e0?1:-1);svg._hv=null;svg._rg={a:Math.min(D.e0,e1),b:Math.max(D.e0,e1),drag:true};rgShow(svg);return}
  if(!svg._rg)hover(e)});
 const end=e=>{if(!D)return;const d=D;D=null;try{svg.releasePointerCapture(e.pointerId)}catch(_){}
  if(e.type==='pointercancel'){if(svg._rg&&svg._rg.drag)rgClear(svg);return}
  if(d.moved){svg._rg.drag=false;rgShow(svg)}else if(d.had){rgClear(svg);hover(e)}else hover(e)};
 svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end);
 svg.addEventListener('pointerleave',()=>{if(!D)hvHide(svg)})}
document.addEventListener('keydown',e=>{if(e.key==='Escape')for(const id of['mChart','tChart'])if($(id)._rg)rgClear($(id))});
let MAPG=null;
function drawMap(){const svg=$('map'),W=svg.clientWidth,H=svg.clientHeight;if(!W||!H||!R)return;const{I,N,r}=R,D=r.D;
 const vis=D.cells.filter(c=>c[2]>=D.max*.006);let h0=Math.min(...vis.map(c=>c[0]))-1,h1=Math.max(...vis.map(c=>c[0]))+1,a0=Math.min(...vis.map(c=>c[1]))-1,a1=Math.max(...vis.map(c=>c[1]))+1;
 if(R.hyp){const[hb,ab]=R.hyp.best;h0=Math.min(h0,hb-1);h1=Math.max(h1,hb+1);a0=Math.min(a0,ab-1);a1=Math.max(a1,ab+1)}
 const m={l:36,r:8,t:6,b:34},iw=W-m.l-m.r,ih=H-m.t-m.b,cw=iw/(h1-h0+1),ch=ih/(a1-a0+1);
 const X=h=>m.l+(h-h0)*cw,Y=a=>m.t+ih-(a-a0+1)*ch,XC=h=>X(h)+cw/2,YC=a=>Y(a)+ch/2;
 let s=`<defs><clipPath id="clp"><rect x="${m.l}" y="${m.t}" width="${iw}" height="${ih}"/></clipPath></defs><rect x="${m.l}" y="${m.t}" width="${iw}" height="${ih}" fill="var(--panel)"/>`;
 for(const[h,a,p]of D.cells){if(h<h0||h>h1||a<a0||a>a1)continue;const o=Math.sqrt(p/D.max);if(o<.04)continue;s+=`<rect x="${X(h).toFixed(1)}" y="${Y(a).toFixed(1)}" width="${(cw+.4).toFixed(1)}" height="${(ch+.4).toFixed(1)}" fill="${h>a?'var(--home)':h<a?'var(--away)':'var(--mute)'}" fill-opacity="${o.toFixed(2)}"/>`}
 const ln=(x1,y1,x2,y2,d,w=2,op=1)=>`<line x1="${XC(x1)}" y1="${YC(y1)}" x2="${XC(x2)}" y2="${YC(y2)}" stroke="var(--ink)" stroke-width="${w}" opacity="${op}" stroke-dasharray="${d}" clip-path="url(#clp)"/>`;
 s+=ln(h0-50,h0-50,h1+50,h1+50,'1 0',1,.35);
 if(isFinite(I.spLine))s+=ln(h0-50,h0-50+I.spLine,h1+50,h1+50+I.spLine,'7 5');
 if(isFinite(I.totLine))s+=ln(h0-50,I.totLine-h0+50,h1+50,I.totLine-h1-50,'2 4');
 const hit=(x1,y1,x2,y2,k)=>`<line class="mhit" data-k="${k}" x1="${XC(x1)}" y1="${YC(y1)}" x2="${XC(x2)}" y2="${YC(y2)}" stroke="transparent" stroke-width="16" pointer-events="stroke" clip-path="url(#clp)"/>`;
 s+=hit(h0-50,h0-50,h1+50,h1+50,'tie');
 if(isFinite(I.spLine))s+=hit(h0-50,h0-50+I.spLine,h1+50,h1+50+I.spLine,'spread');
 if(isFinite(I.totLine))s+=hit(h0-50,I.totLine-h0+50,h1+50,I.totLine-h1-50,'total');
 MAPG={h0,h1,a0,a1,cw,ch,m,ih,iw,cells:new Map(D.cells.map(c=>[c[0]+','+c[1],c[2]]))};
 const b=D.best,rr=Math.max(7,Math.min(cw,ch)*1.2);
 if(R.hyp){const[hb,ab]=R.hyp.best;s+=`<circle cx="${XC(hb)}" cy="${YC(ab)}" r="${rr}" fill="none" stroke="#9aa3af" stroke-width="3"/><circle cx="${XC(hb)}" cy="${YC(ab)}" r="${rr+2}" fill="none" stroke="var(--bg)" stroke-width="1"/><circle class="mhit" data-k="hring" cx="${XC(hb)}" cy="${YC(ab)}" r="${rr+6}" fill="transparent" pointer-events="all"/>`}s+=`<circle cx="${XC(b[0])}" cy="${YC(b[1])}" r="${rr}" fill="none" stroke="var(--mark)" stroke-width="3"/><circle cx="${XC(b[0])}" cy="${YC(b[1])}" r="${rr+2}" fill="none" stroke="var(--ink)" stroke-width="1"/><circle class="mhit" data-k="ring" cx="${XC(b[0])}" cy="${YC(b[1])}" r="${rr+6}" fill="transparent" pointer-events="all"/>`;
 s+=ticks(h0,h1,W).map(v=>`<text x="${XC(v)}" y="${H-18}" text-anchor="middle">${v}</text>`).join('')+`<text x="${W-m.r}" y="${H-2}" text-anchor="end">${esc(N.h)} final →</text>`;
 s+=ticks(a0,a1,H*1.3).map(v=>`<text x="${m.l-5}" y="${YC(v)+4}" text-anchor="end">${v}</text>`).join('')+`<text x="${m.l+6}" y="${m.t+15}">↑ ${esc(N.a)} final</text>`;
 svg.innerHTML=s}
function drawAll(){if(!R)return;const{I,N,r,P}=R;drawMap();bars($('mChart'),r.D.pm,I.spLine,'m',r.src.startsWith('live')||r.src==='none'?NaN:-r.mu0);bars($('tChart'),r.D.pt,I.totLine,'t',r.tsrc!=='pregame'?NaN:isHK()?I.preTot:r.T0);
 const cov=P.sides.find(s=>s.key==='spH'),ov=P.sides.find(s=>s.key==='ov');
 $('mT').textContent=`Final Margin: ${side(r.meanM,N)}, SD ${r.sM.toFixed(1)}`;
 $('mL').textContent=cov?`${N.h} ${sgn(I.spLine)} covers ${pct(cov.w)} · ${N.a} ${sgn(-I.spLine)} ${pct(1-cov.w-cov.push)}${cov.push>.005?` · push ${pct(cov.push)}`:''}`:`Blue: ${N.h} wins · red: ${N.a} wins`;
 $('tT').textContent=`Final Total: ${r.meanT.toFixed(1)}, SD ${r.sT.toFixed(1)}`;
 $('tL').textContent=ov?`Over ${I.totLine} ${pct(ov.w)} · under ${pct(1-ov.w-ov.push)}${ov.push>.005?` · push ${pct(ov.push)}`:''}`:'Enter a live total to split over and under'}



// ---------- MMA panels: headline numbers, who wins and how, when it ends ----------
function mmaStats(){const{N,r,P}=R,sh=x=>x.length>14?x.split(' ').slice(-1)[0]:x;
 $('stats').innerHTML=`<div class="stat"><small>${esc(N.h)} wins</small><strong>${pct(r.wH)}</strong><div class="wp"><i style="width:${(r.wH*100).toFixed(1)}%"></i></div></div>
 <div class="stat"><small>Ends in a finish</small><strong>${r.tRem<=0?'—':pct(r.pFin)}</strong></div>
 <div class="stat"><small>Goes the distance</small><strong>${r.tRem<=0?'—':pct(r.pDec)}</strong></div>
 <div class="stat"><small>Fair rounds line</small><strong>${r.tRem<=0?'—':P.fairT}</strong></div>`}
function mmaBoard(){const N=names(),per=+$('period').value,R_=mmaR(),pre=per===0,over=per>R_||(LF.st==='final'&&LF.id&&LF.sp===st.sport),clk=$('clock').value.trim()||'5:00';
 const lab=pre?'Before the fight':over?'Final':`Round ${per} of ${R_}`,card=!pre&&(+$('as').value||+$('hs').value)?`<span class="sb-dd"><b>Your card</b><small>${esc(N.a)} ${+$('as').value||0} · ${esc(N.h)} ${+$('hs').value||0}</small></span>`:'';
 const G=typeof LF!=='undefined'&&LF.id&&LF.sp===st.sport&&LF.game,rec=k=>G&&G[k]&&G[k].rec?`<small class="sb-rec" title="Record">${esc(G[k].rec)}</small>`:'';
 const f=(k,n)=>`<span class="sb-team">${k==='a'?'<i style="background:var(--away)"></i>':''}<span class="sb-nm"><span title="${esc(n)}">${esc(n)}</span>${rec(k)}</span>${k==='h'?'<i style="background:var(--home)"></i>':''}</span>`;
 $('sb').innerHTML=`${f('a',N.a)}<b class="sb-pts">vs</b><span class="sb-mid"><b>${esc(lab)}</b>${pre||over?'':`<span>${esc(clk)} left</span>`}</span><b class="sb-pts"></b>${f('h',N.h)}${card}`}
function mmaDraw(){if(!R||!R.r.mma)return;const{N,r,I}=R,ns='http://www.w3.org/2000/svg';
 // who wins and how: four bars (each fighter by finish, each on the cards)
 {const svg=$('mwChart'),W=svg.clientWidth,H=svg.clientHeight;if(W&&H){const dec=r.pDec,B=[[N.h,'finish',r.fH,'var(--home)',1],[N.h,'decision',dec*r.decH,'var(--home)',.55],[N.a,'decision',dec*(1-r.decH),'var(--away)',.55],[N.a,'finish',r.fA,'var(--away)',1]];
  const m={l:8,r:8,t:18,b:40},iw=W-m.l-m.r,ih=H-m.t-m.b,bw=iw/4,mx=Math.max(.05,...B.map(b=>b[2]));let h='';
  B.forEach(([n,how,p,c,o],i)=>{const bh=p/mx*ih,x=m.l+i*bw+bw*.14,w=bw*.72,y=m.t+ih-bh;h+=`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(0,bh).toFixed(1)}" rx="4" fill="${c}" opacity="${o}"/><text class="v" x="${(x+w/2).toFixed(1)}" y="${(y-5).toFixed(1)}" text-anchor="middle">${pct(p)}</text><text x="${(x+w/2).toFixed(1)}" y="${H-18}" text-anchor="middle">${esc(n.length>16?n.split(' ').slice(-1)[0]:n)}</text><text x="${(x+w/2).toFixed(1)}" y="${H-4}" text-anchor="middle">${how==='finish'?'by finish':'on the cards'}</text>`});
  svg.innerHTML=h+`<line x1="${m.l}" x2="${W-m.r}" y1="${m.t+ih}" y2="${m.t+ih}" stroke="var(--line)"/>`}}
 $('mwT').textContent=r.tRem<=0?'Who Wins':`Who Wins and How: ${r.wH>=.5?N.h:N.a} ${pct(Math.max(r.wH,1-r.wH))}`;
 $('mwL').textContent=r.tRem<=0?'The fight is over.':`${pct(r.pFin)} it ends in a finish, ${pct(r.pDec)} it goes the distance${r.src==='none'?' · enter a moneyline to set who’s favored':` · favorite from the ${r.src}`}${r.bh||r.ba?` · your card ${N.h} ${r.bh}, ${N.a} ${r.ba}`:''}`;
 $('mwKey').innerHTML=`<span><i style="background:var(--home)"></i>${esc(N.h)} (red corner)</span><span><i style="background:var(--away)"></i>${esc(N.a)} (blue corner)</span><span><i style="background:var(--mute);opacity:.55"></i>lighter: on the cards</span>`;
 // when it ends: the chance of a finish in each round left (split by fighter), then a decision
 {const svg=$('meChart'),W=svg.clientWidth,H=svg.clientHeight;if(W&&H){const cols=[...r.fin.map((x,i)=>({lab:`R${i+1}`,h:x.h,a:x.a,on:i+1>=Math.max(1,Math.ceil(r.e+1e-9))})).filter(c=>c.on),{lab:'Decision',h:r.pDec*r.decH,a:r.pDec*(1-r.decH),dec:true}];
  const m={l:8,r:8,t:18,b:22},iw=W-m.l-m.r,ih=H-m.t-m.b,bw=iw/cols.length,mx=Math.max(.05,...cols.map(c=>c.h+c.a));let h='';
  const L=I.totLine,ov=isFinite(L)?sumIf(r.D.pt,t=>t>L):NaN;
  cols.forEach((c,i)=>{const x=m.l+i*bw+bw*.18,w=bw*.64,yh=c.h/mx*ih,ya=c.a/mx*ih,base=m.t+ih,o=c.dec?.55:1;
   h+=`<rect x="${x.toFixed(1)}" y="${(base-yh).toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(0,yh-1).toFixed(1)}" fill="var(--home)" opacity="${o}"/><rect x="${x.toFixed(1)}" y="${(base-yh-ya).toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(0,ya-1).toFixed(1)}" rx="3" fill="var(--away)" opacity="${o}"/>`;
   h+=`<text class="v" x="${(x+w/2).toFixed(1)}" y="${(base-yh-ya-5).toFixed(1)}" text-anchor="middle">${pct(c.h+c.a)}</text><text x="${(x+w/2).toFixed(1)}" y="${H-6}" text-anchor="middle">${c.lab}</text>`});
  // the rounds line: X.5 rounds is halfway through round X+1
  if(isFinite(L)&&L>r.e&&L<r.R){const ci=cols.findIndex(c=>c.lab===`R${Math.floor(L)+1}`);if(ci>=0){const lx=m.l+ci*bw+bw*.18+bw*.64*(L-Math.floor(L));h+=`<line x1="${lx}" x2="${lx}" y1="${m.t-6}" y2="${m.t+ih}" stroke="var(--ink)" stroke-dasharray="4 3"/><text x="${lx+4}" y="${m.t-6}" style="fill:var(--ink)">${L} rounds</text>`}}
  svg.innerHTML=h+`<line x1="${m.l}" x2="${W-m.r}" y1="${m.t+ih}" y2="${m.t+ih}" stroke="var(--line)"/>`;
  $('meT').textContent=r.tRem<=0?'When It Ends':`When It Ends: fair line ${R.P.fairT} rounds`;
  $('meL').textContent=r.tRem<=0?'':isFinite(L)?`Over ${L} rounds ${pct(ov)} · under ${pct(1-ov)} · go the distance ${pct(r.pDec)}`:`Go the distance ${pct(r.pDec)} · enter a rounds line to split over and under`}}}
// redraw when a chart's box changes size (window, layout, fonts), so labels sit inside it
if(window.ResizeObserver){let q=0;const ro=new ResizeObserver(()=>{cancelAnimationFrame(q);q=requestAnimationFrame(()=>{if(isMMA())mmaDraw()})});['mwChart','meChart'].forEach(i=>ro.observe($(i)))}else addEventListener('resize',()=>{if(isMMA())mmaDraw()});
$('rounds').addEventListener('change',()=>{periods();update()});

// Score map explanations on hover
function mapTipHTML(k,h,a){const{I,N,r,P}=R,mk=P.mk,b=r.D.best,sp=I.spLine,t=I.totLine;
 const side=k2=>P.sides.find(x=>x.key===k2),B=x=>`<b>${x}</b>`,n=x=>esc(x);
 if(k==='spread'){const H=side('spH'),A=side('spA');if(!H)return'';const hw=H.w,aw=A.w,pu=H.push;
  const mH=mk.sp?mk.sp.fa:NaN,e=H.mp-mH;
  return `<b>Dashed line: the spread</b><br>${n(N.h)} ${sgn(sp)} / ${n(N.a)} ${sgn(-sp)}.<br>Finals above the line: ${B(n(N.a)+' covers '+pct(aw))}. Below: ${B(n(N.h)+' covers '+pct(hw))}.${pu>.005?` On the line: push ${pct(pu)}.`:''}`+
   (isFinite(mH)?`<br>Market gives ${n(N.h)} ${pct(mH)}${Math.abs(e)>=.01?`, so the model sees ${B(pp(Math.abs(e))+' pts on '+n(e>0?N.h:N.a))}`:', in line with the model'}.`:'')}
 if(k==='total'){const O=side('ov');if(!O)return'';const mO=mk.tp?mk.tp.fa:NaN,e=O.mp-mO;
  return `<b>Dotted line: the total, ${t}</b><br>Finals up and right of it go ${B('Over '+pct(O.w))}; down and left go ${B('Under '+pct(1-O.w-O.push))}.${O.push>.005?` Exactly ${t}: push ${pct(O.push)}.`:''}`+
   (isFinite(mO)?`<br>Market Over ${pct(mO)}${Math.abs(e)>=.01?`, so the model sees ${B(pp(Math.abs(e))+' pts on the '+(e>0?'Over':'Under'))}`:', in line with the model'}.`:'')}
 if(k==='tie'){const p0=r.D.pm.get(0)||0;
  return `<b>Thin line: tied scores</b><br>Above it ${B(n(N.a)+' wins')}, below it ${B(n(N.h)+' wins')} (${n(N.h)} ${pct(P.wH)} overall).<br>Ending on the line means ${B('overtime: '+pct(p0))}.`}
 if(k==='hring'&&R.hyp){const y=R.hyp;return `<b>Grey ring: hypothetical most likely final</b><br>If ${n(y.T)} scores ${y.pts} (${n(N.h)} ${y.nh}, ${n(N.a)} ${y.na}), the most likely final becomes ${n(N.h)} ${y.best[0]}, ${n(N.a)} ${y.best[1]} (${pct(y.p)} exact).`}
 if(k==='ring'){const p=r.D.max;
  return `<b>Ring: the single most likely final</b><br>${n(N.h)} ${b[0]}, ${n(N.a)} ${b[1]}: ${B(pct(p))} for that exact score.<br>Any one exact score is unlikely; the shading shows the whole spread of outcomes. Average projection: ${Math.round((r.meanT+r.meanM)/2)}–${Math.round((r.meanT-r.meanM)/2)}.`}
 // a single cell
 const p=MAPG.cells.get(h+','+a)||0;if(p<1e-4)return'';const mg=h-a,parts=[];
 parts.push(mg>0?`${n(N.h)} wins`:mg<0?`${n(N.a)} wins`:'Overtime');
 if(isFinite(sp))parts.push(mg+sp>0?`${n(N.h)} ${sgn(sp)} covers`:mg+sp<0?`${n(N.a)} ${sgn(-sp)} covers`:'spread pushes');
 if(isFinite(t))parts.push(h+a>t?`Over ${t}`:h+a<t?`Under ${t}`:'total pushes');
 return `<b>${n(N.h)} ${h}, ${n(N.a)} ${a}</b> · ${pct(p)} chance<br>${parts.join(' · ')}`}
{const fig=$('mapFig'),svg=$('map');let tip=null;
 const hide=()=>{tip&&tip.classList.remove('show')};
 const show=e=>{if(!MAPG||!R)return;const q=fig.getBoundingClientRect(),x=e.clientX-q.left,y=e.clientY-q.top,G=MAPG;
  let html='';const k=e.target.closest?.('.mhit')?.dataset.k;
  if(k)html=mapTipHTML(k);
  else if(x>=G.m.l&&x<=G.m.l+G.iw&&y>=G.m.t&&y<=G.m.t+G.ih){const h=Math.floor((x-G.m.l)/G.cw)+G.h0,a=Math.floor((G.m.t+G.ih-y)/G.ch)+G.a0;html=mapTipHTML('cell',h,a)}
  if(!html){hide();return}
  if(!tip||!tip.isConnected){tip=document.createElement('div');tip.className='mtip';fig.appendChild(tip)}
  tip.innerHTML=html;void tip.offsetWidth;tip.classList.add('show');const w=tip.offsetWidth,hh=tip.offsetHeight;
  let L=x+14,T=y+14;if(L+w>q.width)L=x-w-14;if(T+hh>q.height)T=y-hh-14;tip.style.left=Math.max(0,L)+'px';tip.style.top=Math.max(0,T)+'px'};
 svg.addEventListener('mousemove',show);svg.addEventListener('click',show);svg.addEventListener('mouseleave',hide)}
const ro=new ResizeObserver(()=>drawAll());['mapFig','mChart','tChart'].forEach(k=>ro.observe($(k)));
const hro=new ResizeObserver(()=>document.documentElement.style.setProperty('--hh',$('top').getBoundingClientRect().height+'px'));hro.observe($('top'),{box:'border-box'});

let raf=0;const later=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(update)};
$('inputs').addEventListener('input',later);$('inputs').addEventListener('change',later);
$('sports').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setSport(b.dataset.s)});
$('fmts').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setFmt(b.dataset.f)});
// tabs: Current State · Line (Rate a Line or Other bets, picked with the switch under the tabs) · Bets.
// Model and Staking lives in the Menu.
function setTab(t){if(t==='line')t=st.line==='other'?'other':'rate';if(t==='model'){t='state';$('menuBtn').click();$('modelDrop').open=true}if(t==='rate'||t==='other')st.line=t;st.tab=t;
 const tabOf=x=>x==='rate'||x==='other'?'line':x;document.querySelectorAll('#inputs [role=tab]').forEach(b=>{const on=b.dataset.t===tabOf(t);b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1});
 ['state','rate','other','bets'].forEach(k=>{$('p_'+k).hidden=k!==t});$('lineSw').hidden=tabOf(t)!=='line';$('lineSw').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===t));$('t_line').setAttribute('aria-controls','p_'+(t==='other'?'other':'rate'));if(t==='bets'){btRender();bfUI();btSweep()}if(t==='other'){try{otPlayers();plPicks();plRender()}catch(e){}}$('inputs').scrollTop=0;try{localStorage.setItem('lll',JSON.stringify(st))}catch(e){}}

// ---------- chapters: hover the scoreboard (tap on a phone) for a list of the lab's sections ----------
{const w=$('sbw'),nav=$('chap'),hov=matchMedia('(hover:hover)');let t=0;
 const show=o=>{clearTimeout(t);if(o){nav.querySelectorAll('a').forEach(a=>{const el=$(a.dataset.k);a.hidden=!el||el.offsetParent===null&&a.dataset.k!=='work'});let n=0;nav.querySelectorAll('a:not([hidden]) .chap-n').forEach(x=>{x.textContent=++n});nav.hidden=false}else nav.hidden=true;$('sb').setAttribute('aria-expanded',o)};
 w.addEventListener('mouseenter',()=>{if(hov.matches)show(true)});
 w.addEventListener('mouseleave',()=>{if(hov.matches){clearTimeout(t);t=setTimeout(()=>show(false),220)}});
 $('sb').addEventListener('click',e=>{if(!hov.matches)show(nav.hidden)});
 $('sb').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show(nav.hidden);if(!nav.hidden)nav.querySelector('a:not([hidden])').focus()}});
 nav.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;e.preventDefault();show(false);
  // the Main feed is the top of the page; the rest scroll to their section (and open Player Stats if it was minimized)
  if(a.dataset.k==='work'){window.scrollTo({top:0,behavior:'smooth'});return}if(a.dataset.k==='psBand'&&st.psMin)psMinSet(false);$(a.dataset.k).scrollIntoView({behavior:'smooth',block:'start'})});
 document.addEventListener('click',e=>{if(!nav.hidden&&!w.contains(e.target))show(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!nav.hidden){show(false);$('sb').focus()}})}
// ---------- Player Stats: minimize to just its header (remembered) ----------
function psMinSet(m){st.psMin=!!m;$('psBody').hidden=st.psMin;$('psTeam').hidden=st.psMin;$('psMin').textContent=st.psMin?'Show':'Minimize';$('psMin').setAttribute('aria-expanded',!st.psMin);$('psBand').classList.toggle('min',st.psMin);try{localStorage.setItem('lll',JSON.stringify(st))}catch(e){}}
$('psMin').addEventListener('click',()=>psMinSet(!st.psMin));psMinSet(!!st.psMin);
const TABS=['state','line','bets'];
$('lineSw').addEventListener('click',e=>{const b=e.target.closest('button[data-l]');if(b)setTab(b.dataset.l)});
// the Model and Staking boxes moved into the Menu: changes there update the model like the tab's inputs do
$('p_model').addEventListener('input',()=>later());$('p_model').addEventListener('change',()=>later());
document.querySelector('#inputs .tabs').addEventListener('click',e=>{const b=e.target.closest('[role=tab]');if(b)setTab(b.dataset.t)});
document.querySelector('#inputs .tabs').addEventListener('keydown',e=>{const i=TABS.indexOf(st.tab==='rate'||st.tab==='other'?'line':st.tab),d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!d)return;e.preventDefault();const t=TABS[(i+d+3)%3];setTab(t);$('t_'+t).focus()});
$('runTog').addEventListener('click',()=>{st.runOn=!st.runOn;update()});
$('blowTog').addEventListener('click',()=>{st.blowOn=st.blowOn===false;update()});
$('quick').addEventListener('input',e=>{e.stopPropagation();qDirty=true;quickMsg()});
$('quick').addEventListener('change',e=>e.stopPropagation());
$('quick').addEventListener('blur',()=>{if(!qDirty)syncQuick()});
$('quick').addEventListener('keydown',e=>{if(e.key==='Escape'){qDirty=false;$('quick').value=quickNow();quickMsg()}});
$('qForm').addEventListener('submit',e=>{e.preventDefault();applyQuick()});
$('qUndo').addEventListener('click',undoQuick);
{const msg=(t,err)=>{const m=$('ioMsg');m.textContent=t;m.className='cap'+(err?' err':'')};
 const stamp=()=>new Date().toISOString().slice(0,16).replace('T','_').replace(':','');
 $('ioCopy').addEventListener('click',async()=>{const t=exportEntry();$('ioOut').value=t;try{await navigator.clipboard.writeText(t);msg('Entry copied. Paste it into a note or a .txt file to keep it.')}catch(x){$('ioOut').select();msg('Copy was blocked by the browser. The text is selected: press Cmd+C to copy it.',true)}});
 // Saving into a chosen folder (Documents/SportbettingAlgo/Logs). Chrome and Edge let a page write into a folder
 // the user picks; the choice is remembered in IndexedDB. Other browsers fall back to a normal download.
 const FS=typeof window.showDirectoryPicker==='function';
 const kv=(()=>{let p;const db=()=>p||(p=new Promise((res,rej)=>{const r=indexedDB.open('lll',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
  return{get:k=>db().then(d=>new Promise((res,rej)=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})),
   set:(k,v)=>db().then(d=>new Promise((res,rej)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>res();t.onerror=()=>rej(t.error)}))}})();
 const where=async()=>{if(!FS){$('ioWhere').textContent='This browser saves to your Downloads folder. In Chrome or Edge you can save straight into Documents/SportbettingAlgo/Logs.';return}
  const h=await kv.get('logDir').catch(()=>null);$('ioDir').hidden=!h;
  $('ioWhere').textContent=h?`Saves to: ${h.name}`:'First save: pick Documents, then SportbettingAlgo, then Logs.'};
 const pickDir=async()=>{const h=await window.showDirectoryPicker({id:'sportsbetting-log',mode:'readwrite',startIn:'documents'});await kv.set('logDir',h).catch(()=>{});where();return h};
 const logDir=async()=>{let h=await kv.get('logDir').catch(()=>null);
  if(h){let p=await h.queryPermission({mode:'readwrite'});if(p!=='granted')p=await h.requestPermission({mode:'readwrite'});if(p==='granted')return h}
  return pickDir()};
 const download=(name,t)=>{const u=URL.createObjectURL(new Blob([t],{type:'text/plain'})),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)};
 $('ioDl').addEventListener('click',async()=>{const N=names(),t=exportEntry(),name=`sports-algo_${N.a}-at-${N.h}_${stamp()}.txt`.replace(/[^\w.@-]+/g,'-');
  if(FS){try{const dir=await logDir(),fh=await dir.getFileHandle(name,{create:true}),w=await fh.createWritable();await w.write(t);await w.close();msg(`Saved ${name} to ${dir.name}.`);return}
   catch(x){if(x&&x.name==='AbortError'){msg('Save cancelled.');return}}}
  try{download(name,t);msg(`Downloading ${name} to your Downloads folder. If nothing downloads (some viewers block it), use Copy instead.`)}catch(x){msg('Saving was blocked here. Use Copy and paste into a .txt file.',true)}});
 $('ioDir').addEventListener('click',async()=>{try{const h=await pickDir();msg(`Entries will save to ${h.name}.`)}catch(x){if(x&&x.name!=='AbortError')msg('Could not use that folder.',true)}});
 $('ioOpen').addEventListener('click',async()=>{if(typeof window.showOpenFilePicker==='function'){try{const dir=await kv.get('logDir').catch(()=>null);
   const[fh]=await window.showOpenFilePicker({id:'sportsbetting-log',startIn:dir||'documents',types:[{description:'Saved entries',accept:{'text/plain':['.txt'],'application/json':['.json']}}]});
   const t=await (await fh.getFile()).text();$('ioIn').value=t;doLoad(t);return}catch(x){if(x&&x.name==='AbortError')return}}
  $('ioFile').click()});
 where();
 const doLoad=t=>{try{const e=importEntry(t);msg(`Loaded ${SPORTS[e.sport].name} entry${e.saved?' saved '+new Date(e.saved).toLocaleString():''}.${qPrev&&qPrev.sport===st.sport&&qPrev.fmt===st.fmt?' Undo last apply in Quick Entry puts back what you had.':''}`)}catch(x){msg(x.message,true)}};
 $('ioLoad').addEventListener('click',()=>{const t=$('ioIn').value;if(!t.trim()){msg('Paste a saved entry first, or open a .txt file.',true);return}doLoad(t)});
 $('ioFile').addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;f.text().then(t=>{$('ioIn').value=t;doLoad(t)}).catch(()=>msg('Could not read that file.',true));e.target.value=''})}
$('quad').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.setposs){$('poss').value=b.dataset.setposs;update();return}
 if(b.dataset.hyp==='tog')st.hypOn=!st.hypOn;else if(b.dataset.hteam)st.hypTeam=b.dataset.hteam;else if(b.dataset.hpts)st.hypPts=+b.dataset.hpts;else return;
 save();stats();drawMap()});
// Team colors set automatically from the team name (see teams.js).
for(const[n,c,o]of[['awayName','awayColor','homeColor'],['homeName','homeColor','awayColor']])$(n).addEventListener('input',()=>{if(!$(n).value.trim()){$(c).value=NOCOLOR[n==='awayName'?'away':'home'];return}const hex=teamColor($(n).value,$(o).value,st.sport);if(hex&&$(c).value.toLowerCase()!==hex)$(c).value=hex});
const slipGo=d=>{const{Rc}=R,list=Rc.best?[Rc.best,...Rc.others]:[];if(list.length<2)return;const i=Math.max(0,list.findIndex(x=>x.key===slipKey));slipKey=list[(i+d+list.length)%list.length].key;slip();table();const f=$('slip').querySelector(`.snav button[data-d="${d}"]`);f&&f.focus()};
$('slip').addEventListener('click',e=>{const b=e.target.closest('.snav button');if(b)slipGo(+b.dataset.d);const j=e.target.closest('.sjump');if(j){slipKey=j.dataset.key;slip();table();const r=$('slip').querySelector('.srec');r&&r.focus()}});
$('slip').addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){if(!e.target.closest('.snav'))return;e.preventDefault();slipGo(e.key==='ArrowLeft'?-1:1)}});
$('ladLeg').addEventListener('click',e=>{const b=e.target.closest('.lchip');if(!b)return;const k=b.dataset.k;ladHide.has(k)?ladHide.delete(k):ladHide.add(k);ladder()});
{let tip=null;const show=e=>{const m=e.target.closest('.mk');if(!m)return;const p=m.closest('.lplot'),r=m.getBoundingClientRect(),q=p.getBoundingClientRect();if(!tip||tip.parentNode!==p){tip?.remove();tip=document.createElement('div');tip.className='ltip';p.appendChild(tip);void tip.offsetWidth}tip.textContent=m.dataset.tip;tip.style.left=Math.min(Math.max(r.left+r.width/2-q.left,130),q.width-130)+'px';tip.style.top=(r.top-q.top)+'px';tip.classList.add('show')},hide=()=>{tip&&tip.classList.remove('show')};
 const L=$('ladder');L.addEventListener('mouseover',show);L.addEventListener('focusin',show);L.addEventListener('click',show);L.addEventListener('mouseout',e=>{if(e.target.closest('.mk'))hide()});L.addEventListener('focusout',hide)}
$('preTog').addEventListener('click',()=>{st.preOn=!st.preOn;update()});
// Header menu: league, odds format, market style, appearance and league guides
{const menu=$('menu'),btns=[$('menuBtn'),$('hsum')];
 const setOpen=o=>{btns.forEach(b=>b.setAttribute('aria-expanded',o));if(o){menu.hidden=false;requestAnimationFrame(()=>menu.classList.add('open'))}else{menu.classList.remove('open');setTimeout(()=>{if(!menu.classList.contains('open'))menu.hidden=true},180)}};
 btns.forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();setOpen(menu.hidden||!menu.classList.contains('open'))}));
 document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target))setOpen(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){setOpen(false);$('menuBtn').focus()}});
 menu.querySelector('.mlink').addEventListener('click',()=>setOpen(false))}
$('themeBtn').addEventListener('click',()=>{st.theme=st.theme==='light'?'dark':'light';pressed();save();drawAll()});
$('modes').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setMode(b.dataset.m)});
$('spTeam').addEventListener('change',()=>flip('spLine'));
$('rPick').addEventListener('change',()=>{if($('rMkt').value==='sp')flip('rLine')});
$('rMkt').addEventListener('change',()=>fillRate(true));
$('rFill').addEventListener('click',()=>{fillRate(false);update()});
$('clear').addEventListener('click',()=>{lfSet(null);load(BLANK(st.sport));qPrev=null;$('qUndo').disabled=true;qDirty=false;update()});
$('reset').addEventListener('click',()=>{load(PRESETS[st.sport]);update()});
$('miniBtn').addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));
$('miniIn').addEventListener('click',()=>{const el=$('inputs'),top=el.getBoundingClientRect().top+window.scrollY-(document.querySelector('header.top')?.offsetHeight||0)-6;window.scrollTo({top,behavior:'smooth'})});
$('copy').addEventListener('click',async()=>{const{I,N,r,P,Rc}=R,b=Rc.best;
 const t=`${SPORTS[st.sport].name}: ${N.a} ${I.as} @ ${N.h} ${I.hs}, ${$('period').selectedOptions[0].text}${isHT()?'':' '+$('clock').value}\nModel: ${side(r.meanM,N)}, total ${r.meanT.toFixed(1)}, ${N.h} win ${pct(P.wH)}\n`+(b?`Bet: ${b.label} at ${toAm(b.listed)} (model ${pct(b.mp)}, no-vig ${pct(b.fair)}, edge ${pp(b.edge)} pts, EV ${money(b.ev*100)}/$100)`:'No bet');
 try{await navigator.clipboard.writeText(t);$('copied').textContent='Summary copied.'}catch(e){$('copied').textContent='Copy was blocked by the browser.'}});

st.runOn=false; // recent run always starts off
// ---------- Live game feed: refresh score, clock, period, possession and runs from ESPN (live.js) ----------
const LIVEF=['as','hs','period','clock','poss','ytg','dd','runA','runH','runMin','rounds','half','outs','bases'];
const LIVENAME={as:'Away score',hs:'Home score',period:'Period',clock:'Clock',poss:'Possession',ytg:'Yards to goal',dd:'Down',runA:'Run',runH:'Run',runMin:'Run minutes',half:'Half inning',outs:'Outs',bases:'Runners'};
const KS={on:true,ev:null,tried:false,busy:false,timer:null,last:0,fails:0,st:'',info:'',prev:{},got:null};
// ---------- Bet on this game: Robinhood, Polymarket and Kalshi, from a button beside the score ----------
// All three rows are always there; a site whose game page can't be found is grayed out with a dash.
const BLK_SITES=[['robinhood','Robinhood','robinhood.com'],['polymarket','Polymarket US','polymarket.us'],['kalshi','Kalshi','kalshi.com']];
const blk={got:false,run:0,links:null,busy:false,open:false,t:null};
function blkReset(){blk.got=false;blk.links=null;blk.busy=false;blk.run++;blkUI()}
async function blkFind(){if(typeof LF==='undefined'||!LF.id||!LF.game)return;const run=++blk.run,sp=LF.sp,g={t:LF.game.t||LF.t,a:LF.game.a,h:LF.game.h,mma:LF.game.mma};
 if(sp==='mma'){blk.busy=true;blkUI();await GL.mmaKalshi(g);if(run!==blk.run)return}
 // built from the teams and the date (no lookups, so nothing for a browser blocker to stop)
 blk.got=true;blk.busy=false;blk.links=GL.betLinks(sp,g);blkUI()}
function blkUI(){const box=$('blk');if(!box)return;const has=typeof LF!=='undefined'&&!!LF.id;box.hidden=!has;if(!has){blkShow(false);return}
 const L=blk.links||{},fav=d=>`<img class="blk-i" src="https://www.google.com/s2/favicons?domain=${d}&amp;sz=64" alt="" width="20" height="20" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('b'),{className:'blk-i blk-l',textContent:'${d[0].toUpperCase()}'}))">`;
 const why={robinhood:'Not listed for this game',polymarket:LF.sp==='mma'?'Fights aren\u2019t linked':'Not listed for this game',kalshi:'Only NBA, NFL, NHL and fights'};
 // what the link opens: the game, a best guess at the game (college on Robinhood), or the day's list (college on Polymarket US)
 const how=(k,x)=>k==='robinhood'&&!x.sure?['Best guess at the game page',"Built from the school names. If Robinhood says page not found, it doesn't list this game or names a school differently."]:k==='polymarket'&&!x.game?["Today's games list","Polymarket US names college teams its own way, so this opens its list of today's games."]:k==='kalshi'&&x.sure===false?['All fights','Kalshi\u2019s fight list (this fight wasn\u2019t matched)']:[LF.sp==='mma'?'Fight page':'Game page',''];
 // each row: icon, the site with a short note under it (what the link opens), an arrow
 $('blkList').innerHTML=BLK_SITES.map(([k,n,d])=>{const x=L[k];if(!x)return `<span class="blk-r off" aria-disabled="true">${fav(d)}<span class="blk-t"><span class="blk-n">${n}</span><small class="blk-s">${esc(why[k])}</small></span><span class="blk-a">—</span></span>`;
  const[u,t]=how(k,x);return `<a class="blk-r" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer"${t?` title="${esc(t)}"`:''}>${fav(d)}<span class="blk-t"><span class="blk-n">${n}</span><small class="blk-s${u.startsWith('Best')||u.startsWith('Today')||u.startsWith('All')?' guess':''}">${esc(u)}</small></span><span class="blk-a" aria-hidden="true">↗</span></a>`}).join('');
 const n=BLK_SITES.filter(([k])=>L[k]).length;$('blkBtn').dataset.n=n;$('blkBtn').removeAttribute('title');$('blkBtn').setAttribute('aria-label',n?`Bet on this game: ${n} of 3 sites found`:'Bet on this game')}
function blkShow(o){if(o===blk.open)return;blk.open=o;$('blkPop').hidden=!o;$('blkBtn').setAttribute('aria-expanded',o)}
{const box=$('blk'),hov=matchMedia('(hover:hover)');
 box.addEventListener('mouseenter',()=>{if(!hov.matches)return;clearTimeout(blk.t);blkShow(true)});
 box.addEventListener('mouseleave',()=>{if(!hov.matches)return;clearTimeout(blk.t);blk.t=setTimeout(()=>blkShow(false),250)});
 $('blkBtn').addEventListener('click',e=>{e.stopPropagation();blkShow(!blk.open)});
 document.addEventListener('click',e=>{if(blk.open&&!box.contains(e.target))blkShow(false)});
 box.addEventListener('keydown',e=>{if(e.key==='Escape'){blkShow(false);$('blkBtn').focus()}})}
const LF={sp:null,id:null,t:null,on:false,timer:null,busy:false,last:0,fails:0,held:new Set(),st:'',info:'',snap:null,note:''};
const LIVEP=['mlA','mlH','spA','spH','ov','un','dsY','dsN'],lfPrices=()=>LIVEP.map(k=>$(k).value).join('|');
function lfSet(sp,id,t,on){clearTimeout(LF.timer);LF.gen=(LF.gen||0)+1;LF.busy=false;KS.busy=false;setTimeout(()=>{try{btRender()}catch(e){}},0);LF.timer=null;kxReset();Object.assign(LF,{raw:null,sp,id:id||null,t:t||null,on:!!(id&&on),last:0,fails:0,st:id?'wait':'',info:'',snap:id?lfPrices():null,note:'',fin:null,settled:0,game:null});blkReset();try{psRender();otPlayers();plPicks()}catch(e){}LF.held.clear();lfUI();if(LF.on)lfPoll()}
function lfLater(ms){clearTimeout(LF.timer);LF.timer=LF.on?setTimeout(lfPoll,ms):null}
async function lfPoll(){if(!LF.on||!LF.id)return;if(document.hidden){lfLater(5000);return}if(LF.busy)return;
 // each request belongs to one game: if you load another game while it's out, its answer is thrown away
 const gen=LF.gen;LF.busy=true;let r=null;
 try{if(LF.sp==='mma'){const f=await GL.mmaFight(LF.id,LF.t);if(!f)throw new Error('fight not found');LF.raw=null;
   r={state:f.state,final:f.final,period:f.period,clock:f.clock,between:f.between,rounds:f.rounds,as:f.as,hs:f.hs,x:f.x,mma:true,date:LF.t,teams:{a:{abbr:f.teams.a.abbr,loc:f.teams.a.loc,name:f.teams.a.name,rec:f.teams.a.rec},h:{abbr:f.teams.h.abbr,loc:f.teams.h.loc,name:f.teams.h.name,rec:f.teams.h.rec}}};LF.fails=0}
  else{const res=await fetch(GL.SUMMARY(LF.sp)+encodeURIComponent(LF.id),{cache:'no-store'});if(!res.ok)throw new Error('HTTP '+res.status);const J=await res.json();LF.raw=J;try{psRender();otPlayers()}catch(x){}r=LV.parse(J,LF.sp,{runMin:+$('runMin').value||4});LF.fails=0}}
 catch(e){LF.fails++}
 if(gen!==LF.gen)return;
 LF.busy=false;if(!LF.on)return;
 if(!r){if(LF.fails>=3){LF.on=false;LF.st='off';LF.info="Can't reach ESPN's game feed. The published preview can't go online; open the site from your folder or GitHub Pages."}else LF.st='err';lfUI();lfLater(20000);return}
 LF.last=Date.now();LF.st=r.final?'final':r.state==='pre'?'pre':'live';
 if(r.teams){const G=LF.game||(LF.game={t:LF.t,a:{},h:{}});for(const k of['a','h'])Object.assign(G[k],{abbr:r.teams[k].abbr||G[k].abbr,loc:r.teams[k].loc||G[k].loc,name:r.teams[k].name||G[k].name,rec:r.teams[k].rec||G[k].rec||''});if(!blk.got)blkFind()}
 if(r.state!=='pre')lfApply(r);
 if(r.teams&&!KS.tried&&KS.on&&!r.final)kxStart(r);
 if(r.final){LF.on=false;clearTimeout(KS.timer);LF.held.clear();LF.fin={as:r.as,hs:r.hs,x:r.x||null};lfApply(r);btSettleGame(LF.sp,LF.id,r.as,r.hs,LF.raw,r.x);LF.settled=BETS.filter(b=>b.gid===LF.id&&b.sp===LF.sp&&b.res).length;
  LF.info=`Final: ${r.mma?`${r.hs>r.as?names().h:r.as>r.hs?names().a:'no winner'}${r.x&&r.x.how?' · '+r.x.how:''}`:`${names().a} ${r.as}, ${names().h} ${r.hs}`}.${LF.settled?` Your ${LF.settled} bet${LF.settled>1?'s':''} on this game ${LF.settled>1?'are':'is'} settled.`:''} The feed has stopped.`;update()}
 lfUI();lfLater(r.state==='in'?20000:60000)}
function lfApply(r){if(LF.sp!==st.sport)return;const c=SPORTS[LF.sp];
 // a fight: the feed sets the round, the clock and the scheduled rounds; Rounds won stays your own scorecard
 if(r.mma){const set=(id,v)=>{if(v==null||LF.held.has(id))return;const s=String(v);if($(id).value!==s)$(id).value=s};
  if(r.rounds&&!LF.held.has('rounds')&&$('rounds').value!==String(r.rounds)){$('rounds').value=String(r.rounds);periods()}
  const R_=mmaR(),per=r.final?R_+1:Math.min(Math.max(1,r.period||1),R_);if(!LF.held.has('period'))$('period').value=String(per);
  if(r.final)set('clock','0:00');else if(r.between)set('clock','0:00');else if(r.clock)set('clock',r.clock);update();return}
 // baseball: the inning, half, outs and runners
 if(LF.sp==='mlb'){const set=(id,v)=>{if(v==null||LF.held.has(id))return;const s=String(v);if($(id).value!==s)$(id).value=s};
  if(isFinite(r.as))set('as',r.as);if(isFinite(r.hs))set('hs',r.hs);
  if(!LF.held.has('period')){const pv=r.final?'99':String(Math.min(15,Math.max(1,r.inning||r.period||1)));if($('period').querySelector(`option[value="${pv}"]`))$('period').value=pv}
  if(!r.final&&r.state==='in'){set('half',r.top===false?'bot':'top');set('outs',r.outs||0);set('bases',r.bases||0)}
  update();return}
 // once the game is under way, pregame prices left in Live Lines would read as fake edges: clear them
 if(r.state==='in'&&LF.snap!=null){if(lfPrices()===LF.snap&&LIVEP.some(k=>$(k).value!=='')){LIVEP.forEach(k=>$(k).value='');LF.note='The game has started, so the pregame prices were cleared from Live Lines. Type in the current prices to price the bets.'}LF.snap=null}
 const set=(id,v)=>{if(v==null||v===''&&id!=='clock'||LF.held.has(id))return;const s=String(v);if($(id).value!==s)$(id).value=s};
 if(isFinite(r.as))set('as',r.as);if(isFinite(r.hs))set('hs',r.hs);
 const per=r.half&&c.per%2===0?'ht':String(Math.min(r.period||1,c.per+1));if(!LF.held.has('period')&&$('period').querySelector(`option[value="${per}"]`))$('period').value=per;
 if(r.final||r.endPer)set('clock','0:00');else if(!r.half&&r.clock)set('clock',r.clock);
 if(c.poss!=='bb'&&r.poss!=null){set('poss',r.poss);if(r.poss&&r.ytg!=null)set('ytg',r.ytg);if(c.poss==='fb'&&r.poss&&r.dd)set('dd',r.dd)}
 if(r.run){set('runA',r.run.a);set('runH',r.run.h);set('runMin',r.run.min)}
 update();$('quick').value=quickNow()}
function lfAgo(){if(!LF.last)return '';const s=Math.round((Date.now()-LF.last)/1000);return s<5?'just now':s<60?`${s}s ago`:`${Math.round(s/60)} min ago`}
function lfUI(){const box=$('lf'),chip=$('lfChip');if(!box)return;const has=!!LF.id;box.hidden=!has;chip.hidden=!has;if(!has)return;
 const other=LF.sp!==st.sport,start=LF.t?new Date(LF.t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'';
 const txt=!LF.on&&LF.st!=='final'&&LF.st!=='off'?'Paused':LF.st==='live'?`Live · updated ${lfAgo()}`:LF.st==='pre'?`Waiting for the start${start?` (${start})`:''}`:LF.st==='final'?'Final':LF.st==='off'?'Offline':LF.st==='err'?'Retrying…':'Connecting…';
 chip.dataset.st=LF.on?LF.st:'paused';$('lfChipTxt').textContent=other?`${GL.NAME[LF.sp]} feed`:txt.replace(/^Live · updated /,'Live · ');
 $('lfTxt').textContent=other?`This feed is for an ${GL.NAME[LF.sp]} game. Switch the league back to ${GL.NAME[LF.sp]} to see it.`:(LF.info||txt+(LF.st==='live'?(LF.sp==='mlb'?'. Score, inning, outs and runners update every 20 seconds.':'. Score, clock, period'+(SPORTS[LF.sp].poss==='fb'?', possession, down and yards':SPORTS[LF.sp].poss==='hk'?', power plays':'')+' and the recent run update every 20 seconds.'):LF.st==='pre'?'. Checks every minute.':''));
 $('lfTog').setAttribute('aria-pressed',LF.on);$('lfTogTxt').textContent=LF.on?'On':'Off';$('lfTog').disabled=LF.st==='final';
 const held=[...new Set([...LF.held].map(k=>LIVENAME[k]))];kxUI();$('lfHold').hidden=!held.length||!LF.on;$('lfNote').hidden=!LF.note;$('lfNote').textContent=LF.note;$('lfHeld').textContent=held.join(', ')}
$('lfTog').addEventListener('click',()=>{if(!LF.id)return;LF.on=!LF.on;LF.info='';if(LF.on){LF.fails=0;lfPoll();kxPoll()}else{clearTimeout(LF.timer);clearTimeout(KS.timer)}lfUI()});
$('lfChip').addEventListener('click',()=>$('lfTog').click());
$('lfResume').addEventListener('click',()=>{LF.held.clear();lfUI();lfPoll();kxPoll()});
$('inputs').addEventListener('input',e=>{if(!LF.on||!e.isTrusted)return;const k=e.target.id;if(LIVEF.includes(k)){LF.held.add(k);lfUI()}else if(KS.got&&KXG[k]){LF.held.add(KXG[k]);lfUI()}},true);
$('inputs').addEventListener('change',e=>{if(!LF.on||!e.isTrusted)return;const k=e.target.id;if(LIVEF.includes(k)){LF.held.add(k);lfUI()}else if(KS.got&&KXG[k]){LF.held.add(KXG[k]);lfUI()}},true);
setInterval(()=>{if(LF.id&&LF.st==='live')lfUI()},1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&LF.on&&Date.now()-LF.last>15000)lfPoll()});

// ---------- Kalshi prices (kalshi.js): fill Live Lines with what each contract costs to buy right now ----------
const KXG={mlA:'ml',mlH:'ml',spLine:'sp',spA:'sp',spH:'sp',spTeam:'sp',totLine:'tot',ov:'tot',un:'tot',dsY:'ds',dsN:'ds'};
Object.assign(LIVENAME,{ml:'Moneyline prices',sp:'Spread line and prices',tot:'Total line and prices'});
function kxReset(){clearTimeout(KS.timer);Object.assign(KS,{src:'',why:'',dk:null,raw:null,ev:null,tried:false,busy:false,timer:null,last:0,fails:0,st:'',info:'',prev:{},got:null})}
function kxLater(ms){clearTimeout(KS.timer);KS.timer=LF.on&&KS.on&&KS.ev?setTimeout(kxPoll,ms):null}
async function kxStart(r){KS.tried=true;KS.st='find';kxUI();const sp=LF.sp,id=LF.id;
 if(sp==='mma'){let k=null;try{k=await GL.mmaKalshi({t:LF.t,a:r.teams.a,h:r.teams.h},true)}catch(e){}if(LF.id!==id)return;
  if(k){KS.src='kx';KS.ev={mma:true,k};KS.st='wait';kxPoll()}else{KS.src='';KS.ev=null;KS.st='shut';KS.info=''}kxUI();return}
 let ev=null,err=false;try{ev=await KX.locate(sp,{date:r.date||LF.t,h:r.teams.h,a:r.teams.a})}catch(e){err=true}
 if(LF.id!==id)return;
 if(err||!ev){KS.src='dk';KS.why=err?'blocked':'none';KS.ev={dk:true};KS.st='wait';kxPoll()}
 else{KS.src='kx';KS.ev=ev;KS.st='wait';kxPoll()}
 kxUI()}
// DraftKings odds (live once the game starts, pregame before) from ESPN, in the same shape as Kalshi's
const amP2=v=>{const n=Number(String(v??'').replace('−','-'));if(!isFinite(n)||Math.abs(n)<100)return NaN;return n<0?-n/(100-n):100/(n+100)};
const ok2=p=>p>0&&p<1;
function dkBuild(o){const x=o&&(o.live||o.pre);if(!x)return null;const out={ml:null,sp:null,tot:null,prov:x.prov||'DraftKings',live:!!(o&&o.live)};
 const h=amP2(x.mlH),a=amP2(x.mlA);if(ok2(h)&&ok2(a))out.ml={h:{yes:h,no:a},a:{yes:a,no:h}};
 const L=parseFloat(x.spH),sh=amP2(x.spHo),sa=amP2(x.spAo);if(isFinite(L)&&L!==0&&ok2(sh)&&ok2(sa))out.sp=L<0?{side:'h',s:-L,yes:sh,no:sa,ticker:'dk'}:{side:'a',s:L,yes:sa,no:sh,ticker:'dk'};
 const t=parseFloat(x.tot),ov=amP2(x.ov),un=amP2(x.un);if(isFinite(t)&&ok2(ov)&&ok2(un))out.tot={s:t,yes:ov,no:un,ticker:'dk'};
 return out.ml||out.sp||out.tot?out:null}
function dkQuote(o,r){const x=o&&(o.live||o.pre);if(!x||!r)return NaN;
 if(r.m==='ml')return amP2(r.p==='h'?x.mlH:x.mlA);
 if(r.m==='sp'){const L=parseFloat(x.spH),mine=r.p==='h'?L:-L;return Math.abs(mine-r.L)<1e-9?amP2(r.p==='h'?x.spHo:x.spAo):NaN}
 if(r.m==='tot')return Math.abs(parseFloat(x.tot)-r.L)<1e-9?amP2(r.p==='o'?x.ov:x.un):NaN;return NaN}
async function kxPoll(){if(!KS.ev||!KS.on||!LF.on)return;if(document.hidden){kxLater(5000);return}if(KS.busy)return;KS.busy=true;const id=LF.id;let b=null,d=null;
 try{if(KS.ev&&KS.ev.mma){b=await kxFight(KS.ev.k)}else if(KS.src==='dk'){const o=await GL.odds(LF.sp,LF.id);KS.dk=o;b=dkBuild(o)||{ml:null,sp:null,tot:null}}else{d=await KX.fetchAll(LF.sp,KS.ev);b=KX.build(KS.ev,d.game,d.spread,d.total,KS.prev)}KS.fails=0}catch(e){KS.fails++}
 KS.busy=false;if(LF.id!==id||!KS.on||!LF.on)return;
 if(!b){if(KS.fails>=3){KS.st='off';KS.info=KS.src==='dk'?"Can't reach ESPN's odds. Turn live prices off and on to try again.":"Lost the connection to Kalshi. Turn live prices off and on to try again.";kxUI();return}KS.st='err';kxUI();kxLater(15000);return}
 KS.prev={sp:b.sp&&b.sp.ticker,tot:b.tot&&b.tot.ticker};KS.got=b;KS.raw=d;if(!(KS.ev&&KS.ev.mma))btMarket(d);KS.last=Date.now();KS.st=b.ml||b.sp||b.tot||b.ds?'live':'shut';
 kxApply(b);kxUI();kxLater(LF.st==='live'?15000:30000)}

// a fight's Kalshi prices: each fighter's market (the price to buy YES; NO on one is about YES on the other) and the
// go-the-distance market (series ...DISTANCE, same event code), read straight from Kalshi's public API
async function kxFight(k){const API='https://api.elections.kalshi.com/trade-api/v2',get=async u=>{const r=await fetch(API+u,{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);return r.json()};
 const j=await get(`/markets?event_ticker=${encodeURIComponent(k.ev)}`),M=j.markets||[],px=m=>{const a=+m.yes_ask_dollars||(m.yes_ask>0?m.yes_ask/100:NaN),n=+m.no_ask_dollars||(m.no_ask>0?m.no_ask/100:NaN);return{yes:a>0&&a<1?a:NaN,no:n>0&&n<1?n:NaN}};
 const H=M.find(m=>m.ticker===k.h.ticker),A=M.find(m=>m.ticker===k.a.ticker),out={ml:null,sp:null,tot:null,ds:null};
 if(H&&A){const h=px(H),a=px(A);if(isFinite(h.yes)&&isFinite(a.yes))out.ml={h:{yes:h.yes,no:isFinite(h.no)?h.no:a.yes},a:{yes:a.yes,no:isFinite(a.no)?a.no:h.yes}}}
 try{const ds=k.ev.replace(/FIGHT-/,'DISTANCE-'),d=await get(`/markets?event_ticker=${encodeURIComponent(ds)}`),m=(d.markets||[])[0];if(m){const x=px(m);if(isFinite(x.yes)||isFinite(x.no))out.ds=x}}catch(e){}
 return out}
function kxRe(){if(KS.got&&KS.on)kxApply(KS.got)}
function kxApply(b){if(!b||LF.sp!==st.sport)return;const yn=st.mode==='yn',F=p=>fromProb(p,st.fmt),set=(id,v)=>{if(v!=null&&$(id).value!==v)$(id).value=v};let n=0;
 if(b.ml&&!LF.held.has('ml')){const H=b.ml.h,A=b.ml.a;
  if(yn){const c=$('mlTeam').value==='a'?A:H,[y,o]=$('mlTeam').value==='a'?['mlA','mlH']:['mlH','mlA'];if(c){set(y,F(c.yes));set(o,F(c.no));n++}}
  else{if(H||A){set('mlH',F(H?H.yes:A.no));set('mlA',F(A?A.yes:H.no));n++}}}
 if(b.sp&&!LF.held.has('sp')){const x=b.sp,[y,o]=x.side==='h'?['spH','spA']:['spA','spH'];
  if(yn){$('spTeam').value=x.side;set('spLine',fmtLine(-x.s))}else{$('spTeam').value='h';set('spLine',fmtLine(x.side==='h'?-x.s:x.s))}
  set(y,F(x.yes));set(o,F(x.no));n++}
 if(b.tot&&!LF.held.has('tot')){set('totLine',String(b.tot.s));set('ov',F(b.tot.yes));set('un',F(b.tot.no));n++}
 if(b.ds&&!LF.held.has('ds')){if(isFinite(b.ds.yes))set('dsY',F(b.ds.yes));if(isFinite(b.ds.no))set('dsN',F(b.ds.no));n++}
 if(!n)return;
 LF.snap=null;if(LF.note&&/pregame prices were cleared/.test(LF.note))LF.note='';
 update();$('quick').value=quickNow()}
function kxUI(){const box=$('kx');if(!box)return;box.hidden=!LF.id;if(!LF.id)return;const N=names(),b=KS.got,dk=KS.src==='dk';
 $('kxHead').textContent=dk?'DraftKings live prices':KS.src==='kx'?'Kalshi prices':'Live prices';
 $('kxTog').setAttribute('aria-pressed',KS.on);$('kxTogTxt').textContent=KS.on?'On':'Off';
 const lk=$('kxLink');lk.hidden=!(KS.ev&&!dk);if(KS.ev&&!dk)lk.href=KS.ev.mma?`https://kalshi.com/markets/${KS.ev.k.ser.toLowerCase()}/fight/${KS.ev.k.ev.toLowerCase()}`:KX.link(LF.sp,KS.ev);
 let t;
 if(!KS.on)t='Off. Type the prices in yourself.';
 else if(KS.st==='off')t=KS.info;
 else if(KS.st==='find'||!KS.st)t='Looking for live prices…';
 else if(KS.st==='err')t=`${dk?'ESPN':'Kalshi'} didn’t answer. Retrying…`;
 else if(KS.st==='shut')t=LF.sp==='mma'&&!KS.ev?'Kalshi doesn’t list this fight, so type the prices in.':dk?'':'Kalshi has stopped trading this game.';
 else if(KS.st==='live'&&b)t=''; // working: no description, just the prices in Live Lines
 else t='Connecting…';
 if(LF.sp!==st.sport)t='Paused while another league is showing.';
 $('kxTxt').textContent=t;$('kxTxt').hidden=!t}
$('kxTog').addEventListener('click',()=>{KS.on=!KS.on;if(KS.on){KS.fails=0;if(KS.st==='off')KS.st=KS.ev?'wait':'';if(!KS.ev){KS.tried=false;lfPoll()}else kxPoll()}else clearTimeout(KS.timer);kxUI()});
$('mlTeam').addEventListener('change',()=>setTimeout(kxRe,0));
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&KS.ev&&KS.on&&LF.on&&Date.now()-KS.last>12000)kxPoll()});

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
   listed:x.listed,cost:x.cost,mp:x.mp,fair:isFinite(x.fair)?x.fair:null,edge:x.edge,power:isFinite(x.power)?x.power:x.score,stake:tk?tk.stake:stake,qty:tk?tk.qty:undefined,mdl:tk&&tk.mdl===false?false:true,state:btState(),pre:!!gid&&LF.st==='pre',mode:st.mode,ct:ct||null,src:src||'rec',mod:new Date(now).toISOString()});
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
  <div title="Kalshi's price for your side after you bet: the last price before the start for pregame bets, the price 5 minutes later for live bets."><small>Beat the market</small><strong>${isFinite(S.beat)?pct(S.beat):'—'}</strong><span>${S.mvN?`avg ${pp(S.avgMove)} pts · ${S.mvN} bet${S.mvN>1?'s':''}`:'Kalshi price after you bet'}</span></div>`:'';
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
   isFinite(mv)?`<span class="${mv>0?'up':mv<0?'dn':''}" title="${b.mk.k==='start'?'Last Kalshi price before the start':'Kalshi price 5 minutes after the bet'}">${b.mk.k==='start'?'At start':'5 min later'} ${pct(b.mk.p)} (${pp(mv)})</span>`:''].join('');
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
async function bfUse(dir){BF.dir=dir;BF.h=await dir.getFileHandle(BT.FILE,{create:true});await bfSync()}
// connect: reconnect the remembered file (one click), or pick it (Chrome asks once whether the site may save to it)
async function bfConnect(fresh){try{const r=fresh?null:await PCHIP.remembered();
  if(r){let p=await r.h.queryPermission({mode:'readwrite'});if(p!=='granted')p=await r.h.requestPermission({mode:'readwrite'});
   if(p==='granted'){if(r.kind==='file'){BF.dir=null;BF.h=r.h;await bfSync()}else await bfUse(r.h);return}}
  const f=await PCHIP.pickFile();BF.dir=null;BF.h=f.h;if(f.write)await bfSync();else{BF.st='reconnect';bfUI()}}catch(e){if(!(e&&e.name==='AbortError')){BF.st='err';BF.err=e&&e.name==='NotFoundError'?'Your bet file isn’t where it was (moved or renamed). Choose it again: Documents/SportbettingAlgo/Logs.':e&&e.name==='SecurityError'?"The browser blocked folder access here. Open the site in its own Chrome tab and try again.":e&&e.name==='NotAllowedError'?"Folder access wasn't allowed. Press Connect bet file and choose Allow.":`Could not use that folder (${e&&e.message||'unknown error'}).`}bfUI()}}
async function bfInit(){if(!BFS){bfUI();return}try{const r=await PCHIP.remembered();if(r){if(r.kind==='dir')BF.dir=r.h;const p=await r.h.queryPermission({mode:'readwrite'});if(p==='granted'){if(r.kind==='file'){BF.dir=null;BF.h=r.h;await bfSync()}else await bfUse(r.h)}else{BF.st='reconnect';BF.rem=r}}}catch(e){}bfUI()}
// the bet-file row: one clear state at a time, with only the buttons that state needs
function bfUI(){const t=$('bfTxt');if(!t)return;const ago=s=>s<5?'just now':s<60?s+'s ago':Math.round(s/60)+' min ago';t.className='bf-t';
 const show=(save,con,load,dl)=>{$('bfSave').hidden=!save;$('bfCon').hidden=!con;$('bfLoad').hidden=!load;$('bfDl').hidden=!dl;$('bfCon').classList.toggle('bf-save',!save&&con)};
 if(!$('bfSave').classList.contains('done'))$('bfSaveTxt').textContent='Save now';
 if(BT.FRAMED){t.className='bf-t err';t.innerHTML=`This copy is running inside a preview, which can't open or save files on your computer, and its bets are kept apart from the real site's. Use the site itself for your bet file: <a href="${BT.SITE}lab.html" target="_blank" rel="noopener">honwesley.github.io/SportsbettingAlgo</a>.`;$('bfSaveTxt').textContent='Open the site ↗';show(true,false,false,false);return}
 if(!BFS){t.innerHTML=`${esc(BT.browserName)} can't save into a file by itself. <b>Save now</b> downloads <b>${BT.FILE}</b> (move it into SportbettingAlgo/Logs to replace the old one) and <b>Load file</b> brings one in. Open the site in Chrome to save automatically.`;show(true,false,true,false);return}
 if(BF.st==='ok'){t.innerHTML=`<span class="bf-on"></span>Saving automatically to <b>${esc(BF.h&&BF.h.name||BT.FILE)}</b>${BF.dir&&BF.dir.name?` in <b>${esc(BF.dir.name)}</b>`:''} · last saved ${ago(Math.round((Date.now()-BF.last)/1000))}.`;$('bfCon').textContent='Use another file';show(true,true,false,false);return}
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

// ---------- Load a Game: pick a league and day, list ESPN's games (upcoming, live and final), load one (loader.js) ----------
const PG={sport:st.sport,date:GL.today(),ctl:null,games:[],src:'',sel:null,seen:false};
function pgRender(){const L=$('pgList'),q=$('pgFind').value.trim().toLowerCase(),list=PG.games.filter(g=>GL.matches(g,q));
 const n=PG.games.length,withL=PG.games.filter(g=>g.o).length;
 $('pgCount').textContent=n?`${n} ${PG.sport==='mma'?'fight':'game'}${n>1?'s':''}${withL<n?`, ${withL} with lines`:''}${q?` · ${list.length} shown`:''}`:'';
 $('pgSrc').textContent=PG.src;
 L.innerHTML=list.length?list.map(g=>GL.card(g,PG.sport,{sel:PG.sel})).join(''):`<div class="pg-empty">${n?'No team matches that search.':`No ${GL.NAME[PG.sport]} games on this day.`}</div>`}
async function pgFetch(){$('pgDate').value=PG.date;[...$('pgSports').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===PG.sport));
 if(PG.ctl)PG.ctl.abort();const ctl=new AbortController();PG.ctl=ctl;
 $('pgList').innerHTML=Array.from({length:6},()=>'<div class="pg-sk"></div>').join('');$('pgCount').textContent='Loading games…';$('pgSrc').textContent='';
 try{const r=await GL.fetchDay(PG.sport,PG.date,ctl.signal);if(PG.ctl!==ctl)return;PG.games=r.games;PG.src=GL.srcText(r.src);pgRender()}
 catch(e){if(ctl.signal.aborted)return;PG.games=[];$('pgCount').textContent='';$('pgSrc').textContent='';$('pgList').innerHTML=`<div class="pg-empty">${GL.esc(GL.offline())}</div>`}}
// fill the lab from one game: teams, colors and the pregame lines as both the original and the live lines
function pgLoad(g,sp=PG.sport){const o=g.o||{};
 if(sp!==st.sport)setSport(sp);
 if(sp==='mma')return mmaLoad(g);
 qPrev=qSnap();$('qUndo').disabled=false;
 const A=GL.name(g.a,sp),H=GL.name(g.h,sp),cA=GL.teamHex(g.a,sp,null),cH=GL.teamHex(g.h,sp,cA);
 const P=v=>{const p=GL.amP(v);return isFinite(p)?p:''},sh=num(o.spH),tot=num(o.tot);
 const N={...BLANK(sp),awayName:A,homeName:H,awayColor:cA,homeColor:cH,
  preMLa:P(o.mlA),preMLh:P(o.mlH),mlA:P(o.mlA),mlH:P(o.mlH),
  preSp:isFinite(sh)?fmtLine(sh):'',spLine:isFinite(sh)?fmtLine(sh):'',spH:P(o.spHo),spA:P(o.spAo),
  preTot:isFinite(tot)?String(tot):'',totLine:isFinite(tot)?String(tot):'',ov:P(o.ov),un:P(o.un)};
 // where the game is now, from the card (the live feed takes over within a second or two)
 if(g.st!=='pre'&&g.a&&g.h&&g.a.score!=null&&g.h.score!=null){const c=SPORTS[sp];N.as=String(g.a.score);N.hs=String(g.h.score);
  if(sp==='mlb'){N.period=g.st==='post'?'99':String(Math.min(15,Math.max(1,g.per||1)));const sd=String(g.sd||'');N.half=/^(bot|end)/i.test(sd)?'bot':'top';
   if(g.sit){N.outs=String(g.sit.outs||0);N.bases=String(g.sit.b||0)}if(/^(mid|end)/i.test(sd))N.outs='3'}
  else if(g.st==='post'){N.period=String(c.per);N.clock='0:00'}
  else{N.period=g.half&&c.per%2===0?'ht':String(Math.min(Math.max(1,g.per||1),c.per+1));N.clock=g.half?'':String(g.clock||'')}}
 st.preOn=true;st.runOn=false;load(N);update();$('quick').value=quickNow();
 PG.sel=g.id;if(PG.sport===sp)pgRender();
 // a bracket game ESPN hasn't listed yet (id x-…) has no live feed to follow
 if(/^x-/.test(String(g.id))){if(LF.id)lfSet(null,null,null,false)}else lfSet(sp,g.id,g.t,true);LF.game={t:g.t,a:{abbr:g.a.abbr,loc:g.a.loc,name:g.a.name,rec:g.a.rec||''},h:{abbr:g.h.abbr,loc:g.h.loc,name:g.h.name,rec:g.h.rec||''}};blkFind();scoreboard();
 const lines=[];if(isFinite(GL.amP(o.mlH))&&isFinite(GL.amP(o.mlA))){const hf=GL.amP(o.mlH)>=GL.amP(o.mlA);lines.push(`${hf?H:A} ${GL.amTxt(hf?o.mlH:o.mlA)}`)}
 if(isFinite(sh))lines.push(sh===0?'spread pick':`${sh<0?H:A} −${Math.abs(sh)}`);if(isFinite(tot))lines.push(`total ${tot}`);
 const m=$('pgMsg');m.hidden=false;m.className='pg-done';
 m.innerHTML=`<span class="ok"><svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>Loaded <b>${esc(A)} at ${esc(H)}</b> · ${esc(GL.NAME[sp])} · ${esc(new Date(g.t).toLocaleString([],{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))}${lines.length?` · pregame ${esc(lines.join(', '))}`:' · no pregame lines'}${g.st==='in'?' · following it live: score, clock and live lines fill in as it goes':g.st==='post'?' · final score loaded':''}</span><button type="button" class="btn sm" id="pgTop">See the model</button>`;
 $('pgTop').addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));return{A,H}}

// fill the lab from one fight: fighters (red corner as home), scheduled rounds, DraftKings' moneylines and rounds total
function mmaLoad(g){const o=g.o||{},sp='mma',m=g.mma||{};qPrev=qSnap();$('qUndo').disabled=false;
 const P=v=>{const p=GL.amP(v);return isFinite(p)?p:''},tot=num(o.tot),A=g.a.loc,H=g.h.loc;
 const N={...BLANK(sp),awayName:A,homeName:H,rounds:String(m.R||3),as:'0',hs:'0',preMLa:P(o.mlA),preMLh:P(o.mlH),mlA:P(o.mlA),mlH:P(o.mlH),preTot:isFinite(tot)?String(tot):'',totLine:isFinite(tot)?String(tot):'',ov:P(o.ov),un:P(o.un)};
 st.preOn=true;st.runOn=false;$('rounds').value=N.rounds;load(N);update();
 PG.sel=g.id;if(PG.sport===sp)pgRender();
 lfSet(sp,g.id,g.t,true);LF.game={t:g.t,mma:m,a:{abbr:g.a.abbr,loc:A,name:g.a.name,rec:g.a.rec||''},h:{abbr:g.h.abbr,loc:H,name:g.h.name,rec:g.h.rec||''}};blkFind();scoreboard();
 const lines=[];if(isFinite(GL.amP(o.mlH))&&isFinite(GL.amP(o.mlA))){const hf=GL.amP(o.mlH)>=GL.amP(o.mlA);lines.push(`${hf?H:A} ${GL.amTxt(hf?o.mlH:o.mlA)}`)}if(isFinite(tot))lines.push(`${tot} rounds`);
 const msg=$('pgMsg');msg.hidden=false;msg.className='pg-done';
 msg.innerHTML=`<span class="ok"><svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>Loaded <b>${esc(A)} vs ${esc(H)}</b> · ${esc(m.lg||'MMA')}${m.wc?' '+esc(m.wc):''} · ${m.R||3} rounds · ${esc(new Date(g.t).toLocaleString([],{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))}${lines.length?` · pregame ${esc(lines.join(', '))}`:' · no pregame lines'}${g.st==='in'?' · following it live: the round and clock fill in as it goes':g.st==='post'?' · the fight is over':''}</span><button type="button" class="btn sm" id="pgTop">See the model</button>`;
 $('pgTop').addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));return{A,H}}
$('pgUp').addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));
{const tt=$('toTop');let raf=0;const chk=()=>{raf=0;tt.hidden=window.scrollY<window.innerHeight*.9};addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(chk)},{passive:true});tt.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));chk()}
$('pgSports').addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(!b)return;PG.sport=b.dataset.s;pgFetch()});
$('pgPrev').addEventListener('click',()=>{PG.date=GL.shiftDay(PG.date,-1);pgFetch()});
$('pgNext').addEventListener('click',()=>{PG.date=GL.shiftDay(PG.date,1);pgFetch()});
$('pgToday').addEventListener('click',()=>{PG.date=GL.today();pgFetch()});
$('pgDate').addEventListener('change',()=>{if($('pgDate').value){PG.date=$('pgDate').value;pgFetch()}});
$('pgFind').addEventListener('input',pgRender);
GL.wireFollow($('pgList'),(sp,id)=>PG.games.find(g=>String(g.id)===String(id)),()=>pgRender());
$('pgList').addEventListener('click',e=>{const b=e.target.closest('.gm');if(!b)return;const g=PG.games.find(x=>x.id===b.dataset.id);if(g)pgLoad(g)});
// fetch the first time the box comes into view, in the league you're on
{$('pgDate').value=PG.date;[...$('pgSports').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===PG.sport));
 const pgIO=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting)&&!PG.seen){PG.seen=true;if(!PG.games.length){PG.sport=st.sport;pgFetch()}pgIO.disconnect()}},{rootMargin:'300px'});pgIO.observe($('pgSec'))}
st.saved={};st.preOn=true; // every launch starts with an empty game and the pregame lines open
const g=st.g||GDEF;GLOBAL.forEach(k=>$(k).value=g[k]??GDEF[k]);
// the max price you take went from 80% to 75%, then 70% (Dec 2026): move a setting still on an old default
if(!st.mx70){if(['80','75'].includes(String($('maxp').value).trim()))$('maxp').value='70';st.mx75=true;st.mx70=true}
const TS=tabState();if(TS){st.sport=TS.sport;if(TS.preOn!=null)st.preOn=TS.preOn}
load(TS?TS.snap:BLANK(st.sport));pressed();setTab(['state','rate','other','bets'].includes(st.tab)?st.tab:'state');update();btRender();bfInit();setTimeout(btSweep,3000);setInterval(()=>{if(!document.hidden&&BT.openCount())btSweep()},120e3);
// after a reload: follow the same game again; the feed fetches the newest score straight away
if(TS&&TS.live&&TS.live.id){if(TS.kson===false)KS.on=false;if(TS.pgSel)PG.sel=TS.pgSel;lfSet(TS.live.sp,TS.live.id,TS.live.t,true);(TS.live.held||[]).forEach(k=>LF.held.add(k));if(TS.live.game){LF.game=TS.live.game;blkFind()}lfUI();scoreboard()}
$('qMsg').textContent='Edit the numbers that changed and press Enter. Esc resets.';
// ---------- Load game from the header (js/shared/game-picker.js) ----------
GP.init({current:()=>LF.id,onPick:(g,sp,date)=>{PG.sport=sp;try{PG.date=date}catch(x){}pgLoad(g,sp);window.scrollTo({top:0,behavior:'smooth'})}});

// a game picked on the home page: load it and show it in the Load a Game box
{const p=GL.takePending();if(p){PG.sport=p.sp;try{PG.date=GL.ymd(new Date(p.g.t))}catch(e){}pgLoad(p.g,p.sp);PG.seen=true;
 GL.fetchDay(PG.sport,PG.date).then(r=>{PG.games=r.games;PG.src=GL.srcText(r.src);$('pgDate').value=PG.date;[...$('pgSports').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===PG.sport));pgRender()}).catch(()=>{PG.games=[p.g];PG.src='';pgRender()});
 $('qMsg').textContent=`Loaded ${GL.name(p.g.a,p.sp)} at ${GL.name(p.g.h,p.sp)} from the home page.`;
 try{history.replaceState(null,'',location.pathname)}catch(e){}}}

// ---------- Player Stats: the box score of the game the lab is following (same ESPN feed, every 20 s) ----------
const PSV={side:'a',sort:{},open:null};
// a column: label, the value to show, the value to sort by. Fractions (FG 3/9) sort by makes, then attempts.
const PSC=(l,k,o={})=>({l,k,...o});
const PSCOLS={
 bb:[PSC('MIN','minutes',{raw:1}),PSC('PTS','points'),PSC('REB','rebounds'),PSC('AST','assists'),PSC('FG','fieldGoalsMade',{fr:'fieldGoalsAttempted'}),PSC('3PT','threePointFieldGoalsMade',{fr:'threePointFieldGoalsAttempted'}),PSC('PRA','pra',{hi:1}),PSC('STL','steals'),PSC('BLK','blocks'),PSC('PF','fouls')],
 hk:[PSC('G','goals'),PSC('A','assists'),PSC('PTS','hpoints',{hi:1}),PSC('SOG','shots'),PSC('HIT','hits'),PSC('TOI','timeOnIce',{raw:1}),PSC('+/-','plusMinus')],
 hkG:[PSC('SA','shotsAgainst'),PSC('SV','saves'),PSC('GA','goalsAgainst'),PSC('SV%','savePct',{raw:1})],
 mlbB:[PSC('H-AB','hits',{fr:'atBats'}),PSC('R','runs'),PSC('H','hits'),PSC('RBI','RBIs'),PSC('HR','homeRuns'),PSC('BB','walks'),PSC('K','strikeouts'),PSC('H+R+RBI','hrr',{hi:1})],
 mlbP:[PSC('IP','pOuts',{ip:1}),PSC('H','hits',{cat:1}),PSC('R','runs',{cat:1}),PSC('ER','earnedRuns'),PSC('BB','walks',{cat:1}),PSC('K','pK'),PSC('PC','pitches',{cat:1})],
 fbP:[PSC('C/ATT','completions',{fr:'passingAttempts'}),PSC('YDS','passingYards'),PSC('TD','passingTouchdowns'),PSC('INT','interceptions')],
 fbR:[PSC('CAR','rushingAttempts'),PSC('YDS','rushingYards'),PSC('TD','rushingTouchdowns')],
 fbC:[PSC('REC','receptions'),PSC('YDS','receivingYards'),PSC('TD','receivingTouchdowns'),PSC('TGT','receivingTargets')]};
function psRender(){const body=$('psBody');if(!body)return;const here=LF.id&&LF.sp===st.sport,N=names();
 $('psTeam').innerHTML=here?['a','h'].map(k=>`<button type="button" data-side="${k}" aria-pressed="${PSV.side===k}">${esc(k==='a'?N.a:N.h)}</button>`).join(''):'';
 if(!here){$('psSrc').textContent='';body.innerHTML='<p class="cap">No game loaded.</p>';return}
 const J=LF.raw,P=J?PS.parse(J):[];$('psSrc').textContent=P.length?['ESPN box score',LF.st==='final'?'final':LF.last?'updated '+lfAgo():''].filter(Boolean).join(' · '):'';
 if(!P.length){body.innerHTML=`<p class="cap">${LF.st==='pre'||LF.st==='wait'?'The game hasn’t started yet.':'No box score yet.'}</p>`;return}
 const f=PS.fam(st.sport),mine=P.filter(p=>p.side===PSV.side||(!p.side&&PSV.side==='a')),live=LF.st==='live';
 const sit=(J&&(J.situation||(J.header&&J.header.competitions&&J.header.competitions[0]&&J.header.competitions[0].situation)))||{};
 const sid=x=>x&&String((x.athlete&&x.athlete.id)||x.playerId||x.id||'');
 const fmt=v=>v==null||v===''||(typeof v==='number'&&!isFinite(v))?'–':typeof v==='number'?String(Math.round(v*10)/10):String(v);
 const raw=(p,cat,key)=>{const c=p.cats[cat]||Object.values(p.cats)[0];if(!c)return '';let i=c.keys.indexOf(key);if(i<0)i=c.keys.findIndex(k=>k.split(/[-/]/)[0]===key);return i<0?'':c.stats[i]};
 const cv=(p,c,cat)=>{if(p.dnp)return{show:'–',sv:NaN};if(c.cat||c.raw){const r=raw(p,cat,c.k);return{show:r===''?'–':r,sv:c.raw&&/:/.test(r)?r.split(':').reduce((m,x)=>m*60+(+x||0),0):parseFloat(String(r).replace(/[^0-9.\-]/g,''))}}
  if(c.ip){const o=p.v.pOuts;return{show:isFinite(o)?Math.floor(o/3)+'.'+o%3:'–',sv:o}}
  const v=p.v[c.k];if(c.fr){const t=p.v[c.fr];return{show:isFinite(v)&&isFinite(t)?`${v}/${t}`:'–',sv:(isFinite(v)?v:-1)*1000+(isFinite(t)?t:0)}}
  return{show:fmt(v),sv:v}};
 const table=(id,title,rows,cols,cat)=>{if(!rows.length)return '';
  // who is in the game right now: ESPN's own flag (the five on the floor in basketball, the pitcher on the mound) while it's live;
  // baseball batters use the live situation's batter. Skipped when ESPN marks everyone in (football) or no one (hockey).
  const on=new Set();if(live){const fl=rows.filter(p=>p.act[cat]);if(fl.length&&fl.length<rows.length)fl.forEach(p=>on.add(p.id));
   if(f==='mlb'&&cat==='batting'){on.clear();const b=sid(sit.batter);if(b)on.add(b)}}
  const S=PSV.sort[id]||{k:'',d:-1},ci=cols.findIndex(c=>c.l===S.k);
  const ord=p=>p.ordc[cat]!=null&&p.ordc[cat]>=0?p.ordc[cat]:p.ord;
  const R=rows.slice().sort((a,b)=>{if(a.dnp!==b.dnp)return a.dnp?1:-1;if(ci<0)return(ord(a)-ord(b))*(S.d>0?-1:1);
   const x=cv(a,cols[ci],cat).sv,y=cv(b,cols[ci],cat).sv,nx=isFinite(x)?x:-1e9,ny=isFinite(y)?y:-1e9;return(ny-nx)*(S.d<0?1:-1)||ord(a)-ord(b)});
  const th=(l,key,cls='')=>{const sel=S.k===key;return `<th scope="col" class="${cls}${sel?' on':''}" aria-sort="${sel?(S.d<0?'descending':'ascending'):'none'}"><button type="button" class="ps-so" data-t="${id}" data-k="${esc(key)}">${esc(l)}<i aria-hidden="true">${sel?(key===''?(S.d<0?'':'↑'):(S.d<0?'↓':'↑')):''}</i></button></th>`};
  const n=cols.length+2;
  return `<div class="ps-t"><p class="ps-cap">${title}</p><table><thead><tr>${th('Player','','ps-pc')}${cols.map(c=>th(c.l,c.l,c.hi?'ps-hi':'')).join('')}<th><span class="vh">Bet</span></th></tr></thead><tbody>${R.map(p=>{const isOn=on.has(p.id),op=PSV.open===id+':'+p.id;
   return `<tr class="ps-r${p.dnp?' dnp':''}${isOn?' on':''}${op?' open':''}" data-pk="${esc(id+':'+p.id)}"><th scope="row" class="ps-pl" tabindex="0"><span class="ps-nm">${isOn?`<i class="ps-on" title="${f==='mlb'?(cat==='batting'?'At bat now':'Pitching now'):'On the floor now'}"><span class="vh">In the game now</span></i>`:''}<b><span class="ps-sh">${esc(p.short||p.name)}</span><span class="ps-fn">${esc(p.name)}</span></b></span><small>${p.jersey?'#'+esc(p.jersey)+' · ':''}${esc(p.pos)}${p.starter?' · starter':''}${p.dnp?' · did not play':''}</small></th>${cols.map(c=>`<td${c.hi?' class="ps-hi"':''}>${esc(cv(p,c,cat).show)}</td>`).join('')}<td><button type="button" class="ps-bet" data-pid="${esc(p.id)}" title="Bet on ${esc(p.name)}">+ Bet</button></td></tr>
   <tr class="ps-x${op?' open':''}" aria-hidden="${!op}"><td colspan="${n}"><div class="ps-xw"><div class="ps-xi">${op?psCard(p,J):''}</div></div></td></tr>`}).join('')}</tbody></table></div>`};
 let h='';
 if(f==='bb')h=table('bb','',mine,PSCOLS.bb,Object.keys((mine[0]||{}).cats||{})[0]);
 else if(f==='hk'){const sk=mine.filter(p=>!p.goalie);h=table('hk','Skaters',sk,PSCOLS.hk,'forwards')+table('hkG','Goalies',mine.filter(p=>p.goalie),PSCOLS.hkG,'goalies')}
 else if(f==='mlb'){const has=c=>mine.filter(p=>p.cats[c]);h=table('mlbB','Batting',has('batting'),PSCOLS.mlbB,'batting')+table('mlbP','Pitching',has('pitching'),PSCOLS.mlbP,'pitching')}
 else{const has=c=>mine.filter(p=>p.cats[c]);h=table('fbP','Passing',has('passing'),PSCOLS.fbP,'passing')+table('fbR','Rushing',has('rushing'),PSCOLS.fbR,'rushing')+table('fbC','Receiving',has('receiving'),PSCOLS.fbC,'receiving')}
 body.innerHTML=h||'<p class="cap">No stats for this team yet.</p>'}
// the expanded player card: headshot, a game photo from ESPN's news and highlights (or a team card when there isn't one), full name
function psCard(p,J){const ph=PS.photo(J,p),lg=st.sport,col=p.teamColor||(typeof teamColor==='function'&&teamColor(p.teamName,null,st.sport))||'';
 const logo=p.teamLogo||(p.teamId?`https://a.espncdn.com/i/teamlogos/${lg==='cbb'||lg==='cfb'?'ncaa':lg}/500/${lg==='cbb'||lg==='cfb'?p.teamId:p.team.toLowerCase()}.png`:'');
 const hs=p.head||`https://a.espncdn.com/i/headshots/${lg==='cbb'?'mens-college-basketball':lg==='cfb'?'college-football':lg}/players/full/${p.id}.png`;
 return `<figure class="ps-ph ps-hs"><img src="${esc(hs)}" alt="${esc(p.name)} headshot" loading="lazy" onerror="this.parentNode.classList.add('none')"><span class="ps-ini">${esc(p.name.split(' ').map(x=>x[0]).join('').slice(0,3))}</span></figure>
 <figure class="ps-ph ps-ig${ph?'':' ps-tc'}"${col?` style="--tc:${esc(col)}"`:''}>${ph?`<img src="${esc(ph)}" alt="${esc(p.name)} in this game" loading="lazy" onerror="this.parentNode.classList.add('ps-tc');this.remove()">`:''}<span class="ps-tcw">${logo?`<img src="${esc(logo)}" alt="" onerror="this.remove()">`:''}<b>${p.jersey?'#'+esc(p.jersey):''}</b></span><figcaption>${ph?'From this game':'No game photo yet'}</figcaption></figure>
 <div class="ps-xt"><b>${esc(p.name)}</b><span>${[p.jersey?'#'+p.jersey:'',p.pos,p.teamName].filter(Boolean).map(esc).join(' · ')}</span>${p.starter?'<span class="ps-tag">Starter</span>':''}</div>`}
function psOpen(key){if(PSV.open===key)return;PSV.open=key;const body=$('psBody');
 body.querySelectorAll('tr.ps-x.open').forEach(x=>{x.classList.remove('open');x.setAttribute('aria-hidden','true');x.previousElementSibling.classList.remove('open')});
 if(!key)return;const r=[...body.querySelectorAll('tr.ps-r')].find(x=>x.dataset.pk===key);if(!r)return;const x=r.nextElementSibling;
 const pid=key.split(':')[1],p=(LF.raw?PS.parse(LF.raw):[]).find(q=>q.id===pid);if(!p)return;
 x.querySelector('.ps-xi').innerHTML=psCard(p,LF.raw);r.classList.add('open');x.setAttribute('aria-hidden','false');requestAnimationFrame(()=>x.classList.add('open'))}
let psT=null;
const psKey=t=>{const r=t&&t.closest&&t.closest('tr.ps-r,tr.ps-x');return r?(r.classList.contains('ps-x')?r.previousElementSibling.dataset.pk:r.dataset.pk):null};
$('psBody').addEventListener('mouseover',e=>{const k=psKey(e.target);clearTimeout(psT);
 if(k&&e.target.closest('.ps-pl'))psT=setTimeout(()=>psOpen(k),110);   // hovering a name opens its card
 else if(k!==PSV.open)psT=setTimeout(()=>psOpen(null),160)});         // anywhere but the open player's rows closes it
$('psBody').addEventListener('mouseleave',()=>{clearTimeout(psT);psT=setTimeout(()=>psOpen(null),160)});
$('psBody').addEventListener('focusin',e=>{const th=e.target.closest('.ps-pl');if(th)psOpen(th.parentNode.dataset.pk)});
$('psBody').addEventListener('click',e=>{const b=e.target.closest('.ps-so');if(!b)return;const id=b.dataset.t,k=b.dataset.k,S=PSV.sort[id]||{k:'',d:-1};
 PSV.sort[id]=S.k===k?{k,d:-S.d}:{k,d:-1};psRender()});
$('psTeam').addEventListener('click',e=>{const b=e.target.closest('button[data-side]');if(b){PSV.side=b.dataset.side;psRender()}});
$('psBody').addEventListener('click',e=>{const b=e.target.closest('.ps-bet');if(!b)return;OT.kind='prop';otKind();otPlayers();$('oPlayer').value=b.dataset.pid;setTab('other');
 $('inputs').scrollIntoView({behavior:'smooth',block:'start'});setTimeout(()=>$('oLine').focus(),300)});

// ---------- Other tab: player stats and anything else, and parlays ----------
const OT={kind:'prop'};
function otKind(){document.querySelectorAll('#oKind button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===OT.kind));$('oProp').hidden=OT.kind!=='prop';$('oText').hidden=OT.kind!=='text';$('oErr').textContent=''}
function otPlayers(){const here=LF.id&&LF.sp===st.sport,P=here&&LF.raw?PS.parse(LF.raw):[],N=names(),cur=$('oPlayer').value;
 $('oPlayer').hidden=!P.length;$('oPName').hidden=!!P.length;
 if(P.length){const g=k=>P.filter(p=>p.side===k&&!p.dnp).sort((a,b)=>a.name.localeCompare(b.name));$('oPlayer').innerHTML=[['a',N.a],['h',N.h]].map(([k,n])=>`<optgroup label="${esc(n)}">${g(k).map(p=>`<option value="${esc(p.id)}">${esc(p.name)}${p.pos?` (${esc(p.pos)})`:''}</option>`).join('')}</optgroup>`).join('');if(cur&&P.some(p=>p.id===cur))$('oPlayer').value=cur}
 const sv=$('oStat').value;$('oStat').innerHTML=PS.props(st.sport).map(([k,l])=>`<option value="${k}">${esc(l)}</option>`).join('');if(sv&&PS.props(st.sport).some(p=>p[0]===sv))$('oStat').value=sv;
 $('w_oLine').hidden=$('oStat').value==='anyTD';
 $('oGame').textContent=here?`Game: ${N.a} @ ${N.h}${P.length?'':' · type the name: the player list comes from the box score once the game starts'}`:'No game loaded: load one from the header so the bet can settle itself. Otherwise you mark it won or lost.'}
function otBet(){const here=LF.id&&LF.sp===st.sport,N=names();$('oErr').textContent='';
 if(OT.kind==='text'){const d=$('oDesc').value.trim();if(!d){$('oErr').textContent='Say what the bet is first.';return null}return{rule:{m:'other'},label:d}}
 const P=here&&LF.raw?PS.parse(LF.raw):[],p=P.find(x=>x.id===$('oPlayer').value),name=p?p.name:$('oPName').value.trim(),stat=$('oStat').value,L=num($('oLine').value);
 if(!name){$('oErr').textContent='Pick or type the player.';return null}
 if(stat!=='anyTD'&&!isFinite(L)){$('oErr').textContent='Enter the line, like 25.5.';return null}
 const rule={m:'prop',pid:p?p.id:null,pname:name,stat,L:stat==='anyTD'?0.5:L,p:$('oOU').value};return{rule,label:PS.label(st.sport,rule)}}
document.querySelector('#oKind').addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(b){OT.kind=b.dataset.k;otKind()}});
$('oStat').addEventListener('change',()=>{$('w_oLine').hidden=$('oStat').value==='anyTD'});
['oLine','oDesc','oPName'].forEach(id=>$(id).addEventListener('input',()=>{$('oErr').textContent=''}));
$('oLog').addEventListener('click',()=>{const o=otBet();if(!o)return;btTicket({listed:NaN,cost:NaN,mp:NaN,edge:NaN,power:NaN},o.rule,o.label,null,'other')});
$('oLeg').addEventListener('click',()=>{const o=otBet();if(!o)return;plPush(o.rule,o.label);$('plErr').textContent='';document.getElementById('plLegs').scrollIntoView({behavior:'smooth',block:'nearest'})});
// parlay legs wait in this browser until you log the parlay, so you can switch games while building it
const PLK='sa-parlay';
const plGet=()=>{try{const v=JSON.parse(localStorage.getItem(PLK)||'[]');return Array.isArray(v)?v:[]}catch(e){return[]}};
function plSet(L){try{localStorage.setItem(PLK,JSON.stringify(L))}catch(e){}plRender()}
function plPush(rule,label){const here=LF.id&&LF.sp===st.sport,N=names();const L=plGet();L.push({label,sp:st.sport,gid:here?LF.id:null,gt:here?LF.t:null,away:N.a,home:N.h,rule});plSet(L)}
function plRender(){const L=plGet();$('plLegs').innerHTML=L.map((l,i)=>`<li><span><b>${esc(l.label)}</b><small>${esc((GL.NAME[l.sp]||'').toUpperCase())} · ${esc(l.away)} @ ${esc(l.home)}${l.gid?'':' · settles by hand'}</small></span><button type="button" data-rm="${i}" aria-label="Remove ${esc(l.label)}">×</button></li>`).join('')||'<li class="pl-none">No legs yet.</li>';
 $('plLog').disabled=L.length<2;$('plLog').textContent=L.length<2?'Log parlay (2+ legs)':`Log parlay (${L.length} legs)`;$('plClear').hidden=!L.length}
function plPicks(){const m=$('plM').value,N=names(),cur=$('plP').value;$('l_plP').textContent=m==='tot'?'Side':'Team';
 $('plP').innerHTML=m==='tot'?'<option value="o">Over</option><option value="u">Under</option>':`<option value="a">${esc(N.a)}</option><option value="h">${esc(N.h)}</option>`;if([...$('plP').options].some(o=>o.value===cur))$('plP').value=cur;
 $('w_plL').hidden=m==='ml';$('plL').placeholder=m==='tot'?'6.5':'-1.5'}
$('plM').addEventListener('change',plPicks);
$('plAdd').addEventListener('click',()=>{const m=$('plM').value,p=$('plP').value,L=num($('plL').value),N=names();$('plErr').textContent='';
 if(!(LF.id&&LF.sp===st.sport)&&!$('awayName').value.trim()){$('plErr').textContent='Load a game first (or type the teams in Current State).';return}
 if(m!=='ml'&&!isFinite(L)){$('plErr').textContent='Enter the line.';return}
 const team=p==='h'?N.h:N.a,rule=m==='ml'?{m:'ml',p,ex:'push'}:m==='sp'?{m:'sp',p,L,ex:'push'}:{m:'tot',p,L,ex:'push'};
 const label=m==='ml'?`${team} wins`:m==='sp'?`${team} ${fmtLine(L).replace('-','−')}`:`${p==='o'?'Over':'Under'} ${L}`;plPush(rule,label);$('plL').value=''});
$('plLegs').addEventListener('click',e=>{const b=e.target.closest('button[data-rm]');if(!b)return;const L=plGet();L.splice(+b.dataset.rm,1);plSet(L)});
$('plClear').addEventListener('click',()=>plSet([]));
$('plLog').addEventListener('click',()=>{const L=plGet();if(L.length<2)return;btTicket({listed:NaN,cost:NaN,mp:NaN,edge:NaN,power:NaN},{m:'parlay',legs:L},`Parlay: ${L.map(l=>l.label).join(' + ')}`,null,'parlay')});
window.addEventListener('storage',e=>{if(e.key===PLK)plRender()});
otKind();otPlayers();plPicks();plRender();psRender();
}
