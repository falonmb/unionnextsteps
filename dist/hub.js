(function(){
 'use strict';
 let data=window.NS_DATA,area='home',campus='Church-wide',period='ytd',exportRows=[];
 const gt=window.GT_DATA,M=window.NSMetrics,$=id=>document.getElementById(id);
 const n=v=>v===null||v===undefined?'—':new Intl.NumberFormat('en-US',{maximumFractionDigits:1}).format(v);
 const pct=window.ReportFormat.percentCeil;
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmt=d=>d?new Date(d+'T00:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}):'Not reported';
 const monthName=m=>new Date(Date.UTC(2026,m-1,1)).toLocaleDateString('en-US',{month:'short',timeZone:'UTC'});
 const periodName=p=>p==='ytd'?(['baptisms','visitors','believers'].includes(area)&&!data.overrides?.[area]?'2026 EOY':'2026 YTD'):p.startsWith('q')?'Q'+p.slice(1)+' 2026':new Date(Date.UTC(2026,+p.slice(1)-1,1)).toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'});
 const meta={home:['Union Next Steps','One place to see participation, progress, and ministry milestones.'], 'dream-team':['Dream Team','Team additions and the Growth Track activity comparison.'],baptisms:['Baptisms','Recorded baptism milestones across Union campuses.'],visitors:['First-Time Visitors','Reported first-time visits and campus reporting coverage.'],believers:['New Believers','Reported salvation decisions and the next steps that need tracking.'],lifecycle:['Member Lifecycle','From a first visit to recorded Growth Track, Groups, and scheduling milestones.'],weekly:['Weekly Growth Track attendance','Reported visits and participation in relation to Sunday campus attendance.'],sources:['Sources & definitions','Understand the source, reporting window, and meaning of each metric.']};
 function sourceFor(a){return a==='dream-team'?data.dreamTeam:a==='lifecycle'?data.lifecycle:a==='weekly'?data.weeklyGT:data.overrides?.[a]||(a==='baptisms'?data.baptisms:data.weekend);}
 function campusesFor(a){
  if(a==='dream-team')return [...new Set(data.dreamTeam.monthly.map(r=>r.campus).filter(c=>c!=='Church-wide'))].sort();
  if(a==='lifecycle')return data.lifecycle.q1campuses.map(r=>r.campus);
  if(a==='weekly')return [...new Set(data.weeklyGT.campusRows.map(r=>r.campus))].sort();
  return [...new Set(sourceFor(a).sundays.flatMap(r=>Object.keys(r.scopes)).filter(c=>c!=='Church-wide'))].sort();
 }
 function mountFilters(){
  const camps=['Church-wide',...campusesFor(area)];if(!camps.includes(campus))campus='Church-wide';
  if(area==='lifecycle'&&campus!=='Church-wide')period='q1';
  $('hub-campus').replaceChildren(...camps.map(c=>new Option(c,c)));$('hub-campus').value=campus;
  const ps=area==='lifecycle'?['ytd','q1','q2','q3','q4']:['ytd','q1','q2','q3','q4',...Array.from({length:12},(_,i)=>'m'+(i+1))];
  if(!ps.includes(period))period='ytd';
  $('hub-period').replaceChildren(...ps.map(p=>new Option(area==='lifecycle'?(p==='ytd'?'All 2026 guest cohorts':'Q'+p.slice(1)+' guest cohort'):periodName(p),p)));$('hub-period').value=period;
  $('hub-period').disabled=area==='lifecycle'&&campus!=='Church-wide';
  $('hub-context').textContent=campus;$('hub-dates').textContent=area==='lifecycle'?'Cohort outcomes observed through December':'Source through '+fmt(sourceFor(area).asOf);
 }
 function panel(title,body,eyebrow='',note=''){return `<section class="panel"><div class="panel-heading"><div>${eyebrow?'<p class="eyebrow">'+esc(eyebrow)+'</p>':''}<h2>${esc(title)}</h2></div></div>${body}${note?'<p class="panel-note">'+esc(note)+'</p>':''}</section>`;}
 function table(headers,rows){return '<div class="table-scroll"><table><thead><tr>'+headers.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>'<td'+(i===0?'':'')+'>'+esc(v===null?'—':v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
 function cards(items){$('area-kpis').innerHTML=items.map(([title,value,note])=>`<article class="kpi"><div class="kpi-label">${esc(title)}</div><strong class="${String(value).length>12?'text-metric':''}">${esc(value)}</strong><p>${esc(note)}</p><div class="kpi-rule"></div></article>`).join('');}
 function graph(series,keys,labels){
  const width=900,height=265,L=48,R=20,T=20,B=36;const vals=series.flatMap(r=>keys.map(k=>r[k])).filter(x=>typeof x==='number');const raw=Math.max(1,...vals),max=Math.ceil(raw/Math.pow(10,Math.floor(Math.log10(raw))))*Math.pow(10,Math.floor(Math.log10(raw)));
  const x=i=>L+i/Math.max(series.length-1,1)*(width-L-R),y=v=>T+(1-v/max)*(height-T-B);
  let svg=`<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Monthly trend. Exact values follow in the table.">`;
  for(let i=0;i<5;i++)svg+=`<line x1="${L}" x2="${width-R}" y1="${y(max*i/4)}" y2="${y(max*i/4)}" stroke="#eaecf0" stroke-dasharray="3 5"/><text x="${L-10}" y="${y(max*i/4)+4}" text-anchor="end" font-size="13" fill="#8a919e">${n(max*i/4)}</text>`;
  keys.forEach((key,k)=>{const color=k?'#da3c36':'#303641';let points=[];const flush=()=>{if(points.length)svg+=`<polyline fill="none" stroke="${color}" stroke-width="2.8" points="${points.join(' ')}"/>`;points=[];};series.forEach((r,i)=>{if(typeof r[key]!=='number'){flush();return;}points.push(x(i)+','+y(r[key]));svg+=`<circle cx="${x(i)}" cy="${y(r[key])}" r="4" fill="white" stroke="${color}" stroke-width="2"><title>${esc(r.label)}: ${n(r[key])} ${esc(labels[k])}</title></circle>`;});flush();});
  series.forEach((r,i)=>svg+=`<text x="${x(i)}" y="${height-7}" text-anchor="middle" font-size="13" fill="#858c98">${esc(r.label)}</text>`);
  return '<div class="legend">'+labels.map((s,i)=>`<span><i class="key ${i?'completions':'participants'}"></i>${esc(s)}</span>`).join('')+'</div><div class="hub-chart">'+svg+'</svg></div>';
 }
 function bars(labels,values){const max=Math.max(1,...values.filter(x=>typeof x==='number'));return '<div class="steps-chart">'+labels.map((l,i)=>`<div class="bar-row"><span class="bar-label">${esc(l)}</span><div class="bar-track"><div class="bar-fill" style="width:${(values[i]||0)/max*100}%"></div></div><span class="bar-value">${n(values[i])}</span></div>`).join('')+'</div>';}
 function renderHome(){
  const d=M.dream(data,'Church-wide','ytd'),b=M.sunday(data,'baptisms','Church-wide','ytd'),v=M.sunday(data,'visitors','Church-wide','ytd'),s=M.sunday(data,'believers','Church-wide','ytd');
  const modules=[
   {name:'Growth Track',icon:'◎',value:gt.scopes['Church-wide'].ytd.participants,unit:'unique participants',sub:n(gt.scopes['Church-wide'].ytd.completions)+' completions',body:'Monthly and quarterly participation, step counts, progression, and time to complete.',date:fmt(gt.asOf),href:'growth-track.html',featured:true},
   {name:'Dream Team',icon:'▦',value:d.added,unit:'workbook YTD adds',sub:pct(d.rate)+' operational comparison',body:'Figures preserved from your workbook, with the intentional one-month reporting lag.',date:'Reporting months Jan–Aug',href:'#dream-team'},
   {name:'Baptisms',icon:'◒',value:b.value,unit:'reported baptisms',sub:n(b.reports)+' monthly baptism Sundays',body:'Campus and monthly counts with confirmed missing entries added.',date:'2026 · all twelve months',href:'#baptisms'},
   {name:'First-Time Visitors',icon:'◇',value:v.value,unit:'recorded first-time visits',sub:'2026 EOY · recorded counts',body:'Dated campus totals through the final services of 2026. Not a deduped guest cohort.',date:'Source dates through '+fmt(data.weekend.asOf),href:'#visitors'},
   {name:'New Believers',icon:'♡',value:s.value,unit:'recorded salvation decisions',sub:'2026 EOY · recorded decisions',body:'Dated campus salvation decisions through the final services of 2026.',date:'Source dates through '+fmt(data.weekend.asOf),href:'#believers'},
   {name:'Member Lifecycle',icon:'◉',value:963,unit:'Q1 first-time guests',sub:'149 GT starts · 73 completions',body:'Guest cohorts, 90-day outcomes, Groups list matches, and scheduled serving.',date:'Guest cohorts · December follow-up',href:'#lifecycle'}];
  $('module-grid').innerHTML=modules.map(m=>`<a class="module-card ${m.featured?'featured':''}" href="${m.href}"><div class="module-card-head"><span class="module-icon" aria-hidden="true">${m.icon}</span><h2>${m.name}</h2></div><div class="module-stat"><strong>${n(m.value)}</strong><span>${esc(m.unit)}</span></div><div class="module-substat">${esc(m.sub)}</div><p>${esc(m.body)}</p><div class="module-foot"><span>${esc(m.date)}</span><span class="open-label">Open dashboard</span></div></a>`).join('');
  exportRows=[['Ministry','Metric','Value','Reporting cutoff'],...modules.map(m=>[m.name,m.unit,m.value,m.date])];
 }
 function renderSunday(){
  const s=M.sunday(data,area,campus,period),name=area==='baptisms'?'Baptisms':area==='visitors'?'First-time visits':'Salvation decisions';
  const monthly=Array.from({length:12},(_,i)=>{const m=M.sunday(data,area,campus,'m'+(i+1));return {label:monthName(i+1),value:m.value,reports:m.reports,last:m.lastDate};});
  cards([[name,n(s.value),area==='baptisms'?'Recorded baptisms in selected period':'Reported counts, not unique people'],['Reporting dates',n(s.reports),area==='baptisms'?'Dates with a recorded baptism total':'Dates with a recorded count'],['Latest recorded date',s.lastDate?fmt(s.lastDate):'Not reported','Within the selected period'],[area==='believers'?'Follow-up completion':'Campus coverage',area==='believers'?'Not linked':n(campusesFor(area).length),area==='believers'?'Needs dated follow-up workflow data':'Campus categories in this source']]);
  $('coverage-note').textContent=area==='baptisms'?'The corrected 2026 total is 1,606 baptisms: workbook YTD 1,594 plus two user-confirmed missing entries, Silver Spring November 3 and Columbia December 9. Campus and monthly totals reconcile to 1,606. Only monthly baptism Sundays are counted; off weeks and subtotal columns are excluded.':area==='visitors'?'EOY first-time visit count: 4,937 from all dated campus Totals rows through December 27, including special services. These are recorded counts, not deduped people. The workbook YTD footer shows 4,880 and its campus YTD cells sum to 4,886; some formulas omit final services. The dashboard uses the full-year dated rows.':'EOY salvation decisions: 4,902 from all dated campus Totals rows through December 27, including special services. The workbook YTD footer shows 4,867 because some formulas omit final services. Recorded decisions do not establish unique new believers or completed follow-up; blank source cells remain unreported.';
  if(data.overrides?.[area])$('coverage-note').textContent='Session import: counts and reporting dates reflect the aggregate CSV supplied for this browser session. Missing data remains unreported. These figures do not update the shared website.';
  let html=panel(name+' by month',graph(monthly,['value'],[name]),'MONTHLY VIEW');
  const monthRows=monthly.map(r=>[r.label,n(r.value),n(r.reports),r.last?fmt(r.last):'Not reported']);html+=panel('Monthly detail',table(['Month',name,'Reporting dates','Latest report'],monthRows),'RECORDED TOTALS');
  const campusRows=campusesFor(area).map(c=>{const v=M.sunday(data,area,c,period);return [c,n(v.value),n(v.reports),v.lastDate?fmt(v.lastDate):'Not reported'];});html+=panel('Campus comparison',table(['Campus',name,'Reporting dates','Latest report'],campusRows),'SELECTED PERIOD');
  if(area==='baptisms')html+=panel('Baptisms by campus and month',table(['Campus',...Array.from({length:12},(_,i)=>monthName(i+1)),'YTD'],[...campusesFor(area).map(c=>[c,...Array.from({length:12},(_,i)=>n(M.sunday(data,area,c,'m'+(i+1)).value)),n(M.sunday(data,area,c,'ytd').value)]),['Church-wide',...monthly.map(m=>n(m.value)),n(M.sunday(data,area,'Church-wide','ytd').value)]]),'2026 RECONCILIATION','Includes confirmed additions: Silver Spring November 3 and Columbia December 9. Corrected campus and monthly totals sum to 1,606.');
  if(area!=='baptisms'&&!data.overrides?.[area])html+=panel('Source coverage by campus',table(['Campus','First source date','Last populated source date','Populated columns'],sourceFor(area).coverage.map(c=>[c.campus,fmt(c.firstDate),fmt(c.lastDate),c.reportedDates])),'COVERAGE CHECK',area==='baptisms'?'Coverage reflects numeric baptism cells only, including explicit zeros. Blanks and formula errors are excluded; late-year reporting is incomplete.':'Source dates show populated summary columns. They do not certify that every ministry field or special service was fully reported.');
  $('area-content').innerHTML=html;exportRows=[['Campus','Period',name,'Reporting dates','Latest recorded date'],[campus,periodName(period),s.value,s.reports,s.lastDate],...campusRows.map(r=>[r[0],periodName(period),...r.slice(1)])];
 }
 function renderDream(){
  const s=M.dream(data,campus,period),monthly=Array.from({length:12},(_,i)=>({label:monthName(i+1),...M.dream(data,campus,'m'+(i+1))}));
  cards([['Dream Team additions',n(s.added),s.basis],['GT participants',n(s.participants),period==='ytd'?'Workbook YTD denominator':'Workbook reporting-month denominator'],['Operational comparison',pct(s.rate),'DT adds ÷ GT participation; not cohort conversion'],['Months with entries',n(s.months),'Missing months remain unreported']]);
  $('coverage-note').textContent='Dream Team figures and month alignment are preserved exactly as shown in your dashboard workbook. Reporting intentionally runs one month behind. The workbook YTD value is retained separately from the visible monthly entries; it is not recalculated by summing them.';
  if(data.dreamTeam.source.startsWith('Session import'))$('coverage-note').textContent=data.dreamTeam.basis+' Month alignment follows the imported reporting months.';
  const rows=monthly.map(r=>[r.label,n(r.participants),n(r.added),pct(r.rate),r.added===null?'Not reported':'As supplied']);
  let html=panel('Dream Team additions by reporting month',graph(monthly,['added'],['DT additions']),'INTENTIONAL REPORTING LAG');
  html+=panel('Monthly comparison',table(['Reporting month','GT participants','DT additions','Operational comparison','Status'],rows),'WORKBOOK VALUES','Quarter views sum their reporting months. YTD uses the workbook’s supplied YTD figures. People may appear in more than one month or team.');
  const campusRows=campusesFor(area).map(c=>{const m=M.dream(data,c,period);return [c,n(m.participants),n(m.added),pct(m.rate)];});html+=panel('Campus comparison',table(['Campus','GT participants','DT additions','Operational comparison'],campusRows),'SELECTED REPORTING PERIOD');
  html+=panel('Onboarding and serving coverage','<p class="metric-definition">This source provides additions and an operational comparison. Current onboarding queues, actual first-serve dates, cross-team support, and a deduped active roster require separate exports and are not inferred from additions.</p>');
  $('area-content').innerHTML=html;exportRows=[['Campus','Period','GT participants','DT additions','Operational comparison'],[campus,periodName(period),s.participants,s.added,pct(s.rate)],...campusRows.map(r=>[r[0],periodName(period),...r.slice(1)])];
 }
 function renderLifecycle(){
  const s=M.lifecycle(data,campus,period)||{},q1=period==='q1'||campus!=='Church-wide';
  cards([['First-time guest cohort',n(s.guests),'Unique guests in the selected guest cohort'],['Started Growth Track',n(s.starts),s.guests?pct(s.starts/s.guests)+' of cohort guests':'No cohort data'],['Completed Growth Track',n(s.completions),s.starts?pct(s.completions/s.starts)+' of GT starters':'No cohort data'],['Scheduled to serve',n(s.scheduled),'Scheduling is not verified first service']]);
  $('coverage-note').textContent='This is a separate first-time-guest cohort study, not the church-wide monthly attendance report. Outcomes were recorded through December 17, with scheduling exports through December 21. Campus detail and completion timing are available for Q1 only. Groups list matches do not confirm attendance.';
  const rows=data.lifecycle.quarters.map(q=>['Q'+q.quarter,n(q.guests),n(q.starts),pct(q.starts/q.guests),n(q.completions),pct(q.completions/q.starts),n(q.groupsList),n(q.scheduled)]);
  let html=panel('Guest cohorts across the year',table(['First-visit cohort','Guests','GT starts','Start rate','GT completed','Finish / starts','Groups list','Scheduled'],rows),'OBSERVED OUTCOMES','Later cohorts have less follow-up. A guest can appear in several outcome columns.');
  const mature=data.lifecycle.quarters.map(q=>['Q'+q.quarter,n(q.eligible90),n(q.started90),q.eligible90?pct(q.started90/q.eligible90):'Pending',n(q.completed90),q.eligible90?pct(q.completed90/q.eligible90):'Pending']);
  html+=panel('Outcomes within 90 days of first visit',table(['Cohort','90 days available','Started GT','Start / guests','Completed GT','Finish / guests'],mature),'COMPARABLE FOLLOW-UP','Q1 and Q2 have complete 90-day follow-up. Q3 includes 940 eligible guests. No Q4 guest had 90 days of follow-up at the cutoff.');
  const timings=data.lifecycle.q1timing;
  if(q1&&campus==='Church-wide')html+=panel('Q1 time to engagement',`<div class="lifecycle-grid">${[[timings.visitToStart+' days','Visit to first GT step'],[timings.visitToCompletion+' days','Visit to GT completion'],[timings.startToCompletion+' days','First step to completion'],[timings.scheduleLower+'–'+timings.scheduleUpper+' days','Visit to first scheduled serve']].map(([v,l])=>'<div class="timing-tile"><strong>'+esc(v)+'</strong><span>'+esc(l)+'</span></div>').join('')}</div>`,'MEDIAN DURATION','The scheduling range is based on scheduled months for 53 guests; exact first-serve dates are not verified.');
  if(campus!=='Church-wide')html+=panel('Q1 campus progress',bars(['GT starts','Completed','Groups list','Scheduled'],[s.starts,s.completions,s.groupsList,s.scheduled]),'Q1 CAMPUS COHORT',`Median visit to first GT step: ${n(s.daysToGT)} days. Groups list matches and scheduled serving are separate milestones.`);
  html+=panel('Q1 campus comparison',table(['Campus','Guests','GT starts','Completed','Groups list','Scheduled','Median days to GT'],data.lifecycle.q1campuses.map(c=>[c.campus,n(c.guests),n(c.starts),n(c.completions),n(c.groupsList),n(c.scheduled),n(c.daysToGT)])),'AVAILABLE CAMPUS DETAIL');
  $('area-content').innerHTML=html;exportRows=[['First-visit cohort','Guests','GT starts','Start rate','GT completed','Finish / starts','Groups list','Scheduled'],...rows];
 }
 function weeklyRows(){return campus==='Church-wide'?data.weeklyGT.sundays:data.weeklyGT.campusRows.filter(r=>r.campus===campus);}
 function weeklyStats(p){const rows=weeklyRows().filter(r=>M.monthsFor(p).includes(+r.date.slice(5,7))&&typeof r.visits==='number'),visits=M.sum(rows.map(r=>r.visits)),attendance=M.sum(rows.map(r=>r.attendance));return {visits,count:rows.length,average:rows.length?visits/rows.length:null,rate:attendance?visits/attendance:null};}
 function renderWeekly(){
  const s=weeklyStats(period);cards([['Reported GT visits',n(s.visits),'Repeat attendance counts each time'],['Average weekly GT',n(s.average),'Across Sundays with reported GT visits'],['Weekly participation',pct(s.rate),'GT visits ÷ campus attendance on reporting dates'],['Reporting Sundays',n(s.count),'Off weeks and missing visits excluded']]);
  $('coverage-note').textContent='This dashboard measures visits, not unique people. It uses the supplied Growth Track Reporting workbook. Keep these weekly measures separate from Growth Track unique participants and completions.';
  const monthly=Array.from({length:12},(_,i)=>({label:monthName(i+1),...weeklyStats('m'+(i+1))}));
  $('area-content').innerHTML=panel('Reported visits by month',graph(monthly,['visits'],['GT visits']),'WEEKLY SOURCE · MONTHLY ROLLUP')+panel('Monthly attendance detail',table(['Month','GT visits','Reporting Sundays','Average weekly GT','Weekly participation'],monthly.map(m=>[m.label,n(m.visits),n(m.count),n(m.average),pct(m.rate)])),'REPORTING-SUNDAY DENOMINATORS')+panel('Weekly source detail',table(['Date','GT visits','Campus attendance','Reporting campuses'],weeklyRows().filter(r=>M.monthsFor(period).includes(+r.date.slice(5,7))).map(r=>[fmt(r.date),n(r.visits),n(r.attendance),r.reportingCampuses===undefined?'Campus view':n(r.reportingCampuses)])),'SELECTED PERIOD');
  exportRows=[['Month','GT visits','Reporting Sundays','Average weekly GT','Weekly participation'],...monthly.map(m=>[m.label,m.visits,m.count,m.average,pct(m.rate)])];
 }
 function renderSources(){
  const entries=[['Growth Track',gt.source,gt.asOf,gt.sourceBasis],['Dream Team',data.dreamTeam.source,data.dreamTeam.asOf,data.dreamTeam.basis],['First-Time Visitors & New Believers',data.weekend.source,data.weekend.asOf,data.weekend.basis],['Weekly Growth Track',data.weeklyGT.source,data.weeklyGT.asOf,data.weeklyGT.basis],['Baptisms',data.baptisms.source,data.baptisms.asOf,data.baptisms.basis],['Member Lifecycle',data.lifecycle.source,data.lifecycle.asOf,data.lifecycle.basis]];
  $('hub-sources').innerHTML=panel('Source choices and reconciliation notes','<ul class="source-notes">'+data.notes.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>','SOURCE REVIEW')+entries.map(([title,source,asof,basis])=>`<section class="source-card"><p class="source-date">Through ${fmt(asof)}</p><h2>${esc(title)}</h2><p><strong>${esc(source)}</strong></p><p>${esc(basis)}</p></section>`).join('')+panel('Publication and data updates','<p class="metric-definition">The published hub contains aggregate counts and timing summaries only. Raw participant records and source workbooks are not published. Updates made using the browser’s import controls last for that session and do not update GitHub. Commit refreshed aggregate files to update the shared site.</p>')+panel('Measures that still need linked records','<p class="metric-definition">Percentages are displayed as whole numbers rounded upward; underlying ratios retain full precision. Verified first-serve dates, actual Groups attendance, repeat guest visits, completed new-believer follow-up, and cross-team support require additional dated source records. A scheduling match, list membership, or reported decision is not substituted for those outcomes.</p>');
  exportRows=[['Dashboard','Source','Through','Definition'],...entries];
 }
 function render(){
  area=location.hash.slice(1)||'home';if(!meta[area])area='home';
  document.title=(area==='home'?'Union Next Steps Hub':meta[area][0]+' | Union Next Steps');$('hub-title').textContent=meta[area][0];$('hub-subtitle').textContent=meta[area][1];$('breadcrumb-area').textContent=area==='home'?'Next Steps hub':meta[area][0];
  document.querySelectorAll('[data-area]').forEach(a=>{const on=a.dataset.area===area;if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');a.classList.toggle('active',on);});
  $('hub-home').hidden=area!=='home';$('hub-dashboard').hidden=['home','sources'].includes(area);$('hub-filters').hidden=['home','sources'].includes(area);$('hub-sources').hidden=area!=='sources';
  $('cutoff-label').textContent=['home','sources'].includes(area)?'GROWTH TRACK THROUGH':'SOURCE THROUGH';$('hub-asof').textContent=fmt(['home','sources'].includes(area)?gt.asOf:sourceFor(area).asOf);
  if(area==='home'){renderHome();return;}if(area==='sources'){renderSources();return;}
  mountFilters();({ 'dream-team':renderDream,baptisms:renderSunday,visitors:renderSunday,believers:renderSunday,lifecycle:renderLifecycle,weekly:renderWeekly})[area]();
  const source=sourceFor(area);$('area-source').innerHTML='<strong>Source:</strong> '+esc(source.source)+' · '+esc(source.basis);
 }
 function download(rows,name){const csv='\uFEFF'+rows.map(r=>r.map(v=>{let s=v===null||v===undefined?'':String(v);if(/^[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}).join(',')).join('\r\n'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);}
 $('hub-campus').addEventListener('change',()=>{campus=$('hub-campus').value;render();});$('hub-period').addEventListener('change',()=>{period=$('hub-period').value;render();});$('hub-reset').addEventListener('click',()=>{campus='Church-wide';period='ytd';render();});window.addEventListener('hashchange',()=>{campus='Church-wide';period=location.hash==='#lifecycle'?'q1':'ytd';render();});
 $('hub-export').addEventListener('click',()=>download(exportRows,'Union_Next_Steps_'+area+'_2026.csv'));
 $('hub-update').addEventListener('click',()=>{$('summary-error').textContent='';if(['dream-team','baptisms','visitors','believers'].includes(area))$('import-area').value=area;$('hub-dialog').showModal();});
 $('download-template').addEventListener('click',()=>download([$('import-area').value==='dream-team'?['Month','Campus','GTParticipants','Added']:['Date','Campus','Count']],'Union_'+$('import-area').value+'_template.csv'));
 $('summary-load').addEventListener('click',async()=>{
  try{
   const a=$('import-area').value,f=$('summary-file').files[0],asOf=$('summary-asof').value;if(!f)throw Error('Choose an aggregate CSV first.');if(!/^2026-\d\d-\d\d$/.test(asOf))throw Error('Choose a report-through date in 2026.');const rows=M.parseSummary(await f.text(),a);
   if(a==='dream-team'){
    if(rows.some(r=>r.month>+asOf.slice(5,7)))throw Error('A reporting month is after the report cutoff.');
    const camps=[...new Set(rows.map(r=>r.campus))],monthly=[...rows];for(const month of [...new Set(rows.map(r=>r.month))]){const rs=rows.filter(r=>r.month===month),p=M.sum(rs.map(r=>r.gtParticipants)),ad=M.sum(rs.map(r=>r.added));monthly.push({month,campus:'Church-wide',gtParticipants:p,added:ad,conversion:p?ad/p:null});}
    const ytd={};for(const c of ['Church-wide',...camps]){const rs=monthly.filter(r=>r.campus===c),p=M.sum(rs.map(r=>r.gtParticipants)),ad=M.sum(rs.map(r=>r.added));ytd[c]={participants:p,added:ad,conversion:p?ad/p:null};}
    data.dreamTeam={source:'Session import: aggregate Dream Team CSV',asOf,monthly,ytd,basis:'Reporting months supplied by the importer. Session YTD denominators sum monthly activity and are not deduped people.',intentionalLag:true};
   }else{
    if(rows.some(r=>r.date>asOf))throw Error('A row date is after the report cutoff.');const metric=a==='baptisms'?'baptisms':a==='visitors'?'guests':'salvations',days={};for(const r of rows){days[r.date]??={date:r.date,scopes:{}};days[r.date].scopes[r.campus]={[metric]:r.count};}for(const r of Object.values(days))r.scopes['Church-wide']={[metric]:M.sum(Object.values(r.scopes).map(x=>x[metric]))};data.overrides??={};data.overrides[a]={source:'Session import: aggregate '+a+' CSV',asOf,basis:'Counts supplied by campus; no person-level deduplication. Session only.',sundays:Object.values(days).sort((a,b)=>a.date.localeCompare(b.date))};
   }
   $('hub-dialog').close();$('hub-toast').textContent='Summary loaded for this browser session. The published GitHub data has not changed.';if(location.hash!=='#'+a)location.hash=a;else render();
  }catch(e){$('summary-error').textContent=e.message;}
 });
 if(location.hash==='#lifecycle')period='q1';render();
})();
