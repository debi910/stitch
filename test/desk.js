// Plays the one-screen desk mode: moves the paddle, drags and turns phones, takes screenshots.
const { chromium } = require('playwright');
const path = require('path');
const out = process.argv[2] || '/tmp';
(async () => {
  const b = await chromium.launch();
  for (const vp of [{ width: 1280, height: 760, name: 'laptop' }, { width: 390, height: 844, name: 'phone' }]) {
    const pg = await b.newPage({ viewport: vp, deviceScaleFactor: 1 });
    const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await pg.goto('file://' + path.join(__dirname, '../index.html'));
    await pg.screenshot({ path: `${out}/home-${vp.name}.png` });
    await pg.click('#goDesk'); await pg.waitForTimeout(500);
    const you = pg.locator('.ph canvas').first(); const bb = await you.boundingBox();
    for (let i = 0; i < 120; i++) { // wiggle the paddle around
      await pg.mouse.move(bb.x + bb.width * (0.3 + 0.4 * Math.sin(i / 7)), bb.y + bb.height * (0.3 + 0.4 * Math.abs(Math.cos(i / 11))));
      await pg.waitForTimeout(40);
    }
    const s1 = await pg.textContent('#deskScore');
    await pg.screenshot({ path: `${out}/desk-${vp.name}.png` });
    // drag the second phone below the first (end to end)
    const ph2 = pg.locator('.ph').nth(1), b2 = await ph2.boundingBox();
    await pg.mouse.move(b2.x + 4, b2.y + b2.height / 2); await pg.mouse.down();
    await pg.mouse.move(b2.x + 4 + (bb.x - b2.x) + 30, b2.y + b2.height / 2 + (bb.y + bb.height + 14 - b2.y), { steps: 10 }); await pg.mouse.up();
    await pg.waitForTimeout(1500);
    const s2 = await pg.textContent('#deskScore');
    await pg.screenshot({ path: `${out}/desk-moved-${vp.name}.png` });
    await pg.click('#deskAdd'); await pg.waitForTimeout(2500);
    await pg.screenshot({ path: `${out}/desk-three-${vp.name}.png` });
    const s3 = await pg.textContent('#deskScore');
    const off = await pg.locator('.ph.off').count();
    console.log(vp.name, '|', s1, '|', s2, '|', s3, '| unstitched phones:', off, '| errors:', errs);
    await pg.close();
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
