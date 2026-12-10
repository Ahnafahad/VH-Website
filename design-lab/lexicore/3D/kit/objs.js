// Scene-object builders: book, embers, game covers, win key, podium, plaque, empty-state objects.
import { THREE, M, metal, ink, reliefPlane, paintTex, weaveTex, grainTex, shadowBlob, glowSprite, roundedPoly, TIERS } from './lib.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLYPHS } from './glyphs.js';

const BRASS = 0xc79c45, BRASS_HI = 0xe5bf6c, INK = 0x1a1714, LEATHER = 0x23201c;
const brass = (r = 0.28, x = {}) => metal(BRASS, r, { clearcoat: 0.3, clearcoatRoughness: 0.25, ...x });
const brassHi = (r = 0.22) => metal(BRASS_HI, r);
const leather = (c = LEATHER, rough = 0.55) => M({ color: c, roughness: rough, bumpMap: grainTex(2, 55), bumpScale: 1.2, clearcoat: 0.35, clearcoatRoughness: 0.35, sheen: 0.4, sheenColor: new THREE.Color(0x6b5a44) });
const mesh = (g, m, p = [0, 0, 0], r = [0, 0, 0]) => { const o = new THREE.Mesh(g, m); o.position.set(...p); o.rotation.set(...r); return o; };
const rbox = (w, h, d, m, p, r = 0.03) => mesh(new RoundedBoxGeometry(w, h, d, 4, r), m, p);
const lathe = (pts, seg = 96) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
const rot = (g, [x, y, z]) => { g.rotation.set(x, y, z); return g; };
const coinGeo = (r, t) => lathe([[0, t / 2], [r - 0.07, t / 2], [r - 0.02, t / 2 - 0.02], [r, t / 2 - 0.07], [r, -t / 2 + 0.07], [r - 0.02, -t / 2 + 0.02], [r - 0.07, -t / 2], [0, -t / 2]]).rotateX(Math.PI / 2);
const textPlane = (w, h, draw, mat, z, res = 1024) => { // relief with a non-square plane; draw works in 100 x (100*h/w) units
  const p = reliefPlane(1, (g, u) => { g.scale(1, w / h); draw(g, u); }, mat, z, res, 6); p.geometry = new THREE.PlaneGeometry(w, h); return p;
};

// ---------------------------------------------------------------- hero book (3D-3)
function bookGroup({ W = 1.5, H = 2.1, T = 0.44, cover = LEATHER, ring = false } = {}) {
  const grp = new THREE.Group(); const c = 0.05;
  const cm = leather(cover);
  for (const z of [T / 2 - c / 2, -T / 2 + c / 2]) grp.add(rbox(W, H, c, cm, [0, 0, z], 0.02));
  grp.add(rbox(0.07, H, T, cm, [-W / 2 + 0.02, 0, 0], 0.025));
  // spine bands
  for (const y of [-0.62, -0.58, 0.58, 0.62]) grp.add(mesh(new THREE.BoxGeometry(0.02, 0.018, T + 0.01), brassHi(), [-W / 2 - 0.02, y, 0]));
  const ec = document.createElement('canvas'); ec.width = 512; ec.height = 64; const eg = ec.getContext('2d');
  eg.fillStyle = '#c79b4b'; eg.fillRect(0, 0, 512, 64);
  for (let i = 0; i < 160; i++) { eg.fillStyle = `rgba(255,236,190,${Math.random() * 0.35})`; eg.fillRect(0, Math.random() * 64, 512, 0.6); }
  const et = new THREE.CanvasTexture(ec); et.colorSpace = THREE.SRGBColorSpace;
  const edge = M({ map: et, metalness: 0.9, roughness: 0.35 }); const paper = M({ color: 0xe9dfcb, roughness: 0.9 });
  const pages = mesh(new THREE.BoxGeometry(W - 0.07, H - 0.08, T - c * 2), [edge, paper, edge, edge, paper, paper], [0.02, 0, 0]); grp.add(pages);
  // brass corner guards on the front cover
  for (const [sx, sy] of [[1, 1], [1, -1]]) grp.add(mesh(new RoundedBoxGeometry(0.2, 0.2, 0.012, 2, 0.005), brassHi(), [sx * (W / 2 - 0.1) , sy * (H / 2 - 0.1), T / 2 + 0.004]));
  const plate = textPlane(1.15, 1.6, (g, u) => {
    u.T('L', 50, 49, 78, 'Cormorant', 500); g.lineWidth = 0.9; g.strokeRect(6, 8, 88, 84 * 1.0); g.strokeRect(10, 12, 80, 76);
    u.star(50, 83, 3.2, 1.4, 5);
  }, brassHi(0.2), T / 2 + 0.003); grp.add(plate);
  // bookmark: a short cloth tab peeking from the foot
  const bs = new THREE.Shape(); bs.moveTo(-0.055, 0); bs.lineTo(0.055, 0); bs.lineTo(0.055, -0.22); bs.lineTo(0, -0.15); bs.lineTo(-0.055, -0.22); bs.closePath();
  grp.add(mesh(new THREE.ExtrudeGeometry(bs, { depth: 0.012, bevelEnabled: false }), M({ color: 0x6b2a22, roughness: 0.88, bumpMap: weaveTex(), bumpScale: 0.5, sheen: 0.8, sheenColor: new THREE.Color(0xd9a070) }), [0.12, -H / 2 + 0.06, 0.02]));
  if (ring) {
    const r = new THREE.Group();
    r.add(mesh(new THREE.TorusGeometry(1.4, 0.016, 12, 160), brassHi(0.15)));
    r.add(mesh(new THREE.SphereGeometry(0.075, 24, 16), brassHi(0.1), [1.4, 0, 0]));
    r.add(mesh(new THREE.SphereGeometry(0.045, 24, 16), brassHi(0.1), [-0.75, 1.18, 0]));
    r.rotation.set(1.25, 0.15, 0.55); grp.add(r);
  }
  return grp;
}
const book = (s) => { const g = new THREE.Group(); const b = bookGroup({ ring: false, cover: 0x2b2722 }); b.rotation.set(0.14, -0.7, 0.03); g.add(b); const sh = shadowBlob(-1.2, 3.6, 0.5); g.add(sh); return g; };

