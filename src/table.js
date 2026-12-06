// Stitch table engine: phone poses on a shared table, stitching from a swipe,
// and air hockey physics on the union of phone screens. No DOM, no network.
(function (root) {
  // Edges: 0 top, 1 right, 2 bottom, 3 left. Rotation r = quarter turns clockwise.
  var N = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  function rot(r, x, y) { // rotate (x,y) by r quarter turns clockwise (screen coords, y down)
    for (var i = 0; i < (r & 3); i++) { var t = x; x = -y; y = t; }
    return [x, y];
  }
  // Pose: {x, y, r, w, h}. toTable maps a local screen point into the table frame.
  function toTable(p, lx, ly) { var v = rot(p.r, lx, ly); return [p.x + v[0], p.y + v[1]]; }
  function toLocal(p, tx, ty) { return rot(4 - (p.r & 3), tx - p.x, ty - p.y); }
  // Table-frame bounding box of a phone.
  function box(p) {
    var a = toTable(p, 0, 0), b = toTable(p, p.w, p.h);
    return { x0: Math.min(a[0], b[0]), y0: Math.min(a[1], b[1]), x1: Math.max(a[0], b[0]), y1: Math.max(a[1], b[1]) };
  }
  // Which edge (and how close) a local point is to.
  function nearEdge(w, h, x, y) {
    var d = [y, w - x, h - y, x], e = 0;
    for (var i = 1; i < 4; i++) if (d[i] < d[e]) e = i;
    return { edge: e, dist: d[e] };
  }
  // Place phone B so the swipe that left A at local point (ax,ay) on edge ea
  // continues on B at local point (bx,by) entering through edge eb.
  function stitch(A, ea, ax, ay, B, eb, bx, by) {
    var dir = (ea + A.r) & 3;                // table direction the finger left A
    var r = (dir + 2 - eb + 8) & 3;          // B's entry edge must face back at A
    var t = toTable(A, ax, ay), v = rot(r, bx, by);
    // snap: the touch points are rarely exactly on the edge, so slide B flush against A
    var p = { x: t[0] - v[0], y: t[1] - v[1], r: r, w: B.w, h: B.h };
    var ba = box(A), bb = box(p);
    if (dir === 1) p.x += ba.x1 - bb.x0; else if (dir === 3) p.x += ba.x0 - bb.x1;
    else if (dir === 2) p.y += ba.y1 - bb.y0; else p.y += ba.y0 - bb.y1;
    return p;
  }
  function inside(poses, x, y) {
    for (var i = 0; i < poses.length; i++) {
      var b = box(poses[i]);
      if (x >= b.x0 - 0.01 && x <= b.x1 + 0.01 && y >= b.y0 - 0.01 && y <= b.y1 + 0.01) return i;
    }
    return -1;
  }
  // A disc fits if its centre and 8 rim points all lie on some screen.
  function fits(poses, x, y, rad) {
    if (inside(poses, x, y) < 0) return false;
    for (var k = 0; k < 8; k++) {
      var a = k * Math.PI / 4;
      if (inside(poses, x + Math.cos(a) * rad, y + Math.sin(a) * rad) < 0) return false;
    }
    return true;
  }
  // Goal of a phone: the middle of the edge facing away from its first neighbour.
  function goals(poses) {
    var cx = 0, cy = 0;
    poses.forEach(function (p) { var b = box(p); cx += (b.x0 + b.x1) / 2; cy += (b.y0 + b.y1) / 2; });
    cx /= poses.length; cy /= poses.length;
    return poses.map(function (p) {
      var b = box(p), mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2, dx = mx - cx, dy = my - cy, g;
      if (Math.abs(dx) * (b.y1 - b.y0) >= Math.abs(dy) * (b.x1 - b.x0)) { // left or right side
        var gw = (b.y1 - b.y0) * 0.42; g = { x0: dx > 0 ? b.x1 : b.x0, x1: dx > 0 ? b.x1 : b.x0, y0: my - gw / 2, y1: my + gw / 2, n: dx > 0 ? 1 : 3 };
      } else {
        var gh = (b.x1 - b.x0) * 0.42; g = { y0: dy > 0 ? b.y1 : b.y0, y1: dy > 0 ? b.y1 : b.y0, x0: mx - gh / 2, x1: mx + gh / 2, n: dy > 0 ? 2 : 0 };
      }
      return g;
    });
  }
  // Game state for air hockey on any stitched table.
  function newGame(poses, target) {
    var s = { poses: poses, goals: goals(poses), target: target || 7, score: poses.map(function () { return 0; }),
      puck: { x: 0, y: 0, vx: 0, vy: 0, r: 0 }, pads: [], t: 0, last: -1, wait: 0, events: [], freeze: 0,
      stats: poses.map(function () { return { shots: 0, goals: 0 }; }) };
    var m = 1e9; poses.forEach(function (p) { m = Math.min(m, p.w, p.h); });
    s.puck.r = m * 0.055; s.padR = m * 0.085;
    poses.forEach(function (p, i) { var c = toTable(p, p.w / 2, p.h / 2), g = s.goals[i];
      var gx = (g.x0 + g.x1) / 2, gy = (g.y0 + g.y1) / 2;
      s.pads.push({ x: (c[0] + gx) / 2, y: (c[1] + gy) / 2, vx: 0, vy: 0, tx: null, ty: null }); });
    serve(s, -1);
    return s;
  }
  function serve(s, loser) {
    var i = loser >= 0 ? loser : 0, p = s.poses[i], c = toTable(p, p.w / 2, p.h / 2);
    s.puck.x = c[0] + (Math.random() - 0.5) * p.w * 0.3; s.puck.y = c[1] + (Math.random() - 0.5) * p.h * 0.2; s.puck.vx = s.puck.vy = 0; s.wait = loser >= 0 ? 1.1 : 0.6; s.last = -1; s.anchor = null; s.rally = 0; s.bank = 0; s.seams = 0; s.on = i;
  }
  // Move paddle i toward a table-frame target, staying on its own phone.
  function aim(s, i, x, y) { s.pads[i].tx = x; s.pads[i].ty = y; }
  function clampToPhone(s, i, pd) {
    var b = box(s.poses[i]), r = s.padR;
    pd.x = Math.max(b.x0 + r, Math.min(b.x1 - r, pd.x)); pd.y = Math.max(b.y0 + r, Math.min(b.y1 - r, pd.y));
  }
  function step(s, dt) {
    s.t += dt; s.events.length = 0;
    s.pads.forEach(function (pd, i) {
      var ox = pd.x, oy = pd.y;
      if (pd.tx != null) {
        // a paddle steered from another phone arrives in uneven bursts over Wi-Fi: glide toward it
        if (pd.sm) { var f = Math.min(1, dt * 45); pd.x += (pd.tx - pd.x) * f; pd.y += (pd.ty - pd.y) * f; }
        else { pd.x = pd.tx; pd.y = pd.ty; }
        clampToPhone(s, i, pd);
      }
      pd.vx = (pd.x - ox) / dt; pd.vy = (pd.y - oy) / dt;
    });
    if (s.wait > 0) { s.wait -= dt; return s; }
    if (s.freeze > 0) { s.freeze -= dt; return s; } // hit-stop: the puck hangs for a beat on big hits
    var maxV = s.padR * 40;
    var P = s.puck, sub = Math.max(1, Math.ceil(Math.hypot(P.vx, P.vy) * dt / (P.r * 0.5)));
    for (var k = 0; k < sub; k++) {
      var h = dt / sub, nx = P.x + P.vx * h, ny = P.y + P.vy * h;
      // goals: crossing a goal mouth scores for everyone else
      for (var g = 0; g < s.goals.length; g++) {
        var G = s.goals[g], hit = false;
        var R = P.r * 0.9; // puck counts once most of it is over the goal line
        if (G.n === 1) hit = nx + R >= G.x0 && ny > G.y0 && ny < G.y1;
        else if (G.n === 3) hit = nx - R <= G.x0 && ny > G.y0 && ny < G.y1;
        else if (G.n === 2) hit = ny + R >= G.y0 && nx > G.x0 && nx < G.x1;
        else hit = ny - R <= G.y0 && nx > G.x0 && nx < G.x1;
        if (hit) {
          var scorer = s.last >= 0 && s.last !== g ? s.last : -1;
          for (var j = 0; j < s.score.length; j++) if (j !== g && (scorer < 0 || j === scorer)) s.score[j]++;
          if (scorer >= 0) s.stats[scorer].goals++;
          s.events.push({ type: 'goal', against: g, by: scorer, x: nx, y: ny, rally: s.rally, power: Math.hypot(P.vx, P.vy) / maxV,
            kind: scorer < 0 ? 'own' : s.seams > 1 ? 'multi' : s.seams ? 'seam' : s.bank ? 'bank' : 'goal' });
          serve(s, g); return s;
        }
      }
      if (fits(s.poses, nx, ny, P.r)) { P.x = nx; P.y = ny; }
      else {
        var bx = fits(s.poses, nx, P.y, P.r), by = fits(s.poses, P.x, ny, P.r);
        if (bx && !by) { P.x = nx; P.vy = -P.vy * 0.92; }
        else if (by && !bx) { P.y = ny; P.vx = -P.vx * 0.92; }
        else { P.vx = -P.vx * 0.92; P.vy = -P.vy * 0.92; }
        var wp = Math.hypot(P.vx, P.vy) / maxV; if (wp > 0.04) { s.bank++; s.events.push({ type: 'wall', x: P.x, y: P.y, power: wp }); }
      }
      // paddles
      for (var q = 0; q < s.pads.length; q++) {
        var pd = s.pads[q], dx = P.x - pd.x, dy = P.y - pd.y, d = Math.hypot(dx, dy), md = P.r + s.padR;
        if (d < md && d > 0) {
          var nX = dx / d, nY = dy / d, rv = (P.vx - pd.vx) * nX + (P.vy - pd.vy) * nY;
          P.x = pd.x + nX * md; P.y = pd.y + nY * md;
          if (!fits(s.poses, P.x, P.y, P.r)) { P.x -= nX * (md - d); P.y -= nY * (md - d); }
          if (rv < 0) {
            P.vx -= 1.9 * rv * nX; P.vy -= 1.9 * rv * nY;
            var hp = Math.min(1, -rv / maxV);
            if (hp > 0.03) {
              if (s.last !== q && s.last >= 0) s.rally++;
              s.bank = 0; s.seams = 0; s.stats[q].shots++;
              if (hp > 0.8) s.freeze = 0.05;
              s.events.push({ type: 'hit', by: q, x: pd.x + nX * s.padR, y: pd.y + nY * s.padR, power: hp, rally: s.rally });
            }
          }
          s.last = q;
        }
      }
    }
    var sp = Math.hypot(P.vx, P.vy), max = maxV;
    s.top = Math.max(s.top || 0, Math.min(sp, max)); s.bestRally = Math.max(s.bestRally || 0, s.rally);
    var on = inside(s.poses, P.x, P.y);
    if (on >= 0 && on !== s.on) { if (s.on >= 0) { s.seams++; s.events.push({ type: 'cross', from: s.on, to: on, x: P.x, y: P.y, power: sp / max }); } s.on = on; }
    // a puck that stays in one spot for 1.5 seconds (pinned in a corner or against a wall) is served again
    if (!s.anchor || Math.hypot(P.x - s.anchor.x, P.y - s.anchor.y) > P.r * 2) s.anchor = { x: P.x, y: P.y, t: s.t };
    else if (s.t - s.anchor.t > 1.5) { on = inside(s.poses, P.x, P.y); s.anchor = null; s.events.push({ type: 'reserve' }); serve(s, on); return s; }
    if (sp > max) { P.vx *= max / sp; P.vy *= max / sp; }
    P.vx *= Math.pow(0.55, dt); P.vy *= Math.pow(0.55, dt); // table friction
    // corners act like a shallow dish: a slow puck tucked into a corner drifts back out
    if (on >= 0 && sp < max * 0.25) {
      var b = box(s.poses[on]), m = P.r * 2.2, ex = P.x - b.x0 < m ? 1 : b.x1 - P.x < m ? -1 : 0, ey = P.y - b.y0 < m ? 1 : b.y1 - P.y < m ? -1 : 0;
      if (ex && ey && !fits(s.poses, P.x - ex * m, P.y, P.r) && !fits(s.poses, P.x, P.y - ey * m, P.r)) { P.vx += ex * s.padR * 30 * dt; P.vy += ey * s.padR * 30 * dt; }
    }
    return s;
  }
  function winner(s) { for (var i = 0; i < s.score.length; i++) if (s.score[i] >= s.target) return i; return -1; }
  // Simple computer player: defend own goal, and when the puck is on its phone,
  // get behind it and strike toward an opponent's goal mouth (with some aim error).
  function bot(s, i, skill) {
    skill = skill || 1;
    var p = s.poses[i], b = box(p), G = s.goals[i], P = s.puck, gx = (G.x0 + G.x1) / 2, gy = (G.y0 + G.y1) / 2;
    var mine = P.x >= b.x0 && P.x <= b.x1 && P.y >= b.y0 && P.y <= b.y1, pd = s.pads[i], tx, ty;
    pd.bt = pd.bt || { k: -1 };
    if (pd.bt.k !== s.last || pd.bt.serve !== s.wait > 0) { // pick a new target after each touch
      var o = (i + 1 + Math.floor(Math.random() * (s.goals.length - 1))) % s.goals.length, OG = s.goals[o];
      pd.bt = { k: s.last, serve: s.wait > 0, x: OG.x0 + (OG.x1 - OG.x0) * (0.15 + Math.random() * 0.7) + (Math.random() - 0.5) * 200 / skill,
        y: OG.y0 + (OG.y1 - OG.y0) * (0.15 + Math.random() * 0.7) + (Math.random() - 0.5) * 200 / skill };
    }
    if (mine) {
      var dx = pd.bt.x - P.x, dy = pd.bt.y - P.y, d = Math.hypot(dx, dy) || 1, behind = s.padR + P.r;
      var bx = P.x - dx / d * behind * 1.1, by = P.y - dy / d * behind * 1.1;
      if (!fits(s.poses, bx, by, s.padR) || !fits(s.poses, P.x, P.y, P.r * 2.2)) {
        // puck is against a wall or in a corner: pick a push direction that has room on both sides,
        // preferring the one closest to the shot it wanted
        var best = null;
        for (var a = 0; a < 16; a++) {
          var ux = Math.cos(a * Math.PI / 8), uy = Math.sin(a * Math.PI / 8);
          if (!fits(s.poses, P.x - ux * behind * 1.1, P.y - uy * behind * 1.1, s.padR)) continue;
          if (!fits(s.poses, P.x + ux * P.r * 3, P.y + uy * P.r * 3, P.r)) continue;
          var sc = (ux * dx + uy * dy) / d; if (!best || sc > best.sc) best = { sc: sc, ux: ux, uy: uy };
        }
        if (best) { dx = best.ux; dy = best.uy; d = 1; bx = P.x - dx * behind * 1.1; by = P.y - dy * behind * 1.1; }
      }
      // already lined up behind the puck? drive through it
      if (Math.hypot(pd.x - bx, pd.y - by) < behind * 0.6) { tx = P.x + dx / d * behind; ty = P.y + dy / d * behind; }
      else { tx = bx; ty = by; }
    } else { // defend, reacting to where the puck was a moment ago
      pd.h = pd.h || []; pd.h.push([P.x, P.y]); var lag = Math.round(12 / skill);
      while (pd.h.length > lag) pd.h.shift(); var old = pd.h[0];
      tx = gx + (old[0] - gx) * 0.3; ty = gy + (old[1] - gy) * 0.3;
    }
    var sp = s.padR * (mine ? 26 : 13) * skill / 60, ddx = tx - pd.x, ddy = ty - pd.y, dd = Math.hypot(ddx, ddy);
    if (dd > sp) { tx = pd.x + ddx / dd * sp; ty = pd.y + ddy / dd * sp; }
    aim(s, i, tx, ty);
  }
  root.Table = { rot: rot, toTable: toTable, toLocal: toLocal, box: box, nearEdge: nearEdge, stitch: stitch,
    inside: inside, fits: fits, goals: goals, newGame: newGame, step: step, aim: aim, bot: bot, winner: winner };
  if (typeof module !== 'undefined') module.exports = root.Table;
})(typeof window !== 'undefined' ? window : globalThis);
