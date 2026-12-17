// Sports Algo: a small PDF writer (no packages): Letter pages with text (Helvetica / Helvetica-Bold), filled
// rectangles and lines. Coordinates are points from the top-left corner. Text is Latin-1 (WinAnsi): ¢ and · work;
// anything else outside it becomes '?'. Used by tools/nightly-picks.js for the nightly newsletter PDF.
const fs=require('fs'),path=require('path');
const W=612,H=792;
const hex=c=>{let m=String(c||'#000000').replace('#','');if(m.length===3)m=m.replace(/./g,'$&$&');return[0,2,4].map(i=>(parseInt(m.slice(i,i+2),16)/255).toFixed(3)).join(' ')};
const esc=s=>String(s).replace(/\u2192/g,'->').replace(/[\u2264]/g,'<=').replace(/[\u2265]/g,'>=').replace(/[\u2212\u2013\u2014]/g,'-').replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"')
 .replace(/[^\x20-\x7e\xa0-\xff]/g,'?').replace(/([\\()])/g,'\\$1');
// rough Helvetica widths (per 1000 em) for fitting text into a column
const WID=c=>/[il.,:;'|!]/.test(c)?280:/[fjrt()\-\s]/.test(c)?330:/[mwMW]/.test(c)?860:/[A-Z@%]/.test(c)?680:/[0-9$¢]/.test(c)?556:520;
function width(s,size,bold){let w=0;for(const c of String(s))w+=WID(c);return w*size/1000*(bold?1.06:1)}
function fit(s,max,size,bold){s=String(s);if(width(s,size,bold)<=max)return s;while(s.length>1&&width(s+'...',size,bold)>max)s=s.slice(0,-1);return s.trimEnd()+'...'}
class Page{constructor(){this.ops=[]}
 text(x,y,s,o={}){const size=o.size||10,f=o.bold?'F2':'F1';let str=o.max?fit(s,o.max,size,o.bold):String(s);
  if(o.align==='right')x-=width(str,size,o.bold);
  this.ops.push(`BT ${hex(o.color)} rg /${f} ${size} Tf ${x.toFixed(2)} ${(H-y).toFixed(2)} Td (${esc(str)}) Tj ET`);return this}
 rect(x,y,w,h,color){this.ops.push(`${hex(color)} rg ${x.toFixed(2)} ${(H-y-h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);return this}
 line(x1,y1,x2,y2,color='#dddddd',lw=.6){this.ops.push(`${hex(color)} RG ${lw} w ${x1.toFixed(2)} ${(H-y1).toFixed(2)} m ${x2.toFixed(2)} ${(H-y2).toFixed(2)} l S`);return this}}
class PDF{constructor(){this.pages=[]}
 page(){const p=new Page();this.pages.push(p);return p}
 bytes(){const objs=[],add=s=>{objs.push(s);return objs.length};
  const cat=add(null),pages=add(null),f1=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'),f2=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const kids=[];for(const p of this.pages){const body=p.ops.join('\n'),c=add(`<< /Length ${Buffer.byteLength(body,'latin1')} >>\nstream\n${body}\nendstream`);
   kids.push(add(`<< /Type /Page /Parent ${pages} 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${c} 0 R >>`))}
  objs[cat-1]=`<< /Type /Catalog /Pages ${pages} 0 R >>`;objs[pages-1]=`<< /Type /Pages /Kids [${kids.map(k=>k+' 0 R').join(' ')}] /Count ${kids.length} >>`;
  let out='%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';const off=[];
  objs.forEach((o,i)=>{off.push(Buffer.byteLength(out,'latin1'));out+=`${i+1} 0 obj\n${o}\nendobj\n`});
  const x=Buffer.byteLength(out,'latin1');out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+off.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('');
  out+=`trailer\n<< /Size ${objs.length+1} /Root ${cat} 0 R >>\nstartxref\n${x}\n%%EOF\n`;return Buffer.from(out,'latin1')}
 save(file){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,this.bytes());return file}}
module.exports={PDF,W,H,width,fit};
