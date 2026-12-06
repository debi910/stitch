// Two phones in two pages with the CPU slowed down (like a mid-range phone) and Wi-Fi-like jitter
// on the host's updates. Reports frame times, draw cost and how evenly the puck moves on the joiner.
const { chromium } = require('playwright');
const path = require('path');
const THROTTLE = +(process.argv[2] || 4), JITTER = +(process.argv[3] || 25);
(async () => {
  const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const ctx = await b.newContext({ deviceScaleFactor: 2 });
  const url = 'file://' + path.join(__dirname, '../index.html');
  const H = await ctx.newPage(), J = await ctx.newPage();
  await H.setViewportSize({ width: 390, height: 844 }); await J.setViewportSize({ width: 360, height: 780 });
  const errs = []; for (const p of [H, J]) { p.on('pageerror', e => errs.push(e.message)); await p.goto(url); }
  const code = p => p.waitForFunction(() => document.getElementById('qr').dataset.code && document.getElementById('qr').style.display === 'block').then(() => p.evaluate(() => document.getElementById('qr').dataset.code));
  await H.click('#goHost'); const offer = await code(H);
  await J.click('#goJoin'); await J.waitForSelector('#paste', { state: 'visible' }); await J.fill('#paste', offer); await J.click('#pairPaste');
  const ans = await J.waitForFunction(o => { const q = document.getElementById('qr'); return q.dataset.code && q.dataset.code !== o && q.dataset.code; }, offer).then(h => h.jsonValue());
  await H.click('#pairNext'); await H.waitForSelector('#paste', { state: 'visible' }); await H.fill('#paste', ans); await H.click('#pairPaste');
  await H.waitForSelector('#play.on', { timeout: 15000 }); await J.waitForSelector('#play.on', { timeout: 15000 });
  await H.mouse.move(200, 500); await H.mouse.down(); for (let x = 220; x <= 386; x += 20) await H.mouse.move(x, 500); await H.mouse.move(388, 500); await H.mouse.up();
  await J.mouse.move(3, 300); await J.mouse.down(); await J.mouse.move(60, 300); await J.mouse.up();
  await H.waitForTimeout(400);
  // Wi-Fi-like jitter: delay each state packet the host sends by a random 0..JITTER ms
  await H.evaluate(j => { N.peers.forEach(p => { if (!p.conn) return; const ch = p.conn.fast, send = ch.send.bind(ch);
    ch.send = m => { const d = Math.random() * j; d < 1 ? send(m) : setTimeout(() => { try { send(m); } catch (e) {} }, d); }; }); }, JITTER);
  for (const p of [H, J]) { const c = await ctx.newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE }); }
  await H.click('#hudBtns button:has-text("Play")'); await H.waitForTimeout(3800);
  // controlled motion: the host moves the puck on a smooth circle across the seam, so any judder comes from the link
  await H.evaluate(() => { const o = Table.step; Table.step = function (s, dt) { s.wait = 1; o(s, dt); s.wait = 0; s.events.length = 0;
    const a = s.t * 2.2, cx = 390, cy = 420, R = 170; s.puck.x = cx + R * Math.cos(a); s.puck.y = cy + R * Math.sin(a); s.puck.vx = -R * 2.2 * Math.sin(a); s.puck.vy = R * 2.2 * Math.cos(a); return s; }; });
  const probe = () => { window.__f = []; window.__d = []; const od = window.draw;
    window.draw = function () { const t = performance.now(); od.apply(this, arguments); window.__d.push(performance.now() - t); };
    (function f() { if (!window.__stop) { window.__f.push([performance.now(), M && M.v.puck ? M.v.puck.x : 0, M && M.v.puck ? M.v.puck.y : 0, M && M.v.pads ? M.v.pads[1].x : 0, M && M.v.pads ? M.v.pads[1].y : 0]); requestAnimationFrame(f); } })(); };
  await H.evaluate(probe); await J.evaluate(probe);
  for (let i = 0; i < 120; i++) {
    await H.mouse.move(120 + 60 * Math.sin(i / 8), 422 + 150 * Math.cos(i / 8));
    await J.mouse.move(180 + 60 * Math.cos(i / 8), 390 + 150 * Math.sin(i / 8));
    await H.waitForTimeout(16);
  }
  const rep = p => p.evaluate(() => { window.__stop = 1; const f = window.__f, dt = [], jumps = [];
    for (let i = 1; i < f.length; i++) { dt.push(f[i][0] - f[i - 1][0]); jumps.push(Math.hypot(f[i][1] - f[i - 1][1], f[i][2] - f[i - 1][2]) / Math.max(1, f[i][0] - f[i - 1][0])); }
    const q = (a, k) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length * k)] || 0; };
    // judder: median second difference of the drawn puck position (px) while it moves; smooth motion is near 0
    const p2 = []; for (let i = 2; i < f.length; i++) { const v = Math.hypot(f[i - 1][3] - f[i - 2][3], f[i - 1][4] - f[i - 2][4]);
      if (v > 1) p2.push(Math.hypot(f[i][3] - 2 * f[i - 1][3] + f[i - 2][3], f[i][4] - 2 * f[i - 1][4] + f[i - 2][4])); }
    const d2 = []; for (let i = 2; i < f.length; i++) { const v = Math.hypot(f[i - 1][1] - f[i - 2][1], f[i - 1][2] - f[i - 2][2]);
      if (v > 1) d2.push(Math.hypot(f[i][1] - 2 * f[i - 1][1] + f[i - 2][1], f[i][2] - 2 * f[i - 1][2] + f[i - 2][2])); }
    return { frames: f.length, frameMs50: q(dt, .5).toFixed(1), frameMs95: q(dt, .95).toFixed(1), drawMs50: q(window.__d, .5).toFixed(2), drawMs95: q(window.__d, .95).toFixed(2),
      judderPx50: q(d2, .5).toFixed(2), judderPx90: q(d2, .9).toFixed(2), redPadJudder50: q(p2, .5).toFixed(2), redPadJudder90: q(p2, .9).toFixed(2) }; });
  console.log(`CPU x${THROTTLE}, jitter 0-${JITTER} ms`);
  console.log('host  ', JSON.stringify(await rep(H)));
  console.log('joiner', JSON.stringify(await rep(J)));
  console.log('errors', errs);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
