// NBA game table from ESPN game summaries (data/raw/espn/nba/<season>/summary/*.json.gz, downloaded by
// model/ingest/espn-odds.js --sport nba). One row per game, 2016-17 on, with the pregame line ESPN shows in
// "pickcenter" (consensus, numberFire, TeamRankings, later a sportsbook): the table uses the median across them.
// Also writes two side tables the feature builder needs (RESULT data, only ever used from earlier games):
//   data/clean/nba/team_games.csv    one row per team per game: points and the box score (possessions, 3s, FTs)
//   data/clean/nba/player_games.csv  one row per player per game: minutes, starter, did-not-play
//   node model/build/nba.js
'use strict';
const fs=require('fs'),path=require('path'),C=require('./common.js');

// standard-time UTC offsets by home arena, for time-zone travel; DEN and UTAH are the altitude arenas
const TZ={ATL:-5,BOS:-5,BKN:-5,CHA:-5,CLE:-5,DET:-5,IND:-5,MIA:-5,NY:-5,ORL:-5,PHI:-5,TOR:-5,WSH:-5,
 CHI:-6,DAL:-6,HOU:-6,MEM:-6,MIL:-6,MIN:-6,NO:-6,OKC:-6,SA:-6,DEN:-7,PHX:-7,UTAH:-7,UTA:-7,GS:-8,LAC:-8,LAL:-8,POR:-8,SAC:-8};
const ALT=new Set(['DEN','UTAH','UTA']);
const n=v=>{const x=Number(v);return v===''||v==null||!isFinite(x)?null:x};
const mid=C.median;

// the home team's spread from a pickcenter entry: "details" names the favorite ("ATL -5.5"), so use it for the sign
function homeSpread(p,homeAbbr,awayAbbr){const d=String(p.details||'').trim();
 if(/^(EVEN|PK|PICK)/i.test(d))return 0;
 const m=d.match(/^([A-Z]{2,4})\s+(-?\d+(\.\d+)?)$/);if(!m)return n(p.spread);
 const v=Math.abs(Number(m[2]));if(m[1]===homeAbbr)return -v;if(m[1]===awayAbbr)return v;return n(p.spread)}

function stat(team,key){const s=(team.statistics||[]).find(x=>x.name===key);return s?s.displayValue:null}
const pair=v=>{const m=String(v||'').match(/^(\d+)-(\d+)$/);return m?[+m[1],+m[2]]:[null,null]};

