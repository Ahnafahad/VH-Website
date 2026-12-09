// LexiCore 3D production kit (lab only, never shipped).
// Core: studio, materials, relief/height-map helpers, glyph drawing DSL, shape helpers.
// Builders live in badges.js and objs.js. Batch entry: batch.html -> window.renderSpec(spec).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export { THREE };

// ---------------------------------------------------------------- studio
let renderer, scene, camera, pmrem, lights = [];
export async function init(px) {
  const f1 = new FontFace('Cormorant', 'url(/src/app/fonts/cormorant-garamond.woff2)', { weight: '300 700' });
  const f2 = new FontFace('Sora', 'url(/src/app/fonts/sora.woff2)', { weight: '100 800' });
  await Promise.all([f1.load(), f2.load()]); document.fonts.add(f1); document.fonts.add(f2);
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(px, px);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = false;
  document.body.appendChild(renderer.domElement);
  pmrem = new THREE.PMREMGenerator(renderer);
  camera = new THREE.PerspectiveCamera(22, 1, 0.1, 100);
}
export function resize(px) { renderer.setSize(px, px); }
export function newScene(exposure = 1.0, envI = 0.85) {
  if (scene) { scene.traverse(o => { o.geometry?.dispose?.(); const m = o.material; (Array.isArray(m) ? m : [m]).forEach(x => { if (!x) return; for (const k in x) if (x[k]?.isTexture) x[k].dispose(); x.dispose?.(); }); }); }
  scene = new THREE.Scene();
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = envI; renderer.toneMappingExposure = exposure;
  const key = new THREE.DirectionalLight(0xfff0d8, 2.4); key.position.set(-3, 4.5, 5);
  const fill = new THREE.DirectionalLight(0xdfe6ff, 0.35); fill.position.set(4, 1, 3);
  const rim = new THREE.DirectionalLight(0xffe2b0, 1.6); rim.position.set(3.5, 3, -4);
  scene.add(key, fill, rim); return scene;
}
export function fit(obj, margin = 0.9, dir = [0, 0.02, 1], fov = 22) {
  camera.fov = fov; obj.updateMatrixWorld(true);
  const box = new THREE.Box3(); obj.traverse(o => { if (o.isMesh && !o.userData.nofit) box.expandByObject(o); }); const ctr = box.getCenter(new THREE.Vector3());
  const d3 = new THREE.Vector3(...dir).normalize();
  const pts = []; for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) pts.push(new THREE.Vector3(x, y, z));
  let d = 6;
  for (let it = 0; it < 40; it++) {
    camera.position.copy(ctr).addScaledVector(d3, d); camera.lookAt(ctr); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    let m = 0; for (const p of pts) { const n = p.clone().project(camera); m = Math.max(m, Math.abs(n.x), Math.abs(n.y)); }
    d *= m / margin; if (Math.abs(m - margin) < 0.003) break;
  }
}
export function draw(root) { scene.add(root); renderer.render(scene, camera); return renderer.domElement.toDataURL('image/png'); }
export const getScene = () => scene;

// ---------------------------------------------------------------- materials
export const M = (o) => new THREE.MeshPhysicalMaterial(o);
export const metal = (color, rough = 0.3, extra = {}) => M({ color, metalness: 1, roughness: rough, ...extra });
export const ink = (color = 0x1a1714, extra = {}) => M({ color, metalness: 0, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.07, ...extra });

// brass & ink tiers, mapped to lx tokens in ../MATERIALS.md
export const TIERS = {
  bronze:   { body: 0xa56f43, rel: 0xcf9460, field: 0x1e1612, rough: 0.34 },
  silver:   { body: 0xb3b0aa, rel: 0xdedbd4, field: 0x17191b, rough: 0.3 },
  gold:     { body: 0xc79c45, rel: 0xe5bf6c, field: 0x1a1714, rough: 0.28 },
  obsidian: { body: 0x15110f, rel: 0xcfa44c, field: 0x0b0908, rough: 0.12, ember: true },
  locked:   { body: 0x3c3a37, rel: 0x66625c, field: 0x131211, rough: 0.88, matte: true },
};
export function tierMats(tier, inlay) {
  const t = TIERS[tier] || TIERS.gold;
  const body = t.ember ? M({ color: t.body, metalness: 0.25, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04 })
    : t.matte ? M({ color: t.body, metalness: 0, roughness: t.rough }) : metal(t.body, t.rough, { clearcoat: 0.3, clearcoatRoughness: 0.25 });
  const field = t.matte ? M({ color: t.field, roughness: 0.9 }) : ink(t.field);
  let rel;
  if (inlay != null) rel = M({ color: inlay, metalness: 0.5, roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.2, emissive: new THREE.Color(inlay), emissiveIntensity: 0.12 });
  else rel = t.matte ? M({ color: t.rel, roughness: 0.8 })
    : metal(t.rel, 0.22, t.ember ? { emissive: new THREE.Color(0xff8a2a), emissiveIntensity: 0.22 } : {});
  return { body, field, rel, t };
}

