// Two phones in two browser pages: pair by pasted codes, stitch with a simulated swipe, play.
const { chromium } = require('playwright');
const path = require('path');
const out = process.argv[2] || '/tmp';
(async () => {
  const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const ctx = await b.newContext();
  await ctx.route('**/*', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  const url = 'file://' + path.join(__dirname, '../index.html');
  const H = await ctx.newPage(), J = await ctx.newPage();
  await H.setViewportSize({ width: 390, height: 844 }); await J.setViewportSize({ width: 360, height: 780 });
  const errs = []; for (const [n, p] of [['host', H], ['join', J]]) { p.on('pageerror', e => errs.push(n + ': ' + e.message)); await p.goto(url); }
  const code = p => p.waitForFunction(() => document.getElementById('qr').dataset.code && document.getElementById('qr').style.display === 'block').then(() => p.evaluate(() => document.getElementById('qr').dataset.code));
  await H.click('#goHost'); const offer = await code(H);
  await J.click('#goJoin'); await J.waitForSelector('#paste', { state: 'visible' }); await J.fill('#paste', offer); await J.click('#pairPaste');
  const ans = await J.waitForFunction(o => { const q = document.getElementById('qr'); return q.dataset.code && q.dataset.code !== o && q.dataset.code; }, offer).then(h => h.jsonValue());
  await H.click('#pairNext'); await H.waitForSelector('#paste', { state: 'visible' }); await H.fill('#paste', ans); await H.click('#pairPaste');
  await H.waitForSelector('#play.on', { timeout: 15000 }); await J.waitForSelector('#play.on', { timeout: 15000 });
  await H.waitForTimeout(300);
  // swipe: off the host's right edge, onto the joiner's left edge at a lower point
  await H.mouse.move(200, 500); await H.mouse.down(); for (let x = 220; x <= 386; x += 20) await H.mouse.move(x, 500); await H.mouse.move(388, 500); await H.mouse.up();
  await J.mouse.move(3, 300); await J.mouse.down(); await J.mouse.move(60, 300); await J.mouse.up();
  await H.waitForTimeout(500);
  const poses = await H.evaluate(() => N.poses);
  console.log('poses', JSON.stringify(poses), '| host hud:', await H.textContent('#hudMsg'), '| join hud:', await J.textContent('#hudMsg'));
  await H.screenshot({ path: `${out}/net-stitched-host.png` }); await J.screenshot({ path: `${out}/net-stitched-join.png` });
  await H.click('#hudBtns button:has-text("Play")'); await H.waitForTimeout(800);
  // both players move their paddles for a few seconds
  for (let i = 0; i < 80; i++) {
    await H.mouse.move(120 + 100 * Math.sin(i / 5), 422 + 200 * Math.cos(i / 9));
    await J.mouse.move(180 + 100 * Math.cos(i / 6), 390 + 200 * Math.sin(i / 8));
    await H.waitForTimeout(30);
  }
  const hs = await H.evaluate(() => ({ puck: [N.s.puck.x | 0, N.s.puck.y | 0], pads: N.s.pads.map(p => [p.x | 0, p.y | 0]), score: N.s.score }));
  const js = await J.evaluate(() => ({ puck: [N.s.puck.x | 0, N.s.puck.y | 0], pads: N.s.pads.map(p => [p.x | 0, p.y | 0]), score: N.s.score, me: N.me }));
  console.log('host state', JSON.stringify(hs)); console.log('join state', JSON.stringify(js));
  await H.screenshot({ path: `${out}/net-game-host.png` }); await J.screenshot({ path: `${out}/net-game-join.png` });
  console.log('errors:', errs);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
