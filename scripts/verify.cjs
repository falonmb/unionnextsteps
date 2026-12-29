const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {aggregate, parseCSV} = require('../dist/metrics.js');
const box = {window: {}}; vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname, '../dist/data.js'), 'utf8'), box);
const data = JSON.parse(JSON.stringify(box.window.GT_DATA));
for (const period of data.periods) {
  const church = data.scopes['Church-wide'][period.id];
  for (const key of ['participants', 'completions', 'priorYearCompleters']) assert.equal(data.campuses.reduce((sum, c) => sum + data.scopes[c][period.id][key], 0), church[key], `${period.id}: ${key} campus reconciliation`);
  for (let step = 0; step < 4; step++) assert.equal(data.campuses.reduce((sum, c) => sum + data.scopes[c][period.id].steps[step], 0), church.steps[step]);
  assert.ok(church.completions <= church.participants);
  assert.equal(church.stage.reduce((a, b) => a + b, 0), church.participants);
  assert.equal(church.distribution.reduce((a, b) => a + b, 0), church.completions);
}
assert.equal(data.periods.filter(p => p.id.startsWith('m')).reduce((s, p) => s + data.scopes['Church-wide'][p.id].completions, 0), data.scopes['Church-wide'].ytd.completions);
if (data.asOf === '2026-12-29' && data.source === '2026_GT_DT_Dashboard.xlsx') {
  const expected = data.source === '2026_GT_DT_Dashboard.xlsx' ? {ytd:[3914,1720],q1:[1234,519],q2:[919,258],q3:[1102,349],q4:[1286,594],m11:[298,56],m12:[322,73]} : {ytd: [3910, 1717], q1: [1232, 517], q2: [917, 256], q3: [1102, 349], q4: [1286, 595], m11: [298, 56], m12: [322, 74]};
  for (const [id, [p, c]] of Object.entries(expected)) { assert.equal(data.scopes['Church-wide'][id].participants, p); assert.equal(data.scopes['Church-wide'][id].completions, c); }
}
const columns = ['Union: GT 1 :: StepONE', 'Union: GT 2 :: StepTWO', 'Union: GT 3 :: StepTHREE', 'Union: GT 4 :: StepFOUR'];
const person = (id, dates, campus = 'Test Campus') => ({'Person ID': id, 'Campus Name': campus, ...Object.fromEntries(columns.map((k, i) => [k, dates[i] || '']))});
const fixture = [person('a', ['2025-12-07', '2026-01-11', '2026-01-18', '2026-01-25']), person('b', ['2026-02-01', '2026-01-04', '2026-01-11', '2026-01-18']), person('c', ['2026-12-31', '', '', '']), person('d', ['2026-03-31', '2026-04-01', '', ''])];
const output = aggregate(fixture, '2026-12-29').scopes['Church-wide'];
assert.equal(output.m1.participants, 2); assert.equal(output.m1.completions, 1);
assert.equal(output.m2.completions, 1); assert.equal(output.ytd.priorYearCompleters, 1);
assert.equal(output.q1.participants, 3); assert.equal(output.q2.participants, 1); assert.equal(output.ytd.participants, 3);
assert.throws(() => aggregate([fixture[0], fixture[0]], '2026-12-29'), /Duplicate/);
assert.throws(() => aggregate([person('x', ['2026-02-30'])], '2026-12-29'), /Invalid/);
const header = ['Person ID', 'Campus', ...columns].join(',');
assert.equal(parseCSV(header + '\r\n1,"Test, Campus",2026-01-01,,,')[0].Campus, 'Test, Campus');
assert.throws(() => parseCSV('id,name\n1,A'), /Missing required/);
const json = JSON.stringify(data);
for (const field of ['First Name', 'Last Name', 'Person ID', 'Home Email', 'Mobile Phone', 'Medical Notes', 'Prayer Request']) assert.ok(!json.includes('"' + field + '"'), 'Published aggregate must not contain person-level fields');
console.log('Verified all campus/period reconciliations, source controls, prior-year/out-of-order logic, CSV parsing, duplicate detection, and aggregate-only data.');
require('./verify-hub.cjs');
