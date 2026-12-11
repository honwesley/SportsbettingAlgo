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
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{execFile}=require('child_process');
const DEF={mac:true,text_to:'',phone:true,ntfy_topic:'',ntfy_server:'https://ntfy.sh',min_power:8,followed_games:true,games_of_the_day:true};
function config(file){let c={},fresh=false;try{c=JSON.parse(fs.readFileSync(file,'utf8'))}catch(e){if(e.code!=='ENOENT')throw new Error(`Can't read ${file}: ${e.message}`);fresh=true}
 c=Object.assign({},DEF,c);if(!c.ntfy_topic){c.ntfy_topic='sports-algo-'+crypto.randomBytes(8).toString('hex');fresh=true}
 if(fresh){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(c,null,2)+'\n')}
 return{c,fresh}}
// which new picks to alert on: power, a followed game, a Game of the Day
function pick(list,c){return list.filter(x=>(isFinite(x.b.power)&&x.b.power>=c.min_power)||(c.followed_games&&x.followed)||(c.games_of_the_day&&x.gotd))}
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
// send the alerts for this pass; several at once go out as one message so the phone doesn't buzz ten times
async function send(c,list){const L=pick(list,c);if(!L.length)return 0;const W=L.map(words);
 const strong=L.some(x=>x.b.power>=8),prio=strong?4:3;
 // one text per pass with every pick in it, each with its Robinhood link
 if(c.text_to)await text(c.text_to,textOf(L));
 let t,b;if(L.length<=2){for(const w of W){if(c.mac)await mac(w.title,w.body);if(c.phone&&c.ntfy_topic)await phone(c,w.title,w.body,prio,w.link||SITE)}return L.length}
 t=`${L.length} new picks`;b=W.map(w=>`${w.title}: ${w.body.split('\n')[1]}`).join('\n');
 if(c.mac)await mac(t,W.map(w=>w.title).join(' · '));if(c.phone&&c.ntfy_topic)await phone(c,t,b,prio,SITE);return L.length}
async function test(c){const t='Sports Algo test alert',b='Alerts are working. New picks with power '+c.min_power+'+ will show up like this.';
 const m=c.mac?await mac(t,b):null,x=c.text_to?await text(c.text_to,`${t}\n${b}`):null,p=c.phone&&c.ntfy_topic?await phone(c,t,b,3,SITE):null;return{mac:m,text:x,phone:p}}
// save a setting into Logs/alerts.json
function set(file,patch){const{c}=config(file);const n=Object.assign(c,patch);fs.writeFileSync(file,JSON.stringify(n,null,2)+'\n');return n}
const setup=c=>`Phone alerts: install the free "ntfy" app (App Store or Google Play), tap +, and subscribe to this topic:\n\n    ${c.ntfy_topic}\n\n(server ${c.ntfy_server}). Keep the name private: anyone who has it can read your alerts.`;
module.exports={textOf,block,config,set,pick,words,send,test,setup,mac,text,textOK,phone,DEF};
