// Live Picks: the lab's model run without the lab (js/core/scan.js), and Game of the Day / special games (loader.js).
// Run: node test/scan.test.js
const assert=require('assert');
Object.assign(global,require('../js/core/model.js'));
global.GL=require('../js/core/loader.js').GL;
const {SCAN}=require('../js/core/scan.js');
// settings: defaults, units, and the 80% -> 75% max price move
let s=SCAN.settings(null);
assert.deepStrictEqual([s.thresh,s.fee,s.maxP,s.bank,s.kelly,s.mom],[.03,.02,.7,1000,.25,.4]);
assert.strictEqual(SCAN.settings({g:{maxp:'80'}}).maxP,.7);assert.strictEqual(SCAN.settings({g:{maxp:'75'},mx75:true}).maxP,.7);
assert.strictEqual(SCAN.settings({g:{maxp:'80'},mx70:true}).maxP,.8);assert.strictEqual(SCAN.settings({g:{maxp:'72'}}).maxP,.72);
assert.strictEqual(SCAN.settings({g:{maxp:'70',thresh:'4',fee:'0'}}).thresh,.04);
assert.strictEqual(SCAN.settings({g:{fee:'0'}}).fee,0);
// inputs: halftime (basketball), football possession, a hockey power play, live prices from American odds
let I=SCAN.inputs('cbb',{half:true,period:1,clock:'',hs:35,as:18},{spH:'-6.5',tot:'147.5',mlH:'-300',mlA:'+250'},{mlH:'-500',mlA:'+380',spH:'-12.5',spHo:'-110',spAo:'-110',tot:'131.5',ov:'-110',un:'-110'},s);
assert.deepStrictEqual([I.period,I.clock,I.poss,I.hs,I.as,I.preSp,I.spLine],[1,0,0,35,18,-6.5,-12.5]);
assert.ok(Math.abs(I.mlH-500/600)<1e-9&&Math.abs(I.spH-110/210)<1e-9);
I=SCAN.inputs('nfl',{period:4,clock:'2:10',hs:20,as:17,poss:-1,ytg:35,dd:'3, 4'},{},{},s);
assert.deepStrictEqual([I.period,I.poss,I.ytg,I.down,I.dist],[4,-1,35,3,4]);
assert.ok(Math.abs(I.clock-(2+10/60))<1e-9);
I=SCAN.inputs('nhl',{period:2,clock:'7:50',hs:1,as:1,poss:1,pp:{team:1,left:1.25}},{},{},s);
assert.deepStrictEqual([I.poss,I.pp],[1,1.25]);
I=SCAN.inputs('nhl',{period:4,clock:'3:00',hs:2,as:2},{},{},s);assert.strictEqual(I.period,4);
// run: suggested lines are the ones recommend() passes, with a Kelly stake; every listed line is kept
const R=SCAN.run('nba',{period:3,clock:'5:40',hs:66,as:70},{spH:'+4.5',tot:'214.5',mlH:'+165',mlA:'-197'},
 {mlH:'+120',mlA:'-140',spH:'+2.5',spHo:'-110',spAo:'-110',tot:'205.5',ov:'-110',un:'-110'},s,{h:'Hornets',a:'Knicks'});
