// B0 round 2 tiles. Every value was measured in the scratch contrast script (see CONTRAST.md method).
const N1 = { base:'#0E0E0D', surface:'#191817', elevated:'#242321', border:'#33322F', prim:'#EDEBE6', sec:'#ABA8A1', muted:'#94918B' };
const F1 = { success:'#62B97F', danger:'#E5666F', gold:'#D9A441', m:['#94918B','#D1815F','#86A8D2','#5FB9B9','#62B97F'] };
const A1 = { cta:'#C4303E', ctaFg:'#FFFFFF' };

const sections = [
  { title:'Neutrals: the whole app’s temperature', theory:['T6 warm vs cool','T5 dark-mode rules','T9 all text ≥ 4.5:1'], screen:'home', tiles:[
    { id:'N1 Warm ink', star:true, n:N1, idea:'Near-black with a faint warm tint. Reads as paper and ink: scholarly and warm (PRODUCT.md).', note:'muted on elevated 5.0:1' },
    { id:'N2 Graphite', n:{ base:'#0A0E13', surface:'#15191E', elevated:'#1F2329', border:'#2D3339', prim:'#E5E8ED', sec:'#A4A8AE', muted:'#888D92' }, idea:'Cool blue-grey. Precise and techy; the red CTA pops harder against it.', note:'muted on elevated 4.71:1' },
    { id:'N3 True neutral', n:{ base:'#0E0E0E', surface:'#181818', elevated:'#232323', border:'#323232', prim:'#E8E8E8', sec:'#A8A8A8', muted:'#8C8C8C' }, idea:'Zero tint. Closest to today, calmer only because of lower contrast and less red.', note:'muted on elevated 4.67:1' },
    { id:'N4 Inkwell', n:{ base:'#090E19', surface:'#131824', elevated:'#1D232F', border:'#2B3242', prim:'#E6E8EC', sec:'#A5A8AD', muted:'#8A8C91' }, idea:'Deep navy-black, like a fountain-pen ink. Night-study mood; blue reads competent (T3).', note:'muted on elevated 4.68:1', clash:'Familiar-mastery blue would need more contrast against it' },
    { id:'N5 Sepia library', n:{ base:'#120D08', surface:'#1D1711', elevated:'#28221C', border:'#383129', prim:'#ECE7E2', sec:'#ACA7A0', muted:'#918B85' }, idea:'Brown-black, old-library warmth. Most characterful, least “tech”.', note:'muted on elevated 4.67:1', clash:'Can look muddy on cheap LCD screens; phone-test it' },
  ]},
  { title:'Accent: the one colour for the main action', theory:['T1 isolation effect','T3 brand personality','T4 culture (BD)','one colour = one meaning'], screen:'home', tiles:[
    { id:'A1 Crimson', star:true, a:A1, idea:'Today’s brand red, deeper and less loud. Energy and urgency (T3); festive in BD (T4).', note:'white label 5.47:1 · edge 3.24:1' },
    { id:'A2 Oxblood', a:{ cta:'#952C43', ctaFg:'#FFFFFF' }, idea:'Wine-dark red. Most refined and “premium”, still clearly the brand.', note:'white label 7.72:1', clash:'Fill vs card edge 2.3:1. Relies on its label, not its edge' },
    { id:'A3 Terracotta', a:{ cta:'#B35537', ctaFg:'#FFFFFF' }, idea:'Burnt clay. Warm and earthy; friendlier than crimson.', note:'white label 4.92:1 · edge 3.61:1', clash:'Close to Learning-orange mastery (6° apart); that would have to move' },
    { id:'A4 Ink blue', a:{ cta:'#3E66B3', ctaFg:'#FFFFFF' }, idea:'Blue = competent, trustworthy (T3). Errors stay red, so red only ever means “wrong”.', note:'white label 5.59:1 · edge 3.17:1', clash:'Brand change. Clashes with Familiar-mastery blue' },
    { id:'A5 Forest', a:{ cta:'#24744D', ctaFg:'#FFFFFF' }, idea:'Growth and progress; flag green (T4).', note:'white label 5.71:1', clash:'Same meaning as “correct” green. Not recommended' },
    { id:'A6 Old gold', a:{ cta:'#D7A94F', ctaFg:'#0E0E0D' }, idea:'Scholarly brass with a dark label. Prize-like.', note:'dark label 8.9:1', clash:'Same as the points gold. Points would have to go neutral' },
  ]},
  { title:'Feedback: correct, wrong, points, mastery', theory:['T1 isolation','T5 desaturate on dark','T7 colour-blind safe','✓/✕ icons always present'], screen:'quiz', tiles:[
    { id:'F1 Muted earth', star:true, f:F1, idea:'The B0 set: soft green, soft red, brass points. Calm; small and brief.', note:'all ≥ 4.8:1 on elevated' },
    { id:'F2 Jewel', f:{ success:'#37C080', danger:'#F05560', gold:'#EAB532', m:['#94918B','#E98A35','#6796EE','#31C8C9','#37C080'] }, idea:'Richer emerald, ruby, amber. More celebratory, closer to today.', note:'all ≥ 4.6:1', clash:'Glows more on dark (T5). Less calm' },
    { id:'F3 Mono + 1', f:{ success:'#EDEBE6', danger:'#E5666F', gold:'#EDEBE6', m:['#6A6866','#7C7A78','#A3A19F','#CCCAC8','#EAE7E5'] }, idea:'Only “wrong” has colour. Correct and points are off-white; mastery is a light-to-bright ramp.', note:'mastery steps ≥ 3:1 vs card', clash:'“Correct” feels less rewarding. Motion (stage C) would carry the delight' },
    { id:'F4 Colour-blind safe', f:{ success:'#57AFE0', danger:'#E66932', gold:'#E8A127', m:['#94918B','#DD881B','#CF78A3','#36A980','#57AFE0'] }, idea:'Okabe–Ito: blue = correct, vermilion = wrong. Safe for red–green colour blindness (T7).', note:'all ≥ 4.8:1', clash:'Blue “correct” is unfamiliar; breaks the green = good convention' },
  ]},
];

