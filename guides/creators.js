// Sports Algo: top sports-betting creators on the Videos page (Wesley 2026-12-18). Pick one to list their latest
// uploads. Add a line to add a creator:
//   key     - a short id (letters and dashes)
//   name    - shown on the chip
//   url     - their channel page on YouTube
//   channel - the channel id (UC...); optional, tools/creator-videos.js finds it from url when it's missing
//   by      - the name they go by in videos.js (so their videos on the list show with them)
//   about   - one line on what they cover
const CREATORS=[
 {key:'unabated',name:'Unabated',url:'https://www.youtube.com/@Unabated',by:'Unabated',about:'Captain Jack Andrews and Rufus Peabody: how sharp bettors price lines, CLV and bankroll.'},
 {key:'circles-off',name:'Circles Off',url:'https://www.youtube.com/@CirclesOffHQ',channel:'UCyO7rMWPwbAXeHxskCsDvrg',by:'Circles Off',about:'Pro bettors on models, edges, scams and how betting groups work.'},
 {key:'pinnacle',name:'Pinnacle',url:'https://www.youtube.com/@pinnaclesports',channel:'UC54Q5nMtE9LMcC_9HtqUy-g',by:'Pinnacle',about:'The sharp book on EV, line shopping and live betting.'},
 {key:'oddsjam',name:'OddsJam',url:'https://www.youtube.com/channel/UC3o3cUNVrcwrEE6B9CNGDbw',channel:'UC3o3cUNVrcwrEE6B9CNGDbw',by:'OddsJam',about:'Positive EV, no-vig odds, arbitrage and prop betting.'},
 {key:'caan-berry',name:'Caan Berry',url:'https://www.youtube.com/channel/UC8UgttcNgsknupwT6U8AxcQ',channel:'UC8UgttcNgsknupwT6U8AxcQ',by:'Caan Berry Pro Trader',about:'A pro trader on value, odds and staking.'},
 {key:'sharp-app',name:'The Sharp App',url:'https://www.youtube.com/@theSharpApp',channel:'UCfyGwPle0ikwIk1ggdUaq6Q',by:'The Sharp App',about:'Betting data, props and how to read the market.'}];
if(typeof module!=='undefined')module.exports={CREATORS};
