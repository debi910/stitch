// The network answers nothing (a phone on a hotspot with no internet): the installed game must still open from its saved copy.
const { chromium } = require('playwright');
const http=require('http'),fs=require('fs'),path=require('path');let hang=false;
const root=path.join(__dirname, "..");
http.createServer((q,r)=>{ if(q.url==='/__hang'){hang=true;return r.end('ok');}
 if(hang) return; // never answer, like a hotspot with no internet
 let f=path.join(root,decodeURIComponent(q.url.split('?')[0])); if(f.endsWith('/'))f+='index.html';
 fs.readFile(f,(e,d)=>{ if(e){r.statusCode=404;return r.end();} const t={'.js':'text/javascript','.html':'text/html','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'}[path.extname(f)]||'application/octet-stream'; r.setHeader('content-type',t); r.end(d);});
}).listen(8766, run);
async function run() { try { const b = await chromium.launch(); const ctx = await b.newContext(); const p = await ctx.newPage();
 await p.goto('http://localhost:8766/index.html'); await p.evaluate(()=>navigator.serviceWorker.ready); await p.reload(); await p.waitForTimeout(800);
 await (await ctx.newPage()).goto('http://localhost:8766/__hang');
 const t0=Date.now(); await p.reload({timeout:20000}); const ms=Date.now()-t0;
 console.log('reload while network hangs:', ms,'ms | play visible:', await p.isVisible('#goDesk')); await b.close(); process.exit(ms < 5000 ? 0 : 1);
 } catch (e) { console.error('FAIL', e.message); process.exit(1); } }
