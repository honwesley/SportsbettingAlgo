// Sports Algo model data: MLB play-by-play and game logs from Retrosheet (free).
// Required notice: "The information used here was obtained free of charge from and is copyrighted by Retrosheet.
// Interested parties may contact Retrosheet at 20 Sunset Rd., Newark, DE 19711."
// Retrosheet publishes a season a few weeks after it ends (2026 was out by December 2026); a season not out yet is
// recorded as missing and fetched on a later run.
//   node model/ingest/retrosheet.js               2011 to this year
const{args,run}=require('./cli.js');
const LIC='Retrosheet: obtained free of charge from and copyrighted by Retrosheet (notice required)';
const FAM={events:y=>`https://www.retrosheet.org/events/${y}eve.zip`,postseason:y=>`https://www.retrosheet.org/events/${y}post.zip`,gamelogs:y=>`https://www.retrosheet.org/gamelogs/gl${y}.zip`};
function jobs({from=2011,to=new Date().getFullYear(),only=null}={}){const out=[];
 for(let y=from;y<=to;y++)for(const[f,u]of Object.entries(FAM))if(!only||only.includes(f))
  out.push({source:'retrosheet',sport:'mlb',family:f,season:y,url:u(y),dest:`raw/retrosheet/mlb/${y}/${f}.zip`,license:LIC,minBytes:100,check:b=>b.slice(0,2).toString()==='PK'?null:'not a zip file'});
 return out}
if(require.main===module){const a=args();run('Retrosheet',jobs({from:a.from??2011,to:a.to??new Date().getFullYear(),only:a.only}),a).then(c=>process.exit(c))}
module.exports={jobs};
