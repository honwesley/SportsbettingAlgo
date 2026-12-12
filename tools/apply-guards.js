#!/usr/bin/env node
// One-time clean-up of the paper picks file with the stale-feed rules (js/core/scan.js SCAN.guard, js/core/paper.js
// PB.guardFix): takes out picks from the last minute of a game, picks with over 25 pts of edge and flip-flops (the
// other side of a line within 5 minutes), then replays each day's stakes without them. Removed picks stay in the file
// marked "removed" so the browser's copy can't bring them back; they count nowhere. A backup is written first.
// Usage: node tools/apply-guards.js [--file path/to/sports-algo-paper.json] [--dry-run]
const fs=require('fs'),path=require('path');
const R=require('./record-picks.js');R.boot();
const PB=global.PB||require('vm').runInThisContext('PB'),dry=process.argv.includes('--dry-run');
const F=R.readFile(),before=PB.shown(F.bets),stat=L=>{const S=L.filter(b=>b.res==='win'||b.res==='loss'),w=S.filter(b=>b.res==='win').length,p=L.reduce((s,b)=>s+(+b.pnl||0),0);return{n:L.length,w,l:S.length-w,p}};
const out=PB.guardFix(F.bets),after=PB.shown(out.list),a=stat(before),b=stat(after);
const by={};for(const x of out.dropped)by[x.drop]=(by[x.drop]||0)+1;
const money=v=>(v<0?'−$':'+$')+Math.abs(v).toFixed(2);
console.log(`Paper picks: ${R.FILE}`);
console.log(`Before: ${a.n} picks, ${a.w}-${a.l}, ${money(a.p)}`);
console.log(`Removed ${out.dropped.length}:`+Object.entries(by).map(([k,n])=>`\n  ${n} · ${k}`).join(''));
console.log(`After:  ${b.n} picks, ${b.w}-${b.l}, ${money(b.p)} (${out.changed} other picks restaked, since their day's bankroll changed)`);
if(dry){console.log('\nDry run: nothing written.');process.exit(0)}
const bak=R.FILE.replace(/\.json$/,'')+`.before-guards-${new Date().toISOString().slice(0,10)}.json`;
if(!fs.existsSync(bak))fs.copyFileSync(R.FILE,bak);
R.writeFile(out.list,F.settings,F.follow,F.teams);
console.log(`\nSaved. The old file is kept as ${path.basename(bak)}.`);
