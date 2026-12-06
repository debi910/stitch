// Drives linktest.html on two pages through the paste fallback and checks the dots sync.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 800 } });
  const url = 'file://' + path.join(__dirname, '../linktest.html');
  const A = await ctx.newPage(), B = await ctx.newPage();
  const errs = []; for (const p of [A, B]) { p.on('pageerror', e => errs.push(e.message)); await p.goto(url); }
  const code = p => p.evaluate(() => { const l = document.getElementById('log').textContent.match(/chars: (\S+)/g); return l[l.length - 1].slice(7); });
  await A.click('#bHost'); await A.waitForSelector('#show:not(.hide)');
  const offer = await code(A);
  await B.click('#bJoin'); await B.waitForSelector('#scan:not(.hide)');
  await B.fill('#paste', offer); await B.click('#bPaste'); await B.waitForSelector('#show:not(.hide)');
  const ans = await code(B);
  await A.click('#bNext'); await A.waitForSelector('#scan:not(.hide)');
  await A.fill('#paste', ans); await A.click('#bPaste');
  await A.waitForSelector('#live:not(.hide)', { timeout: 15000 }); await B.waitForSelector('#live:not(.hide)', { timeout: 15000 });
  const box = await A.locator('#pad').boundingBox();
  await A.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.75);
  await A.waitForTimeout(800);
  const pos = await B.evaluate(() => { const d = document.querySelectorAll('.dot')[1]; return [d.style.left, d.style.top]; });
  console.log('joiner sees host dot at', pos, '| stat:', await A.textContent('#stat'), '| errors:', errs);
  await A.screenshot({ path: '/tmp/link-host.png' });
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
