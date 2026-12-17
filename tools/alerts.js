// Sports Algo alerts for the paper-pick recorder: a Mac notification and a phone push (ntfy) for each new pick
// worth a look. Settings live in Logs/alerts.json (made on the first run, never pushed to GitHub):
//   mac             true/false   macOS notification with a sound (only when the recorder runs on a Mac)
//   text_to         your phone number: each alert is also sent as an iMessage from this Mac's Messages app
//                   (set it with: node tools/record-picks.js --text-to 5551234567 --test-alert)
//   phone           true/false   push to your phone through ntfy (free app: App Store / Google Play)
//   ntfy_topic      your private topic name; subscribe to it in the ntfy app. Anyone with the name can read it,
//                   so it's long and random. Change it here (and in the app) to start over.
//   ntfy_server     https://ntfy.sh
//   min_power       alert on every new pick with at least this power score (8 = Strong)
//   followed_games  also alert on any pick on a game you follow (the stars on the site)
//   games_of_the_day also alert on any pick on a Game of the Day
//   min_minutes_between_texts  the list is texted when it changes, at most this often (minutes)
//   max_in_text     how many lines one text lists (the rest are on Live Picks)
//   mod_only        true (default, Wesley 2026-12-16): alert only on Mod signals (tools/mod-signals.js: Strength of
//                   Teams and Line Move). No alerts for other games' picks or for Quarter Pace. false = the old alerts.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{execFile}=require('child_process');
const DEF={mac:true,text_to:'',min_minutes_between_texts:1,max_in_text:12,phone:true,ntfy_topic:'',ntfy_server:'https://ntfy.sh',min_power:8,followed_games:true,games_of_the_day:true,leagues:['NBA'],mod_only:true,live_alerts:false,nightly:true,digest:true}; // live_alerts: the recorder's alerts during games (off: one Mod alert at midnight, tools/nightly-picks.js; Wesley 2026-12-16). digest: the 11:59 PM text (tools/daily-digest.js) // NBA only for now (Wesley 2026-12-14); set leagues:null in Logs/alerts.json for all
function config(file){let c={},fresh=false;try{c=JSON.parse(fs.readFileSync(file,'utf8'))}catch(e){if(e.code!=='ENOENT')throw new Error(`Can't read ${file}: ${e.message}`);fresh=true}
 c=Object.assign({},DEF,c);if(!c.ntfy_topic){c.ntfy_topic='sports-algo-'+crypto.randomBytes(8).toString('hex');fresh=true}
 if(fresh){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(c,null,2)+'\n')}
 return{c,fresh}}
// which new picks to alert on: power, a followed game, a Game of the Day
function pick(list,c){return list.filter(x=>(!c.leagues||c.leagues.includes(String(x.lg).toUpperCase()))&&((isFinite(x.b.power)&&x.b.power>=c.min_power)||(c.followed_games&&x.followed)||(c.games_of_the_day&&x.gotd)))}
const why=x=>[x.b.power>=8?'Strong':'',x.gotd?'Game of the Day':'',x.followed?'Following':''].filter(Boolean).join(' · ');
// one alert's words. x = {lg, b (the paper bet), am (American price), gotd, followed, rh (Robinhood link)}
function words(x){const b=x.b,st=b.state.split(' · ');
 return{link:x.rh&&x.rh.url||'',title:`${b.power!=null?b.power.toFixed(1)+' · ':''}${b.label} (${x.lg})`,
  body:`${st[0]}${st[1]?' · '+st[1]:''}\n${(b.listed*100).toFixed(1)}% (${x.am}) · model ${(b.mp*100).toFixed(1)}% · edge +${(b.edge*100).toFixed(1)}${why(x)?'\n'+why(x):''}`}}
function mac(title,body){return new Promise(res=>{if(process.platform!=='darwin')return res(false);
 // arguments, not text pasted into the script, so team names can't break it
 execFile('osascript',['-e','on run argv','-e','display notification (item 2 of argv) with title (item 1 of argv) sound name "Glass"','-e','end run',title,body.replace(/\n/g,' · ')],e=>res(!e))})}
