(function(root){
 'use strict';
 const sum=values=>{const v=values.filter(x=>typeof x==='number'&&Number.isFinite(x));return v.length?v.reduce((a,b)=>a+b,0):null;};
 const monthsFor=p=>p==='ytd'?Array.from({length:12},(_,i)=>i+1):p.startsWith('q')?Array.from({length:3},(_,i)=>(+p.slice(1)-1)*3+i+1):[+p.slice(1)];
 function sunday(data,area,campus,period){
  const source=data.overrides?.[area]||(area==='baptisms'?data.baptisms:data.weekend),metric=area==='baptisms'?'baptisms':area==='visitors'?'guests':'salvations',months=monthsFor(period);
  const records=source.sundays.filter(r=>months.includes(+r.date.slice(5,7))),reported=records.filter(r=>typeof r.scopes[campus]?.[metric]==='number');
  return {value:sum(reported.map(r=>r.scopes[campus][metric])),reports:reported.length,dates:reported.map(r=>r.date),metric,source,recordedSundays:records.length,lastDate:reported.length?reported[reported.length-1].date:null};
 }
 function dream(data,campus,period){
  const source=data.dreamTeam;
  if(period==='ytd'){const r=source.ytd[campus];return {added:typeof r?.added==='number'?r.added:null,participants:typeof r?.participants==='number'?r.participants:null,rate:typeof r?.conversion==='number'?r.conversion:null,months:source.monthly.filter(r=>r.campus===campus).length,basis:'Workbook YTD values, preserved as supplied'};}
  const rows=source.monthly.filter(r=>r.campus===campus&&monthsFor(period).includes(r.month)),added=sum(rows.map(r=>r.added)),participants=sum(rows.map(r=>r.gtParticipants));
  return {added,participants,rate:rows.length===1?rows[0].conversion:participants?added/participants:null,months:rows.length,basis:period.startsWith('m')?'Workbook monthly values, preserved as supplied':'Selected reporting-month totals; rate uses summed monthly GT activity'};
 }
 function lifecycle(data,campus,period){
  if(campus!=='Church-wide')return data.lifecycle.q1campuses.find(r=>r.campus===campus)||null;
  const rows=period==='ytd'?data.lifecycle.quarters:data.lifecycle.quarters.filter(r=>r.quarter===+period.slice(1));
  return rows.length?Object.fromEntries(['guests','starts','completions','groupsList','scheduled','newBelieverList','baptized','eligible90','started90','completed90'].map(k=>[k,sum(rows.map(r=>r[k]))])):null;
 }
 function parseSummary(text,area){
  const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);if(lines.length<2)throw Error('Add at least one data row below the header.');
  const split=line=>{let q=false,c='',out=[];for(let i=0;i<line.length;i++){const s=line[i];if(s==='"'){if(q&&line[i+1]==='"'){c+='"';i++;}else q=!q;}else if(s===','&&!q){out.push(c);c='';}else c+=s;}if(q)throw Error('Unclosed quoted field.');out.push(c);return out;};
  const h=split(lines.shift()).map(s=>s.trim());for(const k of area==='dream-team'?['Month','Campus','GTParticipants','Added']:['Date','Campus','Count'])if(!h.includes(k))throw Error('Missing column: '+k);
  const used=new Set();return lines.filter(s=>s.trim()).map(line=>{
   const v=split(line);if(v.length!==h.length)throw Error('CSV column counts differ.');const r=Object.fromEntries(h.map((k,i)=>[k,v[i].trim()]));
   if(!r.Campus||r.Campus==='Church-wide')throw Error('Enter campus rows; Church-wide is calculated automatically.');
   const number=k=>{if(r[k]===''||r[k]===undefined)throw Error('Each row needs '+k);const n=Number(r[k]);if(!Number.isInteger(n)||n<0)throw Error(k+' must be a whole number of zero or more.');return n;};
   if(area==='dream-team'){
    if(!/^2026-(0[1-9]|1[0-2])$/.test(r.Month))throw Error('Use 2026-MM for Month.');const k=r.Month+'|'+r.Campus;if(used.has(k))throw Error('Use one row per month and campus.');used.add(k);const p=number('GTParticipants'),a=number('Added');return {month:+r.Month.slice(5),campus:r.Campus,added:a,gtParticipants:p,conversion:p?a/p:null};
   }
   if(!/^2026-\d{2}-\d{2}$/.test(r.Date)||Number.isNaN(Date.parse(r.Date))||new Date(r.Date+'T00:00:00Z').toISOString().slice(0,10)!==r.Date)throw Error('Use a valid 2026-01-04 style Date.');const k=r.Date+'|'+r.Campus;if(used.has(k))throw Error('Use one combined row per date and campus.');used.add(k);return {date:r.Date,campus:r.Campus,count:number('Count')};
  });
 }
 const api={sum,monthsFor,sunday,dream,lifecycle,parseSummary};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.NSMetrics=api;
})(globalThis);
