// Badge / seal / icon builder: a struck metal body (round lathe or extruded shape), an ink field and a raised glyph.
import { THREE, M, metal, tierMats, reliefPlane, roundedPoly, scalloped, ringGeo, weaveTex } from './lib.js';
import { GLYPHS } from './glyphs.js';

function laurel(g, u, r = 38, leaves = 11, gap = 0.5) {
  const cx = 50, cy = 50;
  for (const side of [-1, 1]) for (let i = 0; i < leaves; i++) {
    const t = i / (leaves - 1), a = Math.PI / 2 + side * (gap / 2 + t * (Math.PI - gap - 0.4));
    g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.rotate(a + side * 0.55 + Math.PI / 2);
    const L = 5.4 * (1 - t * 0.3); g.beginPath(); g.ellipse(0, 0, L * 0.42, L, 0, 0, Math.PI * 2); g.fill(); g.restore();
  }
  g.lineWidth = 0.9; for (const side of [-1, 1]) { g.beginPath(); g.arc(cx, cy, r, Math.PI / 2 + side * gap / 2, Math.PI / 2 + side * (Math.PI - 0.4), side < 0); g.stroke(); }
}
function beads(g, u, r = 41, n = 28, br = 1.7) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; u.c(50 + Math.cos(a) * r, 50 + Math.sin(a) * r, br); } }
function ticks(g, u, r = 41, n = 36) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, l = i % 3 ? 2.2 : 4; g.lineWidth = i % 3 ? 0.9 : 1.4; g.beginPath(); g.moveTo(50 + Math.cos(a) * (r - l / 2), 50 + Math.sin(a) * (r - l / 2)); g.lineTo(50 + Math.cos(a) * (r + l / 2), 50 + Math.sin(a) * (r + l / 2)); g.stroke(); } }
function ringText(g, u, txt, r = 39) {
  g.font = '600 7px Sora'; g.textAlign = 'center'; g.textBaseline = 'middle'; const full = (txt + '  ·  ').repeat(Math.max(1, Math.round(40 / (txt.length + 5))));
  for (let i = 0; i < full.length; i++) { const a = -Math.PI / 2 + i / full.length * Math.PI * 2; g.save(); g.translate(50 + Math.cos(a) * r, 50 + Math.sin(a) * r); g.rotate(a + Math.PI / 2); g.fillText(full[i], 0, 0); g.restore(); }
  g.lineWidth = 1.2; g.beginPath(); g.arc(50, 50, 46.5, 0, 7); g.stroke();
}

const SHAPES = {
  hex: () => roundedPoly([0, 1, 2, 3, 4, 5].map(i => [Math.sin(i * Math.PI / 3) * 1.4, Math.cos(i * Math.PI / 3) * 1.4]), 0.28),
  shield: () => { const s = new THREE.Shape(); s.moveTo(-1.15, 1.3); s.lineTo(1.15, 1.3); s.lineTo(1.15, 0.05); s.bezierCurveTo(1.15, -0.8, 0.55, -1.25, 0, -1.55); s.bezierCurveTo(-0.55, -1.25, -1.15, -0.8, -1.15, 0.05); s.closePath(); return s; },
  diamond: () => roundedPoly([[0, 1.62], [1.3, 0], [0, -1.62], [-1.3, 0]], 0.34),
  scallop: () => scalloped(1.32, 26, 0.07),
  scallopL: () => scalloped(1.34, 14, 0.1, 10),
};
const SIDE = { round: 2.38, hex: 2.3, shield: 2.15, diamond: 1.95, scallop: 2.1, scallopL: 2.1 };
const YOFF = { shield: -0.12 };

export function badge(spec) {
  const { tier = 'gold', rim = 'round', glyph = 'check', n, deco = 'none', inlay, text, ribbons, gs, rot, depth = 0.18 } = spec;
  const mats = tierMats(tier, inlay != null ? inlay : null);
  const grp = new THREE.Group(); const z0 = depth / 2 + depth * 0.45;
  let fieldMesh, side = SIDE[rim] || 2.3;
  if (rim === 'round') {
    const prof = [[0, 0.16], [1.18, 0.16], [1.24, 0.2], [1.3, 0.26], [1.38, 0.27], [1.44, 0.22], [1.47, 0.1], [1.47, -0.1], [1.42, -0.2], [0, -0.2]].map(([x, y]) => new THREE.Vector2(x, y));
    grp.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 200).rotateX(Math.PI / 2), mats.body));
    fieldMesh = new THREE.Mesh(new THREE.CircleGeometry(1.19, 160), mats.field); fieldMesh.position.z = 0.161; side = 2.38;
  } else {
    const shape = SHAPES[rim]();
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 6, curveSegments: 8 });
    geo.translate(0, YOFF[rim] || 0, -depth / 2); grp.add(new THREE.Mesh(geo, mats.body));
    const fg = new THREE.ShapeGeometry(shape, 10); fg.scale(0.8, 0.8, 1); fg.translate(0, YOFF[rim] || 0, 0);
    fieldMesh = new THREE.Mesh(fg, mats.field); fieldMesh.position.z = z0 + 0.002;
    const rg = ringGeo(shape, 0.88, 0.855, 0.03); rg.translate(0, YOFF[rim] || 0, z0 - 0.015); grp.add(new THREE.Mesh(rg, mats.rel));
  }
  grp.add(fieldMesh);
  const zr = fieldMesh.position.z + 0.003; const g_s = gs ?? (deco === 'laurel' ? 0.7 : deco === 'none' ? 0.92 : 0.82);
  const plane = reliefPlane(side, (g, u) => {
    if (deco === 'laurel') laurel(g, u); else if (deco === 'beads') beads(g, u); else if (deco === 'ticks') ticks(g, u);
    if (text) ringText(g, u, text);
    g.save(); g.translate(50, 50 + (spec.gy || 0)); g.scale(g_s, g_s); g.translate(-50, -50);
    const f = GLYPHS[glyph]; if (!f) throw new Error('no glyph ' + glyph); f(u, { n, lvl: spec.lvl }); g.restore();
  }, mats.rel, zr, spec.res || 1024, 6);
  plane.position.y = YOFF[rim] || 0; grp.add(plane);
  if (ribbons) {
    const rm = M({ color: spec.ribbon || 0x2a1f18, roughness: 0.9, envMapIntensity: 0.3, bumpMap: weaveTex(), bumpScale: 0.6, sheen: 0.7, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xb89a63) });
    for (const sd of [-1, 1]) {
      const rs = new THREE.Shape(); rs.moveTo(-0.22, 0); rs.lineTo(0.22, 0); rs.lineTo(0.22, -1.1); rs.lineTo(0, -0.92); rs.lineTo(-0.22, -1.1); rs.closePath();
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(rs, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3 }), rm);
      m.position.set(sd * 0.42, -0.85, -0.2); m.rotation.z = sd * 0.32; grp.add(m);
    }
  }
  const r = rot || [-0.1, 0.3, 0.02]; grp.rotation.set(r[0], r[1], r[2]);
  return grp;
}