// ---------------------------------------------------------------- embers (3D-5)
function flameGeo(h, r, lean = 0, seg = 28) {
  const pts = []; for (let i = 0; i <= seg; i++) { const t = i / seg; const w = r * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.95) * (1 - t * 0.18); pts.push(new THREE.Vector2(Math.max(w, 0.0001), t * h)); }
  const g = new THREE.LatheGeometry(pts, 36); const p = g.attributes.position; const col = new Float32Array(p.count * 3);
  const A = new THREE.Color(0xb4400f), B = new THREE.Color(0xe58f14), C = new THREE.Color(0xfbe5a0);
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h; p.setX(i, p.getX(i) + lean * y * y * h + 0.07 * h * Math.sin(y * 5) * y); const c = y < 0.5 ? A.clone().lerp(B, y * 2) : B.clone().lerp(C, (y - 0.5) * 2 * 0.6); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
const flameMat = (o = 0.88) => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: o, depthWrite: false, toneMapped: false });
function flameStack(h, r, lean, x = 0, z = 0, y = 0) {
  const g = new THREE.Group();
  g.add(mesh(flameGeo(h, r, lean), flameMat(0.72)));
  const m2 = mesh(flameGeo(h * 0.72, r * 0.62, lean * 0.6), flameMat(0.9)); m2.scale.setScalar(1); g.add(m2);
  const core = new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0.95, toneMapped: false, depthWrite: false });
  g.add(mesh(flameGeo(h * 0.42, r * 0.3, lean * 0.3), core));
  g.position.set(x, y, z); return g;
}
function coals(n, R, y, seed = 3) {
  const g = new THREE.Group(); let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * R, sz = 0.16 + rnd() * 0.12;
    const m = M({ color: 0x2b1a12, roughness: 0.55, metalness: 0.1, flatShading: true, emissive: new THREE.Color(rnd() > 0.45 ? 0xd9480f : 0x7a2a0a), emissiveIntensity: 0.55 + rnd() * 0.4 });
    const c = mesh(new THREE.IcosahedronGeometry(sz, 0), m, [Math.cos(a) * d, y + sz * 0.4, Math.sin(a) * d * 0.7], [rnd() * 3, rnd() * 3, rnd() * 3]); c.scale.set(1, 0.7 + rnd() * 0.4, 1 + rnd() * 0.3); g.add(c);
  }
  return g;
}
function sparks(n, R, H, seed = 9) {
  const g = new THREE.Group(); let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const a = rnd() * 6.28, d = rnd() * R; g.add(mesh(new THREE.SphereGeometry(0.022 + rnd() * 0.026, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffc46b, toneMapped: false }), [Math.cos(a) * d, H * (0.35 + rnd() * 0.65), Math.sin(a) * d * 0.5])); }
  return g;
}
function ember(s) {
  const n = s.level; const g = new THREE.Group();
  const cfg = { 3: { bowl: 0.78, stem: 0, flames: [[0.95, 0.32, 0.06, 0, 0]], coals: 5, sp: 0, glow: 1.6 }, 7: { bowl: 0.9, stem: 0, flames: [[1.5, 0.42, 0.1, 0, 0], [0.9, 0.26, -0.08, 0.34, 0.05]], coals: 7, sp: 2, glow: 2.2 }, 30: { bowl: 1.0, stem: 0.7, flames: [[2.0, 0.5, 0.1, 0, 0], [1.3, 0.32, -0.1, -0.42, 0.05], [1.1, 0.28, 0.1, 0.45, -0.05]], coals: 9, sp: 5, glow: 3 }, 100: { bowl: 1.12, stem: 1.15, flames: [[2.7, 0.58, 0.12, 0, 0], [1.8, 0.36, -0.12, -0.5, 0.05], [1.6, 0.34, 0.12, 0.52, -0.04], [1.0, 0.24, -0.06, -0.2, 0.2], [1.0, 0.24, 0.06, 0.22, 0.2]], coals: 12, sp: 9, glow: 4.2 } }[n];
  const R = cfg.bowl, y0 = cfg.stem;
  // bowl
  g.add(mesh(lathe([[0, 0], [R * 0.42, 0.01], [R * 0.78, 0.12], [R * 0.98, 0.38], [R * 1.02, 0.46], [R * 0.96, 0.46], [R * 0.92, 0.38], [R * 0.7, 0.2], [0.001, 0.12]]), brass(0.3, { side: THREE.DoubleSide }), [0, y0, 0]));
  g.add(mesh(new THREE.TorusGeometry(R * 1.0, 0.03, 12, 80), brassHi(0.2), [0, y0 + 0.46, 0], [Math.PI / 2, 0, 0]));
  if (cfg.stem) { // pedestal
    g.add(mesh(lathe([[0.001, 0], [0.55, 0], [0.6, 0.05], [0.4, 0.12], [0.16, 0.2], [0.11, 0.5], [0.16, 0.7], [0.26, 0.78], [R * 0.5, y0 - 0.02], [0.001, y0 - 0.02]]), brass(0.3)));
    if (n === 100) g.add(mesh(new THREE.TorusGeometry(R * 1.0, 0.018, 10, 80), brass(0.3), [0, y0 + 0.3, 0], [Math.PI / 2, 0, 0]));
  }
  g.add(coals(cfg.coals, R * 0.62, y0 + 0.1));
  for (const [h, r, l, x, z] of cfg.flames) g.add(flameStack(h, r, l, x * R, z, y0 + 0.4));
  g.add(sparks(cfg.sp, R * 0.8, cfg.flames[0][0] + 0.9, 5 + n));
  const gl = glowSprite(cfg.glow, '255,140,40', 0.5, -0.8); gl.position.y = y0 + 0.4 + cfg.flames[0][0] * 0.4; g.add(gl);
  g.add(shadowBlob(-0.02, R * 2.6, 0.45));
  g.rotation.set(0.12, 0, 0); return g;
}

