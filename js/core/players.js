// Sports Algo: player stats from ESPN's game summary (the same feed the lab already follows), and settling
// player-stat bets ("Jalen Brunson over 25.5 points") from the box score once the game is final.
const PS=(()=>{
const num=v=>{const x=parseFloat(String(v??'').replace(/[^0-9.\-]/g,''));return isFinite(x)?x:NaN};
const made=v=>num(String(v??'').split(/[-/]/)[0]); // "3-7" → 3
// the stats you can bet on, by league: key in ESPN's box score (or how to work it out) and a label
const PROPS={
 bb:[['points','Points'],['rebounds','Rebounds'],['assists','Assists'],['threes','Threes made'],['steals','Steals'],['blocks','Blocks'],['pra','Pts + Reb + Ast'],['pr','Pts + Reb'],['pa','Pts + Ast']],
 hk:[['goals','Goals'],['assists','Assists'],['hpoints','Points (G + A)'],['shots','Shots on goal'],['saves','Saves'],['hits','Hits'],['blockedShots','Blocked shots']],
 mlb:[['hits','Hits'],['homeRuns','Home runs'],['RBIs','RBIs'],['runs','Runs scored'],['hrr','Hits + Runs + RBIs'],['walks','Walks'],['pK','Strikeouts (pitcher)'],['pOuts','Outs recorded (pitcher)']],
 fb:[['passingYards','Passing yards'],['passingTouchdowns','Passing TDs'],['completions','Completions'],['intThrown','Interceptions thrown (QB)'],['rushingYards','Rushing yards'],['receivingYards','Receiving yards'],['receptions','Receptions'],['rushRecYards','Rush + Rec yards'],['tds','Touchdowns (rush + rec; 1.5 = 2+)'],['anyTD','Any touchdown (1+)'],['firstTD','First touchdown of the game']]};
const fam=sp=>sp==='nba'||sp==='cbb'?'bb':sp==='nhl'?'hk':sp==='mlb'?'mlb':'fb';
const props=sp=>PROPS[fam(sp)];
const propLabel=(sp,k)=>{const x=props(sp).find(p=>p[0]===k);return x?x[1]:k};
// every player in the box score: {id, name, short, pos, team, side:'a'|'h', cat, v:{key:value}}
function parse(j){const box=(j&&j.boxscore&&j.boxscore.players)||[],c=(j&&j.header&&j.header.competitions&&j.header.competitions[0])||{};
 const sideOf=id=>{const x=(c.competitors||[]).find(t=>String(t.id??(t.team&&t.team.id))===String(id));return x?(x.homeAway==='home'?'h':'a'):''};
 const out=[];
 for(const T of box){const team=T.team||{},side=sideOf(team.id);
  for(const S of T.statistics||[]){const keys=S.keys||[],labels=S.labels||[];
   for(const a of S.athletes||[]){const at=a.athlete||{};if(!at.id)continue;
    let p=out.find(x=>x.id===String(at.id));
    if(!p){p={id:String(at.id),name:at.displayName||at.shortName||'',short:at.shortName||at.displayName||'',pos:(at.position&&at.position.abbreviation)||(a.position&&a.position.abbreviation)||'',jersey:at.jersey||'',head:(at.headshot&&at.headshot.href)||'',team:team.abbreviation||'',teamId:String(team.id||''),teamName:team.shortDisplayName||team.displayName||'',teamLogo:team.logo||'',teamColor:team.color?'#'+String(team.color).replace('#',''):'',side,dnp:!!a.didNotPlay,starter:!!a.starter,ord:out.filter(x=>x.side===side).length,ordc:{},act:{},cats:{},v:{}};out.push(p)}
    const cat=S.name||'main',row={};keys.forEach((k,i)=>{row[k]=(a.stats||[])[i]});p.cats[cat]={keys,labels,stats:a.stats||[]};
    // where ESPN lists the player in this table (starters first, then the bench), and whether ESPN marks them in the game right now
    p.ordc[cat]=(S.athletes||[]).indexOf(a);if(a.active!=null)p.act[cat]=!!a.active;if(a.batOrder)p.batOrder=a.batOrder;
    for(const[k,val]of Object.entries(row)){if(k.includes('-')||k.includes('/')){const[k1,k2]=k.split(/[-/]/),[x1,x2]=String(val??'').split(/[-/]/);p.v[k1]=made(val);if(k2&&(p.v[k2]==null||!isFinite(p.v[k2])))p.v[k2]=num(x2)}else if(p.v[k]==null||!isFinite(p.v[k]))p.v[k]=num(val)}
    if(S.name==='goalies')p.goalie=true;}}}
 // derived stats
 for(const p of out){const v=p.v;v.threes=v.threePointFieldGoalsMade;v.pra=(v.points||0)+(v.rebounds||0)+(v.assists||0);v.pr=(v.points||0)+(v.rebounds||0);v.pa=(v.points||0)+(v.assists||0);
  v.hpoints=(v.goals||0)+(v.assists||0);v.shots=v.shotsTotal;v.completions=v.completions;v.rushRecYards=(v.rushingYards||0)+(v.receivingYards||0);v.anyTD=(v.rushingTouchdowns||0)+(v.receivingTouchdowns||0);{const ps=p.cats.passing,i=ps?ps.keys.indexOf('interceptions'):-1;v.intThrown=i>=0?num(ps.stats[i]):NaN} // a QB's interceptions thrown, from the passing table only (defenders' picks are another table)
  v.tds=v.anyTD; // touchdown count for skill players (Wesley 2026-12-18): rushing + receiving, a QB's passing TDs not included
  
  // baseball: a pitcher's strikeouts and outs from the pitching table (the batting table has strikeouts too)
  v.hrr=(v.hits||0)+(v.runs||0)+(v.RBIs||0);const pc=p.cats.pitching;if(pc){const at=k=>pc.stats[pc.keys.indexOf(k)];v.pK=num(at('strikeouts'));const ip=String(at('fullInnings.partInnings')??'');const m=ip.match(/^(\d+)(?:\.(\d))?$/);v.pOuts=m?(+m[1])*3+(+m[2]||0):NaN}}
 // football: who scored the game's first touchdown (1 for that player, 0 for everyone else; NaN until a touchdown or the final)
 if(fam0(j)==='fb'){const ft=firstTD(j,out),done=final(j);for(const p of out)p.v.firstTD=ft?(ft.id===p.id?1:0):done?0:NaN}
 return out}
const final=j=>{const c=(j&&j.header&&j.header.competitions&&j.header.competitions[0])||{};return!!(c.status&&c.status.type&&c.status.type.completed)};
// a summary is football if its box score has passing/rushing/receiving tables or its scoring plays are touchdowns and field goals
const fam0=j=>((j&&j.boxscore&&j.boxscore.players)||[]).some(T=>(T.statistics||[]).some(S=>/^(passing|rushing|receiving)$/.test(S.name||'')))||((j&&j.scoringPlays)||[]).some(isTD)?'fb':'';
const isTD=p=>!!p&&(/^TD$/i.test((p.scoringType&&p.scoringType.abbreviation)||'')||/touchdown/i.test((p.scoringType&&(p.scoringType.name||p.scoringType.displayName))||'')||/touchdown/i.test((p.type&&p.type.text)||'')||/^TD$/i.test((p.type&&p.type.abbreviation)||''));
// the game's first touchdown and who scored it: {id, name, side, text, period, clock}, {id:null,...} when the scorer can't be matched to the box score, null before any touchdown.
// ESPN's scoring plays come in game order. The scorer is the play's "scorer" participant when ESPN gives one, otherwise the name the play's text starts with
// ("Dalton Kincaid 12 Yd pass from Josh Allen (Tyler Bass Kick)" → Dalton Kincaid; "Jeremiyah Love 3 Yd Run" → Jeremiyah Love). Defensive and return touchdowns count too.
function firstTD(j,P){const list=(j&&j.scoringPlays&&j.scoringPlays.length?j.scoringPlays:((j&&j.plays)||[]).filter(p=>p&&p.scoringPlay));
 const td=list.find(isTD);if(!td)return null;P=P||parse(j);
 const tid=String((td.team&&td.team.id)||''),mates=P.filter(p=>!tid||p.teamId===tid||!p.teamId);
 const part=(td.participants||[]).find(x=>x&&x.athlete&&(!x.type||/scorer/i.test(x.type)))||null,pid=part&&String(part.athlete.id||'');
 let p=pid&&P.find(x=>x.id===pid);
 const who=(String(td.text||'').match(/^(.+?)\s+\d+\s*(?:yd|yard)/i)||[])[1]||'';
 if(!p&&who){const w=nrm(who.replace(/\./g,'. ')),parts=w.split(' ').filter(Boolean),last=parts[parts.length-1]||'',ini=(parts[0]||'')[0]||'';
  p=mates.find(x=>nrm(x.name)===w)||mates.find(x=>{const n=nrm(x.name).split(' ');return n[n.length-1]===last&&n[0][0]===ini})||mates.filter(x=>nrm(x.name).split(' ').pop()===last).length===1&&mates.find(x=>nrm(x.name).split(' ').pop()===last)||null}
 const c=(j&&j.header&&j.header.competitions&&j.header.competitions[0])||{},side=((c.competitors||[]).find(t=>String(t.id??(t.team&&t.team.id))===tid)||{}).homeAway;
 return{id:p?p.id:null,name:p?p.name:who,side:side==='home'?'h':side==='away'?'a':'',text:td.text||'',period:(td.period&&td.period.number)||0,clock:(td.clock&&td.clock.displayValue)||''}}
// news and highlight pictures from the same summary whose caption names the player (an in-game photo for the player card)
function photo(j,p){if(!j||!p)return '';const last=nrm(p.name).split(' ').filter(Boolean).pop();if(!last||last.length<3)return '';
 const out=[];const add=(url,cap)=>{if(url&&cap&&!/^espn\./.test(cap)&&!/stitcher/.test(url))out.push({url,cap:nrm(cap)})};
 for(const a of (j.news&&j.news.articles)||[])for(const im of a.images||[])add(im.url,im.caption||im.alt||im.name);
 for(const im of (j.article&&j.article.images)||[])add(im.url,im.caption||im.alt||im.name);
 for(const v of j.videos||[])add(v.thumbnail,v.headline||v.description);
 const full=nrm(p.name),hit=x=>(' '+x.cap+' ').includes(' '+full+' ')||x.cap.split(' ').some(w=>w===last||(w.length>=5&&last.length>w.length&&last.startsWith(w.slice(0,-1))));  // "wemby" finds Wembanyama
 const m=out.filter(hit);m.sort((a,b)=>(/espncdn\.com\/photo/.test(b.url)?1:0)-(/espncdn\.com\/photo/.test(a.url)?1:0));return m[0]?m[0].url:''}
const nrm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z ]/g,'').replace(/\s+(jr|sr|ii|iii|iv)$/,'').trim();
// a player's number for a stat in a summary; NaN if the player or stat isn't there
function value(j,rule){const P=parse(j);const p=P.find(x=>rule.pid&&x.id===String(rule.pid))||P.find(x=>nrm(x.name)===nrm(rule.pname));if(!p)return{v:NaN,found:false};
 const v=p.v[rule.stat];return{v:isFinite(v)?v:(p.dnp?0:NaN),found:true,dnp:p.dnp}}
