import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args:['--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1560, height: 900 }, deviceScaleFactor: 1 });
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto('http://127.0.0.1:7801/design-lab/lms/D/hills-time.html'); await p.waitForTimeout(3500);
await p.screenshot({ path: process.argv[2], fullPage: true });
console.log('errors:', errs.join(' | ') || 'none'); await b.close();
