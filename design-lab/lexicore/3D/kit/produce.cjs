// Usage: node produce.cjs <manifest.cjs> <outRoot> [filter-substring ...]
// Manifest exports an array of {name, base, budget?, spec}. Writes <outRoot>/<name>@{1x,2x,3x}.webp + @3x.avif.
// Masters (PNG) go to MASTER_DIR (scratch) and are not committed. Needs the static server on :8978.
const { chromium } = require('playwright');
const sharp = require('sharp');
const fs = require('fs'), path = require('path');
(async () => {
  const [mf, out, ...filt] = process.argv.slice(2);
  let list = require(path.resolve(mf)); if (filt.length) list = list.filter(a => filt.some(f => a.name.includes(f)));
  const masterDir = process.env.MASTER_DIR || '/tmp/claude-0/s/055290959229/scratchpad/masters'; fs.mkdirSync(masterDir, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 1200 } });
  page.on('pageerror', e => console.error('PAGEERR', e.message)); page.on('console', m => { if (m.type() === 'error') console.error('CONSOLE', m.text()); });
  await page.goto('http://localhost:8978/design-lab/lexicore/3D/kit/batch.html'); await page.waitForFunction('window.done');
  const rows = [];
  for (const a of list) {
    const px = a.spec.px || 768; const t0 = Date.now();
    let url; try { url = await page.evaluate(s => window.renderSpec(s), { px, ...a.spec }); } catch (e) { console.error('FAIL', a.name, e.message.slice(0, 200)); continue; }
    const png = Buffer.from(url.split(',')[1], 'base64');
    const mp = path.join(masterDir, a.name.replace(/\//g, '__') + '.png'); fs.writeFileSync(mp, png);
    const budget = a.budget || 60000, row = { name: a.name, budget };
    const dst = path.join(out, a.name); fs.mkdirSync(path.dirname(dst), { recursive: true });
    for (const [k, m] of [['1x', 1], ['2x', 2], ['3x', 3]]) {
      const w = a.base * m; let q = 84, buf;
      for (; q >= 40; q -= 6) { buf = await sharp(png).resize(w, w, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 }, kernel: 'lanczos3' }).webp({ quality: q, alphaQuality: 90, effort: 5 }).toBuffer(); if (buf.length <= budget || k !== '3x') break; }
      fs.writeFileSync(`${dst}@${k}.webp`, buf); row[k] = buf.length; if (k === '3x') row.q = q;
    }
    const av = await sharp(png).resize(a.base * 3, a.base * 3, { kernel: 'lanczos3' }).avif({ quality: 52, effort: 4 }).toBuffer(); fs.writeFileSync(`${dst}@3x.avif`, av); row.avif3x = av.length;
    rows.push(row); console.log(a.name, JSON.stringify(row), (Date.now() - t0) + 'ms');
  }
  await browser.close();
  const sp = path.join(out, 'sizes.json'); let prev = []; try { prev = JSON.parse(fs.readFileSync(sp)); } catch {}
  const m = new Map(prev.map(r => [r.name, r])); rows.forEach(r => m.set(r.name, r)); fs.writeFileSync(sp, JSON.stringify([...m.values()], null, 1));
})();
