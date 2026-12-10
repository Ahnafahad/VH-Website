// Offline renderer for the 3D lab. Needs a static server on :8978 rooted at the repo.
// Usage: node design-lab/lexicore/3D/kit/render.cjs <outDir> obj:dir[:variant] ...
// Writes a 1024px PNG master + WebP at 1x/2x/3x of a 128px base + AVIF 3x, and sizes.json.
const { chromium } = require('playwright');
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

(async () => {
  const [out, ...jobs] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const report = [];
  for (const job of jobs) {
    const [obj, dir, variant = ''] = job.split(':');
    const page = await browser.newPage({ viewport: { width: 1024, height: 1024 } });
    page.on('pageerror', e => console.error(job, e.message));
    await page.goto(`http://localhost:8978/design-lab/lexicore/3D/kit/index.html?obj=${obj}&dir=${dir}&px=1024&variant=${encodeURIComponent(variant)}`);
    await page.waitForFunction('window.done', null, { timeout: 90000 });
    const name = `${obj}-${dir}${variant ? '-' + variant.replace(/\W/g, '') : ''}`;
    const png = path.join(out, `${name}.png`);
    await (await page.$('canvas')).screenshot({ path: png, omitBackground: true });
    await page.close();
    const sizes = {};
    for (const [k, w] of [['1x', 128], ['2x', 256], ['3x', 384]]) {
      const f = path.join(out, `${name}@${k}.webp`);
      await sharp(png).resize(w, w).webp({ quality: 82, alphaQuality: 90 }).toFile(f);
      sizes[k] = fs.statSync(f).size;
    }
    const av = path.join(out, `${name}@3x.avif`);
    await sharp(png).resize(384, 384).avif({ quality: 55 }).toFile(av);
    sizes.avif3x = fs.statSync(av).size;
    report.push({ name, ...sizes });
    console.log(name, JSON.stringify(sizes));
  }
  await browser.close();
  fs.writeFileSync(path.join(out, 'sizes.json'), JSON.stringify(report, null, 2));
})();
