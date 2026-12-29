const fs = require('node:fs');
const path = require('node:path');
const {parseCSV, aggregate} = require('../dist/metrics.js');
const [source, asOf] = process.argv.slice(2);
if (!source || !asOf) { console.error('Usage: node scripts/refresh-data.cjs /path/to/participant-export.csv YYYY-MM-DD'); process.exit(1); }
const data = aggregate(parseCSV(fs.readFileSync(source, 'utf8')), asOf, {validFrom: '2020-01-01'});
data.source = 'Reviewed participant CSV';
data.sourceBasis = 'Unique participants and completions, including prior-year starters. Step dates before 2020-01-01 and after the reporting cutoff are excluded.';
fs.writeFileSync(path.join(__dirname, '../dist/data.js'), 'window.GT_DATA = ' + JSON.stringify(data) + ';\n');
console.log(JSON.stringify({asOf: data.asOf, ...data.scopes['Church-wide'].ytd, quality: data.quality}));
