// Generates 3D/index.html (contact sheet, rounds 1 and 2). Run: node design-lab/lexicore/3D/build-sheet.cjs
const fs = require('fs'), path = require('path');
const here = __dirname;
const exists = (p) => fs.existsSync(path.join(here, p));
const img = (p, w, alt = '', cls = '') => `<img class="${cls}" src="${p}@3x.webp" srcset="${p}@1x.webp 1x, ${p}@2x.webp 2x, ${p}@3x.webp 3x" width="${w}" height="${w}" alt="${alt}">`;
const AD = [
  ['3D-AD1', 'AD1', 'Brass &amp; ink', 'Struck brass rims, ink enamel fields, gilt page edges. Reads as a scholar\'s keepsake. Highest contrast of the three at 48 px.', true],
  ['3D-AD2', 'AD2', 'Porcelain &amp; gold leaf', 'Ivory porcelain fields with gold leaf. Elegant, but the white discs glare on the dark UI and clash with the calm base.', false],
  ['3D-AD3', 'AD3', 'Obsidian &amp; ember', 'Black glass with a faint ember glow. Moody and rich, but the dark-on-dark body disappears at 48 px.', false],
];
const phone = (theme, inner) => `<div class="phone ${theme}">${inner}</div>`;
const round1 = AD.map(([id, k, name, note, star]) => `
<section class="tile${star ? ' star' : ''}"><h3>${id} ${star ? '&#11088; ' : ''}${name}</h3><p>${note}</p>
<div class="phones">
${phone('dark', `<div class="bar">LexiCore</div>
<div class="card"><div class="lbl">Badge medallion at 96 / 64 / 48 px</div><div class="row">${img(`shots/r1/medallion-${k}`, 96)}${img(`shots/r1/medallion-${k}`, 64)}${img(`shots/r1/medallion-${k}`, 48)}</div></div>
<div class="card"><div class="lbl">Quiz seal, 96 px</div><div class="row">${img(`shots/r1/seal-${k}`, 96)}<span class="t">Perfect recall<br><small>Rise, settle, sheen</small></span></div></div>
<div class="card"><div class="lbl">Onboarding hero, 160 px</div><div class="row">${img(`shots/r1/book-${k}`, 160)}</div></div>`)}
${phone('light', `<div class="bar">Light theme check</div>
<div class="card"><div class="row">${img(`shots/r1/medallion-${k}`, 96)}${img(`shots/r1/seal-${k}`, 96)}${img(`shots/r1/book-${k}`, 96)}</div></div>`)}
</div></section>`).join('\n');

const sections = [];
// Round 2 assets, driven by shots/r2/groups.json written by the production script.
let r2 = '';
if (exists('shots/r2/groups.json')) {
  const groups = JSON.parse(fs.readFileSync(path.join(here, 'shots/r2/groups.json'), 'utf8'));
  r2 = groups.map(g => `
<section class="tile"><h3>${g.id} &middot; ${g.title}</h3><p>${g.note}</p>
${g.before ? `<div class="ba"><div><div class="lbl">Before (old red SVG)</div>${g.before}</div><div><div class="lbl">After (3D render)</div><img class="shot" src="${g.shot}" alt="${g.title}"></div></div>` : `<img class="shot" src="${g.shot}" alt="${g.title}">`}
</section>`).join('\n');
}

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>LexiCore 3D · contact sheet</title>
<style>
@font-face{font-family:Sora;src:url(../../../src/app/fonts/sora.woff2);font-weight:100 800}
@font-face{font-family:Cormorant;src:url(../../../src/app/fonts/cormorant-garamond.woff2);font-weight:300 700}
*{box-sizing:border-box}body{margin:0;background:#e9e7e2;color:#1b1a18;font:400 14px/1.5 Sora,system-ui,sans-serif;padding:28px}
h1{font:600 30px Cormorant,serif;margin:0 0 4px}h2{font:600 22px Cormorant,serif;margin:36px 0 8px}h3{font:600 17px Sora;margin:0 0 4px}
.lead{max-width:760px;color:#55534e}.tile{background:#fff;border:1px solid #d8d5cd;border-radius:14px;padding:18px;margin:14px 0}.tile.star{outline:2px solid #b8893a}
.tile p{margin:0 0 12px;color:#55534e;max-width:780px}.phones{display:flex;gap:22px;flex-wrap:wrap}
.phone{width:390px;border-radius:26px;padding:16px;border:1px solid #0003}.phone.dark{background:#0E0E0D;color:#EDEBE6}.phone.light{background:#F6F5F2;color:#161514;width:330px}
.bar{font:600 13px Sora;letter-spacing:.08em;text-transform:uppercase;opacity:.7;margin-bottom:10px}
.card{border-radius:14px;padding:12px;margin-bottom:10px}.dark .card{background:#191817;border:1px solid #33322F}.light .card{background:#fff;border:1px solid #E0DED8}
.lbl{font-size:11px;opacity:.6;margin-bottom:8px}.row{display:flex;align-items:center;gap:14px}.row img{flex:none}.t{font:600 18px Cormorant}.t small{font:400 11px Sora;opacity:.6}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.cell{background:#0E0E0D;color:#EDEBE6;border-radius:12px;padding:10px;text-align:center;font-size:11px}
.shot{max-width:100%;border-radius:10px;display:block}.ba{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:14px}
.ba>div{min-width:0}img{image-rendering:auto}
</style></head><body>
<h1>LexiCore 3D &middot; contact sheet</h1>
<p class="lead">Round 1: art direction on the same three objects (badge medallion, quiz seal, onboarding hero), shown at phone scale on the app's dark base, with a light-theme check. &#11088; marks the recommendation. <b>Client away: AD1 auto-picked</b>, see DECISIONS.md.</p>
<h2>Round 1 &middot; art direction</h2>
${round1}
${r2 ? '<h2>Round 2 &middot; assets</h2>' + r2 : ''}
</body></html>`;
fs.writeFileSync(path.join(here, 'index.html'), html);
console.log('index.html written', html.length);
