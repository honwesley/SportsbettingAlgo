#!/usr/bin/env node
// Sports Algo: the one Mod alert of the night (Wesley 2026-12-16). At midnight Pacific the Mac sends one notification
// (and the ntfy phone push, when "phone" is on in Logs/alerts.json) listing the day's pregame Mod picks to take or watch:
// Strength of Teams (straddle / inside combos), Muse's listed bets, Line Move (line direction), Combined Net, and any
// Mod model added to tools/mod-signals.js later. Never an iMessage. Quarter Pace calls are live, so they aren't in it.
// Line Move and Combined Net only show up once their files (line-move-picks.json, combined-net-picks.json) have the day.
//
// Try it:      node tools/nightly-picks.js --dry         (prints it, sends nothing)
// Send now:    node tools/nightly-picks.js --force       (even if tonight's already went out)
// Schedule it: bash tools/install-nightly.sh             (every night at 12:00 AM; undo with --remove)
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
// one line per pick: "MIL @ HOU Under 227.5 · Strength of Teams · take ask ≤ 49.5¢"
function compose(day,sigs,missing=[]){const L=sigs.map(s=>{const take=String(s.body||'').split('\n').find(l=>/^Take ask/.test(l));
  return `• ${String(s.title).replace(/^Mod pick · /,'').replace(/ \((Line Move|Combined Net)\)$/,'')} · ${s.strategy}${take?' · '+take.split(' · ')[0].replace('Take ask','take ask'):''}`});
 const title=`Mod picks · ${dayName(day)}`;
 const body=(L.length?L.join('\n'):'No pregame Mod picks for today yet.')+(missing.length?`\n(${missing.join(' and ')}: not posted for today yet)`:'')+'\nPrices and limits on Mod picks.';
 return{title,body,n:L.length}}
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
 const m=compose(day,sigs,missing);console.log(m.title+'\n'+m.body);if(DRY)return;
 let ok=false;if(c.mac){const r=await AL.mac(m.title,m.body);console.log(r?'Mac notification sent.':'Mac notification not sent.');ok=ok||r}
 if(c.phone&&c.ntfy_topic){const r=await AL.phone(c,m.title,m.body,3,SITE);console.log(r?'Sent to ntfy.':'ntfy push failed.');ok=ok||r}
 if(ok){sent[day]=new Date().toISOString();for(const k of Object.keys(sent))if(k<ptShift(day,-14))delete sent[k];fs.mkdirSync(path.dirname(SENT),{recursive:true});fs.writeFileSync(SENT,JSON.stringify(sent,null,1)+'\n')}
 else process.exitCode=1}
if(require.main===module)main().catch(e=>{console.error(e.message||e);process.exitCode=1});
module.exports={compose,dayFor};
