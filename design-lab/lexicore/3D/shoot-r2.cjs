// Screenshots every round-2 tile to shots/r2-<id>.png (needs a static server on :8978 rooted at the repo).
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto('http://localhost:8978/design-lab/lexicore/3D/index.html');
  await p.waitForLoadState('networkidle');
  for (const el of await p.$$('section.tile[id]')) {
    const id = (await el.getAttribute('id')).replace(/[^\w-]+/g, '_');
    await el.screenshot({ path: path.join(__dirname, 'shots', `r2-${id}.png`) });
  }
  await b.close();
})();