// an iMessage from this Mac (Messages must be signed in to iMessage). Newer macOS calls them accounts and
// participants, older ones services and buddies: try both. Resolves to true, or the error text.
function text(to,msg){return new Promise(res=>{if(process.platform!=='darwin')return res('only on a Mac');
 const S=['on run argv','set toWho to item 1 of argv','set msg to item 2 of argv','tell application "Messages"',
  'try','set acct to 1st account whose service type = iMessage','send msg to participant toWho of acct',
  'on error','set svc to 1st service whose service type = iMessage','send msg to buddy toWho of svc','end try','end tell','end run'];
 execFile('osascript',[...S.flatMap(l=>['-e',l]),to,msg],{timeout:20000},(e,out,err)=>res(e?String(err||e.message).trim().replace(/^.*execution error: /,''):true))})}
// a file (the nightly newsletter PDF) as an iMessage attachment. Resolves to true, or the error text.
// Messages can't send a file from Documents (it shows Not Delivered), so it goes from a copy in ~/Pictures/Sports Algo.
function textFile(to,file){return new Promise(res=>{if(process.platform!=='darwin')return res('only on a Mac');
 try{const d=path.join(require('os').homedir(),'Pictures','Sports Algo');fs.mkdirSync(d,{recursive:true});const c=path.join(d,path.basename(file));fs.copyFileSync(file,c);file=c}catch(e){return res('could not copy it to ~/Pictures: '+e.message)}
 const S=['on run argv','set toWho to item 1 of argv','set f to (POSIX file (item 2 of argv)) as alias','tell application "Messages"',
  'try','set acct to 1st account whose service type = iMessage','send f to participant toWho of acct',
  'on error','set svc to 1st service whose service type = iMessage','send f to buddy toWho of svc','end try','end tell','end run'];
 execFile('osascript',[...S.flatMap(l=>['-e',l]),to,file],{timeout:30000},(e,out,err)=>res(e?String(err||e.message).trim().replace(/^.*execution error: /,''):true))})}
const textOK=v=>v===true;
async function phone(c,title,body,prio,click){try{const r=await fetch(c.ntfy_server.replace(/\/+$/,'')+'/',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({topic:c.ntfy_topic,title,message:body,priority:prio,tags:['chart_with_upwards_trend'],click})});return r.ok}catch(e){return false}}
const SITE='https://honwesley.github.io/SportsbettingAlgo/picks.html';
// the text: one block per pick, between dashes, so several picks stay easy to read
//   —
//   NBA · Knicks vs Hornets
//   Knicks 54, Hornets 50 · 3rd · 4:12
//   Hornets +4.5 · 52.4% (−110) · power 8.4
//   Robinhood: https://robinhood.com/…
//   —
const DASH='—';
function block(x){const b=x.b,st=String(b.state||'').split(' · '),pc=(st[1]||'').match(/^(.*?)\s+(\d+:\d{2})$/);
 const when=pc?`${pc[1]} · ${pc[2]}`:(st[1]||'');
 return[`${x.lg} · ${b.away} vs ${b.home}`,`${st[0]}${when?' · '+when:''}`,
  `${b.label} · ${(b.listed*100).toFixed(1)}% (${x.am})${b.power!=null?' · power '+b.power.toFixed(1):''}${x.gotd?' · Game of the Day':''}${x.followed?' · Following':''}`,
  x.rh&&x.rh.url?`Robinhood: ${x.rh.url}`:SITE].join('\n')}
const textOf=L=>[DASH,...L.flatMap(x=>[block(x),DASH])].join('\n');
// ---------- the list of what's available now, texted whenever it changes ----------
// Every pass the recorder hands over every line the model suggests right now (entries: {key, lg, b, am, rh, gotd,
// followed}). When a line shows up or one is gone since the last text, the whole list goes out again, newest
// marked NEW, with what dropped off underneath. A line keeps its key while its number moves (Under 133.5 → 134.5).
const BS={sent:new Map(),at:0};
const ptTime=t=>new Date(t).toLocaleTimeString('en-US',{timeZone:'America/Los_Angeles',hour:'numeric',minute:'2-digit'});
function boardText(cur,gone,added,c,now,ended){const n=cur.length,max=Math.max(1,+c.max_in_text||12),A=new Set(added.map(x=>x.key));
 const head=`Sports Algo · ${ptTime(now)} · ${n?`${n} line${n>1?'s':''} available${added.length?` (${added.length} new)`:''}`:'no lines available right now'}`;
 const L=[head];if(n){L.push(DASH);for(const x of cur.slice(0,max)){L.push((A.has(x.key)?'NEW · ':'')+block(x));L.push(DASH)}
  if(n>max)L.push(`+${n-max} more on Live Picks: ${SITE}`)}
 if(gone.length){L.push('','No longer available:');for(const x of gone)L.push(`✕ ${x.lg} · ${x.b.label} (${x.b.away} vs ${x.b.home})${ended&&ended.has(x.gk)?' · game over':''}`)}
 return L.join('\n')}
