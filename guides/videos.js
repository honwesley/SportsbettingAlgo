// Sports Algo video list. Add a line for each video you want on the Videos page:
//   url   - the YouTube link (watch?v=..., youtu.be/..., or shorts/...)
//   title - what to show on the card
//   by    - who made it (optional)
//   len   - how long it is (optional)
//   topic - the section it goes under (optional; sections show in the order they first appear)
//   note  - a short note for yourself (optional)
// Videos you add from the page itself are saved in your browser; "Copy my list" there gives you lines to paste here.
// The list below is a learning path, roughly in order: the basics, the math, beating the market, bet sizing,
// live betting and prediction markets, building a model, then pros talking shop.
const VIDEOS=[
 // ---- start here ----
 {url:'https://www.youtube.com/watch?v=AvR_yJxzd-s',title:"The Lazy Person's Guide To Sports Betting",by:'Unabated',len:'9:34',topic:'Start here',note:'The simplest ways regular people find an edge, from a pro betting site.'},
 {url:'https://www.youtube.com/watch?v=XZvXWVztJoY',title:'What Everyone Gets Wrong About Gambling on Sports',by:'Extranet Shaquille',len:'13:50',topic:'Start here',note:'Why most bettors lose: the vig, the house edge and how the odds are built.'},
 {url:'https://www.youtube.com/watch?v=t14Kme9esHg',title:"Sportsbooks' Tricks Explained",by:'Unabated',len:'10:36',topic:'Start here',note:'How books shade lines and push the bets that make them the most.'},
 {url:'https://www.youtube.com/watch?v=6mTvAjmF2-A',title:"I Taught a Sports Betting Class at Stanford (The Math They Don't Tell You)",by:'Alex Monahan',topic:'Start here',note:'The math behind sports betting: how the industry works, prediction markets, arbitrage and +EV betting.'},
 {url:'https://www.youtube.com/watch?v=-Unu0QRaJA8',title:"Don't Miss These Bets",by:'Unabated',topic:'Start here',note:''},
 // ---- the math ----
 {url:'https://www.youtube.com/watch?v=hMFqfjG9WII',title:'How to Calculate Expected Value (+EV vs -EV Explained)',by:'Pinnacle',len:'2:45',topic:'The math: EV, no-vig odds, your edge',note:'Expected value in under three minutes: the number the lab’s EV per $100 is built on.'},
 {url:'https://www.youtube.com/watch?v=u86ZiBOIfj8',title:'The Most Important Concept in Sports Betting: What are No-Vig Odds?',by:'OddsJam',len:'6:29',topic:'The math: EV, no-vig odds, your edge',note:'Taking the bookmaker’s margin out of a price: the lab’s No-vig column.'},
 {url:'https://www.youtube.com/watch?v=nN8XR7IlKo4',title:'Math Hacks: Calculating Your Edge',by:'Captain Jack Andrews',len:'4:31',topic:'The math: EV, no-vig odds, your edge',note:'Quick ways to work out your edge from a price and your own number.'},
 {url:'https://www.youtube.com/watch?v=QPOShjRzGsM',title:'Sports Betting Math Explained (for Non-Math People)',by:'OddsJam Edge',len:'21:15',topic:'The math: EV, no-vig odds, your edge',note:'Implied probability, vig, EV and variance, all in one place.'},
 {url:'https://www.youtube.com/watch?v=eY2WLBvv0DE',title:'What is Positive EV Sports Betting Strategy? Making Money Explained',by:'Caan Berry Pro Trader',len:'8:49',topic:'The math: EV, no-vig odds, your edge',note:'Why +EV is the only thing that matters over many bets.'},
 // ---- beating the market ----
 {url:'https://www.youtube.com/watch?v=MIkpsiJzbcA',title:"You're Using Closing Line Value Wrong",by:'Unabated',len:'10:00',topic:'Beating the market: CLV, line shopping, sharp money',note:'Closing line value: did the market move your way after you bet? (the lab’s Beat the market).'},
 {url:'https://www.youtube.com/watch?v=R13xpBeTP0E',title:'What is Closing Line Value?',by:'Circles Off',len:'4:45',topic:'Beating the market: CLV, line shopping, sharp money',note:'The short version of CLV.'},
 {url:'https://www.youtube.com/watch?v=Nu0QEFETX0I',title:'Line Shopping Explained: The Easiest Edge in Sports Betting',by:'Pinnacle',len:'7:41',topic:'Beating the market: CLV, line shopping, sharp money',note:'Why the same bet at a better price elsewhere adds up (Robinhood vs Kalshi vs Polymarket).'},
 {url:'https://www.youtube.com/watch?v=zDEm1kjNZiQ',title:'5 Ways Pro Bettors Are Beating You',by:'Unabated',len:'15:03',topic:'Beating the market: CLV, line shopping, sharp money',note:''},
 {url:'https://www.youtube.com/watch?v=lTl9px_ntv4',title:'The 4 Commandments of Injury News in Sports Betting',by:'Unabated',len:'10:09',topic:'Beating the market: CLV, line shopping, sharp money',note:'How fast lines react to news, and when there’s still value.'},
 // ---- bet sizing ----
 {url:'https://www.youtube.com/watch?v=-9JM9suCIHs',title:'The Kelly Criterion',by:'Mutual Information',len:'9:01',topic:'Bet sizing and bankroll',note:'The math behind the lab’s ¼ Kelly stakes, explained from scratch.'},
 {url:'https://www.youtube.com/watch?v=x9EuFSTnXOE',title:"Kelly Criterion: The Math of Gambling, Proebsting's Paradox, and the Stock Market",by:'Luck by Numbers',len:'15:51',topic:'Bet sizing and bankroll',note:'Why full Kelly is too aggressive in practice, and what goes wrong.'},
 {url:'https://www.youtube.com/watch?v=Cc1RMqs7dYk',title:'Sports Betting: Building a Bankroll',by:'Unabated',len:'13:42',topic:'Bet sizing and bankroll',note:''},
 {url:'https://www.youtube.com/watch?v=0gOSlBRk_MQ',title:"Why 500 Bets Isn't Enough: The Sample Size Mistake Everyone Makes",by:'Dave Miller',len:'2:03',topic:'Bet sizing and bankroll',note:'Why a hot or cold week tells you little: worth knowing before judging the paper picks.'},
 // ---- live betting and prediction markets ----
 {url:'https://www.youtube.com/watch?v=aQxlQrQYWaw',title:'The 3 Simple Rules of Live Betting',by:'Unabated',len:'11:15',topic:'Live betting and prediction markets',note:'What this site does: betting games while they’re on.'},
 {url:'https://www.youtube.com/watch?v=CdoB9ZF5djE',title:'Live Betting vs. Pregame Betting: Which One is More Profitable?',by:'Pinnacle',len:'5:34',topic:'Live betting and prediction markets',note:''},
 {url:'https://www.youtube.com/watch?v=rrKRhjye1sw',title:'Inside Prediction Markets: What the Pros Know (and You Don’t)',by:'Unabated',len:'11:18',topic:'Live betting and prediction markets',note:'How Kalshi-style markets differ from sportsbooks.'},
 {url:'https://www.youtube.com/watch?v=M1T0OlG3XEU',title:'Rufus Peabody: Prediction Markets and the Future of Sports Betting Analytics',by:'Knowledge at Wharton',len:'57:12',topic:'Live betting and prediction markets',note:'A well-known pro bettor on prediction markets, in a Wharton talk.'},
 // ---- building a model ----
 {url:'https://www.youtube.com/watch?v=mMa_EunzHbg',title:'Building A Winning Sports Betting Model That Actually Works',by:'Circles Off',len:'32:09',topic:'Building a model',note:'Good background for next week’s model work.'},
 {url:'https://www.youtube.com/watch?v=hTbMIwItUhI',title:'How to Start Building Your Own NBA Betting Model',by:'Billy Collins',len:'14:18',topic:'Building a model',note:''},
 {url:'https://www.youtube.com/watch?v=HElfNfpnUWM',title:'How To Bet The NBA with Captain Jack',by:'Unabated',len:'31:50',topic:'Building a model',note:'How a pro thinks about NBA lines.'},
 {url:'https://www.youtube.com/watch?v=6HN-d9mC0DI',title:'Mastering Sports Betting: Tutorial to Building Your Own Betting Model',by:'OddsJam Edge',len:'50:06',topic:'Building a model',note:'A long hands-on walkthrough.'},
 // ---- pros talk shop ----
 {url:'https://www.youtube.com/watch?v=-5HNzhnJN8Y',title:'The life of a professional bettor | Rufus Peabody',by:'Pinnacle',len:'49:46',topic:'Pros talk shop',note:''},
 {url:'https://www.youtube.com/watch?v=eQF1oLwdWcM',title:'I made $100M+ betting on NBA games, now I own a pro soccer team',by:'My First Million',len:'1:00:26',topic:'Pros talk shop',note:'Haralabos Voulgaris on how he modeled NBA games.'},
 {url:'https://www.youtube.com/watch?v=o4RrHWCQh08',title:"NBA's Top Gambler Has a Solution — and a Warning",by:'Pablo Torre Finds Out',len:'54:32',topic:'Pros talk shop',note:'Voulgaris again, on the NBA and betting.'},
 {url:'https://www.youtube.com/watch?v=wd8DHM_Vncw',title:'Pro Sports Bettor Ed Miller Reveals How To Make Money in 2025',by:'The Sharp App',len:'1:08:14',topic:'Pros talk shop',note:'Co-author of The Logic of Sports Betting.'},
 {url:'https://www.youtube.com/watch?v=Mx7Sy5eafPs',title:'Behind the Scenes with Million Dollar Sports Bettors',by:'VICE TV',len:'8:09',topic:'Pros talk shop',note:''},
 // ---- advanced: model validation, CLV, Kelly, market pricing (added 2026-12-15) ----
 {url:'https://www.youtube.com/watch?v=MuaFPSgtx08',title:'Closing Line Value Explained: Why CLV Beats Win Rate',topic:'Advanced: validation and market pricing',note:'CLV as early warning vs P&L, prediction-market closing-price problem.'},
 {url:'https://www.youtube.com/watch?v=MyQQZrbC_rU',title:'Beating the Closing Line Doesn’t Mean What You Think',by:'Circles Off',topic:'Advanced: validation and market pricing',note:'76,742 bets: what CLV measures, market sharpness through week, fade vs follow moves.'},
 {url:'https://www.youtube.com/watch?v=SEW00ancPcY',title:'The Steam Move Trap',by:'WagerBird Methodology',topic:'Advanced: validation and market pricing',note:'Alert latency: proof of sharp move is not a transactable price.'},
 {url:'https://www.youtube.com/watch?v=M2ZN_PoFNXg',title:'When You Should Increase Your Bet',by:'Unabated',topic:'Advanced: validation and market pricing',note:'Fractional/quarter Kelly sizing in practice.'},
 {url:'https://www.youtube.com/watch?v=cFVY_2-R1-4',title:'The Kelly Criterion Explained, With Proof',by:'Simple Explanations',topic:'Advanced: validation and market pricing',note:'Kelly derivation and why practitioners use fractional Kelly.'},
 {url:'https://www.youtube.com/watch?v=VH93F5YjciQ',title:'Machine Learning Versus March Madness',topic:'Advanced: validation and market pricing',note:'Overfitting, generalization, validation/test splits, covariate shift in sports ML.'},
 {url:'https://www.youtube.com/watch?v=tmOJdn0yo-g',title:'How to Validate AI Sports Prediction Models and Test Their Accuracy',topic:'Advanced: validation and market pricing',note:'Walk-forward, leakage, Brier/log loss, calibration vs market.'},
 {url:'https://www.youtube.com/watch?v=54M872IjMKs',title:'Who Makes the Price on Prediction Markets? — Paul Krishnamurty',by:'Prediction Stories',len:'28:00',topic:'Advanced: validation and market pricing',note:'First price, spread, big-trade impact, is 62c really 62%?'},
];
