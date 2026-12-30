const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const M=require('../dist/hub-metrics.js');const box={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../dist/hub-data.js'),'utf8'),box);const d=JSON.parse(JSON.stringify(box.window.NS_DATA));
assert.equal(M.dream(d,'Church-wide','ytd').added,1164,'Preserve workbook YTD adds exactly');
assert.equal(M.dream(d,'Church-wide','m1').added,178,'Preserve January reporting alignment');
assert.equal(M.dream(d,'Church-wide','m8').added,236,'Preserve August reporting alignment');
assert.equal(M.dream(d,'Church-wide','m12').added,null,'Missing December adds must remain unavailable');
assert.equal(d.dreamTeam.intentionalLag,true);
for(let m=1;m<=12;m++){
 const rows=d.dreamTeam.monthly.filter(r=>r.month===m),church=rows.find(r=>r.campus==='Church-wide');
 if(church)assert.equal(M.sum(rows.filter(r=>r.campus!=='Church-wide').map(r=>r.added)),church.added);
}
for(const source of [d.baptisms,d.weekend])for(const row of source.sundays)for(const metric of ['guests','salvations','baptisms']){
 const whole=row.scopes['Church-wide']?.[metric];if(typeof whole!=='number')continue;
 assert.equal(M.sum(Object.entries(row.scopes).filter(([c])=>c!=='Church-wide').map(([,s])=>s[metric])),whole,source.source+' '+row.date+' '+metric);
}
assert.equal(d.baptisms.source,'2026 weekend metrics-2.xlsx');
assert.equal(d.sunday,undefined,'Remove superseded Sunday summary dataset');
assert.equal(M.sunday(d,'baptisms','Church-wide','ytd').value,1606);
for(const [campus,value] of Object.entries({'BWI':659,'Baltimore County':96,'North Charlotte':320,'Columbia':195,'Flowers':125,'Silver Spring':81,'Mint Hill':73,'Falls Church':57}))assert.equal(M.sunday(d,'baptisms',campus,'ytd').value,value);
assert.deepEqual(Array.from({length:12},(_,i)=>M.sunday(d,'baptisms','Church-wide','m'+(i+1)).value),[188,100,121,207,122,142,106,106,212,111,83,108]);
assert.equal(M.sunday(d,'baptisms','Columbia','m12').value,9);
assert.equal(M.sunday(d,'baptisms','Silver Spring','m11').value,3);
assert.equal(d.baptisms.ytdControl.total+(d.baptisms.corrections.incorporatedInSource?0:d.baptisms.corrections.addedTotal),1606);
assert.equal(d.baptisms.ytdControl.total,1606);
assert.equal(d.baptisms.sundays.length,12);
assert.equal(new Set(d.baptisms.sundays.map(r=>r.date.slice(0,7))).size,12);
for(const [c,v] of Object.entries(d.baptisms.ytdControl.campuses)){const corrected=v+(d.baptisms.corrections.incorporatedInSource?0:d.baptisms.corrections.entries.filter(r=>r.campus===c).reduce((sum,r)=>sum+r.count,0));assert.equal(M.sunday(d,'baptisms',c,'ytd').value,corrected);assert.equal(M.sum(Array.from({length:12},(_,i)=>M.sunday(d,'baptisms',c,'m'+(i+1)).value)),corrected);}
assert.equal(d.baptisms.sundays.find(r=>r.date==='2026-08-23')?.scopes['Mint Hill'],undefined,'Source formula errors remain unreported');
assert.equal(M.sunday(d,'baptisms','Church-wide','m12').value,108);
assert.equal(M.sunday(d,'baptisms','Flowers','m7').value,0,'Retain explicit recorded zeros on baptism Sundays');
assert.equal(M.sunday(d,'visitors','Church-wide','ytd').value,4937);
assert.equal(M.sunday(d,'believers','Church-wide','ytd').value,4902);
assert.equal(M.sum(d.weeklyGT.sundays.map(r=>r.visits)),7987);
assert.equal(d.weeklyGT.source,'2026 Growth Track Reporting.xlsx','Preserve GT visit source');
assert.equal(d.weekend.source,'2026 weekend metrics-2.xlsx');
for(const [c,guests,salvations] of [['BWI',1472,1465],['Baltimore County',377,306],['North Charlotte',1196,1272],['Columbia',513,576],['Flowers',242,261],['Silver Spring',234,164],['Mint Hill',222,180],['Falls Church',264,207],['Online Community',417,471]]){assert.equal(M.sunday(d,'visitors',c,'ytd').value,guests);assert.equal(M.sunday(d,'believers',c,'ytd').value,salvations);}
for(const area of ['visitors','believers']){const whole=M.sunday(d,area,'Church-wide','ytd').value;assert.equal(M.sum(Array.from({length:12},(_,i)=>M.sunday(d,area,'Church-wide','m'+(i+1)).value)),whole);assert.equal(M.sum([...new Set(d.weekend.sundays.flatMap(r=>Object.keys(r.scopes)).filter(c=>c!=='Church-wide'))].map(c=>M.sunday(d,area,c,'ytd').value)),whole);}
for(const metric of ['guests','salvations']){assert.equal(d.weekend.ytdControl[metric].churchCell,d.weekend.ytdControl[metric].campusCellsTotal);assert.equal(M.sum(d.weekend.sundays.map(r=>r.scopes['Church-wide'][metric])),d.weekend.ytdControl[metric].churchCell);for(const [c,control] of Object.entries(d.weekend.campusYtdControls))assert.equal(M.sum(d.weekend.sundays.map(r=>r.scopes[c]?.[metric])),control[metric]);}
const F=require('../dist/report-format.js');
for(const [input,output] of [[null,'—'],[0,'0%'],[.07,'7%'],[.29,'29%'],[.297,'30%'],[.439448,'44%'],[.015,'2%'],[1,'100%']])assert.equal(F.percentCeil(input),output);
const q1=M.lifecycle(d,'Church-wide','q1');for(const k of ['guests','starts','completions','groupsList','scheduled'])assert.equal(M.sum(d.lifecycle.q1campuses.map(r=>r[k])),q1[k]);
assert.equal(q1.guests,963);assert.equal(q1.starts,149);assert.equal(q1.completions,73);
assert.equal(M.lifecycle(d,'Church-wide','q4').completed90,null);
assert.equal(M.lifecycle(d,'Church-wide','ytd').guests,3536);
assert.deepEqual(M.parseSummary('Date,Campus,Count\n2026-01-04,BWI,0','visitors'),[{date:'2026-01-04',campus:'BWI',count:0}]);
assert.throws(()=>M.parseSummary('Date,Campus,Count\n2026-02-30,BWI,3','baptisms'),/valid/);
assert.throws(()=>M.parseSummary('Date,Campus,Count\n2026-01-04,Church-wide,3','visitors'),/campus rows/);
assert.throws(()=>M.parseSummary('Date,Campus,Count\n2026-01-04,BWI,-1','believers'),/whole number/);
assert.throws(()=>M.parseSummary('Date,Campus,Count\n2026-01-04,BWI,1\n2026-01-04,BWI,2','visitors'),/combined row/);
assert.equal(M.parseSummary('Month,Campus,GTParticipants,Added\n2026-01,BWI,10,2','dream-team')[0].conversion,.2);
for(const forbidden of ['Person ID','First Name','Last Name','Email Address','Mobile Phone','Names of the people removed'])assert.ok(!JSON.stringify(d).includes('"'+forbidden+'"'));
for(const filename of ['index.html','growth-track.html']){
 const html=fs.readFileSync(path.join(__dirname,'../dist',filename),'utf8');
 for(const match of html.matchAll(/(?:src|href)="([^"#]+)"/g)){const target=match[1];if(!target.includes('://')&&!target.startsWith('./#')&&target!=='./')assert.ok(fs.existsSync(path.join(__dirname,'../dist',target)),`Missing local asset: ${target}`);}
}
console.log('Verified ministry sources, intentional Dream Team lag, unavailable-data handling, lifecycle cohorts, CSV validation, and page assets.');
