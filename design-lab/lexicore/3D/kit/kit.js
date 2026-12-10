// LexiCore 3D render kit (lab only, never shipped). Builds one object in one
// art direction and renders it to a transparent canvas for offline capture.
// URL: kit/index.html?obj=medallion|seal|book&dir=AD1|AD2|AD3&px=1024&variant=...
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const q = new URLSearchParams(location.search);
const OBJ = q.get('obj') || 'medallion';
const DIR = q.get('dir') || 'AD1';
const PX = +(q.get('px') || 1024);
const VARIANT = q.get('variant') || '';

// Art directions. Each material maps to an lx token family (../MATERIALS.md).
const DIRS = {
  AD1: { // Brass & ink
    body:   () => new THREE.MeshPhysicalMaterial({ color: 0xb98d3e, metalness: 1, roughness: 0.32, clearcoat: 0.3, clearcoatRoughness: 0.25 }),
    field:  () => new THREE.MeshPhysicalMaterial({ color: 0x1a1714, metalness: 0, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.06 }),
    relief: () => new THREE.MeshPhysicalMaterial({ color: 0xd3a95a, metalness: 1, roughness: 0.22 }),
    paper: 0xe9dfcb, cover: 0x23201c, edge: 'gilt', glow: null,
  },
  AD2: { // Porcelain & gold leaf
    body:   () => new THREE.MeshPhysicalMaterial({ color: 0xc79a43, metalness: 1, roughness: 0.2 }),
    field:  () => new THREE.MeshPhysicalMaterial({ color: 0xf1ebe0, metalness: 0, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.3, sheenColor: new THREE.Color(0xfff4e2) }),
    relief: () => new THREE.MeshPhysicalMaterial({ color: 0xd8b064, metalness: 1, roughness: 0.18 }),
    paper: 0xf4efe6, cover: 0xece4d6, edge: 'gilt', glow: null,
  },
  AD3: { // Obsidian & ember
    body:   () => new THREE.MeshPhysicalMaterial({ color: 0x14110f, metalness: 0.2, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04 }),
    field:  () => new THREE.MeshPhysicalMaterial({ color: 0x0d0b0a, metalness: 0, roughness: 0.35 }),
    relief: () => new THREE.MeshPhysicalMaterial({ color: 0xc98a3c, metalness: 1, roughness: 0.28, emissive: new THREE.Color(0xff8a2a), emissiveIntensity: 0.22 }),
    paper: 0xd9cfbd, cover: 0x17130f, edge: 'ember', glow: 0xff7a1f,
  },
};
const D = DIRS[DIR];

// Studio
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(PX, PX);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
scene.environmentIntensity = 0.85;
const key = new THREE.DirectionalLight(0xfff0d8, 2.4); key.position.set(-3, 4.5, 5); scene.add(key);
const fill = new THREE.DirectionalLight(0xdfe6ff, 0.35); fill.position.set(4, 1, 3); scene.add(fill);
const rim = new THREE.DirectionalLight(0xffe2b0, 1.6); rim.position.set(3.5, 3, -4); scene.add(rim);
const camera = new THREE.PerspectiveCamera(22, 1, 0.1, 100);

// Relief: draw a height map on a canvas, then use it as alpha mask + normal map.
async function loadFonts() {
  const f1 = new FontFace('Cormorant', 'url(/src/app/fonts/cormorant-garamond.woff2)', { weight: '300 700' });
  const f2 = new FontFace('Sora', 'url(/src/app/fonts/sora.woff2)', { weight: '100 800' });
  await Promise.all([f1.load(), f2.load()]);
  document.fonts.add(f1); document.fonts.add(f2);
}
function heightCanvas(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, size, size);
  g.fillStyle = '#fff'; g.strokeStyle = '#fff'; draw(g, size); return c;
}
function normalFromHeight(src, blurPx, strength) {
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
function reliefLayer(radius, drawFn, mat, z, size = 1024) {
  const hc = heightCanvas(size, drawFn);
  const m = mat.clone(); m.alphaMap = new THREE.CanvasTexture(hc); m.alphaTest = 0.5;
  m.normalMap = normalFromHeight(hc, size / 220, 7);
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(radius, 128), m); mesh.position.z = z; return mesh;
}
function laurel(g, s, r, leaves = 13, gap = 0.55) {
  const cx = s / 2, cy = s / 2;
  for (const side of [-1, 1]) for (let i = 0; i < leaves; i++) {
    const t = i / (leaves - 1);
    const a = Math.PI / 2 + side * (gap / 2 + t * (Math.PI - gap - 0.35));
    g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.rotate(a + side * 0.55 + Math.PI / 2);
    const L = s * 0.05 * (1 - t * 0.35);
    g.beginPath(); g.ellipse(0, 0, L * 0.42, L, 0, 0, Math.PI * 2); g.fill(); g.restore();
  }
  g.lineWidth = s * 0.008;
  for (const side of [-1, 1]) {
    g.beginPath(); g.arc(cx, cy, r, Math.PI / 2 + side * gap / 2, Math.PI / 2 + side * (Math.PI - 0.35), side < 0); g.stroke();
  }
}

