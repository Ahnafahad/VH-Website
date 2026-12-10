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

const A = '../../../public/lexicore-assets';
const rimg = (name, w, alt = '') => `<img src="${A}/3d/${name}@3x.webp" srcset="${A}/3d/${name}@1x.webp 1x, ${A}/3d/${name}@2x.webp 2x, ${A}/3d/${name}@3x.webp 3x" width="${w}" height="${w}" alt="${alt}">`;
const cell = (label, inner, bg = '') => `<div class="cell ${bg}">${inner}<div>${label}</div></div>`;
const defs = require('./kit/manifests/icons.cjs');
const badgesM = require('./kit/manifests/badges.cjs');
const tierOf = {}; badgesM.forEach(b => { if (!b.name.endsWith('-locked')) tierOf[b.name.slice(6)] = b.spec.tier; });
const grid = (items) => `<div class="grid">${items.join('')}</div>`;
const sec = (id, title, note, body, star) => `<section class="tile${star ? ' star' : ''}" id="${id}"><h3>${id} &middot; ${title}${star ? ' &#11088;' : ''}</h3><p>${note}</p>${body}</section>`;
let r2 = '';
{
  const tiers = ['bronze', 'silver', 'gold', 'obsidian'];
  const names = { bronze: 'Bronze (short-term, 4)', silver: 'Silver (mid-term, 11)', gold: 'Gold (long-term, 8)', obsidian: 'Obsidian (ultimate, 4)' };
  const rows = tiers.map(t => { const ids = Object.keys(tierOf).filter(k => tierOf[k] === t);
    return `<h4>${names[t]}</h4>` + grid(ids.map(id => cell(id, rimg('badge/' + id, 96)))) + grid(ids.map(id => cell(id + ' (locked)', rimg('badge/' + id + '-locked', 96)))); }).join('');
  r2 += sec('3D-1', 'Badge medallions: 27 badges, each with its own emblem, plus matte locked twins', 'Shown at 96 px (the 1x size) on the dark base. Tier sets the metal; rim shape and detail ring vary per badge.', rows, true);
  const phoneRow = (items) => `<div class="phones">${phone('dark', `<div class="bar">LexiCore</div><div class="card"><div class="row">${items}</div></div>`)}${phone('light', `<div class="bar">Light check</div><div class="card"><div class="row">${items}</div></div>`)}</div>`;
  r2 += sec('3D-4', 'Quiz seals: solid (80%), strong (90%), perfect (100%)', 'Bronze, silver and gold. Only shown for strong scores.', phoneRow(['solid', 'strong', 'perfect'].map(n => rimg('seal/' + n, 96)).join('')), true);
  r2 += sec('3D-5', 'Streak embers: 3, 7, 30 and 100 days', 'The brazier grows with the streak. Amber flame, never red.', phoneRow([3, 7, 30, 100].map(n => rimg('ember/streak-' + n, 64)).join('')), true);
  r2 += sec('3D-3', 'Onboarding hero: the lexicon', 'Shown above the first headline of the welcome flow, 140 px. Still, no parallax.', phoneRow(rimg('hero/onboarding-book', 140)), true);
  r2 += sec('3D-11', 'Game covers: Word Hunt dossier, Word Charge coin, Last Word keystone', 'Shown at the 104-112 px size used on the games hub cards.', phoneRow(['word-hunt', 'word-charge', 'last-word'].map(n => rimg('cover/' + n, 104)).join('')), true);
  r2 += sec('3D-6 / 3D-7', 'Word Hunt win key, leaderboard podium, Hall of Fame plaque', 'Key on the reveal card (112 px), podium above the top three (128 px), plaque on the Hall of Fame tab (120 px).', phoneRow([rimg('win/word-hunt-key', 112), rimg('podium/podium', 128)].join('')) + '<div style="height:10px"></div>' + phoneRow(rimg('podium/hall-of-fame-plaque', 160)));
  r2 += sec('3D-12', 'Empty and error states (6)', 'All caught up, nothing due, offline, error, no results, locked. 96 px.', phoneRow(['all-caught-up', 'nothing-due', 'offline'].map(n => rimg('empty/' + n, 96)).join('')) + '<div style="height:10px"></div>' + phoneRow(['error', 'no-results', 'locked'].map(n => rimg('empty/' + n, 96)).join('')));
  const fams = {};
  defs.forEach(d => { const f = d.name.split('/').slice(0, -1).join('/'); (fams[f] = fams[f] || []).push(d); });
  for (const [f, list] of Object.entries(fams)) {
    const rows = list.map(d => `<tr><td>${d.name.split('/').pop()}</td><td class="dk"><img src="${A}/${d.name}.svg" width="48" height="48" alt=""></td><td class="dk">${rimg(d.name, 48)}</td><td class="dk"><img src="${A}/3d/${d.name}@3x.webp" width="96" height="96" alt=""></td><td class="lt">${rimg(d.name, 48)}</td></tr>`).join('');
    r2 += sec('3D-10 ' + f, `Icons: ${f} (${list.length})`, 'Before: old red SVG. After: rendered object at 48 px and 96 px on dark, then 48 px on the light theme.', `<table class="ic"><tr><th>icon</th><th>before</th><th>after 48</th><th>after 96</th><th>light 48</th></tr>${rows}</table>`, true);
  }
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
.phone{width:390px;border-radius:26px;padding:16px;border:1px solid #0003}.phone.dark{background:#0E0E0D;color:#EDEBE6}.phone.light{background:#F6F5F2;color:#161514}
.bar{font:600 13px Sora;letter-spacing:.08em;text-transform:uppercase;opacity:.7;margin-bottom:10px}
.card{border-radius:14px;padding:12px;margin-bottom:10px}.dark .card{background:#191817;border:1px solid #33322F}.light .card{background:#fff;border:1px solid #E0DED8}
.lbl{font-size:11px;opacity:.6;margin-bottom:8px}.row{display:flex;align-items:center;gap:14px}.row img{flex:none}.t{font:600 18px Cormorant}.t small{font:400 11px Sora;opacity:.6}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.cell{background:#0E0E0D;color:#EDEBE6;border-radius:12px;padding:10px;text-align:center;font-size:11px}
.shot{max-width:100%;border-radius:10px;display:block}.ic{border-collapse:collapse}.ic td,.ic th{padding:6px 12px;font-size:12px;text-align:left}.ic td.dk{background:#0E0E0D}.ic td.lt{background:#F6F5F2}.ic img{display:block}h4{font:600 13px Sora;margin:14px 0 6px}.ba{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:14px}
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
