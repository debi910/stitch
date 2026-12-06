// A phone on an older build pairs with one on this build: both must say so instead of playing with a vanishing puck.
const { chromium } = require('playwright');
const path = require('path');
const NEW = 'file://' + path.join(__dirname, '../index.html'), OLD = 'file://' + (process.argv[2] || '/tmp/old/index.html');
async function run(hostUrl, joinUrl) {
  const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const ctx = await b.newContext(); const H = await ctx.newPage(), J = await ctx.newPage();
  await H.setViewportSize({ width: 390, height: 844 }); await J.setViewportSize({ width: 360, height: 780 });
  await H.goto(hostUrl); await J.goto(joinUrl);
  const code = p => p.waitForFunction(() => document.getElementById('qr').dataset.code && document.getElementById('qr').style.display === 'block').then(() => p.evaluate(() => document.getElementById('qr').dataset.code));
  await H.click('#goHost'); const offer = await code(H);
  await J.click('#goJoin'); await J.waitForSelector('#paste', { state: 'visible' }); await J.fill('#paste', offer); await J.click('#pairPaste');
  const ans = await J.waitForFunction(o => { const q = document.getElementById('qr'); return q.dataset.code && q.dataset.code !== o && q.dataset.code; }, offer).then(h => h.jsonValue());
  await H.click('#pairNext'); await H.waitForSelector('#paste', { state: 'visible' }); await H.fill('#paste', ans); await H.click('#pairPaste');
  await H.waitForSelector('#play.on', { timeout: 15000 }); await J.waitForSelector('#play.on', { timeout: 15000 }); await H.waitForTimeout(800);
  const r = [await H.textContent('#hudMsg'), await J.textContent('#hudMsg')]; await b.close(); return r;
}
(async () => {
  console.log('new host + old joiner:', await run(NEW, OLD));
  console.log('old host + new joiner:', await run(OLD, NEW));
  console.log('new host + new joiner:', await run(NEW, NEW));
})().catch(e => { console.error(e); process.exit(1); });
