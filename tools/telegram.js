#!/usr/bin/env node
// Sports Algo: Telegram bot sender for the nightly newsletter (Wesley 2026-12-16). Messages come from your own bot in
// the Telegram app, not from your Apple ID. Settings live in Logs/telegram.json (Logs/ is never pushed to GitHub):
//   {"token":"123456:ABC...","chat_id":"987654321"}
// Set it up:
//   1. In Telegram, message @BotFather: /newbot, pick a name, and copy the token it gives you.
//   2. Open your new bot in Telegram and send it any message (e.g. "hi").
//   3. node tools/telegram.js --setup <token>      (finds your chat id from that message and saves both)
//   4. node tools/telegram.js --test               (the bot sends you a test message)
// Needs Node 18 or newer (fetch, FormData, Blob).
const fs=require('fs'),path=require('path');
const FILE=path.join(__dirname,'..','Logs','telegram.json'),API='https://api.telegram.org/bot';
function config(file=FILE){try{const c=JSON.parse(fs.readFileSync(file,'utf8'));return c&&c.token&&c.chat_id?c:null}catch(e){return null}}
async function call(c,method,body){const r=await fetch(API+c.token+'/'+method,body instanceof FormData?{method:'POST',body}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body||{})});
 let j=null;try{j=await r.json()}catch(e){}if(!j||!j.ok)throw new Error((j&&j.description)||`HTTP ${r.status}`);return j.result}
// resolves to true, or the error text
async function send(c,text){try{await call(c,'sendMessage',{chat_id:c.chat_id,text:String(text).slice(0,4096),disable_web_page_preview:true});return true}catch(e){return e.message}}
async function sendFile(c,file,caption=''){try{const f=new FormData();f.append('chat_id',String(c.chat_id));if(caption)f.append('caption',caption.slice(0,1024));
  f.append('document',new Blob([fs.readFileSync(file)],{type:'application/pdf'}),path.basename(file));await call(c,'sendDocument',f);return true}catch(e){return e.message}}
async function setup(token){const me=await call({token},'getMe');const ups=await call({token},'getUpdates',{});
 const m=[...ups].reverse().map(u=>u.message||u.edited_message).find(x=>x&&x.chat&&x.chat.type==='private');
 if(!m)throw new Error(`Found your bot @${me.username}, but no message to it yet. Open it in Telegram, send it "hi", then run this again.`);
 const c={token,chat_id:String(m.chat.id),bot:me.username};fs.mkdirSync(path.dirname(FILE),{recursive:true});fs.writeFileSync(FILE,JSON.stringify(c,null,2)+'\n');
 return{bot:me.username,name:[m.chat.first_name,m.chat.last_name].filter(Boolean).join(' ')}}
async function main(){const a=process.argv,i=a.indexOf('--setup');
 if(i>0){const t=a[i+1];if(!t){console.log('Usage: node tools/telegram.js --setup <token from @BotFather>');return}
  try{const r=await setup(t.trim());console.log(`Saved: @${r.bot} will message ${r.name||'you'} (Logs/telegram.json).\nTry it: node tools/telegram.js --test`)}catch(e){console.log('Setup failed: '+e.message);process.exitCode=1}return}
 const c=config();if(!c){console.log('Telegram isn\'t set up yet: node tools/telegram.js --setup <token>');process.exitCode=1;return}
 if(a.includes('--test')){const r=await send(c,'Sports Algo test: the nightly newsletter will come here.');console.log(r===true?'Sent. Check Telegram.':'Not sent: '+r);if(r!==true)process.exitCode=1;return}
 console.log('Options: --setup <token>   --test')}
if(require.main===module)main();
module.exports={config,send,sendFile,setup,FILE};
