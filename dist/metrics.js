(function (root) {
  'use strict';
  const DAY = 86400000;
  const STEP_COLUMNS = ['Union: GT 1 :: StepONE', 'Union: GT 2 :: StepTWO', 'Union: GT 3 :: StepTHREE', 'Union: GT 4 :: StepFOUR'];
  function parseCSV(text) {
    text = text.replace(/^\uFEFF/, '');
    const lines = []; let row = [], cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (c === '"') { if (quoted && text[i + 1] === '"') { cell += '"'; i++; } else quoted = !quoted; }
      else if (c === ',' && !quoted) { row.push(cell); cell = ''; }
      else if ((c === '\n' || c === '\r') && !quoted) {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); if (row.some(x => x !== '')) lines.push(row); row = []; cell = '';
      } else cell += c;
    }
    if (quoted) throw new Error('The CSV contains an unclosed quoted field.');
    if (cell || row.length) { row.push(cell); lines.push(row); }
    if (!lines.length) throw new Error('This CSV is empty.');
    const headers = lines.shift().map(s => s.trim());
    for (const key of ['Person ID', ...STEP_COLUMNS]) if (!headers.includes(key)) throw new Error('Missing required column: ' + key);
    if (!headers.includes('Campus Name') && !headers.includes('Campus')) throw new Error('Missing Campus Name or Campus column.');
    return lines.map((r, i) => {
      if (r.length !== headers.length) throw new Error('Column count differs on CSV row ' + (i + 2) + '.');
      return Object.fromEntries(headers.map((h, j) => [h, r[j]]));
    });
  }
  function date(s) {
    if (!s || !s.trim()) return null;
    let match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
    let y, m, d;
    if (match) [, y, m, d] = match.map(Number);
    else { match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s.trim()); if (!match) throw new Error('Unsupported step date format. Use YYYY-MM-DD or MM/DD/YYYY.'); [, m, d, y] = match.map(Number); }
    const value = Date.UTC(y, m - 1, d), check = new Date(value);
    if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) throw new Error('Invalid calendar date in CSV.');
    return value;
  }
  function median(a) { if (!a.length) return null; a.sort((x, y) => x - y); const m = Math.floor(a.length / 2); return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; }
  function aggregate(rows, asOf, options = {}) {
    const end = date(asOf); if (end === null) throw new Error('Choose a report date.');
    const year = new Date(end).getUTCFullYear(), start = Date.UTC(year, 0, 1);
    const validFrom = options.validFrom ? date(options.validFrom) : null;
    const ids = new Set(); let futureDates = 0, suspectDates = 0, excludedCompletions = 0, excludedHistoricalDates = 0;
    const people = rows.map(r => {
      const id = String(r['Person ID'] || '').trim();
      if (!id) throw new Error('A participant is missing a Person ID.');
      if (ids.has(id)) throw new Error('Duplicate Person IDs found. Deduplicate the source before importing.');
      ids.add(id);
      const campus = (String(r['Campus Name'] || r.Campus || '').trim() || 'Unassigned').replace('North Meck Location - Charlotte', 'North Charlotte Location - Charlotte');
      let dates = STEP_COLUMNS.map(k => date(r[k]));
      futureDates += dates.filter(d => d !== null && d > end).length;
      suspectDates += dates.filter(d => d !== null && d < Date.UTC(2020, 0, 1)).length;
      const held = /flowers/i.test(campus) && dates.includes(Date.UTC(2001, 11, 18));
      const last = dates.every(d => d !== null) ? Math.max(...dates) : null;
      if (held && last >= start && last <= end) excludedCompletions++;
      if (validFrom !== null) { excludedHistoricalDates += dates.filter(d => d !== null && d < validFrom).length; dates = dates.map(d => d !== null && d < validFrom ? null : d); }
      const validLast = dates.every(d => d !== null) ? Math.max(...dates) : null;
      return {campus, dates, last: validLast, held};
    });
    const periods = [{id: 'ytd', label: year + ' YTD', start, end}];
    for (let q = 1; q <= 4; q++) if (Date.UTC(year, (q - 1) * 3, 1) <= end) periods.push({id: 'q' + q, label: 'Q' + q + ' ' + year, start: Date.UTC(year, (q - 1) * 3, 1), end: Math.min(end, Date.UTC(year, q * 3, 1) - DAY)});
    for (let m = 0; m < 12; m++) if (Date.UTC(year, m, 1) <= end) periods.push({id: 'm' + (m + 1), label: new Date(Date.UTC(year, m, 1)).toLocaleString('en-US', {month: 'long', timeZone: 'UTC'}) + ' ' + year, start: Date.UTC(year, m, 1), end: Math.min(end, Date.UTC(year, m + 1, 1) - DAY)});
    const campuses = [...new Set(people.map(p => p.campus))].sort();
    const scopes = {};
    for (const scope of ['Church-wide', ...campuses]) {
      const pop = scope === 'Church-wide' ? people : people.filter(p => p.campus === scope);
      scopes[scope] = {};
      for (const period of periods) {
        const active = pop.filter(p => p.dates.some(d => d !== null && d >= period.start && d <= period.end));
        const complete = pop.filter(p => !p.held && p.last !== null && p.last >= period.start && p.last <= period.end);
        const times = complete.map(p => (p.last - Math.min(...p.dates)) / DAY);
        const steps = STEP_COLUMNS.map((_, i) => pop.filter(p => p.dates[i] !== null && p.dates[i] >= period.start && p.dates[i] <= period.end).length);
        const stage = [0, 0, 0, 0]; const missing = [0, 0, 0, 0];
        for (const p of active) {
          const recorded = p.dates.map(d => d !== null && d <= period.end);
          stage[recorded.filter(Boolean).length - 1]++;
          recorded.forEach((v, i) => { if (!v) missing[i]++; });
        }
        const avgSteps = active.length ? stage.reduce((sum, n, i) => sum + n * (i + 1), 0) / active.length : null;
        const distribution = [0, 0, 0, 0, 0];
        for (const n of times) distribution[n < 30 ? 0 : n <= 60 ? 1 : n <= 90 ? 2 : n <= 180 ? 3 : 4]++;
        scopes[scope][period.id] = {
          participants: active.length, completions: complete.length,
          rate: active.length ? complete.length / active.length : null, steps, stage, missing,
          avgSteps, progression: avgSteps === null ? null : avgSteps / 4,
          medianDays: median([...times]), averageDays: times.length ? times.reduce((a, b) => a + b, 0) / times.length : null,
          distribution, priorYearCompleters: complete.filter(p => Math.min(...p.dates) < start).length
        };
      }
    }
    return {year, asOf, validFrom: options.validFrom || null, recordCount: ids.size, campuses, periods: periods.map(p => ({id: p.id, label: p.label, start: new Date(p.start).toISOString().slice(0, 10), end: new Date(p.end).toISOString().slice(0, 10)})), scopes, quality: {futureDates, suspectDates, excludedCompletions, excludedHistoricalDates}};
  }
  const api = {parseCSV, aggregate};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.GTMetrics = api;
})(globalThis);