// ---------------------------------------------------------------- game covers (3D-11)
function coverHunt() {
  const g = new THREE.Group(); const f = new THREE.Group();
  const lm = leather(0x2d2823); const W = 2.0, H = 2.5;
  f.add(rbox(W, H, 0.08, lm, [0, 0, -0.1], 0.03)); // back panel
  for (let i = 0; i < 4; i++) f.add(rbox(W - 0.1 - i * 0.01, H - 0.12, 0.02, M({ color: 0xe9dfcb, roughness: 0.9 }), [0.01, -0.02, -0.04 + i * 0.012], 0.005)); // papers peeking
  f.add(rbox(W, H - 0.1, 0.1, lm, [0, -0.04, 0.06], 0.035)); // front panel
  f.add(rbox(0.8, 0.22, 0.1, lm, [0.55, H / 2 + 0.06, 0.04], 0.04)); // tab
  // brass strap and clasp
  f.add(rbox(0.16, H - 0.1, 0.014, brass(0.26), [-0.55, -0.04, 0.116], 0.004));
  f.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 40).rotateX(Math.PI / 2), brassHi(0.2), [-0.55, 0.15, 0.13]));
  f.add(mesh(new THREE.TorusGeometry(0.17, 0.02, 10, 40), brass(0.25), [-0.55, 0.15, 0.15]));
  f.add(textPlane(1.0, 1.0, (gg, u) => { gg.lineWidth = 1.2; u.C(50, 50, 40, 2); u.T('?', 50, 52, 66, 'Cormorant', 600); }, brassHi(0.22), 0.116).translateX(0.45).translateY(0.35));
  f.add(textPlane(1.1, 0.3, (gg, u) => { gg.font = '600 13px Sora'; u.T('WORD HUNT', 50, 14, 15, 'Sora', 600); }, brassHi(0.22), 0.116).translateX(0.4).translateY(-0.12));
  f.rotation.set(0.05, 0.32, -0.04); g.add(f);
  // magnifier lying across the lower right
  const mg = new THREE.Group();
  mg.add(mesh(new THREE.TorusGeometry(0.58, 0.075, 20, 80), brass(0.24)));
  mg.add(mesh(new THREE.CircleGeometry(0.55, 64), M({ color: 0xdde6e8, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.22, clearcoat: 1, ior: 1.5 }), [0, 0, 0.0]));
  mg.add(mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.5, 20), brass(0.28), [0, -0.86, 0]));
  mg.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.62, 24), M({ color: 0x15110f, roughness: 0.35, clearcoat: 0.8 }), [0, -1.4, 0]));
  mg.add(mesh(new THREE.SphereGeometry(0.1, 20, 14), brassHi(0.2), [0, -1.74, 0]));
  mg.position.set(0.5, -0.95, 0.5); mg.rotation.set(0.1, 0.1, 0.62); mg.scale.setScalar(1.0); g.add(mg);
  g.add(shadowBlob(-1.34, 3.6, 0.45)); return g;
}
function coverCharge() {
  const g = new THREE.Group(); const t = TIERS.gold;
  g.add(mesh(coinGeo(1.5, 0.3), brass(0.27)));
  g.add(mesh(new THREE.CircleGeometry(1.22, 96), ink(INK), [0, 0, 0.152]));
  g.add(mesh(new THREE.TorusGeometry(1.24, 0.035, 12, 120), brassHi(0.2), [0, 0, 0.16]));
  const bs = new THREE.Shape(); [[0.22, 0.95], [-0.5, -0.1], [-0.08, -0.1], [-0.28, -0.98], [0.5, 0.18], [0.08, 0.18]].forEach(([x, y], i) => i ? bs.lineTo(x, y) : bs.moveTo(x, y)); bs.closePath();
  const bolt = mesh(new THREE.ExtrudeGeometry(bs, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 4 }), M({ color: 0xf0b254, metalness: 0.9, roughness: 0.2, emissive: new THREE.Color(0xff9a2e), emissiveIntensity: 0.5 }), [0, 0, 0.16]);
  g.add(bolt);
  // energy arcs orbiting the coin
  const arcM = new THREE.MeshBasicMaterial({ color: 0xffb454, toneMapped: false });
  [[1.85, 1.3, [0.5, 0.2, 0.3]], [1.95, 1.0, [-0.6, 0.5, 2.4]], [1.75, 0.8, [0.2, -0.7, 4.2]]].forEach(([r, a, rr]) => { const o = mesh(new THREE.TorusGeometry(r, 0.028, 8, 80, a), arcM, [0, 0, 0.1], rr); g.add(o); });
  for (const [x, y, z] of [[1.6, 1.15, 0.3], [-1.55, -0.6, 0.5], [0.4, -1.8, 0.3], [-1.0, 1.55, 0.2]]) g.add(mesh(new THREE.SphereGeometry(0.05, 12, 10), arcM, [x, y, z]));
  const gl = glowSprite(4.8, '255,150,50', 0.28, -0.4); g.add(gl);
  g.rotation.set(-0.12, 0.38, 0.05); return g;
}
function annular(r0, r1, a0, a1, depth, mat) {
  const s = new THREE.Shape(); s.absarc(0, 0, r1, a0, a1, false); s.absarc(0, 0, r0, a1, a0, true); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 16 }); geo.translate(0, 0, -depth / 2); return mesh(geo, mat);
}
function coverLast() {
  const g = new THREE.Group(); const stone = M({ color: 0x1b1816, metalness: 0.15, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.12 });
  const gap = 0.025, pi = Math.PI, ang = [0, 0.2, 0.4, 0.6, 0.8, 1.0].map(v => v * pi);
  for (let i = 0; i < 5; i++) { if (i === 2) continue; g.add(annular(1.0, 1.72, ang[i] + gap, ang[i + 1] - gap, 0.55, stone)); }
  const key = annular(0.97, 1.92, ang[2] + gap, ang[3] - gap, 0.7, brass(0.26)); g.add(key);
  for (const sx of [-1, 1]) { g.add(rbox(0.72, 1.3, 0.55, stone, [sx * 1.36, -0.65, 0], 0.03)); }
  // void and ember light
  g.add(mesh(new THREE.PlaneGeometry(2.0, 2.0), M({ color: 0x070504, roughness: 1 }), [0, 0.0, -0.22]));
  const gl = glowSprite(3.6, '255,120,30', 0.55, -0.12); gl.position.y = 0.1; g.add(gl);
  // keyhole on the keystone
  const kh = textPlane(0.5, 0.7, (gg, u) => { u.c(50, 40, 26); u.P(40, 50, 60, 50, 74, 112, 26, 112); }, M({ color: 0xff9a3a, emissive: new THREE.Color(0xff7a1f), emissiveIntensity: 1.2, roughness: 0.4, metalness: 0.3 }), 0.43);
  kh.position.set(0, 1.5, 0.43); kh.scale.setScalar(0.62); kh.rotation.z = 0; g.add(kh);
  // threshold
  g.add(rbox(3.6, 0.14, 0.9, brass(0.3), [0, -1.35, 0.1], 0.03));
  g.rotation.set(0.1, -0.35, 0); return g;
}

