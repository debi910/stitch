// Serves the game, lets the service worker install, then reloads with the network off.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext(); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/index.html');
  await p.waitForFunction(() => navigator.serviceWorker.controller || navigator.serviceWorker.ready.then(() => true), null, { timeout: 10000 });
  await p.reload(); await p.waitForTimeout(800);
  const m = await p.evaluate(async () => (await (await fetch('manifest.webmanifest')).json()).name);
  await ctx.setOffline(true);
  await p.reload(); await p.waitForTimeout(500);
  const title = await p.title(), canPlay = await p.isVisible('#goDesk');
  await p.click('#goDesk'); await p.waitForTimeout(1500);
  console.log('manifest:', m, '| offline reload title:', title, '| play button:', canPlay, '| desk on:', await p.isVisible('#desk.on'), '| errors:', errs);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