assert.strictEqual(R.priced,6);
for(const x of R.picks){assert.ok(x.edge>=s.thresh&&x.ev>0&&!x.over&&x.pick);assert.ok(Math.abs(x.stake-Math.round(1000*x.kelly*.25*100)/100)<1e-9)}
for(let i=1;i<R.picks.length;i++)assert.ok(R.picks[i-1].power>=R.picks[i].power);
// pricing over the cap is never suggested
const C=SCAN.run('nba',{period:4,clock:'1:00',hs:90,as:70},{spH:'-3',tot:'214.5',mlH:'-150',mlA:'+130'},{mlH:'-2000',mlA:'+1100',spH:'-18.5',spHo:'-110',spAo:'-110',tot:'175.5',ov:'-110',un:'-110'},s,{h:'H',a:'A'});
assert.ok(C.picks.every(x=>x.listed<=.7+1e-9));
// special games
assert.strictEqual(GL.special({note:'CFP Quarterfinal - Rose Bowl Game Presented by Prudential'},'cfb').k,'cfp');
assert.strictEqual(GL.special({note:'CFP Quarterfinal - Rose Bowl Game Presented by Prudential'},'cfb').short,'CFP Quarterfinal · Rose Bowl Game');
assert.strictEqual(GL.special({note:'Famous Idaho Potato Bowl'},'cfb').k,'bowl');
assert.strictEqual(GL.special({note:'Emirates NBA Cup - West Group B'},'nba').short,'NBA Cup · West Group B');
assert.strictEqual(GL.special({note:'',ssn:3},'nhl').k,'post');
assert.strictEqual(GL.special({note:'',ssn:2},'nba'),null);
// Game of the Day: needs a Comp team; two Comp teams always count, past the limit
const T=(rank,rec='8-4')=>({rank,rec,loc:'x'+Math.random()});
const G=(id,a,h,ml)=>({id,t:'2026-12-10T20:00Z',a,h,o:ml?{mlH:ml[0],mlA:ml[1]}:null});
const comp=t=>!!t.rank;
let gs=[G(1,T(3),T(9)),G(2,T(20),T(22)),G(3,T(1),T(null)),G(4,T(null),T(null)),G(5,T(15),T(24))];
let out=GL.gotd(gs,'cbb',{comp});assert.deepStrictEqual(out.map(x=>x.g.id),[1,5,2]);assert.ok(out.every(x=>x.both));
out=GL.gotd([G(3,T(1),T(null),['-120','+100']),G(6,T(null),T(18)),G(4,T(null),T(null))],'cbb',{comp});assert.deepStrictEqual(out.map(x=>x.g.id),[3,6]);
out=GL.gotd([G(3,T(1),T(null)),G(6,T(null),T(18))],'cfb',{comp});assert.strictEqual(out.length,2);
out=GL.gotd([G(3,T(1),T(null)),G(6,T(null),T(18))],'nba',{comp});assert.deepStrictEqual(out.map(x=>x.g.id),[3]);
assert.deepStrictEqual(GL.gotd([G(4,T(null),T(null))],'nba',{comp}),[]);
// bet links: addresses checked on Robinhood and Polymarket US, Dec 10 2026 (4:00 PM PT = Dec 10 in New York)
const tm=(loc,name,abbr)=>({loc,name,abbr}),at=(a,h,t='2026-12-11T00:00:00Z')=>({t,a,h});
const RH=(sp,g)=>GL.rhLink(sp,g).url.split('/events/')[1];
assert.strictEqual(RH('nba',at(tm('New York','Knicks','NY'),tm('Charlotte','Hornets','CHA'))),'new-york-vs-charlotte-dec-10-2026/');
assert.strictEqual(RH('nba',at(tm('Utah','Jazz','UTAH'),tm('Los Angeles','Lakers','LAL'))),'utah-vs-los-angeles-l-dec-10-2026/');
assert.strictEqual(RH('nba',at(tm('Houston','Rockets','HOU'),tm('LA','Clippers','LAC'))),'houston-vs-los-angeles-c-dec-10-2026/');
assert.strictEqual(RH('nhl',at(tm('Calgary','Flames','CGY'),tm('New York','Islanders','NYI'))),'calgary-vs-new-york-i-dec-10-2026/');
assert.strictEqual(RH('nhl',at(tm('St. Louis','Blues','STL'),tm('Utah','Mammoth','UTA'))),'st-louis-vs-utah-dec-10-2026/');
assert.strictEqual(RH('nfl',at(tm('Denver','Broncos','DEN'),tm('New York','Jets','NYJ'),'2026-12-13T18:00:00Z')),'denver-vs-new-york-j-dec-13-2026/');
assert.strictEqual(RH('cbb',at(tm('Southern Miss','Golden Eagles','USM'),tm('McNeese','Cowboys','MCN'))),'southern-miss-vs-mcneese-state-dec-10-2026/');
assert.strictEqual(RH('cbb',at(tm("Mount St. Mary's",'Mountaineers','MSM'),tm('Coppin State','Eagles','COPP'))),'mount-st-marys-vs-coppin-state-dec-10-2026/');
assert.strictEqual(RH('cfb',at(tm('Texas Tech','Red Raiders','TTU'),tm('Miami','Hurricanes','MIA'),'2026-12-20T00:30:00Z')),'texas-tech-vs-miami-fl-dec-19-2026/');
assert.strictEqual(RH('cfb',at(tm('Delaware','Blue Hens','DEL'),tm('Miami (OH)','RedHawks','M-OH'),'2026-12-22T20:00:00Z')),'delaware-vs-miami-oh-dec-22-2026/');
assert.strictEqual(GL.rhLink('nba',at(tm('a','b','A'),tm('c','d','C'))).sure,true);assert.strictEqual(GL.rhLink('cbb',at(tm('a','b','A'),tm('c','d','C'))).sure,false);
const PM=(sp,g)=>GL.pmusLink(sp,g).url;
assert.strictEqual(PM('nba',at(tm('New York','Knicks','NY'),tm('Charlotte','Hornets','CHA'))),'https://polymarket.us/sports/nba/nba-ny-cha-2026-12-10');
assert.strictEqual(PM('nba',at(tm('Oklahoma City','Thunder','OKC'),tm('Phoenix','Suns','PHX'))),'https://polymarket.us/sports/nba/nba-okc-pho-2026-12-10');
assert.strictEqual(PM('nba',at(tm('Indiana','Pacers','IND'),tm('Washington','Wizards','WSH'))),'https://polymarket.us/sports/nba/nba-ind-was-2026-12-10');
assert.strictEqual(PM('nhl',at(tm('Vegas','Golden Knights','VGK'),tm('Ottawa','Senators','OTT'))),'https://polymarket.us/sports/nhl/nhl-veg-ott-2026-12-10');
assert.strictEqual(PM('nhl',at(tm('Nashville','Predators','NSH'),tm('Vancouver','Canucks','VAN'))),'https://polymarket.us/sports/nhl/nhl-nas-van-2026-12-10');
assert.strictEqual(PM('nfl',at(tm('Minnesota','Vikings','MIN'),tm('New England','Patriots','NE'),'2026-12-11T01:15:00Z')),'https://polymarket.us/sports/nfl/nfl-min-ne-2026-12-10');
assert.deepStrictEqual(GL.pmusLink('cbb',at(tm('a','b','A'),tm('c','d','C'))),{url:'https://polymarket.us/sports/cbb',game:false});
const BL=GL.betLinks('nba',at(tm('New York','Knicks','NY'),tm('Charlotte','Hornets','CHA')));assert.ok(BL.robinhood&&BL.polymarket&&BL.kalshi&&/kxnbagame-26dec10nykcha$/.test(BL.kalshi.url));
console.log('Live Picks and Game of the Day tests passed');
// stale-feed guards: a pick counts only after it holds up on two updates 15 s+ apart, never in the last minute,
// never over 25 pts of edge, and never flipping sides within 5 minutes
{const mem=new Map(),pk=(key,grp,listed,edge,yes=true)=>({key,grp,listed,edge,yes,power:8}),mk=(hs,as,period,tRem,picks)=>({I:{hs,as,period},m:{tRem},picks:picks.map(x=>({...x}))});
 let o=SCAN.guard(mem,'nba:1','nba',mk(50,48,3,20,[pk('spH','sp',.52,.06)]),0);assert.strictEqual(o.picks.length,0);assert.strictEqual(o.held[0].why,'confirm');
 o=SCAN.guard(mem,'nba:1','nba',mk(50,48,3,20,[pk('spH','sp',.53,.06)]),5e3);assert.strictEqual(o.picks.length,0); // too soon
 o=SCAN.guard(mem,'nba:1','nba',mk(50,48,3,20,[pk('spH','sp',.53,.06)]),20e3);assert.strictEqual(o.picks.length,1); // held up
 o=SCAN.guard(mem,'nba:1','nba',mk(52,48,3,19,[pk('spA','sp',.5,.06,false)]),40e3);assert.strictEqual(o.held[0].why,'flip');
 o=SCAN.guard(mem,'nba:2','nba',mk(50,48,3,20,[pk('ov','tot',.5,.3)]),0);assert.strictEqual(o.held[0].why,'edge');
 o=SCAN.guard(mem,'nba:3','nba',mk(100,98,4,.5,[pk('ov','tot',.5,.05)]),0);assert.strictEqual(o.held[0].why,'late');
 // a score change resets the confirmation
 SCAN.guard(mem,'nba:4','nba',mk(10,8,1,40,[pk('mlH','ml',.6,.05)]),0);o=SCAN.guard(mem,'nba:4','nba',mk(12,8,1,39,[pk('mlH','ml',.6,.05)]),20e3);assert.strictEqual(o.picks.length,0);
 assert.ok(/waiting/.test(SCAN.heldText(o.held)))}
console.log('scan guard tests ok');
