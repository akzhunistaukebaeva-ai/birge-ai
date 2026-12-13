// public/illustrations ішіндегі суреттер тізімін manifest.json-ға жазады.
// Жаңа сурет қосқаннан кейін: npm run illustrations (build кезінде өзі орындалады).
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve('public/illustrations');
const ok = /\.(webp|png|jpe?g|avif|svg)$/i;
const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (ok.test(e.name)) files.push(path.relative(root, p).split(path.sep).join('/'));
  }
})(root);
files.sort();
fs.writeFileSync(path.join(root, 'manifest.json'), JSON.stringify({ generated: new Date().toISOString(), files }, null, 2));
console.log(`[illustrations] ${files.length} сурет тіркелді`);
