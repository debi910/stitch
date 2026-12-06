// Inlines src/qr.js and src/pair.js into single-file HTML pages and reports sizes.
const fs = require('fs'), p = require('path');
const r = f => fs.readFileSync(p.join(__dirname, f), 'utf8');
for (const [src, out] of [['src/linktest.html', 'linktest.html'], ['src/game.html', 'index.html']]) {
  const build = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  let html = r(src).replace('/*BUILD*/', build).replace('/*QR*/', () => r('src/qr.js')).replace('/*PAIR*/', () => r('src/pair.js')).replace('/*TABLE*/', () => r('src/table.js'));
  // light squeeze: drop indentation and whole-line // comments (keeps code readable in src/)
  html = html.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('//')).join('\n');
  fs.writeFileSync(p.join(__dirname, out), html);
  console.log(out, Buffer.byteLength(html), 'bytes');
}
