/* Tiny QR encoder: byte mode, error level L, versions 1-10 (up to 271 bytes). Returns a 2D boolean grid. */
(function (root) {
  'use strict';
  // [total codewords, ec per block, blocks in group1, data cw g1, blocks g2, data cw g2]
  var V = [0, [26, 7, 1, 19, 0, 0], [44, 10, 1, 34, 0, 0], [70, 15, 1, 55, 0, 0], [100, 20, 1, 80, 0, 0], [134, 26, 1, 108, 0, 0],
    [172, 18, 2, 68, 0, 0], [196, 20, 2, 78, 0, 0], [242, 24, 2, 97, 0, 0], [292, 30, 2, 116, 0, 0], [346, 18, 2, 68, 2, 69]];
  var ALIGN = [0, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  var EXP = [], LOG = [];
  (function () { var x = 1; for (var i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11D; } for (i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; })();
  function mul(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }
  function rsGen(n) { var g = [1]; for (var i = 0; i < n; i++) { var ng = []; for (var j = 0; j <= g.length; j++) ng[j] = (g[j] || 0) ^ mul(g[j - 1] || 0, EXP[i]); g = ng; } return g; }
  function rsRem(data, n) { var g = rsGen(n), r = data.concat(new Array(n).fill(0)); for (var i = 0; i < data.length; i++) { var c = r[i]; if (c) for (var j = 0; j < g.length; j++) r[i + j] ^= mul(g[j], c); } return r.slice(data.length); }
  function bch(v, poly, bits) { var p = poly, deg = 0; while (p >> deg) deg++; deg--; var x = v << deg; for (var i = bits + deg - 1; i >= deg; i--) if ((x >> i) & 1) x ^= poly << (i - deg); return (v << deg) | x; }

  function encode(bytes) {
    if (typeof bytes === 'string') bytes = Array.from(new TextEncoder().encode(bytes));
    var ver, v;
    for (ver = 1; ver <= 10; ver++) { v = V[ver]; var cap = v[2] * v[3] + v[4] * v[5]; if (cap * 8 >= 4 + (ver < 10 ? 8 : 16) + bytes.length * 8) break; }
    if (ver > 10) throw new Error('QR: data too long');
    var dataCw = v[2] * v[3] + v[4] * v[5], bits = [];
    function put(val, n) { for (var i = n - 1; i >= 0; i--) bits.push((val >> i) & 1); }
    put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); bytes.forEach(function (b) { put(b, 8); });
    put(0, Math.min(4, dataCw * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    var cw = []; for (var i = 0; i < bits.length; i += 8) { var b = 0; for (var j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; cw.push(b); }
    for (var pad = 0xEC; cw.length < dataCw; pad ^= 0xEC ^ 0x11) cw.push(pad);
    // split into blocks, add EC, interleave
    var blocks = [], ecs = [], k = 0;
    for (i = 0; i < v[2] + v[4]; i++) { var len = i < v[2] ? v[3] : v[5]; var blk = cw.slice(k, k + len); k += len; blocks.push(blk); ecs.push(rsRem(blk, v[1])); }
    var out = [], maxLen = Math.max(v[3], v[5]);
    for (i = 0; i < maxLen; i++) blocks.forEach(function (bl) { if (i < bl.length) out.push(bl[i]); });
    for (i = 0; i < v[1]; i++) ecs.forEach(function (e) { out.push(e[i]); });

    var size = ver * 4 + 17, M = [], F = [];
    for (i = 0; i < size; i++) { M.push(new Array(size).fill(false)); F.push(new Array(size).fill(false)); }
    function set(x, y, d) { M[y][x] = d; F[y][x] = true; }
    function finder(cx, cy) { for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= size || y >= size) continue; var d = Math.max(Math.abs(dx), Math.abs(dy)); set(x, y, d !== 2 && d !== 4); } }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    for (i = 8; i < size - 8; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); }
    var al = ALIGN[ver];
    al.forEach(function (ay, a) { al.forEach(function (ax, b) { if ((a === 0 && b === 0) || (a === 0 && b === al.length - 1) || (a === al.length - 1 && b === 0)) return;
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }); });
    function format(mask) {
      var f = bch((1 << 3) | mask, 0x537, 5) ^ 0x5412; // level L = 01
      for (var i = 0; i <= 5; i++) set(8, i, (f >> i) & 1); set(8, 7, (f >> 6) & 1); set(8, 8, (f >> 7) & 1); set(7, 8, (f >> 8) & 1);
      for (i = 9; i < 15; i++) set(14 - i, 8, (f >> i) & 1);
      for (i = 0; i < 8; i++) set(size - 1 - i, 8, (f >> i) & 1);
      for (i = 8; i < 15; i++) set(8, size - 15 + i, (f >> i) & 1);
      set(8, size - 8, true);
    }
    format(0);
    if (ver >= 7) { var vi = bch(ver, 0x1F25, 6); for (i = 0; i < 18; i++) { var bit = (vi >> i) & 1, a1 = size - 11 + (i % 3), b1 = Math.floor(i / 3); set(a1, b1, bit); set(b1, a1, bit); } }
    // place data
    var allBits = []; out.forEach(function (c) { for (var j = 7; j >= 0; j--) allBits.push((c >> j) & 1); });
    var bi = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) for (j = 0; j < 2; j++) {
        var x = right - j, upward = ((right + 1) & 2) === 0, y = upward ? size - 1 - vert : vert;
        if (!F[y][x] && bi < allBits.length) M[y][x] = !!allBits[bi++]; else if (!F[y][x]) M[y][x] = false;
      }
    }
    var MASKS = [function (x, y) { return (x + y) % 2 === 0; }, function (x, y) { return y % 2 === 0; }, function (x) { return x % 3 === 0; }, function (x, y) { return (x + y) % 3 === 0; },
      function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; }, function (x, y) { return x * y % 2 + x * y % 3 === 0; },
      function (x, y) { return (x * y % 2 + x * y % 3) % 2 === 0; }, function (x, y) { return ((x + y) % 2 + x * y % 3) % 2 === 0; }];
    function applyMask(m) { for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) if (!F[y][x] && MASKS[m](x, y)) M[y][x] = !M[y][x]; }
    function penalty() { var p = 0, dark = 0, x, y, run;
      for (y = 0; y < size; y++) { run = 1; for (x = 1; x < size; x++) { if (M[y][x] === M[y][x - 1]) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
      for (x = 0; x < size; x++) { run = 1; for (y = 1; y < size; y++) { if (M[y][x] === M[y - 1][x]) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
      for (y = 0; y < size - 1; y++) for (x = 0; x < size - 1; x++) { var c = M[y][x]; if (c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) p += 3; }
      for (y = 0; y < size; y++) for (x = 0; x < size; x++) if (M[y][x]) dark++;
      return p + Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10; }
    var best = 0, bestP = Infinity;
    for (var m = 0; m < 8; m++) { applyMask(m); format(m); var pp = penalty(); if (pp < bestP) { bestP = pp; best = m; } applyMask(m); }
    applyMask(best); format(best);
    return M;
  }
  function toCanvas(grid, canvas, scale) {
    var n = grid.length, q = 4, s = scale || 6; canvas.width = canvas.height = (n + 2 * q) * s;
    var g = canvas.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, canvas.width, canvas.height); g.fillStyle = '#000';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (grid[y][x]) g.fillRect((x + q) * s, (y + q) * s, s, s);
    return canvas;
  }
  var Q = { encode: encode, toCanvas: toCanvas };
  if (typeof module !== 'undefined' && module.exports) module.exports = Q; else root.QR = Q;
})(this);