// ---------------------------------------------------------------- Word Hunt win object (3D-6)
function winKey() {
  const g = new THREE.Group(); const b = brassHi(0.2); const bm = brass(0.26);
  const key = new THREE.Group();
  key.add(mesh(new THREE.TorusGeometry(0.5, 0.11, 24, 72), b, [0, 1.5, 0]));
  key.add(mesh(new THREE.TorusGeometry(0.22, 0.05, 16, 48), bm, [0, 1.5, 0]));
  for (const a of [0, 2.09, 4.19]) key.add(mesh(new THREE.SphereGeometry(0.09, 20, 14), b, [Math.sin(a) * 0.5, 1.5 + Math.cos(a) * 0.5, 0]));
  key.add(mesh(new THREE.CylinderGeometry(0.085, 0.085, 2.0, 28), bm, [0, 0.3, 0]));
  for (const y of [0.95, 0.8]) key.add(mesh(new THREE.TorusGeometry(0.115, 0.04, 12, 36), b, [0, y, 0], [Math.PI / 2, 0, 0]));
  key.add(rbox(0.42, 0.18, 0.14, bm, [0.25, -0.5, 0], 0.02)); key.add(rbox(0.3, 0.16, 0.14, bm, [0.2, -0.25, 0], 0.02)); key.add(rbox(0.36, 0.14, 0.14, bm, [0.23, -0.72, 0], 0.02));
  key.rotation.z = -0.62; key.position.set(0.1, 0, 0); g.add(key);
  // tag
  const tag = new THREE.Group(); tag.add(mesh(coinGeo(0.55, 0.1), brass(0.28)));
  tag.add(mesh(new THREE.CircleGeometry(0.44, 64), ink(INK), [0, 0, 0.052]));
  tag.add(reliefPlane(0.9, (gg, u) => { u.L(14, 28, 52, 44, 68, 74, 34); }, brassHi(0.22), 0.056, 512, 6));
  tag.position.set(-0.85, -0.55, 0.08); tag.rotation.set(0.1, 0.25, 0.2); g.add(tag);
  const link = mesh(new THREE.TorusGeometry(0.16, 0.025, 10, 40), bm, [-0.62, -0.1, 0.06], [0.2, 1.2, 0.5]); g.add(link);
  g.rotation.set(0.1, -0.25, 0); return g;
}

