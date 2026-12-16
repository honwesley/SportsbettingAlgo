// Sports Algo phone site: the service worker (scope m/). It makes the phone site open like an app, even offline.
//  · The site's own files (pages, scripts, styles, icons): network first, so a push to GitHub shows up on the next
//    open; if the phone is offline or the network takes over 3 seconds, the last copy kept here is used.
//  · ESPN's data (scores, odds, standings): always asked for fresh; the last answer for each address is kept, and it
//    is only used when the phone is offline, so the last scores still show on a plane.
//  · Fonts: kept once and reused.
// Logos and photos (a.espncdn.com) are left to the browser's own cache.
// Change V to throw away everything kept by an older version.
const V='sa-m-67',SHELL=V+'-shell',DATA=V+'-data',FONT=V+'-font',MAXDATA=160;
const PRE=['./','index.html','game.html','team.html','manifest.webmanifest','../test-models.html','../strategies.html','../information.html','../strategies/strength-of-teams.md','../strategies/unidirectional-total.md','../strategies/README.md','../test-model-bet-outside.html','../test-model-in-range.html','../test-model-strength-of-teams.html','../test-model-team-scoring.html','../test-model-quarter-pace.html','../js/core/quarter-pace.js','../test-model-mod-recommended.html','../wesley-tests/mod-recommended-bets/model.js','../wesley-tests/team-scoring/model.js','../js/shared/whole-league-standings.js','../js/shared/building-menu.js','../wesley-tests/bet-outside-totals/model.js','../wesley-tests/in-range/model.js','../wesley-tests/strength-of-teams/model.js','../robinhood-fees/fees.js','../robinhood-fees/index.html',
 '../css/styles.css','../css/phone.css',
 '../js/shared/netcache.js','../js/shared/tz.js','../js/data/teamdata.js','../js/data/teams.js','../js/data/slate.js',
 '../js/core/loader.js','../js/core/bets.js','../js/shared/profile-button.js','../js/shared/sync.js','../js/core/f1.js','../js/core/model.js',
 '../js/core/live.js','../js/core/athlete.js','../js/core/premium.js','../js/core/scan.js','../js/core/live-reeval.js','../js/core/upset-stats.js','../js/pages/now.js',
 '../js/phone/ui.js','../js/phone/app.js','../js/phone/phone.js','../js/phone/livestats.js','../js/phone/views.js','../js/phone/more.js','../js/phone/game.js','../js/phone/team.js',
 '../img/icon.svg','../img/icon-192.png','../img/icon-apple-180.png'];

self.addEventListener('install',e=>{e.waitUntil((async()=>{const c=await caches.open(SHELL);
 // one by one, so one missing file doesn't stop the rest
 await Promise.all(PRE.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})));
 await self.skipWaiting()})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
 for(const k of await caches.keys())if(!k.startsWith(V))await caches.delete(k);
 // the CSS @imports its parts: keep those too, now that the main file is here
 try{const c=await caches.open(SHELL),r=await c.match('../css/styles.css');if(r){const t=await r.text();
  await Promise.all([...t.matchAll(/@import\s+(?:url\()?["']?([^"')\s]+)/g)].map(m=>c.add(new URL(m[1],new URL('../css/styles.css',self.location)).href).catch(()=>{})))}}catch(err){}
 await self.clients.claim()})())});

const ESPN=/^https:\/\/(site\.api|site\.web\.api|sports\.core\.api|cdn)\.espn\.com\//i;
const FONTS=/^https:\/\/fonts\.(googleapis|gstatic)\.com\//i;
const timeout=(p,ms)=>new Promise((ok,no)=>{const t=setTimeout(()=>no(new Error('slow')),ms);p.then(r=>{clearTimeout(t);ok(r)},e=>{clearTimeout(t);no(e)})});

async function shell(req){const c=await caches.open(SHELL);const net=fetch(req).then(r=>{if(r&&r.ok&&r.type==='basic')c.put(req,r.clone()).catch(()=>{});return r});
 try{return await timeout(net,3000)}catch(e){
  const hit=await c.match(req,{ignoreSearch:req.mode==='navigate'});if(hit)return hit;
  if(req.mode==='navigate'){const home=await c.match('index.html');if(home)return home}
  return net}}
async function data(req){const c=await caches.open(DATA);
 try{const r=await fetch(req);if(r&&r.ok){c.put(req.url,r.clone()).then(trim).catch(()=>{})}return r}
 catch(e){const hit=await c.match(req.url);if(hit)return hit;throw e}}
async function trim(){const c=await caches.open(DATA),k=await c.keys();for(let i=0;i<k.length-MAXDATA;i++)await c.delete(k[i])}
async function font(req){const c=await caches.open(FONT),hit=await c.match(req);if(hit)return hit;const r=await fetch(req);if(r&&(r.ok||r.type==='opaque'))c.put(req,r.clone()).catch(()=>{});return r}

self.addEventListener('fetch',e=>{const req=e.request;if(req.method!=='GET')return;const u=req.url;
 if(new URL(u).origin===self.location.origin){e.respondWith(shell(req));return}
 if(ESPN.test(u)){e.respondWith(data(req));return}
 if(FONTS.test(u)){e.respondWith(font(req));return}});