// win / loss / push for a player-stat bet, or null when it can't be decided from this summary
function outcome(rule,j){if(!rule||rule.m!=='prop')return null;const r=value(j,rule);if(!r.found||!isFinite(r.v))return null;
 if(r.dnp)return 'void';
 if(rule.stat==='anyTD'||rule.stat==='firstTD')return(r.v>=1)===(rule.p!=='u')?'win':'loss';
 const d=(r.v-rule.L)*(rule.p==='u'?-1:1);return Math.abs(d)<1e-9?'push':d>0?'win':'loss'}
const yesNo=k=>k==='anyTD'||k==='firstTD';
// a ranked ESPN team roster (ATH.rank) as pregame player-bet choices: drops the practice squad and players out for the season,
// and in football keeps only the skill positions player bets are on. Same ids as the box score, so the bets settle the same way.
const SKILL=/^(QB|RB|HB|FB|WR|TE|ATH)$/;
function rosterPlayers(sp,ranked,side){return(ranked||[]).filter(p=>p&&p.id&&p.name&&!(p.tier>=98)&&(fam(sp)!=='fb'||SKILL.test(String(p.pos||'').toUpperCase())))
 .map(p=>({id:String(p.id),name:p.name,short:p.name,pos:p.pos||'',jersey:p.jersey||'',head:p.head||'',ht:p.ht||'',wt:p.wt||'',age:p.age||'',side,dnp:false,roster:true,starter:p.tier===0,depthTxt:p.depthTxt||'',inj:p.inj||'',out:/^out$/i.test(p.inj||'')}))}
