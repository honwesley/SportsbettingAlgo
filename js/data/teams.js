// Sports Algo: official team colors, filled in automatically when a team name is typed.
// Each entry: [names / nicknames / abbreviations], primary hex, secondary hex.
// Sources: MSUthemes Big Ten palette, the FBS brand-guide color sheet, and school brand pages
// (Tennessee, Texas, Texas A&M, TCU, Vanderbilt). Add or edit teams freely.
const TEAMS=[
 // Big Ten
 [['illinois','fighting illini','illini','illinois fighting illini'],'#FF552E','#13294B'],
 [['indiana','hoosiers','iu','indiana hoosiers'],'#990000','#EDEBEB'],
 [['iowa','hawkeyes','iowa hawkeyes'],'#FFCD00','#000000'],
 [['maryland','terrapins','terps','umd','maryland terrapins'],'#E03A3E','#FFD520'],
 [['michigan','wolverines','um','michigan wolverines'],'#00274C','#FFCB05'],
 [['michigan state','msu','spartans','michigan state spartans','michigan st'],'#18453B','#FFFFFF'],
 [['minnesota','golden gophers','gophers','minnesota golden gophers'],'#7A0019','#FFCC33'],
 [['nebraska','cornhuskers','huskers','nebraska cornhuskers'],'#D00000','#F5F1E7'],
 [['northwestern','nu','northwestern wildcats'],'#4E2A84','#E4E0EE'],
 [['ohio state','buckeyes','ohio state buckeyes','tosu'],'#BB0000','#666666'],
 [['oregon','ducks','oregon ducks'],'#007030','#FEE11A'],
 [['penn state','psu','nittany lions','penn state nittany lions'],'#001E44','#FFFFFF'],
 [['purdue','boilermakers','purdue boilermakers'],'#CFB991','#000000'],
 [['rutgers','scarlet knights','rutgers scarlet knights'],'#CC0033','#525C5C'],
 [['ucla','bruins','ucla bruins'],'#2774AE','#FFD100'],
 [['usc','trojans','usc trojans','southern california'],'#990000','#FFCC00'],
 [['washington','uw','washington huskies'],'#4B2E83','#E8E3D3'],
 [['wisconsin','badgers','wisconsin badgers'],'#C5050C','#FFFFFF'],
 // SEC
 [['alabama','bama','crimson tide','alabama crimson tide'],'#9E1B32','#828A8F'],
 [['arkansas','razorbacks','hogs','arkansas razorbacks'],'#9D2235','#FFFFFF'],
 [['auburn','auburn tigers'],'#0C2340','#E87722'],
 [['florida','gators','uf','florida gators'],'#0021A5','#FA4616'],
 [['georgia','bulldogs','uga','dawgs','georgia bulldogs'],'#BA0C2F','#000000'],
 [['kentucky','uk','kentucky wildcats'],'#0033A0','#FFFFFF'],
 [['lsu','lsu tigers'],'#461D7C','#FDD023'],
 [['ole miss','mississippi','ole miss rebels'],'#C8102E','#00205B'],
 [['mississippi state','miss state','miss st','mississippi state bulldogs'],'#660000','#CCCCCC'],
 [['missouri','mizzou','missouri tigers'],'#F1B82D','#000000'],
 [['oklahoma','sooners','ou','oklahoma sooners'],'#841617','#FDF9D8'],
 [['south carolina','gamecocks','south carolina gamecocks'],'#73000A','#000000'],
 [['tennessee','vols','volunteers','tennessee volunteers'],'#FF8200','#4B4B4B'],
 [['texas','longhorns','texas longhorns'],'#BF5700','#333F48'],
 [['texas a&m','texas a and m','tamu','a&m','aggies','texas a&m aggies'],'#500000','#FFFFFF'],
 [['vanderbilt','vandy','commodores','vanderbilt commodores'],'#000000','#B49248'],
 // ACC
 [['boston college','bc','boston college eagles'],'#910039','#B38F59'],
 [['california','cal','golden bears','california golden bears'],'#041E42','#FFC72C'],
 [['clemson','clemson tigers'],'#F56600','#522D80'],
 [['duke','blue devils','duke blue devils'],'#001A57','#0736A4'],
 [['florida state','fsu','seminoles','noles','florida state seminoles','florida st'],'#782F40','#CEB888'],
 [['georgia tech','gt','yellow jackets','georgia tech yellow jackets'],'#B39142','#00263A'],
 [['louisville','cardinals','louisville cardinals'],'#E31B23','#FDB913'],
 [['miami','hurricanes','canes','the u','miami hurricanes','miami (fl)'],'#005030','#F47321'],
 [['nc state','ncsu','wolfpack','north carolina state','nc state wolfpack'],'#CC0000','#000000'],
 [['north carolina','unc','tar heels','north carolina tar heels'],'#7BAFD4','#13294B'],
 [['notre dame','nd','fighting irish','irish','notre dame fighting irish'],'#0C2340','#C99700'],
 [['pittsburgh','pitt','panthers','pitt panthers','pittsburgh panthers'],'#003594','#FFB81C'],
 [['smu','mustangs','smu mustangs'],'#CC0035','#354CA1'],
 [['stanford','cardinal','stanford cardinal'],'#8C1515','#4D4F53'],
 [['syracuse','cuse','syracuse orange'],'#F76900','#000E54'],
 [['virginia','uva','cavaliers','hoos','wahoos','virginia cavaliers'],'#232D4B','#E57200'],
 [['virginia tech','vt','hokies','virginia tech hokies'],'#861F41','#E5751F'],
 [['wake forest','wake','demon deacons','wake forest demon deacons'],'#9E7E38','#000000'],
 // Big 12
 [['arizona','arizona wildcats'],'#CC0033','#003366'],
 [['arizona state','asu','sun devils','arizona state sun devils','arizona st'],'#8C1D40','#FFC627'],
 [['baylor','bears','baylor bears'],'#003015','#FFB81C'],
 [['byu','byu cougars','brigham young'],'#002255','#A7A9AC'],
 [['cincinnati','bearcats','cincinnati bearcats'],'#E00122','#000000'],
 [['colorado','buffaloes','buffs','colorado buffaloes'],'#CFB87C','#565A5C'],
 [['houston','houston cougars','uh'],'#C8102E','#FFFFFF'],
 [['iowa state','cyclones','iowa state cyclones','iowa st'],'#C8102E','#F1BE48'],
 [['kansas','jayhawks','ku','kansas jayhawks'],'#0051BA','#E8000D'],
 [['kansas state','k-state','kstate','kansas state wildcats','kansas st'],'#512888','#D1D1D1'],
 [['oklahoma state','okstate','cowboys','oklahoma state cowboys','oklahoma st'],'#D95900','#000000'],
 [['tcu','horned frogs','tcu horned frogs'],'#4D1979','#A3A9AC'],
 [['texas tech','red raiders','ttu','texas tech red raiders'],'#CC0000','#000000'],
 [['ucf','knights','ucf knights','central florida'],'#FFCA06','#000000'],
 [['utah','utes','utah utes'],'#CC0000','#808080'],
 [['west virginia','wvu','mountaineers','west virginia mountaineers'],'#002855','#EAAA00'],
 // Often ranked elsewhere
 [['boise state','boise','broncos','boise state broncos','boise st'],'#0039A6','#F9461C'],
 [['memphis','memphis tigers'],'#003087','#898D8D'],
 [['james madison','jmu','dukes','james madison dukes'],'#450084','#CBB677'],
 [['tulane','green wave','tulane green wave'],'#006747','#418FDE'],
 [['south florida','usf','bulls','south florida bulls'],'#006747','#CFC493'],
 [['army','black knights','army black knights'],'#000000','#D4BF91'],
 [['navy','midshipmen','navy midshipmen'],'#00205B','#C5B783'],
 [['unlv','unlv rebels'],'#B10202','#666666'],
 [['washington state','wsu','wazzu','washington state cougars','washington st'],'#981E32','#5E6A71'],
 [['oregon state','beavers','oregon state beavers','oregon st'],'#D85A1A','#000000'],
 [['san diego state','sdsu','aztecs','san diego state aztecs'],'#C23138','#231F20'],
 [['uconn','connecticut','connecticut huskies','uconn huskies'],'#000E2F','#A2AAAD'],
 [['creighton','bluejays','creighton bluejays'],'#005CA9','#00235D'],
];
// NHL (matched only when the sport is NHL, so names like Ducks, Kings or Hurricanes don't clash with college teams)
const NHL_TEAMS=[
 [['anaheim ducks','ducks','anaheim','ana'],'#F47A38','#B9975B'],
 [['boston bruins','bruins','boston','bos'],'#FFB81C','#000000'],
 [['buffalo sabres','sabres','buffalo','buf'],'#003087','#FFB81C'],
 [['calgary flames','flames','calgary','cgy'],'#C8102E','#F1BE48'],
 [['carolina hurricanes','hurricanes','canes','carolina','car'],'#CE1126','#000000'],
 [['chicago blackhawks','blackhawks','hawks','chicago','chi'],'#CF0A2C','#000000'],
 [['colorado avalanche','avalanche','avs','colorado','col'],'#6F263D','#236192'],
 [['columbus blue jackets','blue jackets','jackets','columbus','cbj'],'#002654','#CE1126'],
 [['dallas stars','stars','dallas','dal'],'#006847','#8F8F8C'],
 [['detroit red wings','red wings','wings','detroit','det'],'#CE1126','#FFFFFF'],
 [['edmonton oilers','oilers','edmonton','edm'],'#FF4C00','#041E42'],
 [['florida panthers','panthers','florida','fla'],'#C8102E','#041E42'],
 [['los angeles kings','la kings','kings','los angeles','la','lak'],'#A2AAAD','#111111'],
 [['minnesota wild','wild','minnesota','min'],'#154734','#A6192E'],
 [['montreal canadiens','canadiens','habs','montreal','mtl'],'#AF1E2D','#192168'],
 [['nashville predators','predators','preds','nashville','nsh'],'#FFB81C','#041E42'],
 [['new jersey devils','devils','new jersey','nj','njd'],'#CE1126','#000000'],
 [['new york islanders','islanders','isles','nyi'],'#00539B','#F47D30'],
 [['new york rangers','rangers','nyr'],'#0038A8','#CE1126'],
 [['ottawa senators','senators','sens','ottawa','ott'],'#DA1A32','#B79257'],
 [['philadelphia flyers','flyers','philadelphia','philly','phi'],'#F74902','#000000'],
 [['pittsburgh penguins','penguins','pens','pittsburgh','pit'],'#FCB514','#000000'],
 [['san jose sharks','sharks','san jose','sj','sjs'],'#006D75','#EA7200'],
 [['seattle kraken','kraken','seattle','sea'],'#99D9D9','#001628'],
 [['st louis blues','blues','st louis','stl'],'#002F87','#FCB514'],
 [['tampa bay lightning','lightning','bolts','tampa bay','tampa','tb','tbl'],'#002868','#FFFFFF'],
 [['toronto maple leafs','maple leafs','leafs','toronto','tor'],'#00205B','#FFFFFF'],
 [['utah mammoth','mammoth','utah hockey club','utah hc','utah','uta'],'#69B3E7','#010101'],
 [['vancouver canucks','canucks','vancouver','van'],'#00205B','#00843D'],
 [['vegas golden knights','golden knights','knights','vegas','vgk'],'#B4975A','#333F42'],
 [['washington capitals','capitals','caps','washington','wsh'],'#C8102E','#041E42'],
 [['winnipeg jets','jets','winnipeg','wpg'],'#004C97','#041E42'],
];
const NHL_INDEX=new Map();
for(const[names,p,s]of NHL_TEAMS)for(const n of names)if(!NHL_INDEX.has(n))NHL_INDEX.set(n,{p,s,name:names[0]});
const TEAM_INDEX=new Map();
for(const[names,p,s]of TEAMS)for(const n of names)if(!TEAM_INDEX.has(n))TEAM_INDEX.set(n,{p,s,name:names[0]});
const normTeam=x=>String(x||'').toLowerCase().replace(/\./g,'').replace(/\s+/g,' ').trim().replace(/^the /,'').replace(/ st$/,' state');
// Every other team: ESPN's colors (teamdata.js), indexed per league by full name, school/city,
// nickname and abbreviation. A short name is only used when it points to one team in that league.
const TD=typeof TEAMDATA!=='undefined'?TEAMDATA:(typeof require!=='undefined'?require('./teamdata.js').TEAMDATA:{});
const keyOf=x=>normTeam(String(x||'').replace(/[\u2018\u2019\u02bb']/g,'').replace(/&/g,' and ').replace(/[()]/g,' '));
function buildIndex(str){const rows=String(str||'').split(';').filter(Boolean).map(r=>{const[loc,name,abbr,c,alt]=r.split('|');return{loc,name,abbr,p:'#'+c.toLowerCase(),s:alt?'#'+alt.toLowerCase():'#'+c.toLowerCase(),full:(loc+' '+name).trim()}}).filter(t=>/^#[0-9a-f]{6}$/.test(t.p)&&!(t.p==='#000000'&&t.s==='#000000'));
 const cnt=new Map(),bump=k=>k&&cnt.set(k,(cnt.get(k)||0)+1);
 for(const t of rows){bump(keyOf(t.loc));bump(keyOf(t.name));bump(keyOf(t.abbr))}
 const m=new Map();
 for(const t of rows){const v={p:t.p,s:t.s,name:t.full};m.set(keyOf(t.full),v);for(const k of[keyOf(t.loc),keyOf(t.name),keyOf(t.abbr)])if(k&&cnt.get(k)===1&&!m.has(k))m.set(k,v)}
 return m}
const ESPN_IDX={nba:buildIndex(TD.nba),nfl:buildIndex(TD.nfl),nhl:buildIndex(TD.nhl),mlb:buildIndex(TD.mlb),college:buildIndex([TD.cbb,TD.cfb].filter(Boolean).join(';'))};
function findTeam(name,sport){const n=normTeam(name),k=keyOf(name);if(!n)return null;
 if(sport==='nhl'){const c=String(name||'').toLowerCase().replace(/\./g,'').replace(/\s+/g,' ').trim();return NHL_INDEX.get(c)||NHL_INDEX.get(n)||ESPN_IDX.nhl.get(k)||null}
 if(sport==='nba'||sport==='nfl'||sport==='mlb')return ESPN_IDX[sport].get(k)||null;
 return TEAM_INDEX.get(n)||TEAM_INDEX.get(n.replace(/ state$/,' st'))||ESPN_IDX.college.get(k)||ESPN_IDX.college.get(k.replace(/ state$/,' st'))||null}
const hexRGB=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
function lum(h){return hexRGB(h).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)}
const neutral=h=>{const c=hexRGB(h);return Math.max(...c)-Math.min(...c)<40};
const cdist=(a,b)=>{const x=hexRGB(a),y=hexRGB(b);return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2])};
// Primary color, unless it is too dark to read on the charts (then the colorful secondary),
// and the other color if it would clash with the opponent's.
function teamColor(name,other,sport){const t=findTeam(name,sport);if(!t)return null;
 let c=t.p,alt=t.s;
 // near-black reads as nothing on the dark charts: use a colorful (or silver/grey) secondary instead, or a mid grey
 if(lum(c)<.03){if(!neutral(alt)&&lum(alt)>=.03)[c,alt]=[alt,c];else if(neutral(c)){if(lum(alt)>=.03&&lum(alt)<.85)[c,alt]=[alt,c];else c='#8a8f98'}}
 if(other&&/^#[0-9a-f]{6}$/i.test(other)&&cdist(c,other)<90&&!neutral(alt)&&lum(alt)>=.03)c=alt;
 return c.toLowerCase()}
if(typeof module!=='undefined')module.exports={NHL_TEAMS,TEAMS,findTeam,teamColor,ESPN_IDX};