function parse(j,folderSeason,coreOf=()=>null){const comp=j.header&&j.header.competitions&&j.header.competitions[0];if(!comp)return null;
 const type=j.header.season&&j.header.season.type,season=j.header.season&&j.header.season.year?j.header.season.year-1:folderSeason; // ESPN's season year is the year it ends
if(type!==2&&type!==3&&type!==5)return null; // regular, playoffs, play-in
 const H=comp.competitors.find(c=>c.homeAway==='home'),A=comp.competitors.find(c=>c.homeAway==='away');if(!H||!A)return null;
 const ha=H.team.abbreviation,aa=A.team.abbreviation;if(!(ha in TZ)||!(aa in TZ))return null; // All-Star and exhibition teams
 const done=comp.status?comp.status.type&&comp.status.type.completed:true;
 const id=String(comp.id||j.header.id),core=coreOf(season,id)||[]; // ESPN core odds records: the only lines for 2023-24 and 2024-25, and the opening lines
 const pc=(j.pickcenter||[]);let sp=pc.map(p=>homeSpread(p,ha,aa)).filter(C.ok),tot=pc.map(p=>n(p.overUnder)).filter(x=>C.ok(x)&&x>100),src=sp.length?'espn pickcenter median ('+pc.map(p=>p.provider&&p.provider.name).filter(Boolean).join('/')+')':null;
 if(!sp.length&&core.length){sp=core.map(c=>c.spread).filter(C.ok);tot=core.map(c=>c.total).filter(x=>C.ok(x)&&x>100);src=sp.length?'espn core odds ('+core.map(c=>c.book).join('/')+')':null}
 const op=core.find(c=>C.ok(c.openSpread)||C.ok(c.openTotal));
 const am=v=>{const x=n(v);return C.ok(x)&&Math.abs(x)>=100?x:null}; // 0 or blank = no moneyline
 const mlp=pc.find(p=>p.homeTeamOdds&&am(p.homeTeamOdds.moneyLine)!=null&&p.awayTeamOdds&&am(p.awayTeamOdds.moneyLine)!=null);
 const game=C.finish({game_id:'nba:'+id,sport:'nba',season,week:null,season_type:type===2?'regular':'postseason',kickoff_utc:String(comp.date).slice(0,16)+(String(comp.date).length>16?'Z':''),
  home_team:ha,away_team:aa,home_id:H.team.id,away_id:A.team.id,neutral:!!comp.neutralSite,home_group:null,away_group:null,home_level:'nba',away_level:'nba',
  spread_home:sp.length?mid(sp):null,total_line:tot.length?mid(tot):null,ml_home:mlp?n(mlp.homeTeamOdds.moneyLine):null,ml_away:mlp?n(mlp.awayTeamOdds.moneyLine):null,
  line_source:src,line_books:sp.length||null,line_spread_range:sp.length?Math.max(...sp)-Math.min(...sp):null,
  completed:!!done,home_score:n(H.score),away_score:n(A.score)});
 game.kickoff_utc=game.kickoff_utc.replace(/Z?$/,'Z').replace('ZZ','Z');
 const open=op?{game_id:game.game_id,season,kickoff_utc:game.kickoff_utc,book:op.book,spread_open:op.openSpread,total_open:op.openTotal,spread_close:op.spread,total_close:op.total}:null;
 // team box scores
 const teams=[],box=(j.boxscore&&j.boxscore.teams)||[];
 for(const [me,op] of[[H,A],[A,H]]){const t=box.find(b=>String(b.team.id)===String(me.team.id))||{};
  const [fgm,fga]=pair(stat(t,'fieldGoalsMade-fieldGoalsAttempted')),[tpm,tpa]=pair(stat(t,'threePointFieldGoalsMade-threePointFieldGoalsAttempted')),[ftm,fta]=pair(stat(t,'freeThrowsMade-freeThrowsAttempted'));
  const tov=n(stat(t,'totalTurnovers'))??n(stat(t,'turnovers'));
  teams.push({game_id:game.game_id,season,season_type:game.season_type,kickoff_utc:game.kickoff_utc,team:me.team.abbreviation,team_id:me.team.id,opp:op.team.abbreviation,
   home:me===H?1:0,neutral:game.neutral?1:0,venue_tz:game.neutral&&season===2019&&game.kickoff_utc>'2020-07'?-5:TZ[ha],pts:n(me.score),opp_pts:n(op.score),
   fgm,fga,tpm,tpa,ftm,fta,oreb:n(stat(t,'offensiveRebounds')),dreb:n(stat(t,'defensiveRebounds')),tov,
   spread:C.ok(game.spread_home)?(me===H?game.spread_home:-game.spread_home):null,total_line:game.total_line})}
 // join opponent stats for possessions
 for(const [a,b] of[[teams[0],teams[1]],[teams[1],teams[0]]]){a.opp_fga=b.fga;a.opp_tpm=b.tpm;a.opp_tpa=b.tpa;a.opp_fta=b.fta;a.opp_oreb=b.oreb;a.opp_dreb=b.dreb;a.opp_tov=b.tov}
 // player minutes
 const players=[];
 for(const pt of(j.boxscore&&j.boxscore.players)||[]){const st=pt.statistics&&pt.statistics[0];if(!st)continue;const names=st.names||st.labels||[],mi=names.indexOf('MIN');
  for(const a of st.athletes||[]){const m=a.didNotPlay?0:n((a.stats||[])[mi]);
   players.push({game_id:game.game_id,kickoff_utc:game.kickoff_utc,team_id:pt.team.id,player_id:a.athlete&&a.athlete.id,name:a.athlete&&a.athlete.displayName,min:m??0,starter:a.starter?1:0,dnp:a.didNotPlay||!(m>0)?1:0})}}
 return{game,teams,players,open}}