async function board(c,entries,now=Date.now(),ended=new Set(),send=text){if(!c||!c.text_to)return null;
 const cur=pick(entries,c).sort((p,q)=>(q.b.power||0)-(p.b.power||0)||String(p.key).localeCompare(String(q.key))),keys=new Set(cur.map(x=>x.key));
 // keep each texted line's latest number and price, so a line that drops off is named as it last stood
 for(const x of cur)if(BS.sent.has(x.key))BS.sent.set(x.key,x);
 const added=cur.filter(x=>!BS.sent.has(x.key)),gone=[...BS.sent.values()].filter(x=>!keys.has(x.key));
 if(!added.length&&!gone.length)return null;
 if(now-BS.at<(+c.min_minutes_between_texts||0)*60e3)return{wait:true};
 const ok=await send(c.text_to,boardText(cur,gone,added,c,now,ended));
 if(ok===true){BS.sent=new Map(cur.map(x=>[x.key,x]));BS.at=now}
 return{n:cur.length,added:added.length,gone:gone.length,ok}}
// send the alerts for this pass; several at once go out as one message so the phone doesn't buzz ten times
async function send(c,list){const L=pick(list,c);if(!L.length)return 0;const W=L.map(words);
 const strong=L.some(x=>x.b.power>=8),prio=strong?4:3;
 // texts are the list (board above); this is the Mac notification (and the ntfy push, if on) for new picks
 let t,b;if(L.length<=2){for(const w of W){if(c.mac)await mac(w.title,w.body);if(c.phone&&c.ntfy_topic)await phone(c,w.title,w.body,prio,w.link||SITE)}return L.length}
 t=`${L.length} new picks`;b=W.map(w=>`${w.title}: ${w.body.split('\n')[1]}`).join('\n');
 if(c.mac)await mac(t,W.map(w=>w.title).join(' · '));if(c.phone&&c.ntfy_topic)await phone(c,t,b,prio,SITE);return L.length}
async function test(c){const t='Sports Algo test alert',b='Alerts are working. New picks with power '+c.min_power+'+ will show up like this.';
 const m=c.mac?await mac(t,b):null,x=c.text_to?await text(c.text_to,`${t}\n${b}`):null,p=c.phone&&c.ntfy_topic?await phone(c,t,b,3,SITE):null;return{mac:m,text:x,phone:p}}
// save a setting into Logs/alerts.json
function set(file,patch){const{c}=config(file);const n=Object.assign(c,patch);fs.writeFileSync(file,JSON.stringify(n,null,2)+'\n');return n}
const setup=c=>`Phone alerts: install the free "ntfy" app (App Store or Google Play), tap +, and subscribe to this topic:\n\n    ${c.ntfy_topic}\n\n(server ${c.ntfy_server}). Keep the name private: anyone who has it can read your alerts.`;
// Mod signals (tools/mod-signals.js): each one on every channel that's on; several at once go out as one message
async function mod(c,L){if(!L.length)return 0;
 if(c.text_to)await text(c.text_to,L.map(x=>`${x.title}\n${x.body}`).join('\n—\n')+`\n${SITE}`);
 if(L.length<=2){for(const x of L){if(c.mac)await mac(x.title,x.body);if(c.phone&&c.ntfy_topic)await phone(c,x.title,x.body,4,SITE)}return L.length}
 const t=`${L.length} new Mod picks`;if(c.mac)await mac(t,L.map(x=>x.title.replace('Mod pick · ','')).join(' · '));
 if(c.phone&&c.ntfy_topic)await phone(c,t,L.map(x=>x.title.replace('Mod pick · ','')).join('\n'),4,SITE);return L.length}
module.exports={textFile,mod,board,boardText,BS,textOf,block,config,set,pick,words,send,test,setup,mac,text,textOK,phone,DEF};