const label=(sp,rule)=>rule.stat==='intThrown'?`${rule.pname} ${rule.p==='u'?'under':'over'} ${rule.L} interceptions thrown`:rule.stat==='tds'&&isFinite(+rule.L)?`${rule.pname} ${rule.p==='u'?`under ${rule.L} touchdowns`:`${Math.floor(+rule.L)+1}+ touchdowns`} (rush + rec)`:rule.stat==='anyTD'?`${rule.pname} ${rule.p==='u'?'no touchdown':'scores a touchdown'}`:rule.stat==='firstTD'?`${rule.pname} ${rule.p==='u'?'does not score the first touchdown':'scores the first touchdown'}`:`${rule.pname} ${rule.p==='u'?'under':'over'} ${rule.L} ${propLabel(sp,rule.stat).toLowerCase()}`;
// columns for the lab's player table
const COLS={bb:[['MIN','minutes'],['PTS','points'],['REB','rebounds'],['AST','assists'],['3PM','threes'],['STL','steals'],['BLK','blocks'],['PF','fouls']],
 hk:[['G','goals'],['A','assists'],['PTS','hpoints'],['SOG','shots'],['HIT','hits'],['TOI','timeOnIce'],['+/-','plusMinus']],
 hkG:[['SA','shotsAgainst'],['SV','saves'],['GA','goalsAgainst'],['SV%','savePct']],
 fbP:[['C/ATT','completions'],['YDS','passingYards'],['TD','passingTouchdowns'],['INT','interceptions']],
 fbR:[['CAR','rushingAttempts'],['YDS','rushingYards'],['TD','rushingTouchdowns']],
 fbC:[['REC','receptions'],['YDS','receivingYards'],['TD','receivingTouchdowns'],['TGT','receivingTargets']]};
return{parse,value,outcome,props,propLabel,label,COLS,fam,nrm,photo,firstTD,yesNo,rosterPlayers}})();
if(typeof module!=='undefined')module.exports={PS};
