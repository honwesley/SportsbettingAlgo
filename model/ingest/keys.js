// Sports Algo model data: free API keys, kept OUT of the repository. A key lives in ~/.sports-algo/<name>.key
// (your home folder, not this project, so git can never pick it up) or in an environment variable
// (CFBD_API_KEY). Nothing here prints a key; it shows only its length and last 4 characters.
//   save it (paste the key when asked; it isn't shown or kept in your shell history):
//     bash -c 'mkdir -p ~/.sports-algo && read -rs -p "Paste your CFBD key: " K && printf %s "$K" > ~/.sports-algo/cfbd.key && chmod 600 ~/.sports-algo/cfbd.key && echo " saved"'
//   check it (one call to CollegeFootballData's /info, which reports your tier and calls left this month):
//     node model/ingest/keys.js check cfbd
const fs=require('fs'),os=require('os'),path=require('path');
const DIR=process.env.SA_KEY_DIR||path.join(os.homedir(),'.sports-algo');
const ENV={cfbd:'CFBD_API_KEY'};
const API={cfbd:process.env.SA_CFBD_BASE||'https://api.collegefootballdata.com/'};
function keyFile(name){return path.join(DIR,name+'.key')}
// the key, or null. Environment variable first, then the file.
function readKey(name){const e=ENV[name]&&process.env[ENV[name]];if(e&&e.trim())return e.trim();
 const f=keyFile(name);if(!fs.existsSync(f))return null;const k=fs.readFileSync(f,'utf8').trim();return k||null}
const mask=k=>k?`${k.length} characters, ending ...${k.slice(-4)}`:'none';
// headers for a request; throws a plain-English error when the key is missing
function authHeaders(name){const k=readKey(name);if(!k)throw new Error(`No ${name} key. Save it to ${keyFile(name)} (see the top of model/ingest/keys.js).`);return{Authorization:'Bearer '+k,Accept:'application/json'}}
async function check(name){const k=readKey(name);console.log(`${name} key: ${mask(k)}`);if(!k){console.log(`Save it to ${keyFile(name)} first (see the top of this file).`);return 1}
 const r=await fetch(API[name]+'info',{headers:authHeaders(name)});
 if(r.status===401||r.status===403){console.log(`The key was refused (HTTP ${r.status}). Check the email for the exact key and save it again.`);return 1}
 if(!r.ok){console.log(`CollegeFootballData answered HTTP ${r.status}. Try again later.`);return 1}
 const j=await r.json(),u=usage(j);console.log(`works: ${u.tier} tier, ${u.remaining??'?'} of ${u.limit??'?'} calls left this month${u.resetAt?`, resets ${u.resetAt}`:''}`);return 0}
// CollegeFootballData's /info answer (camelCase; snake_case accepted too)
function usage(j){j=j||{};return{tier:j.tierName||j.tier_name||'free',remaining:j.remainingCalls??j.remaining_calls??null,limit:j.monthlyLimit??j.monthly_limit??null,resetAt:j.resetAt||j.reset_at||null}}
if(require.main===module){const[cmd,name='cfbd']=process.argv.slice(2);
 if(cmd==='check')check(name).then(c=>process.exit(c),e=>{console.log('Could not reach CollegeFootballData: '+e.message);process.exit(1)});
 else console.log('Usage: node model/ingest/keys.js check cfbd')}
module.exports={readKey,authHeaders,keyFile,mask,check,usage,API};
