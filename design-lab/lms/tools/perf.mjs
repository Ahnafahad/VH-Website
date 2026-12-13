// Usage: node design-lab/lms/tools/perf.mjs [baseUrl]  — WireHorizon perf under 4x CPU throttle
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://localhost:6960';
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const out = {};
for (const [name, w, h, dpr] of [['phone',390,844,3],['desktop',1440,900,1]]) {
  const ctx = await browser.newContext({ viewport:{width:w,height:h}, deviceScaleFactor:dpr });
  const page = await ctx.newPage();
  let jsBytes = 0; const chunks = [];
  page.on('response', async r => { try { if (r.url().includes('.js')) { const b = (await r.body()).length; jsBytes += b; chunks.push([r.url().split('/').pop().slice(0,50), b]); } } catch {} });
  await page.route('**/api/**', r => r.fulfill({ json: r.request().url().includes('/api/leaderboard') ? { batch:{name:'IBA'}, boards:{ latestTest:{ testTitle:'Mock 5', entries:[{rank:1,userId:7,displayName:'A B',value:90},{rank:14,userId:1,displayName:'Me',value:70}] } } } : {} }));
  await page.addInitScript(() => {
    Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>8}); window.__lt = []; new MutationObserver(()=>{ if(!window.__cv && document.querySelector('canvas')) window.__cv=Math.round(performance.now()); }).observe(document,{childList:true,subtree:true}); try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ entryTypes: ['longtask'] }); } catch {}
  });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto(`${base}/dev/lms-preview?state=normal`, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.waitForTimeout(5000);
  const lt = await page.evaluate(() => window.__lt);
  const fps = await page.evaluate(() => new Promise(res => { let n=0; const t0=performance.now(); const f=()=>{ n++; if (performance.now()-t0<3000) requestAnimationFrame(f); else res(n/3); }; requestAnimationFrame(f); }));
  const threeChunks = chunks.filter(c => /three|WireHorizon|horizon/i.test(c[0]));
  const cv = await page.evaluate(()=>window.__cv); out[name] = { canvasAtMs: cv, longTasksAfterCanvas: lt.filter(x=>x[0]>=cv).map(x=>x.join('@')), longTasks5s: lt.length, all: lt.map(x=>x.join('@')), longestMs: Math.max(0,...lt.map(x=>x[1])), totalLongMs: lt.reduce((a,x)=>a+x[1],0), fps: +fps.toFixed(1), canvas: await page.evaluate(()=>!!document.querySelector('canvas')), };
  await ctx.close();
}
console.log(JSON.stringify(out, null, 1));
await browser.close();