// Objects
function medallion() {
  const grp = new THREE.Group();
  const prof = [[0, 0.16], [1.18, 0.16], [1.24, 0.2], [1.3, 0.26], [1.38, 0.27], [1.44, 0.22], [1.47, 0.1], [1.47, -0.1], [1.42, -0.2], [0, -0.2]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  grp.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 200).rotateX(Math.PI / 2), D.body()));
  const field = new THREE.Mesh(new THREE.CircleGeometry(1.19, 160), D.field()); field.position.z = 0.161; grp.add(field);
  const glyph = VARIANT || '7';
  grp.add(reliefLayer(1.19, (g, s) => {
    laurel(g, s, s * 0.385);
    g.font = `600 ${s * (glyph.length > 2 ? 0.3 : 0.6)}px Cormorant`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(glyph, s / 2, s * 0.53);
    g.lineWidth = s * 0.006; g.beginPath(); g.arc(s / 2, s / 2, s * 0.455, 0, Math.PI * 2); g.stroke();
  }, D.relief(), 0.163));
  if (D.glow) { const l = new THREE.PointLight(D.glow, 1.2, 3); l.position.set(0, 0, 0.6); grp.add(l); }
  grp.rotation.set(-0.12, 0.38, 0.02);
  camera.position.set(0, 0.15, 8.4); camera.lookAt(0, 0, 0);
  return grp;
}
function weaveTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 2) { g.fillStyle = i % 4 ? '#a0a0a0' : '#606060'; g.fillRect(i, 0, 1, 128); g.fillStyle = i % 4 ? '#707070' : '#909090'; g.fillRect(0, i, 128, 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
}
function seal() {
  const grp = new THREE.Group();
  const shape = new THREE.Shape(); const N = 28;
  for (let i = 0; i <= N * 8; i++) {
    const a = i / (N * 8) * Math.PI * 2; const r = 1.32 + 0.07 * Math.cos(a * N);
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 6, curveSegments: 4 });
  geo.translate(0, 0, -0.09);
  grp.add(new THREE.Mesh(geo, D.body()));
  const field = new THREE.Mesh(new THREE.CircleGeometry(1.05, 160), D.field()); field.position.z = 0.172; grp.add(field);
  grp.add(reliefLayer(1.05, (g, s) => {
    const cx = s / 2; g.lineWidth = s * 0.012; g.beginPath(); g.arc(cx, cx, s * 0.47, 0, Math.PI * 2); g.stroke();
    g.font = `600 ${s * 0.07}px Sora`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const txt = 'PERFECT  RECALL  ·  PERFECT  RECALL  ·  '; const R = s * 0.39;
    for (let i = 0; i < txt.length; i++) {
      const a = -Math.PI / 2 + i / txt.length * Math.PI * 2;
      g.save(); g.translate(cx + Math.cos(a) * R, cx + Math.sin(a) * R); g.rotate(a + Math.PI / 2); g.fillText(txt[i], 0, 0); g.restore();
    }
    g.lineWidth = s * 0.05; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(s * 0.37, s * 0.52); g.lineTo(s * 0.46, s * 0.61); g.lineTo(s * 0.64, s * 0.4); g.stroke();
  }, D.relief(), 0.174));
  const ribMat = new THREE.MeshPhysicalMaterial({ color: DIR === 'AD2' ? 0xe9e1d3 : DIR === 'AD3' ? 0x2a1610 : 0x2a1f18, roughness: 0.9, metalness: 0, envMapIntensity: 0.35, bumpMap: weaveTex(), bumpScale: 0.6, sheen: 0.7, sheenRoughness: 0.5, sheenColor: new THREE.Color(DIR === 'AD3' ? 0xff8a3a : 0xb89a63) });
  for (const side of [-1, 1]) {
    const rs = new THREE.Shape(); rs.moveTo(-0.22, 0); rs.lineTo(0.22, 0); rs.lineTo(0.22, -1.1); rs.lineTo(0, -0.92); rs.lineTo(-0.22, -1.1); rs.closePath();
    const rg = new THREE.ExtrudeGeometry(rs, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3 });
    const m = new THREE.Mesh(rg, ribMat); m.position.set(side * 0.42, -0.85, -0.2); m.rotation.z = side * 0.32; grp.add(m);
  }
  grp.rotation.set(-0.1, -0.3, 0);
  camera.position.set(0, -0.3, 9); camera.lookAt(0, -0.35, 0);
  return grp;
}
function book() {
  const grp = new THREE.Group();
  const W = 1.5, H = 2.1, T = 0.42, c = 0.05;
  const coverMat = new THREE.MeshPhysicalMaterial({ color: D.cover, roughness: DIR === 'AD2' ? 0.35 : 0.55, clearcoat: DIR === 'AD3' ? 1 : 0.4, clearcoatRoughness: 0.2, sheen: 0.4, sheenColor: new THREE.Color(0x6b5a44) });
  for (const z of [T / 2 - c / 2, -T / 2 + c / 2]) { const cv = new THREE.Mesh(new RoundedBoxGeometry(W, H, c, 4, 0.02), coverMat); cv.position.z = z; grp.add(cv); }
  const spine = new THREE.Mesh(new RoundedBoxGeometry(0.06, H, T, 4, 0.025), coverMat); spine.position.x = -W / 2 + 0.02; grp.add(spine);
  const ec = document.createElement('canvas'); ec.width = 512; ec.height = 64; const eg = ec.getContext('2d');
  eg.fillStyle = D.edge === 'gilt' ? '#c79b4b' : '#2a1a10'; eg.fillRect(0, 0, 512, 64);
  for (let i = 0; i < 160; i++) {
    eg.fillStyle = D.edge === 'gilt' ? `rgba(255,236,190,${Math.random() * 0.35})` : `rgba(255,120,40,${Math.random() * 0.25})`;
    eg.fillRect(0, Math.random() * 64, 512, 0.6);
  }
  const edgeTex = new THREE.CanvasTexture(ec); edgeTex.colorSpace = THREE.SRGBColorSpace;
  const edgeMat = new THREE.MeshPhysicalMaterial({ map: edgeTex, metalness: D.edge === 'gilt' ? 0.9 : 0.2, roughness: 0.35, emissive: new THREE.Color(D.glow || 0), emissiveIntensity: D.glow ? 0.08 : 0 });
  const paperMat = new THREE.MeshPhysicalMaterial({ color: D.paper, roughness: 0.9 });
  const pages = new THREE.Mesh(new THREE.BoxGeometry(W - 0.07, H - 0.08, T - c * 2), [edgeMat, paperMat, edgeMat, edgeMat, paperMat, paperMat]);
  pages.position.x = 0.02; grp.add(pages);
  const plate = reliefLayer(1.0, (g, s) => {
    g.font = `500 ${s * 0.62}px Cormorant`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('L', s / 2, s * 0.5);
    g.lineWidth = s * 0.008; g.strokeRect(s * 0.16, s * 0.1, s * 0.68, s * 0.8); g.strokeRect(s * 0.19, s * 0.13, s * 0.62, s * 0.74);
  }, D.relief(), T / 2 + 0.002);
  plate.scale.set(0.8, 1.12, 1); grp.add(plate);
  const bs = new THREE.Shape(); bs.moveTo(-0.05, 0); bs.lineTo(0.05, 0); bs.lineTo(0.05, -0.2); bs.lineTo(0, -0.14); bs.lineTo(-0.05, -0.2); bs.closePath();
  const rib = new THREE.Mesh(new THREE.ExtrudeGeometry(bs, { depth: 0.012, bevelEnabled: false }), new THREE.MeshPhysicalMaterial({ color: DIR === 'AD2' ? 0xb0893f : 0x8c2a22, roughness: 0.85, bumpMap: weaveTex(), bumpScale: 0.5, sheen: 1, sheenColor: new THREE.Color(0xffc9a0) }));
  rib.position.set(0.12, -H / 2 + 0.06, 0.02); grp.add(rib);
  grp.rotation.set(0.16, -0.7, 0.03);
  camera.position.set(0.1, 0.3, 6.5); camera.lookAt(0, -0.1, 0);
  return grp;
}
function shadowBlob(y, w, o) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, `rgba(0,0,0,${o})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.32), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2 + 0.02; m.position.y = y; return m;
}

function fit(obj, margin = 0.9) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj); const ctr = box.getCenter(new THREE.Vector3());
  const dir = new THREE.Vector3(0, 0.02, 1).normalize();
  const pts = []; for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) pts.push(new THREE.Vector3(x, y, z));
  let d = 4;
  for (let it = 0; it < 30; it++) {
    camera.position.copy(ctr).addScaledVector(dir, d); camera.lookAt(ctr); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    let m = 0; for (const p of pts) { const n = p.clone().project(camera); m = Math.max(m, Math.abs(n.x), Math.abs(n.y)); }
    d *= m / margin; if (Math.abs(m - margin) < 0.004) break;
  }
}
await loadFonts();
const root = { medallion, seal, book }[OBJ](); fit(root); scene.add(root);
if (OBJ === 'book') scene.add(shadowBlob(-1.18, 3.2, 0.55));
renderer.render(scene, camera);
window.done = true;
