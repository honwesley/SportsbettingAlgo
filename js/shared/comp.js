// Comp teams: a yellow "C" next to a team's name wherever it shows (site rule).
// Comp = top 4 by record in its conference (pro, from GL.standings) or AP ranked (college, t.rank).
// COMP.c(sp, team) gives the mark's HTML (or ''); COMP.game(sp, 'MIA @ MEM') marks both sides of a game label.
// Standings load once per sport; pass a redraw to COMP.watch() so marks appear when they arrive.
var COMP=(()=>{
const COL={cbb:1,cfb:1},ST={},TRY={},W=new Set(),TITLE='Comp: ranked or top 4 in its conference';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function load(sp){if(ST[sp]||TRY[sp]||COL[sp]||typeof GL==='undefined'||typeof GL.standings!=='function')return;TRY[sp]=1;
 GL.standings(sp).then(m=>{if(m&&m.size){ST[sp]=m;W.forEach(f=>{try{f()}catch(e){}})}else TRY[sp]=0}).catch(()=>{setTimeout(()=>{TRY[sp]=0},60000)})}
const ALIAS={WAS:'WSH',GSW:'GS',NYK:'NY',SAS:'SA',NOP:'NO',UTA:'UTAH',PHO:'PHX',BRK:'BKN',CHO:'CHA'};
function is(sp,t){if(!t)return false;if(COL[sp])return!!t.rank;load(sp);const m=ST[sp];if(!m)return false;
 const a=String(typeof t==='string'?t:t.abbr||'').trim().toUpperCase(),x=m.get(a)||m.get(ALIAS[a]||'');return!!(x&&x.comp)}
const c=(sp,t)=>is(sp,t)?`<em class="c2c" title="${TITLE}">C</em>`:'';
// 'AWY @ HOM' -> escaped HTML with the marks
function game(sp,label){const p=String(label||'').split('@');if(p.length!==2)return esc(label);const a=p[0].trim(),h=p[1].trim();
 return`${esc(a)}${c(sp,a)} @ ${esc(h)}${c(sp,h)}`}
const watch=f=>{if(typeof f==='function')W.add(f)};
const _set=(sp,m)=>{ST[sp]=m};
return{is,c,game,watch,load,_set}})();
if(typeof module!=='undefined')module.exports={COMP};
