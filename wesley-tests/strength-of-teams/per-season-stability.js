// Per-season stability for H-NBA-1174/1175. Reads results.json (from historical.js).
const fs=require('fs'),path=require('path');
const res=JSON.parse(fs.readFileSync(path.join(__dirname,'results.json'),'utf8'));
for(const [id,key,label] of [['H-NBA-1174','top_top','top vs top Under'],['H-NBA-1175','bottom_top','bottom home vs top Over']]){
  console.log(`\n${id} ${label}`);
  let n=0,sum=0,over=0,pos=0,neg=0;
  for(const [y,v] of Object.entries(res.tier_combos_by_season[key])){
    console.log(`${y} n=${v.n} total_diff=${v.total_diff_mean.toFixed(2)} over=${(v.over_rate*100).toFixed(1)}%`);
    if(y!=='2026'){n+=v.n;sum+=v.n*v.total_diff_mean;over+=v.n*v.over_rate;v.total_diff_mean>0?pos++:neg++;}
  }
  console.log(`excl 2026 partial: n=${n} mean=${(sum/n).toFixed(2)} over=${(over/n*100).toFixed(1)}% seasons pos=${pos} neg=${neg}`);
  console.log('D-024: discovery only, NOT confirmed. Forward/paper confirmation required.');
}
