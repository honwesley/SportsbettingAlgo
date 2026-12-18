#!/usr/bin/env node
// Sports Algo: each top creator's latest YouTube uploads for the Videos page (guides/creators.js lists them), from
// YouTube's public channel feed (the newest 15, no key needed). Finds a channel id from its page when creators.js has none.
//   node tools/creator-videos.js   -> guides/creators-data.js   (run it now and then; the page shows when it was built)
'use strict';
const fs=require('fs'),path=require('path'),ROOT=path.join(__dirname,'..'),{CREATORS}=require(path.join(ROOT,'guides','creators.js'));
const UA={'user-agent':'Mozilla/5.0 (Macintosh) SportsAlgo creator list','accept-language':'en-US,en'};
const get=async u=>{const r=await fetch(u,{headers:UA});if(!r.ok)throw new Error('HTTP '+r.status+' for '+u);return r.text()};
const ent=s=>String(s).replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
async function channelOf(c){if(c.channel)return c.channel;const h=await get(c.url);const m=h.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[\w-]{22})"/)||h.match(/"(?:externalId|channelId)":"(UC[\w-]{22})"/);
 if(!m)throw new Error('no channel id on '+c.url);return m[1]}
function parse(xml){return xml.split('<entry>').slice(1).map(e=>{const g=re=>{const m=e.match(re);return m?ent(m[1]):''};
 return{id:g(/<yt:videoId>([\w-]{11})<\/yt:videoId>/),title:g(/<title>([\s\S]*?)<\/title>/),published:g(/<published>([^<]+)<\/published>/),views:+g(/<media:statistics views="(\d+)"/)||null,
  short:/\/shorts\//.test(g(/<link rel="alternate" href="([^"]+)"/))}}).filter(v=>v.id)}
(async()=>{const out={built:new Date().toISOString(),channels:{}};let bad=0;
 for(const c of CREATORS){try{const id=await channelOf(c),v=parse(await get('https://www.youtube.com/feeds/videos.xml?channel_id='+id));out.channels[c.key]={channel:id,videos:v};console.log(`${c.name.padEnd(16)} ${v.length} videos (${id})`)}
  catch(e){bad++;console.log(`${c.name.padEnd(16)} failed: ${e.message}`)}}
 fs.writeFileSync(path.join(ROOT,'guides','creators-data.js'),'// built by tools/creator-videos.js · do not edit by hand\nconst CREATOR_VIDEOS='+JSON.stringify(out,null,1)+';\n');
 console.log(`guides/creators-data.js written${bad?` (${bad} creator${bad===1?'':'s'} failed; their videos on the list still show)`:''}`)})();