// ---------------------------------------------------------------- relief
export function heightCanvas(size, drawFn) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, size, size);
  g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  g.save(); g.scale(size / 100, size / 100); drawFn(g, U(g)); g.restore(); return c;
}
export function normalFromHeight(src, blurPx, strength) {
  const s = src.width, b = document.createElement('canvas'); b.width = b.height = s;
  const bg = b.getContext('2d'); bg.filter = `blur(${blurPx}px)`; bg.drawImage(src, 0, 0);
  const h = bg.getImageData(0, 0, s, s).data;
  const out = document.createElement('canvas'); out.width = out.height = s;
  const og = out.getContext('2d'); const img = og.createImageData(s, s); const o = img.data;
  const H = (x, y) => h[((Math.min(s - 1, Math.max(0, y)) * s) + Math.min(s - 1, Math.max(0, x))) * 4] / 255;
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const len = Math.hypot(dx, dy, 1); const i = (y * s + x) * 4;
    o[i] = (-dx / len * 0.5 + 0.5) * 255; o[i + 1] = (dy / len * 0.5 + 0.5) * 255; o[i + 2] = (1 / len * 0.5 + 0.5) * 255; o[i + 3] = 255;
  }
  og.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(out); t.colorSpace = THREE.NoColorSpace; return t;
}
// A flat plane (side = world size) whose alpha mask + normal come from a drawn height map.
export function reliefPlane(side, drawFn, mat, z, size = 1024, strength = 7) {
  const hc = heightCanvas(size, drawFn);
  const m = mat.clone(); m.alphaMap = new THREE.CanvasTexture(hc); m.alphaTest = 0.5;
  m.normalMap = normalFromHeight(hc, size / 220, strength);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(side, side), m); mesh.position.z = z; return mesh;
}
// Paint a colour canvas (for faces: leather, wood, label ink etc.)
export function paintTex(w, h, fn, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); fn(g, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function weaveTex(rep = 3) {
  const t = paintTex(128, 128, (g) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 128; i += 2) { g.fillStyle = i % 4 ? '#a0a0a0' : '#606060'; g.fillRect(i, 0, 1, 128); g.fillStyle = i % 4 ? '#707070' : '#909090'; g.fillRect(0, i, 128, 1); }
  }, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return t;
}
export function grainTex(rep = 2, amt = 40) {
  const t = paintTex(256, 256, (g) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) { const v = 128 + (Math.random() - 0.5) * amt * 2; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  }, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return t;
}

// ---------------------------------------------------------------- drawing DSL (100-unit box)
function U(g) {
  const u = {
    c: (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); },
    C: (x, y, r, w) => { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); },
    A: (x, y, r, a0, a1, w, ccw = false) => { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a0, a1, ccw); g.stroke(); },
    L: (w, ...p) => { g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); },
    P: (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); },
    R: (x, y, w, h, r = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); },
    Rs: (x, y, w, h, r, lw) => { g.lineWidth = lw; g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke(); },
    D: (d) => g.fill(new Path2D(d)),
    Ds: (d, w) => { g.lineWidth = w; g.stroke(new Path2D(d)); },
    T: (t, x, y, size, font = 'Cormorant', wt = 600) => { g.font = `${wt} ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); },
    star: (x, y, R, r, n = 5, rot = -Math.PI / 2) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, rr = i % 2 ? r : R; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); },
    cut: (fn) => { g.save(); g.fillStyle = '#000'; g.strokeStyle = '#000'; fn(); g.restore(); },
    head: (x, y, a, s = 12) => { g.beginPath(); g.moveTo(x + Math.cos(a) * s, y + Math.sin(a) * s); g.lineTo(x + Math.cos(a + 2.5) * s, y + Math.sin(a + 2.5) * s); g.lineTo(x + Math.cos(a - 2.5) * s, y + Math.sin(a - 2.5) * s); g.closePath(); g.fill(); },
    arrowArc: (x, y, r, a0, a1, w, hs = 16) => { u.A(x, y, r, a0, a1, w); const d = a1 > a0 ? 1 : -1; u.head(x + Math.cos(a1) * r, y + Math.sin(a1) * r, a1 + d * Math.PI / 2, hs); },
    rot: (cx, cy, a, fn) => { g.save(); g.translate(cx, cy); g.rotate(a); g.translate(-cx, -cy); fn(); g.restore(); },
  };
  return u;
}

// ---------------------------------------------------------------- shapes
export function roundedPoly(pts, rad) {
  const s = new THREE.Shape(); const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
    const a = new THREE.Vector2(p0[0] - p1[0], p0[1] - p1[1]).normalize(), b = new THREE.Vector2(p2[0] - p1[0], p2[1] - p1[1]).normalize();
    const A = [p1[0] + a.x * rad, p1[1] + a.y * rad], B = [p1[0] + b.x * rad, p1[1] + b.y * rad];
    if (i === 0) s.moveTo(A[0], A[1]); else s.lineTo(A[0], A[1]);
    s.quadraticCurveTo(p1[0], p1[1], B[0], B[1]);
  }
  s.closePath(); return s;
}
export function scalloped(R, N, amp, seg = 8) {
  const s = new THREE.Shape();
  for (let i = 0; i <= N * seg; i++) { const a = i / (N * seg) * Math.PI * 2, r = R + amp * Math.cos(a * N); if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  return s;
}
export function ringGeo(shape, outer, inner, depth) {
  const pts = shape.getPoints(48);
  const o = new THREE.Shape(pts.map(p => new THREE.Vector2(p.x * outer, p.y * outer)));
  o.holes.push(new THREE.Path(pts.map(p => new THREE.Vector2(p.x * inner, p.y * inner)).reverse()));
  return new THREE.ExtrudeGeometry(o, { depth, bevelEnabled: true, bevelThickness: depth * 0.4, bevelSize: depth * 0.4, bevelSegments: 2, curveSegments: 8 });
}
export function shadowBlob(y, w, o, depthRatio = 0.32) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, `rgba(0,0,0,${o})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * depthRatio), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2 + 0.02; m.position.y = y; m.userData.nofit = true; return m;
}
export function glowSprite(size, rgb = '255,150,50', a = 0.5, z = -0.5) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(0.5, `rgba(${rgb},${a * 0.25})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false }));
  m.position.z = z; m.userData.nofit = true; return m;
}
