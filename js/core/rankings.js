// Sports Algo: college rankings (League Standings → Rankings for CFB and CBB). ESPN's polls for the season: the CFP
// committee's rankings (football), the AP Top 25 and the coaches poll, each with record, points, first-place votes and
// the move since last week, plus the teams that also got votes.
const RK=(()=>{
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEEP=['cfp','ap','usa'];
function parse(j){return((j&&j.rankings)||[]).filter(p=>KEEP.includes(p.type)).sort((a,b)=>KEEP.indexOf(a.type)-KEEP.indexOf(b.type)).map(p=>{
 const row=x=>{const t=x.team||{};return{rk:+x.current||null,prev:+x.previous||0,pts:+x.points||0,fpv:+x.firstPlaceVotes||0,trend:String(x.trend||''),rec:x.recordSummary||'',
  id:String(t.id||''),loc:t.location||t.name||'',name:t.name||'',nick:t.nickname||'',abbr:t.abbreviation||'',logo:t.logo||(t.logos&&t.logos[0]&&t.logos[0].href)||'',color:t.color||''}};
 return{type:p.type,name:p.name||'',short:p.shortName||p.name||'',when:(p.occurrence&&p.occurrence.displayValue)||'',date:p.date||'',ranks:(p.ranks||[]).map(row),others:(p.others||[]).map(row).filter(x=>x.pts>0)}})}
// one poll as a table; o.teamUrl(id) links each team
function html(p,o={}){if(!p)return`<p class="po-none">${esc(o.empty||'No rankings for this season.')}</p>`;
 const link=(t,inner)=>o.teamUrl&&t.id?`<a href="${esc(o.teamUrl(t.id))}">${inner}</a>`:inner;
 const mv=x=>{if(!x.prev)return'<span class="rk-mv new">New</span>';const d=x.prev-x.rk;return d>0?`<span class="rk-mv up">▲${d}</span>`:d<0?`<span class="rk-mv dn">▼${-d}</span>`:'<span class="rk-mv">–</span>'};
 const votes=p.ranks.some(x=>x.pts>0);
 return`<div class="rk"><table class="rk-t"><thead><tr><th scope="col">#</th><th scope="col">Team</th><th scope="col" class="num">Record</th>${votes?'<th scope="col" class="num">Points</th>':''}<th scope="col" class="num">Move</th></tr></thead><tbody>${p.ranks.map((x,i)=>`<tr style="--i:${Math.min(i,20)};--tc:${x.color?'#'+esc(x.color):'var(--mark)'}"><td class="rk-n">${x.rk||''}</td><td><span class="rk-tm">${x.logo?`<img src="${esc(x.logo)}" alt="" width="24" height="24" loading="lazy" onerror="this.style.visibility='hidden'">`:'<i></i>'}${link(x,`<b>${esc(x.loc)}</b>`)}${x.fpv?`<em title="First-place votes">(${x.fpv})</em>`:''}</span></td><td class="num">${esc(x.rec)}</td>${votes?`<td class="num">${x.pts.toLocaleString()}</td>`:''}<td class="num">${mv(x)}</td></tr>`).join('')}</tbody></table>
 ${p.others.length?`<p class="rk-o"><b>Also receiving votes:</b> ${p.others.map(x=>`${link(x,esc(x.loc))} ${x.pts}`).join(', ')}</p>`:''}</div>`}
async function load(path,season){const r=await fetch(`https://site.api.espn.com/apis/site/v2/sports/${path}/rankings${season?'?seasons='+encodeURIComponent(season):''}`);if(!r.ok)throw new Error('HTTP '+r.status);return parse(await r.json())}
return{parse,html,load}})();
if(typeof module!=='undefined')module.exports={RK};
