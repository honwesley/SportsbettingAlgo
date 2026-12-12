// Sports Algo lab, part 1 of 7: State, presets, quick entry, scoreboard, Save and Load, league and odds switches.
// The lab is split across js/pages/lab/*.js. They share one scope and must load in the order lab.html lists them.
// Needs model.js, teams.js, loader.js and live.js loaded first.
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
 const team=(k,name)=>`<span class="sb-team">${k==='a'?`<i style="background:var(--away)"></i>`:''}${!hk&&!pre&&!ht&&!over&&po===(k==='h'?1:-1)?'<i class="sb-ball" title="Has the ball"></i>':''}<span class="sb-nm">${sbName(G,k,name)}${rec(k)}</span>${k==='h'?`<i style="background:var(--home)"></i>`:''}</span>`;
 $('sb').innerHTML=`${team('a',N.a)}<b class="sb-pts ${as>hs?'ahead':''}">${pre?'–':as}</b><span class="sb-mid"><b>${over?'Final':lab}</b>${pre||over||ht?'':`<span>${esc(clk)}</span>`}</span><b class="sb-pts ${hs>as?'ahead':''}">${pre?'–':hs}</b>${team('h',N.h)}${ddChip}`}
// baseball: Top/Bot of the inning, outs and runners in the middle
// a team name on the scoreboard opens that team's schedule page once the lab follows a game (ESPN gives the team id)
const sbName=(G,k,name)=>{const id=G&&G[k]&&G[k].id;return id&&!/^x-/.test(id)?`<a class="sb-link" href="${esc(GL.teamUrl(st.sport,id))}" title="${esc(name)}: schedule and team page">${esc(name)}</a>`:`<span title="${esc(name)}">${esc(name)}</span>`};
const ORDN=n=>n+(['th','st','nd','rd'][(n%100-20)%10]||['th','st','nd','rd'][n%100]||'th');
function mlbBoard(){const N=names(),p=$('period').value,pre=p==='0',fin=p==='99'||(LF.st==='final'&&LF.id&&LF.sp===st.sport),n=+p||0,as=num($('as').value)||0,hs=num($('hs').value)||0,top=$('half').value!=='bot',outs=+$('outs').value||0,b=+$('bases').value&7;
 const lab=pre?'Pregame':fin?'Final':outs>=3?`${top?'Mid':'End'} ${ORDN(n)}`:`${top?'Top':'Bot'} ${ORDN(n)}`;
 const G=typeof LF!=='undefined'&&LF.id&&LF.sp===st.sport&&LF.game,rec=k=>G&&G[k]&&G[k].rec?`<small class="sb-rec" title="Season record">${esc(G[k].rec)}</small>`:'';
 const bat=k=>!pre&&!fin&&outs<3&&(k==='a')===top?'<i class="sb-ball" title="Batting"></i>':'';
 const team=(k,name)=>`<span class="sb-team">${k==='a'?`<i style="background:var(--away)"></i>`:''}${bat(k)}<span class="sb-nm">${sbName(G,k,name)}${rec(k)}</span>${k==='h'?`<i style="background:var(--home)"></i>`:''}</span>`;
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

