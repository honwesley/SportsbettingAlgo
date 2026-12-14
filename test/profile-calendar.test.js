// Daily P&L calendar cards keep the compact staked amount above P&L.
const assert=require('assert'),fs=require('fs'),path=require('path');

const root=path.join(__dirname,'..');
const js=fs.readFileSync(path.join(root,'js/pages/profile.js'),'utf8');
const css=fs.readFileSync(path.join(root,'css/10-lab-extras.css'),'utf8');

assert.match(js,/x\.s\+=\+b\.stake\|\|0/,'daily stake is summed from settled bets');
assert.match(js,/<div class="cd-money"><small>\$\{stakeShort\}<\/small><b>/,'stake amount renders directly above P&L without a visible label');
assert.match(js,/\$\{stake\} staked, P and L \$\{smoney\(x\.p\)\}/,'accessible day label includes stake and P&L');
assert.match(css,/\.pf-cal \.cd-money\{[^}]*flex-direction:column[^}]*align-items:flex-end/,'stake and P&L stay in a compact right-aligned stack');
assert.match(css,/\.pf-cal \.cd-money small\{[^}]*8\.5px/,'stake label stays smaller than P&L');

console.log('Profile calendar stake tests passed');
