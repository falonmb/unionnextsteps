(function () {
  'use strict';
  let data = window.GT_DATA;
  let currentView = 'overview';
  const $ = id => document.getElementById(id);
  const n = value => value === null || value === undefined ? '—' : new Intl.NumberFormat('en-US', {maximumFractionDigits: 1}).format(value);
  const pct = value => value === null || value === undefined ? '—' : (100 * value).toFixed(1) + '%';
  const esc = text => String(text).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const shortName = name => ({'BWI Location': 'BWI', 'Baltimore County Campus': 'Baltimore County', 'Columbia Campus': 'Columbia', 'Falls Church Campus': 'Falls Church', 'Flowers Campus': 'Flowers', 'Mint Hill Campus - Charlotte': 'Mint Hill', 'North Charlotte Location - Charlotte': 'North Charlotte', 'North Meck Location - Charlotte': 'North Meck', 'Silver Spring Campus': 'Silver Spring'}[name] || name);
  const readableDate = (d, options = {}) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC', ...options});
  function selected() { return {scope: $('campus').value, period: $('period').value}; }
  function periodLabel(id) {
    const p = data.periods.find(p => p.id === id);
    return p.label.replace(' ' + data.year, '') + ((new Date(p.end + 'T00:00:00Z').getUTCDate() < new Date(Date.UTC(data.year, id.startsWith('m') ? +id.slice(1) : id.startsWith('q') ? +id.slice(1) * 3 : 12, 0)).getUTCDate() && p.end === data.asOf) ? ' · through ' + readableDate(data.asOf, {year: undefined}) : '');
  }
  function mountFilters() {
    const old = selected();
    $('campus').replaceChildren(...['Church-wide', ...data.campuses].map(name => new Option(shortName(name), name)));
    if (data.scopes[old.scope]) $('campus').value = old.scope;
    $('period').replaceChildren(...data.periods.map(p => new Option(periodLabel(p.id), p.id)));
    if (data.periods.some(p => p.id === old.period)) $('period').value = old.period;
    $('asof').textContent = readableDate(data.asOf, {month: 'long'});
    $('sidebar-year').textContent = data.year;
    $('asof-input').value = data.asOf;
  }
  function barRows(labels, values, target) {
    const max = Math.max(...values, 1);
    $(target).innerHTML = labels.map((label, i) => `<div class="bar-row"><span class="bar-label">${esc(label)}</span><div class="bar-track"><div class="bar-fill" style="width:${values[i] / max * 100}%"></div></div><span class="bar-value">${n(values[i])}</span></div>`).join('');
  }
  function lineChart(scope, period) {
    const months = data.periods.filter(p => p.id.startsWith('m'));
    const series = months.map(p => data.scopes[scope][p.id]);
    const w = Math.max(300, $('trend-chart').clientWidth || 1060), h = w < 500 ? 230 : 282, left = 42, right = 16, top = 18, bottom = 36;
    const highest = Math.max(1, ...series.flatMap(v => [v.participants, v.completions]));
    const increment = Math.pow(10, Math.floor(Math.log10(highest)) - 1) * (highest > 500 ? 25 : 20);
    const max = Math.max(increment, Math.ceil(highest / increment) * increment);
    const x = i => left + i / Math.max(months.length - 1, 1) * (w - left - right);
    const y = v => top + (1 - v / max) * (h - top - bottom);
    let svg = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="chart-title chart-desc"><title id="chart-title">Monthly participation and completions for ${esc(shortName(scope))}</title><desc id="chart-desc">The exact values are available in the monthly detail table below.</desc>`;
    if (period.startsWith('m')) { const i = months.findIndex(p => p.id === period); if (i >= 0) svg += `<rect x="${x(i) - 17}" y="${top - 5}" width="34" height="${h - top - bottom + 10}" rx="5" fill="#fbecea"/>`; }
    for (let i = 0; i <= 4; i++) {
      const val = max * i / 4;
      svg += `<line x1="${left}" x2="${w - right}" y1="${y(val)}" y2="${y(val)}" stroke="#eeeff2" ${i ? 'stroke-dasharray="3 5"' : ''}/><text x="${left - 12}" y="${y(val) + 4}" text-anchor="end" fill="#989ca5" font-size="12">${Math.round(val)}</text>`;
    }
    for (const [key, color] of [['participants', '#272c35'], ['completions', '#da3c36']]) {
      const points = series.map((s, i) => [x(i), y(s[key])]);
      if (key === 'participants') svg += `<path d="M ${x(0)},${y(0)} L ${points.map(p => p.join(',')).join(' L ')} L ${x(points.length - 1)},${y(0)} Z" fill="#272c35" opacity=".035"/>`;
      svg += `<polyline points="${points.map(p => p.join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/>`;
      points.forEach((p, i) => { svg += `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="white" stroke="${color}" stroke-width="2"><title>${esc(months[i].label)}: ${n(series[i][key])} ${key}</title></circle>`; });
    }
    months.forEach((p, i) => { if (w < 550 && i % 2 && i !== months.length - 1) return; svg += `<text x="${x(i)}" y="${h - 7}" text-anchor="middle" fill="#767b85" font-size="12">${p.label.slice(0, 3)}</text>`; });
    $('trend-chart').innerHTML = svg + '</svg>';
    const annual = data.scopes[scope].ytd;
    $('trend-context').textContent = `${n(annual.participants)} unique participants · ${n(annual.completions)} completions in ${data.year} YTD`;
  }
  function render() {
    const {scope, period} = selected(), m = data.scopes[scope][period], p = data.periods.find(p => p.id === period);
    $('filter-title').textContent = shortName(scope);
    $('filter-dates').textContent = `${readableDate(p.start)} – ${readableDate(p.end)}`;
    document.querySelectorAll('.selected-period').forEach(el => el.textContent = periodLabel(period));
    $('k-participants').textContent = n(m.participants);
    $('k-completions').textContent = n(m.completions);
    $('k-prior').textContent = `${n(m.priorYearCompleters)} started before ${data.year}`;
    $('k-rate').textContent = pct(m.rate);
    $('k-median').innerHTML = n(m.medianDays) + (m.medianDays === null ? '' : ' <small>days</small>');
    lineChart(scope, period);
    barRows(['Step 1', 'Step 2', 'Step 3', 'Step 4'], m.steps, 'steps-chart');
    const summaryRows = periods => periods.map(p => {
      const s = data.scopes[scope][p.id];
      return `<tr ${p.id === period ? 'class="row-highlight"' : ''}><td>${esc(periodLabel(p.id))}</td><td>${n(s.participants)}</td><td>${n(s.completions)}</td><td>${pct(s.rate)}</td></tr>`;
    }).join('');
    $('quarter-rows').innerHTML = summaryRows(data.periods.filter(p => p.id.startsWith('q')));
    $('month-rows').innerHTML = data.periods.filter(p => p.id.startsWith('m')).map(p => {
      const s = data.scopes[scope][p.id];
      return `<tr ${p.id === period ? 'class="row-highlight"' : ''}><td>${esc(periodLabel(p.id))}</td><td>${n(s.participants)}</td><td>${n(s.completions)}</td><td>${pct(s.rate)}</td>${s.steps.map(v => '<td>' + n(v) + '</td>').join('')}</tr>`;
    }).join('');
    const campuses = [...data.campuses].sort((a, b) => data.scopes[b][period].participants - data.scopes[a][period].participants);
    $('campus-rows').innerHTML = [...campuses, 'Church-wide'].map(campus => {
      const s = data.scopes[campus][period];
      return `<tr class="${campus === 'Church-wide' ? 'total-row' : campus === scope ? 'row-highlight' : ''}"><td><button class="table-campus" data-campus="${esc(campus)}">${esc(shortName(campus))}</button></td><td>${n(s.participants)}</td><td>${n(s.completions)}</td><td>${pct(s.rate)}</td>${s.steps.map(v => '<td>' + n(v) + '</td>').join('')}</tr>`;
    }).join('');
    $('progression').textContent = pct(m.progression);
    $('average-steps').textContent = n(m.avgSteps) + ' of 4 steps recorded';
    $('progression-bar').style.width = (m.progression || 0) * 100 + '%';
    barRows(['1 step', '2 steps', '3 steps', '4 steps'], m.stage, 'stage-chart');
    $('time-median').textContent = n(m.medianDays);
    $('time-average').textContent = n(m.averageDays);
    barRows(['<30 days', '30–60', '61–90', '91–180', '181+'], m.distribution, 'time-chart');
    barRows(['Step 1', 'Step 2', 'Step 3', 'Step 4'], m.missing, 'missing-chart');
    $('quality-summary').textContent = `Source check: ${n(data.recordCount)} unique Person IDs. ${n(data.quality.futureDates)} dates after the report cutoff are excluded from activity. ${data.validFrom ? n(data.quality.excludedHistoricalDates)+' dates before '+data.validFrom+' are excluded under the workbook source rule.' : n(data.quality.suspectDates)+' dates before 2020 warrant review.'} ${n(data.quality.excludedCompletions)} known Flowers completion record is held pending date correction. ${data.sourceBasis || ''}`;
    if ($('gt-source-alert')) { $('gt-source-alert').hidden = !data.quality.summaryConflict; $('gt-source-alert').textContent = data.quality.summaryConflict || ''; }
    document.querySelectorAll('.view').forEach(el => el.hidden = el.id !== 'view-' + currentView);
    document.querySelectorAll('.nav-item').forEach(el => { const active = el.dataset.view === currentView; el.classList.toggle('active', active); if (active) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current'); });
  }
  function download(rows, name) {
    const content = '\uFEFF' + rows.map(row => row.map(v => '"' + String(v === null ? '' : v).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob([content], {type: 'text/csv;charset=utf-8'}));
    a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  function init() {
    mountFilters(); render();
    $('campus').addEventListener('change', render); $('period').addEventListener('change', render);
    let resizeTimer; window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(render, 120); });
    document.querySelectorAll('.nav-item').forEach(el => el.addEventListener('click', () => { currentView = el.dataset.view; render(); }));
    document.querySelector('.brand').addEventListener('click', e => { e.preventDefault(); currentView = 'overview'; render(); });
    $('reset').addEventListener('click', () => { $('campus').value = 'Church-wide'; $('period').value = 'ytd'; render(); });
    $('campus-rows').addEventListener('click', e => { const button = e.target.closest('[data-campus]'); if (!button) return; $('campus').value = button.dataset.campus; currentView = 'overview'; render(); });
    $('update-button').addEventListener('click', () => { $('import-error').textContent = ''; $('update-dialog').showModal(); });
    $('csv-file').addEventListener('change', () => { const match = /((?:19|20)\d\d-\d\d-\d\d)(?:\(\d+\))?\.csv$/i.exec($('csv-file').files[0]?.name || ''); if (match) $('asof-input').value = match[1]; });
    $('import-button').addEventListener('click', async e => {
      e.preventDefault(); const file = $('csv-file').files[0]; $('import-error').textContent = '';
      if (!file) { $('import-error').textContent = 'Choose a participant CSV first.'; return; }
      $('import-button').disabled = true;
      try {
        const next = GTMetrics.aggregate(GTMetrics.parseCSV(await file.text()), $('asof-input').value, {validFrom:data.validFrom});
        data = next; mountFilters(); render(); $('update-dialog').close(); $('status').textContent = 'Dashboard refreshed for this session. Commit a refreshed aggregate data file to update the published version.';
      } catch (error) { $('import-error').textContent = error.message; }
      finally { $('import-button').disabled = false; }
    });
    $('export-button').addEventListener('click', () => {
      const {period} = selected();
      const rows = [['Campus', 'Period', 'Through', 'Unique participants', 'Completions', 'Completion / participation', 'Step 1', 'Step 2', 'Step 3', 'Step 4', 'Prior-year completers', 'Median days']];
      for (const scope of ['Church-wide', ...data.campuses]) { const m = data.scopes[scope][period]; rows.push([shortName(scope), periodLabel(period), data.periods.find(p => p.id === period).end, m.participants, m.completions, pct(m.rate), ...m.steps, m.priorYearCompleters, m.medianDays]); }
      download(rows, `Growth_Track_Campuses_${data.year}_${period}.csv`);
    });
    $('monthly-export').addEventListener('click', () => {
      const {scope} = selected();
      const rows = [['Campus', 'Month', 'Unique participants', 'Completions', 'Completion / participation', 'Step 1', 'Step 2', 'Step 3', 'Step 4']];
      for (const p of data.periods.filter(p => p.id.startsWith('m'))) { const m = data.scopes[scope][p.id]; rows.push([shortName(scope), p.label, m.participants, m.completions, pct(m.rate), ...m.steps]); }
      download(rows, `Growth_Track_Monthly_${data.year}.csv`);
    });
  }
  init();
})();
