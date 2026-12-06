// Inlines src/qr.js and src/pair.js into single-file HTML pages and reports sizes.
const fs = require('fs'), p = require('path');
const r = f => fs.readFileSync(p.join(__dirname, f), 'utf8');
for (const [src, out] of [['src/linktest.html', 'linktest.html'], ['src/game.html', 'index.html']]) {
  const html = r(src).replace('/*QR*/', () => r('src/qr.js')).replace('/*PAIR*/', () => r('src/pair.js')).replace('/*TABLE*/', () => r('src/table.js'));
  fs.writeFileSync(p.join(__dirname, out), html);
  console.log(out, Buffer.byteLength(html), 'bytes');
}
