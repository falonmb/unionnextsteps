const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
let html = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');
html = html.replace('<link rel="stylesheet" href="styles.css">', '<style>' + fs.readFileSync(path.join(root, 'dist/styles.css'), 'utf8') + '</style>');
for (const name of ['metrics.js', 'data.js', 'app.js']) {
  const js = fs.readFileSync(path.join(root, 'dist', name), 'utf8').replace(/<\/script/gi, '<\\/script');
  html = html.replace('<script src="' + name + '"></script>', () => '<script>' + js + '</script>');
}
const output = process.argv[2];
if (!output) throw new Error('Pass the destination HTML path.');
fs.mkdirSync(path.dirname(output), {recursive: true});
fs.writeFileSync(output, html);
console.log('Saved the self-contained dashboard.');
