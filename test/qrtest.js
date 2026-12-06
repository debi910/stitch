// Renders QR codes from qr.js to PGM images so OpenCV can try to decode them.
const QR = require('../src/qr.js');
const fs = require('fs');
const out = process.argv[2] || '/tmp/qrout';
fs.mkdirSync(out, { recursive: true });
const cases = [];
for (const len of [5, 17, 40, 80, 120, 160, 220, 270]) {
  let s = '';
  for (let i = 0; i < len; i++) s += 'abcdefghijklmnopqrstuvwxyz0123456789:/.-_ABC'[(i * 7 + len) % 44];
  cases.push(s);
}
cases.forEach((s, i) => {
  const g = QR.encode(s), n = g.length, sc = 6, q = 4, W = (n + 2 * q) * sc;
  const px = Buffer.alloc(W * W, 255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (g[y][x])
    for (let dy = 0; dy < sc; dy++) for (let dx = 0; dx < sc; dx++)
      px[((y + q) * sc + dy) * W + (x + q) * sc + dx] = 0;
  fs.writeFileSync(`${out}/c${i}.pgm`, Buffer.concat([Buffer.from(`P5 ${W} ${W} 255\n`), px]));
  fs.writeFileSync(`${out}/c${i}.txt`, s);
  console.log(i, s.length, 'v' + (n - 17) / 4);
});
