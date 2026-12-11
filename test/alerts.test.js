// The texted list of available lines (tools/alerts.js board): sent when it changes, the whole list each time,
// what dropped off underneath, no more often than the setting. Run: node test/alerts.test.js
const assert=require('assert');const AL=require('../tools/alerts.js');
const sent=[],send=async(to,msg)=>{sent.push(msg);return true};
const c={text_to:'+15550000000',min_power:8,games_of_the_day:true,followed_games:true,min_minutes_between_texts:1,max_in_text:2};
const E=(gk,key,label,power,extra={})=>Object.assign({key:gk+':'+key,gk,lg:'NBA',am:'−110',rh:{url:'https://robinhood.com/x/'+gk},
 b:{away:'Knicks',home:'Hornets',state:'Knicks 54, Hornets 50 · 3rd qtr 4:12',label,listed:.524,power}},extra);
(async()=>{let t0=Date.parse('2026-12-11T02:00:00Z'),r;
 // nothing worth texting: no text
 r=await AL.board(c,[E('nba:1','spH','Hornets +4.5',7.2)],t0,new Set(),send);assert.strictEqual(r,null);assert.strictEqual(sent.length,0);
 // two strong lines: the list goes out, both NEW, strongest first, with links and the dashes
 r=await AL.board(c,[E('nba:1','spH','Hornets +4.5',8.4),E('nba:2','un','Under 221.5',9.6,{gotd:true})],t0,new Set(),send);
 assert.deepStrictEqual([r.n,r.added,r.gone],[2,2,0]);const m=sent[0];
 assert.ok(/^Sports Algo · 6:00 PM · 2 lines available \(2 new\)\n—\nNEW · NBA · Knicks vs Hornets\n/.test(m),m);
 assert.ok(m.indexOf('Under 221.5')<m.indexOf('Hornets +4.5'));assert.ok(/3rd qtr · 4:12/.test(m)&&/Robinhood: https:\/\/robinhood\.com\/x\/nba:1/.test(m)&&/Game of the Day/.test(m));
 // the same lines again (a line's number moved, the price changed): no text
 r=await AL.board(c,[E('nba:1','spH','Hornets +5.5',8.1),E('nba:2','un','Under 221.5',9.9,{gotd:true})],t0+90e3,new Set(),send);assert.strictEqual(r,null);
 // one drops off, one shows up, but within a minute of the last text: wait
 r=await AL.board(c,[E('nba:2','un','Under 221.5',9.9),E('nba:3','mlA','Bulls moneyline',8.8)],t0+30e3,new Set(),send);assert.deepStrictEqual(r,{wait:true});assert.strictEqual(sent.length,1);
 // after the minute: the whole list, the new one marked, the gone one listed underneath (its game is over)
 r=await AL.board(c,[E('nba:2','un','Under 221.5',9.9),E('nba:3','mlA','Bulls moneyline',8.8)],t0+70e3,new Set(['nba:1']),send);
 assert.deepStrictEqual([r.n,r.added,r.gone],[2,1,1]);const m2=sent[1];
 assert.ok(/2 lines available \(1 new\)/.test(m2)&&/NEW · NBA/.test(m2)&&!/NEW · NBA · Knicks vs Hornets\nKnicks 54, Hornets 50 · 3rd qtr · 4:12\nUnder/.test(m2));
 assert.ok(/No longer available:\n✕ NBA · Hornets \+5\.5 \(Knicks vs Hornets\) · game over$/.test(m2),m2);
 // more than max_in_text: the rest point to Live Picks
 r=await AL.board(c,[E('nba:2','un','Under 221.5',9.9),E('nba:3','mlA','Bulls moneyline',8.8),E('nba:4','ov','Over 230.5',8.2)],t0+200e3,new Set(),send);
 assert.ok(/3 lines available \(1 new\)/.test(sent[2])&&/\+1 more on Live Picks: https:\/\/honwesley\.github\.io\/SportsbettingAlgo\/picks\.html/.test(sent[2]));
 // everything gone: one last text saying so
 r=await AL.board(c,[],t0+400e3,new Set(),send);assert.ok(/no lines available right now/.test(sent[3])&&(sent[3].match(/✕/g)||[]).length===3);
 r=await AL.board(c,[],t0+500e3,new Set(),send);assert.strictEqual(r,null);
 console.log(sent[1]);console.log('Alert list tests passed')})().catch(e=>{console.log(e.stack||e);process.exit(1)});
