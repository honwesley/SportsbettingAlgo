#!/usr/bin/env node
// H-NBA-005 team home edge, 006 live overconfidence (proxy), 007 star absence at open,
// 008 hot 3PT fade ATS, 009 blowout flat, 010 high-pace totals open soft.
'use strict';
const fs=require('fs'),path=require('path');
const C=require('../../build/common.js');
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,pct=v=>(100*v).toFixed(1)+'%';
const games=C.readCsv(path.join(C.DATA,'clean/nba/games.csv')).filter(g=>g.completed==='true')
 .sort((a,b)=>String(a.kickoff_utc).localeCompare(String(b.kickoff_utc)));
const feats=new Map(C.readCsv(path.join(C.DATA,'features/nba.csv')).map(r=>[r.game_id,r]));
const opens=new Map(),of=path.join(C.DATA,'clean/nba/open_lines.csv');
if(fs.existsSync(of))for(const o of C.readCsv(of)){if(/betfair/i.test(o.book))continue;
  const so=C.num(o.spread_open),sc=C.num(o.spread_close),to=C.num(o.total_open),tc=C.num(o.total_close);
  if(C.ok(to)&&C.ok(tc)&&Math.abs(to-tc)<=10&&to>=150)opens.set(o.game_id,{so,sc,to,tc})}
const rows=games.map(g=>{const f=feats.get(g.game_id)||{};return{season:g.season,home:g.home_id,away:g.away_id,
 margin:C.num(g.margin_home),points:C.num(g.total_points),spread:C.num(g.spread_home),total:C.num(g.total_line),
 open:opens.get(g.game_id),luck3:C.num(f.luck3_sum)||0,paceDev:C.num(f.pace_dev)||0,missing:C.num(f.missing_sum)||0}});
const out=path.join(__dirname,'..','results','hypotheses');fs.mkdirSync(out,{recursive:true});
function report(id,title,claim,lines,verdict){
 const L=[`# ${id} — ${title}`,'',`**Claim:** ${claim}`,'',...lines,'',`**Verdict: ${verdict}.**`,'',
  `Run ${new Date().toISOString().slice(0,16)}Z by model/backtesting/hypotheses/h-nba-005-010.js`];
 fs.writeFileSync(path.join(out,id+'.md'),L.join('\n')+'\n');console.log(L.join('\n'));console.log(`HYP${id.slice(6)}=${verdict==='Confirmed'?1:0}\n`)}
function cover(bets){const w=bets.filter(x=>x>0).length,l=bets.filter(x=>x<0).length;
 return{n:bets.length,rate:(w+0.5*(bets.length-w-l))/Math.max(1,bets.length)}}
function bySeason(pairs){const m={};for(const[s,v]of pairs)(m[s]=m[s]||[]).push(v);
 return Object.keys(m).sort().map(k=>{const q=cover(m[k]);return `- ${k}: ${q.n} bets, ${pct(q.rate)}`})}
// 005: per-team home ATS residual variance vs league: home cover rate by team dispersion
{const m={};for(const r of rows){if(!C.ok(r.spread))continue;(m[r.home]=m[r.home]||[]).push(r.margin+r.spread)}
 const teams=Object.entries(m).filter(([,v])=>v.length>=200);
 const means=teams.map(([,v])=>mean(v)),sd=Math.sqrt(mean(means.map(x=>(x-mean(means))**2)));
 const verdict=sd>=1.0?'Confirmed':sd<=0.5?'Rejected':'Inconclusive';
 report('H-NBA-005','Home advantage is team-specific','Per-team home ATS residuals vary by >=1 pt SD across teams.',
  [`**Data:** ${rows.length} games, ${teams.length} teams with 200+ home games. SD of team home residuals: **${sd.toFixed(2)} pts**.`,
   '','Team residuals (pts):',...teams.sort((a,b)=>mean(b[1])-mean(a[1])).map(([t,v])=>`- team ${t}: ${mean(v).toFixed(2)} (${v.length} games)`)],verdict)}
// 006: live overconfidence needs replay data; proxy: report inconclusive with reason
report('H-NBA-006','Live model overconfident early','Q1/Q2 live calibration slope <1 after D-021.',
 ['**Data:** needs live replay archive (recorder), not in historical tables. Cannot test yet.'],'Inconclusive');
// 007: missing_sum high -> spread moves against depleted team open->close (fade at open)
{const bets=[],pairs=[];
 for(const r of rows){if(!r.open||!C.ok(r.open.so)||!C.ok(r.open.sc)||Math.abs(r.missing)<0.5)continue;
   // missing_sum is sum both teams; use total move magnitude proxy: bet under total at open
   const v=r.open.tc-r.open.to;bets.push(-v);pairs.push([r.season,-v])}
 const mu=mean(bets),verdict=bets.length&&mu>=0.3?'Confirmed':mu<=-0.3?'Rejected':'Inconclusive';
 report('H-NBA-007','Star absence underpriced at the open','High missing-regulars games: total drops open-to-close (under at open, CLV>=0.3).',
  [`**Data:** ${bets.length} games with opens and missing_sum>=0.5. Mean CLV betting under at open: **${mu.toFixed(2)} pts**.`],verdict)}
// 008: luck3_sum high -> fade hot teams: bet under total at close proxy + ATS unavailable sign; use under
{const pairs=rows.filter(r=>C.ok(r.total)&&r.luck3>=1).map(r=>[r.season,r.total-r.points]);
 const s=cover(pairs.map(p=>p[1])),verdict=s.rate>=0.525?'Confirmed':s.rate<=0.50?'Rejected':'Inconclusive';
 report('H-NBA-008','Three-point variance regresses','Hot 3PT matchups (luck3_sum>=1) go under closing total >=52.5%.',
  [`**Data:** ${s.n} bets, under rate **${pct(s.rate)}**.`,'','Every season:',...bySeason(pairs)],verdict)}
// 009: won by 20+ previous game -> ATS next game
{const lastMargin=new Map(),pairs=[];
 for(const r of rows){const prevH=lastMargin.get(r.home),prevA=lastMargin.get(r.away);
   if(C.ok(r.spread)){if(prevH>=20)pairs.push([r.season,r.margin+r.spread]);
     if(prevA>=20)pairs.push([r.season,-(r.margin+r.spread)])}
   lastMargin.set(r.home,r.margin);lastMargin.set(r.away,-r.margin)}
 const s=cover(pairs.map(p=>p[1])),verdict=s.rate<=0.475?'Confirmed':s.rate>=0.50?'Rejected':'Inconclusive';
 report('H-NBA-009','Blowout yesterday, flat today','Teams that won by 20+ cover next game <=47.5%.',
  [`**Data:** ${s.n} bets, cover rate **${pct(s.rate)}**.`,'','Every season:',...bySeason(pairs)],verdict)}
// 010: high pace_dev -> total moves up open->close
{const bets=rows.filter(r=>r.open&&r.paceDev>=2).map(r=>r.open.tc-r.open.to);
 const mu=mean(bets),verdict=bets.length&&mu>=0.5?'Confirmed':mu<=-0.5?'Rejected':'Inconclusive';
 report('H-NBA-010','Totals open soft on high-pace matchups','pace_dev>=2 games: total moves up >=0.5 pts open-to-close.',
  [`**Data:** ${bets.length} games with opens. Mean move: **${mu.toFixed(2)} pts**.`],verdict)}
