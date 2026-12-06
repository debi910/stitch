// Two Chrome pages pair using only the compact codes, with network requests blocked.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const ctx = await b.newContext();
  await ctx.route('**/*', r => r.abort());
  const src = fs.readFileSync(path.join(__dirname, '../src/pair.js'), 'utf8');
  const A = await ctx.newPage(), B = await ctx.newPage();
  for (const p of [A, B]) { await p.setContent('<p>t</p>'); await p.addScriptTag({ content: src }); }
  const t0 = Date.now();
  const offer = await A.evaluate(async () => { window.h = await Pair.host(); return h.code; });
  const answer = await B.evaluate(async o => { window.j = await Pair.join(o); return j.code; }, offer);
  console.log('offer', offer.length, 'chars:', offer);
  console.log('answer', answer.length, 'chars');
  await A.evaluate(a => h.accept(a), answer);
  const [ra, rb] = await Promise.all([
    A.evaluate(async () => { await Pair.open(h.conn); return new Promise(r => { h.conn.rel.onmessage = e => r(e.data); h.conn.rel.send('hi from host'); }); }),
    B.evaluate(async () => { await Pair.open(j.conn); return new Promise(r => { j.conn.rel.onmessage = e => r(e.data); j.conn.rel.send('hi from joiner'); }); }),
  ]);
  console.log('host got:', ra, '| joiner got:', rb, '| ms:', Date.now() - t0);
  // latency on the fast channel
  const rtt = await Promise.all([
    B.evaluate(() => { j.conn.fast.onmessage = e => j.conn.fast.send(e.data); }),
    A.evaluate(() => new Promise(r => { const ts = []; let i = 0;
      h.conn.fast.onmessage = () => { ts.push(performance.now() - s); if (++i < 50) go(); else r(ts.sort((a, b) => a - b)[25]); };
      let s; const go = () => { s = performance.now(); h.conn.fast.send('p'); }; go(); })),
  ]);
  console.log('median RTT ms:', rtt[1].toFixed(2));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