const TCOLS=['game_id','season','season_type','kickoff_utc','team','team_id','opp','home','neutral','venue_tz','pts','opp_pts','fgm','fga','tpm','tpa','ftm','fta','oreb','dreb','tov','opp_fga','opp_tpm','opp_tpa','opp_fta','opp_oreb','opp_dreb','opp_tov','spread','total_line'];
const OCOLS=['game_id','season','kickoff_utc','book','spread_open','total_open','spread_close','total_close'];
const PCOLS=['game_id','kickoff_utc','team_id','player_id','name','min','starter','dnp'];
const csv=(cols,rows)=>cols.join(',')+'\n'+rows.map(r=>cols.map(k=>{const v=r[k];return v==null?'':(/[",\n]/.test(String(v))?'"'+String(v).replace(/"/g,'""')+'"':String(v))}).join(',')).join('\n')+'\n';

function build({dir=C.DATA,log=()=>{}}={}){const root=path.join(dir,'raw/espn/nba'),games=[],teams=[],players=[],opens=[],seen=new Set();let bad=0;
 const L=require('../ingest/espn-core-odds.js'),coreOf=(s,id)=>{const f=path.join(dir,'raw/espn-core/nba',String(s),id+'.json.gz');if(!fs.existsSync(f))return null;try{return L.lines(L.readGz(f))}catch(e){return null}};
 for(const y of fs.existsSync(root)?fs.readdirSync(root).filter(s=>/^\d{4}$/.test(s)).sort():[]){const sd=path.join(root,y,'summary');if(!fs.existsSync(sd))continue;let k=0;
  for(const f of fs.readdirSync(sd).filter(f=>f.endsWith('.json.gz'))){let r=null;try{r=parse(C.readJson(path.join(sd,f)),+y,coreOf)}catch(e){bad++}
   if(!r||seen.has(r.game.game_id))continue;seen.add(r.game.game_id);games.push(r.game);if(r.open)opens.push(r.open);teams.push(...r.teams);players.push(...r.players);k++}
  log(`  ${y}: ${k} games`)}
 const byT=(a,b)=>a.kickoff_utc.localeCompare(b.kickoff_utc)||a.game_id.localeCompare(b.game_id);
 games.sort(byT);teams.sort(byT);players.sort(byT);opens.sort(byT);return{games,teams,players,opens,bad}}

if(require.main===module){const t0=Date.now(),{games,teams,players,opens,bad}=build({log:console.log}),v=C.validate(games);
 if(v.length){console.log(v.length+' bad rows, first:',JSON.stringify(v.slice(0,5)));process.exit(1)}
 const f=C.write('nba',games,C.report('NBA game table',games,['Source: ESPN game summaries (`model/ingest/espn-odds.js --sport nba`). Line = median of the pickcenter providers (consensus, numberFire, TeamRankings; a sportsbook in later seasons), taken near tip-off, so treat it as about the close. Where a summary has none (2023-24, 2024-25), the line comes from ESPN\'s core odds records (`model/ingest/espn-core-odds.js --sport nba`), which also give opening lines (`open_lines.csv`).','Spread is the home line, negative = home favored; the sign comes from the favorite named in the line text.','Preseason, All-Star and exhibition games are left out. Play-in games count as postseason. Season = the year it starts (2019 = 2019-20, with the Orlando bubble games at a neutral site).']));
 const out=path.dirname(f);fs.writeFileSync(path.join(out,'team_games.csv'),csv(TCOLS,teams));fs.writeFileSync(path.join(out,'player_games.csv'),csv(PCOLS,players));fs.writeFileSync(path.join(out,'open_lines.csv'),csv(OCOLS,opens));
 console.log(`NBA: ${games.length} games, ${teams.length} team rows, ${players.length} player rows, ${opens.length} opening lines${bad?`, ${bad} unreadable files skipped`:''} -> ${out} (${((Date.now()-t0)/1000).toFixed(0)}s)`)}
module.exports={build,parse,homeSpread,TZ,ALT,TCOLS,PCOLS,OCOLS};
