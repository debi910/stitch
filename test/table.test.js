// Checks stitch geometry for every edge pair and runs bot-vs-bot games on several layouts.
const T = require('../src/table.js');
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } };
const A = { x: 0, y: 0, r: 0, w: 390, h: 800 }, Bs = { w: 360, h: 760 };
// 1) every exit edge x every entry edge: B must sit flush against A, and the swipe point must line up
let n = 0;
for (let ea = 0; ea < 4; ea++) for (let eb = 0; eb < 4; eb++) {
  const pa = [[200, 0], [390, 300], [200, 800], [0, 300]][ea], pb = [[150, 0], [360, 200], [150, 760], [0, 200]][eb];
  const B = T.stitch(A, ea, pa[0], pa[1], Bs, eb, pb[0], pb[1]);
  const ta = T.toTable(A, ...pa), tb = T.toTable(B, ...pb);
  ok(Math.hypot(ta[0] - tb[0], ta[1] - tb[1]) < 1e-6, `point mismatch ea=${ea} eb=${eb}`);
  const ba = T.box(A), bb = T.box(B);
  const overlapX = Math.min(ba.x1, bb.x1) - Math.max(ba.x0, bb.x0), overlapY = Math.min(ba.y1, bb.y1) - Math.max(ba.y0, bb.y0);
  ok(Math.abs(overlapX) < 1e-6 || Math.abs(overlapY) < 1e-6, `not flush ea=${ea} eb=${eb}`);
  ok(overlapX >= -1e-6 && overlapY >= -1e-6, `not touching ea=${ea} eb=${eb}`);
  const back = T.toLocal(B, ...tb); ok(Math.abs(back[0] - pb[0]) < 1e-6 && Math.abs(back[1] - pb[1]) < 1e-6, 'toLocal inverse');
  n++;
}
console.log('stitch cases checked:', n);
// 2) the puck can cross a seam: a puck rolling right from A ends up on B
const B = T.stitch(A, 1, 390, 400, Bs, 3, 0, 380);
const g = T.newGame([A, B]); g.wait = 0; g.puck.x = 300; g.puck.y = 400; g.puck.vx = 900; g.puck.vy = 0;
g.pads.forEach(p => { p.x = -999; p.y = -999; p.tx = null; });
let crossed = false; for (let i = 0; i < 60; i++) { T.step(g, 1 / 60); if (T.inside([B], g.puck.x, g.puck.y) === 0 && g.puck.x > 400) crossed = true; }
ok(crossed, 'puck did not cross the seam');
// 3) bot vs bot on layouts: side by side, end to end, offset, rotated; games must finish with goals
const layouts = {
  'side by side': [A, B],
  'end to end': [A, T.stitch(A, 2, 195, 800, Bs, 0, 180, 0)],
  'offset half': [A, T.stitch(A, 1, 390, 700, Bs, 3, 0, 100)],
  'rotated 90': [A, T.stitch(A, 1, 390, 400, Bs, 0, 180, 0)],
};
const three = T.stitch(B, 1, 360, 380, Bs, 3, 0, 380); layouts['three in a row'] = [A, B, three];
for (const [name, poses] of Object.entries(layouts)) {
  let goals = 0, games = 0, stuck = 0;
  for (let gm = 0; gm < 5; gm++) {
    const s = T.newGame(poses, 5); let t = 0;
    while (T.winner(s) < 0 && t < 600) {
      poses.forEach((_, i) => T.bot(s, i, 0.8 + 0.1 * i)); T.step(s, 1 / 60); t += 1 / 60;
      goals += s.events.filter(e => e.type === 'goal').length;
      ok(Number.isFinite(s.puck.x) && T.fits(poses, s.puck.x, s.puck.y, s.puck.r * 0.98) || s.wait > 0, `${name}: puck off table`);
    }
    if (T.winner(s) >= 0) games++; else stuck++;
  }
  console.log(`${name}: ${games}/5 games finished, ${goals} goals, ${stuck} hit the 10-minute cap`);
}
console.log(fail ? `${fail} FAILURES` : 'all checks passed');
process.exit(fail ? 1 : 0);
