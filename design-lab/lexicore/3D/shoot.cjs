// Usage: node shoot.cjs <selector-or-full> <out.png> [width]  (needs server :8978)
const { chromium } = require('playwright');
(async () => {
  const [sel, out, w = '1440'] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const p = await b.newPage({ viewport: { width: +w, height: 900 }, deviceScaleFactor: 1 });
  await p.goto('http://localhost:8978/design-lab/lexicore/3D/index.html'); await p.waitForLoadState('networkidle');
  if (sel === 'full') await p.screenshot({ path: out, fullPage: true });
  else { const els = await p.$$(sel); let i = 0; for (const e of els) await e.screenshot({ path: out.replace('.png', `-${++i}.png`) }); }
  await b.close();
})();
