// Screenshots of the polished UI: home, a live desk game with effects, a goal, the end card.
const { chromium } = require('playwright');
const path = require('path'), out = process.argv[2] || '/tmp';
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const ph = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  ph.on('pageerror', e => errs.push(e.message));
  await ph.goto('file://' + path.join(__dirname, '../index.html'));
  await ph.evaluate(() => { PG.xp = 260; PG.done = { first: 1, seam: 1, bank: 1 }; PG.wins = 1; renderHome(); });
  await ph.waitForTimeout(1600); await ph.screenshot({ path: `${out}/ui-home.png` }); await ph.evaluate(() => document.getElementById('home').scrollTop = 900); await ph.waitForTimeout(300); await ph.screenshot({ path: `${out}/ui-home2.png` });
  const lp = await b.newPage({ viewport: { width: 1280, height: 760 }, deviceScaleFactor: 1 });
  lp.on('pageerror', e => errs.push(e.message));
  await lp.goto('file://' + path.join(__dirname, '../index.html'));
  await lp.click('#goDesk'); await lp.waitForTimeout(1200); await lp.screenshot({ path: `${out}/ui-count.png` });
  const bb = await lp.locator('.ph canvas').first().boundingBox();
  for (let i = 0; i < 160; i++) { await lp.mouse.move(bb.x + bb.width * (0.5 + 0.35 * Math.sin(i / 6)), bb.y + bb.height * (0.5 + 0.35 * Math.cos(i / 9))); await lp.waitForTimeout(30); }
  await lp.screenshot({ path: `${out}/ui-play.png` });
  // force a seam goal into Red's net to capture the celebration
  await lp.evaluate(() => { const s = D.s, G = s.goals[1]; s.wait = 0; s.freeze = 0; s.last = 0; s.seams = 1; s.puck.x = G.x0 - 60; s.puck.y = (G.y0 + G.y1) / 2; s.puck.vx = 1400; s.puck.vy = 0; });
  await lp.waitForTimeout(260); await lp.screenshot({ path: `${out}/ui-goal.png` });
  await lp.evaluate(() => { D.s.score = [7, 2]; D.s.stats[0].goals = 7; D.s.stats[0].shots = 23; D.s.bestRally = 12; mission('first'); mission('seam'); });
  await lp.waitForTimeout(2600); await lp.screenshot({ path: `${out}/ui-win.png` });
  const prog = await lp.evaluate(() => ({ xp: PG.xp, done: Object.keys(PG.done) }));
  console.log('progress', JSON.stringify(prog), 'errors', errs);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