// ---------------------------------------------------------------- podium and plaque (3D-7)
function podium() {
  const g = new THREE.Group(); const stone = M({ color: 0x24211e, metalness: 0.1, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.15 });
  const steps = [[-1.22, 1.3, '2', TIERS.silver.body, 0xdedbd4], [0, 1.85, '1', BRASS, BRASS_HI], [1.22, 0.95, '3', TIERS.bronze.body, 0xcf9460]];
  for (const [x, h, n, cb, cr] of steps) {
    g.add(rbox(1.14, h, 1.0, stone, [x, h / 2, 0], 0.04));
    g.add(rbox(1.2, 0.07, 1.06, metal(cb, 0.28), [x, h + 0.035, 0], 0.025));
    g.add(textPlane(0.9, 0.9, (gg, u) => u.T(n, 50, 52, 80, 'Cormorant', 700), metal(cr, 0.22), 0.505).translateX(x).translateY(h * 0.55));
    const coin = mesh(coinGeo(0.36, 0.07), metal(cb, 0.26), [x, h + 0.07 + 0.36, -0.12], [0.18, 0, 0]); coin.rotation.x = 0.18; g.add(coin);
    g.add(mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.008, 40).rotateX(Math.PI / 2), ink(INK), [x, h + 0.43, -0.075], [0.18, 0, 0]));
    const st = reliefPlane(0.56, (gg, u) => u.star(50, 52, 34, 14, 5), metal(cr, 0.22), 0.0, 512, 6); st.position.set(x, h + 0.43, -0.065); st.rotation.x = 0.18; g.add(st);
    g.add(mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.05, 24), metal(cb, 0.3), [x, h + 0.08, -0.15]).translateZ(0));
  }
  g.add(shadowBlob(-0.01, 5.2, 0.5, 0.4));
  g.rotation.set(0.0, -0.32, 0); return g;
}
function plaque() {
  const g = new THREE.Group(); const W = 3.0, H = 2.0;
  g.add(rbox(W, H, 0.18, M({ color: 0x1d1916, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 }), [0, 0, 0], 0.05));
  const fr = new THREE.Shape(); fr.absarc(0, 0, 0.0001, 0, 6.28); const outer = roundedPoly([[-W / 2 + 0.12, H / 2 - 0.12], [W / 2 - 0.12, H / 2 - 0.12], [W / 2 - 0.12, -H / 2 + 0.12], [-W / 2 + 0.12, -H / 2 + 0.12]], 0.08);
  const inner = roundedPoly([[-W / 2 + 0.2, H / 2 - 0.2], [W / 2 - 0.2, H / 2 - 0.2], [W / 2 - 0.2, -H / 2 + 0.2], [-W / 2 + 0.2, -H / 2 + 0.2]], 0.05);
  outer.holes.push(new THREE.Path(inner.getPoints(12).reverse())); g.add(mesh(new THREE.ExtrudeGeometry(outer, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 }), brass(0.26), [0, 0, 0.09]));
  g.add(textPlane(2.5, 1.55, (gg, u) => {
    const cx = 50, cy = 50 * 1.55 / 2.5 * 1.0; // drawing area is 100 x 62
    gg.save(); gg.translate(0, 0);
    u.star(cx, 12, 5, 2.2, 5);
    u.T('HALL', cx, 25, 21, 'Cormorant', 600); u.T('OF FAME', cx, 40, 12, 'Sora', 600);
    gg.restore();
    gg.lineWidth = 0.7; gg.beginPath(); gg.moveTo(30, 50); gg.lineTo(70, 50); gg.stroke();
    for (const side of [-1, 1]) for (let i = 0; i < 7; i++) { const t = i / 6; gg.save(); gg.translate(cx + side * (38 + 4 * Math.sin(t * Math.PI)), 12 + i * 7.4); gg.rotate(side * (0.35 + t * 0.15) + (i % 2 ? 0.5 : -0.5) * side * 0.4); gg.beginPath(); gg.ellipse(0, 0, 1.9, 4.2, 0, 0, 6.28); gg.fill(); gg.restore(); gg.lineWidth = 0.7; }
    gg.lineWidth = 0.8; for (const side of [-1, 1]) { gg.beginPath(); gg.moveTo(cx + side * 37, 10); gg.quadraticCurveTo(cx + side * 43, 34, cx + side * 37, 58); gg.stroke(); }
    u.c(cx, 57, 1.2);
  }, brassHi(0.22), 0.108));
  for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) g.add(mesh(new THREE.SphereGeometry(0.045, 16, 12), brassHi(0.2), [x * (W / 2 - 0.1), y * (H / 2 - 0.1), 0.1]));
  g.rotation.set(-0.12, 0.3, 0.02); return g;
}