function vars(t) {
  const n = t.n || N1, a = t.a || A1, f = t.f || F1;
  // A6 gold accent: points go neutral so gold keeps one meaning
  const gold = (t.a && t.id.startsWith('A6')) ? n.prim : f.gold;
  return `--color-lx-base:${n.base};--color-lx-surface:${n.surface};--color-lx-elevated:${n.elevated};--color-lx-border:${n.border};` +
    `--color-lx-text-primary:${n.prim};--color-lx-text-secondary:${n.sec};--color-lx-text-muted:${n.muted};` +
    `--color-lx-success:${f.success};--color-lx-danger:${f.danger};--color-lx-accent-gold:${gold};` +
    `--cta-bg:${a.cta};--cta-fg:${a.ctaFg};--err:${f.danger};--nav:${n.prim};--eyebrow:${n.sec};--sel:${n.prim};--tint:${n.elevated};--glow:none;`;
}
const T = { home:document.getElementById('home').innerHTML, quiz:document.getElementById('quiz').innerHTML };
document.getElementById('sheet').innerHTML = sections.map((s, si) => `
  <section class="dir" id="sec-${si}">
    <div class="dir-head"><span class="id">${s.title}</span></div>
    <div class="theory">${s.theory.map(x => `<span>${x}</span>`).join('')}</div>
    <div class="tiles">${s.tiles.map(t => `
      <div class="tile">
        <div><span class="id">${t.id}</span> ${t.star ? '<span class="star">⭐ Recommended</span>' : ''}</div>
        <div class="scale" style="${vars(t)}">${T[s.screen]}</div>
        ${t.f ? `<div class="swatches" title="Mastery: new → mastered">${t.f.m.map(c => `<i style="background:${c}"></i>`).join('')}</div><div class="note">Mastery: new → learning → familiar → strong → mastered</div>` : ''}
        <div class="idea">${t.idea}</div>
        <div class="note">${t.note}</div>
        ${t.clash ? `<div class="clash">⚠ ${t.clash}</div>` : ''}
      </div>`).join('')}</div>
  </section>`).join('');
