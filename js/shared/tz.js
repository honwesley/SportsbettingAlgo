// Sports Algo runs on Pacific time: every date and time on the site is shown in America/Los_Angeles,
// and "today" and the day a bet belongs to are Pacific days, whatever the computer's own time zone is.
const TZ='America/Los_Angeles';
(()=>{for(const m of['toLocaleString','toLocaleDateString','toLocaleTimeString']){const o=Date.prototype[m];
 Date.prototype[m]=function(l,opt){return o.call(this,l,Object.assign({timeZone:TZ},opt||{}))}}})();
// YYYY-MM-DD of a moment, in Pacific time
const ptKey=v=>{const d=v instanceof Date?v:new Date(v);if(isNaN(d))return'';const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d).map(x=>[x.type,x.value]));return`${p.year}-${p.month}-${p.day}`};
// move a YYYY-MM-DD day by n days (plain calendar math, no time zone involved)
const ptShift=(k,n)=>{const[y,m,d]=String(k).split('-').map(Number);const t=new Date(Date.UTC(y,m-1,d+n));return t.toISOString().slice(0,10)};
// the hour of day (0–23) of a moment, in Pacific time
const ptHour=v=>+new Intl.DateTimeFormat('en-US',{timeZone:TZ,hour:'numeric',hourCycle:'h23'}).format(new Date(v));