// ---------------------------------------------------------------- empty states (3D-12)
const spineBands = (w, h, d, ys) => ys.map(y => mesh(new THREE.BoxGeometry(w + 0.012, 0.03, d + 0.012), brassHi(0.25), [0, y, 0]));
function emptyBooks() {
  const g = new THREE.Group(); const paper = M({ color: 0xe9dfcb, roughness: 0.9 });
  const defs = [[2.5, 0.44, 1.7, 0x23201c, 0.0, 0], [2.2, 0.38, 1.5, 0x2c3a52, 0.06, 0.12], [1.9, 0.34, 1.3, 0x3a2e24, -0.04, -0.07]];
  let y = 0;
  defs.forEach(([w, h, d, c, dx, ry], i) => {
    const b = new THREE.Group(); const cm = leather(c);
    b.add(rbox(w, h, d, cm, [0, 0, 0], 0.03));
    if (i === 1) { const p = mesh(new THREE.BoxGeometry(w - 0.14, h - 0.1, 0.05), [paper, paper, paper, paper, paper, paper], [0, 0, d / 2 - 0.02]); b.add(p); }
    else spineBands(w, h, d, []).forEach(m => b.add(m));
    if (i !== 1) { for (const x of [-w / 2 + 0.34, w / 2 - 0.34]) b.add(mesh(new THREE.BoxGeometry(0.03, h + 0.012, 0.035), brassHi(0.25), [x, 0, d / 2 + 0.005])); b.add(rbox(0.7, h * 0.5, 0.012, brassHi(0.24), [0, 0, d / 2 + 0.008], 0.004)); }
    b.position.set(dx, y + h / 2, 0); b.rotation.y = ry; g.add(b); y += h;
  });
  const seal = new THREE.Group(); seal.add(mesh(coinGeo(0.32, 0.08), brass(0.27))); seal.add(mesh(new THREE.CircleGeometry(0.25, 48), ink(INK), [0, 0, 0.042]));
  seal.add(reliefPlane(0.5, (gg, u) => u.L(13, 26, 52, 44, 68, 76, 32), brassHi(0.22), 0.046, 512, 6));
  seal.position.set(0.15, y + 0.2, 0.1); seal.rotation.set(-1.15, 0.1, 0.3); g.add(seal);
  g.add(shadowBlob(-0.01, 4.2, 0.5)); g.rotation.set(0.22, -0.32, 0); return g;
}
function emptyHourglass() {
  const g = new THREE.Group(); const glass = M({ color: 0xece6d8, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.26, clearcoat: 1, clearcoatRoughness: 0.03, ior: 1.5, side: THREE.DoubleSide, depthWrite: false });
  const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40; const y = (t - 0.5) * 2.6; const r = 0.12 + 0.75 * Math.pow(Math.abs(t - 0.5) * 2, 1.6) * (1 - 0.05 * Math.abs(t - 0.5)); pts.push([Math.min(r, 0.82) * (Math.abs(t - 0.5) > 0.46 ? 1 - (Math.abs(t - 0.5) - 0.46) * 3 : 1), y]); }
  g.add(mesh(lathe(pts, 64), glass));
  const sandM = M({ color: 0xcfa24e, metalness: 0.5, roughness: 0.55, clearcoat: 0.2 });
  g.add(mesh(lathe([[0.001, -1.22], [0.5, -1.2], [0.62, -1.12], [0.4, -0.78], [0.14, -0.55], [0.001, -0.5]], 48), sandM));
  g.add(mesh(lathe([[0.001, 0.75], [0.12, 0.7], [0.18, 0.62], [0.12, 0.55], [0.001, 0.55]], 24), sandM));
  for (const sy of [-1, 1]) { g.add(mesh(new THREE.CylinderGeometry(1.0, 1.04, 0.14, 64), brass(0.26), [0, sy * 1.37, 0])); g.add(mesh(new THREE.TorusGeometry(1.0, 0.035, 10, 64), brassHi(0.2), [0, sy * 1.3, 0], [Math.PI / 2, 0, 0])); }
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.7, 14), brass(0.28), [Math.cos(a) * 0.93, 0, Math.sin(a) * 0.93])); }
  g.add(shadowBlob(-1.46, 3.0, 0.5)); g.rotation.set(0.08, 0.3, 0.08); return g;
}
function emptyArmillary() {
  const g = new THREE.Group(); const rm = brass(0.26); const rb = metal(TIERS.bronze.body, 0.3);
  g.add(mesh(new THREE.SphereGeometry(0.34, 48, 32), brassHi(0.18)));
  g.add(mesh(new THREE.TorusGeometry(1.25, 0.05, 16, 120), rm, [0, 0, 0], [Math.PI / 2, 0, 0]));
  g.add(mesh(new THREE.TorusGeometry(1.25, 0.05, 16, 120, 4.7), rm, [0, 0, 0], [0, 0, 0.6])); // broken meridian: the offline gap
  g.add(mesh(new THREE.TorusGeometry(1.0, 0.04, 16, 100), rb, [0, 0, 0], [0.4, 1.0, 0.2]));
  g.add(mesh(new THREE.TorusGeometry(0.75, 0.035, 14, 90, 4.0), rb, [0, 0, 0], [1.2, 0.2, 1.2]));
  g.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 3.0, 10), brass(0.3), [0, 0, 0], [0, 0, 0.6]));
  g.add(mesh(lathe([[0.001, -1.65], [0.7, -1.65], [0.76, -1.6], [0.55, -1.52], [0.2, -1.46], [0.12, -1.3], [0.2, -1.2], [0.001, -1.2]]), brass(0.3)));
  g.add(shadowBlob(-1.66, 3.0, 0.45)); g.rotation.set(0.15, 0.2, 0); return g;
}
function emptyCoin() {
  const g = new THREE.Group(); const c = new THREE.Group();
  c.add(mesh(coinGeo(1.3, 0.24), brass(0.3)));
  c.add(mesh(new THREE.CircleGeometry(1.05, 96), ink(INK), [0, 0, 0.122]));
  c.add(mesh(new THREE.TorusGeometry(1.06, 0.03, 12, 100), brassHi(0.22), [0, 0, 0.13]));
  c.add(reliefPlane(2.1, (gg, u) => { u.L(14, 50, 24, 50, 54); u.c(50, 74, 8); }, brassHi(0.22), 0.126, 1024, 6));
  const crack = paintTex(512, 512, (gg) => {
    gg.clearRect(0, 0, 512, 512); gg.lineCap = 'round'; gg.lineJoin = 'round';
    const pts = [[430, 40], [380, 130], [405, 190], [330, 260], [352, 330], [270, 410], [250, 500]];
    for (const [w, col] of [[9, 'rgba(0,0,0,0.85)'], [3, 'rgba(255,230,170,0.5)']]) { gg.strokeStyle = col; gg.lineWidth = w; gg.beginPath(); pts.forEach(([x, y], i) => i ? gg.lineTo(x + (w === 3 ? -3 : 0), y) : gg.moveTo(x, y)); gg.stroke(); }
  });
  c.add(mesh(new THREE.PlaneGeometry(2.1, 2.1), new THREE.MeshBasicMaterial({ map: crack, transparent: true, depthWrite: false, toneMapped: false }), [0, 0, 0.14]));
  c.rotation.set(-0.15, 0.4, 0.12); g.add(c);
  const chip = new THREE.Shape(); chip.moveTo(0, 0); chip.lineTo(0.5, 0.12); chip.lineTo(0.38, 0.5); chip.lineTo(0.05, 0.38); chip.closePath();
  g.add(mesh(new THREE.ExtrudeGeometry(chip, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }), brass(0.3), [1.1, -1.5, 0.3], [-0.9, 0.3, 0.8]));
  g.add(shadowBlob(-1.55, 3.4, 0.4)); return g;
}
function emptyTray() {
  const g = new THREE.Group(); const W = 3.0, D = 2.0;
  const outer = roundedPoly([[-W / 2, D / 2], [W / 2, D / 2], [W / 2, -D / 2], [-W / 2, -D / 2]], 0.28); const inner = roundedPoly([[-W / 2 + 0.16, D / 2 - 0.16], [W / 2 - 0.16, D / 2 - 0.16], [W / 2 - 0.16, -D / 2 + 0.16], [-W / 2 + 0.16, -D / 2 + 0.16]], 0.2);
  outer.holes.push(new THREE.Path(inner.getPoints(14).reverse()));
  const rim = mesh(new THREE.ExtrudeGeometry(outer, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 14 }), brass(0.26)); rim.rotation.x = -Math.PI / 2; g.add(rim);
  const fl = new THREE.Shape(inner.getPoints(14)); const floor = mesh(new THREE.ExtrudeGeometry(fl, { depth: 0.04, bevelEnabled: false }), leather(0x1c1916, 0.7)); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.04; g.add(floor);
  g.add(mesh(new THREE.TorusGeometry(0.0001, 0.0001, 3, 3), brass()));
  g.add(shadowBlob(-0.02, 4.4, 0.45, 0.5)); g.rotation.set(0.0, -0.4, 0); return g;
}
function emptyLock() {
  const g = new THREE.Group();
  g.add(rbox(1.7, 1.35, 0.6, brass(0.27), [0, -0.25, 0], 0.12));
  g.add(rbox(1.38, 1.05, 0.04, ink(INK), [0, -0.25, 0.31], 0.08));
  g.add(textPlane(1.0, 1.0, (gg, u) => { u.c(50, 40, 12); u.P(45, 46, 55, 46, 61, 74, 39, 74); }, brassHi(0.22), 0.335).translateY(-0.2));
  const sh = new THREE.Group();
  sh.add(mesh(new THREE.TorusGeometry(0.52, 0.14, 24, 64, Math.PI), brassHi(0.2), [0, 0.5, 0]));
  for (const x of [-0.52, 0.52]) sh.add(mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.5, 24), brassHi(0.2), [x, 0.27, 0]));
  g.add(sh);
  g.add(shadowBlob(-0.94, 3.0, 0.45)); g.rotation.set(0.05, -0.4, 0); return g;
}

export const OBJS = { book, ember, coverHunt, coverCharge, coverLast, winKey, podium, plaque, emptyBooks, emptyHourglass, emptyArmillary, emptyCoin, emptyTray, emptyLock };
