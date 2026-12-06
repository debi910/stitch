// Measures how long the puck sits pinned (barely moving) in bot-vs-bot play on the desk layouts.
const T = require('../src/table.js');
const A = { x: 0, y: 0, r: 0, w: 390, h: 844 }, Bs = { w: 360, h: 780 };
const layouts = {
  'side by side': [A, T.stitch(A, 1, 390, 422, Bs, 3, 0, 390)],
  'end to end': [A, T.stitch(A, 2, 195, 844, Bs, 0, 180, 0)],
};
const IDLE = process.argv[3] === 'idle';
const MIN = +(process.argv[2] || 5);
for (const [name, poses] of Object.entries(layouts)) {
  const s = T.newGame(poses, 999); let stuck = 0, longest = 0, run = 0, hist = [], where = {};
  for (let f = 0; f < 60 * 60 * MIN; f++) {
    poses.forEach((_, i) => { if (i || !IDLE) T.bot(s, i, 0.55 + 0.1 * i); }); T.step(s, 1 / 60);
    hist.push([s.puck.x, s.puck.y]); if (hist.length > 60) hist.shift();
    const moved = Math.hypot(hist[0][0] - s.puck.x, hist[0][1] - s.puck.y);
    if (hist.length === 60 && moved < s.puck.r * 2 && s.wait <= 0) { stuck++; run++; longest = Math.max(longest, run);
      const k = T.inside(poses, s.puck.x, s.puck.y); where[k] = (where[k] || 0) + 1; } else run = 0;
  }
  console.log(`${name}: puck pinned ${(stuck / 60).toFixed(1)} s of ${MIN * 60} s, longest ${(longest / 60).toFixed(1)} s, by phone ${JSON.stringify(where)}, score ${s.score}`);
}
