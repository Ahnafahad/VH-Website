'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { dhakaHour, dhakaWeekdayIndex, phaseAt } from './horizon-palette';

interface Props {
  /** Dev-preview only: pin the hour instead of reading the Dhaka clock. */
  hourOverride?: number;
  /** Called once the first frame is on screen (poster cross-fades to canvas). */
  onReady?: () => void;
}

// Decorative silhouette: seven hills, one per weekday. Not student data.
const HILLS = [2, 1, 2, 2, 0, 0, 0];

const SKY_FRAG = `precision highp float;varying vec2 vUv;uniform vec3 uTop,uHor,uGlow;uniform vec2 uBody,uRes;uniform float uMoon,uStars,uTime,uHz;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec2 p=vUv;float asp=uRes.x/uRes.y;
 float g=smoothstep(uHz-.02,1.,p.y);vec3 col=mix(uHor,uTop,pow(g,.7));
 vec2 d=(p-uBody)*vec2(asp,1.);float r=length(d);
 col+=uGlow*(.55*exp(-r*r*9.)+.25*exp(-r*2.2))*(uMoon>.5?.45:1.);
 float R=uMoon>.5?.05:.06;float disc=1.-smoothstep(R-.004,R+.004,r);
 if(uMoon>.5){float cut=1.-smoothstep(R-.004,R+.004,length(d-vec2(.024,.012)));disc*=1.-cut*.92;}
 col=mix(col,vec3(.98,.92,.84),disc);
 vec2 sp=p*vec2(asp,1.)*90.;vec2 c=floor(sp);float h=hash(c);
 if(h>.965&&p.y>uHz+.04){vec2 f=fract(sp)-.5-vec2(hash(c+1.3)-.5,hash(c+2.7)-.5)*.6;float tw=.55+.45*sin(uTime*(.9+h*1.6)+h*40.);
  col+=vec3(1.,.93,.86)*(1.-smoothstep(.0,.09+.05*hash(c+5.),length(f)))*uStars*tw*smoothstep(uHz,uHz+.25,p.y);}
 gl_FragColor=vec4(col,1.);}`;

const TER_VERT = `varying vec3 vW;varying float vH;varying vec3 vN;uniform float uK;
void main(){vec3 p=position;p.y*=uK;vH=p.y;vN=normal;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;

const TER_FRAG = `precision highp float;varying vec3 vW;varying float vH;varying vec3 vN;uniform vec3 uLine,uHor,uFill;uniform float uToday,uHaze,uK;uniform vec2 uSun;
float gridLine(vec2 q,float w){vec2 g=abs(fract(q-.5)-.5)/(fwidth(q)*w);return 1.-min(min(g.x,g.y),1.);}
void main(){vec2 q=vW.xz*vec2(1.5,1.5);
 float l=gridLine(q,1.15);float l2=gridLine(q*.25,1.6)*.6;
 float crest=smoothstep(.0,1.4,vH/max(uK,.001));
 float jf=(vW.x+7.2)/2.4;float lit=max(exp(-pow(jf-uToday,2.)/.2),.42+.3*(1.-smoothstep(uToday-.5,uToday+.5,jf)));
 float ndl=clamp(dot(normalize(vN),normalize(vec3(uSun.x*2.,1.2,1.))),0.,1.);
 vec3 col=uFill*(.45+.5*ndl)+uLine*max(l*(.3+.7*crest),l2*.4)*lit*(.7+.3*ndl);
 float dist=length(vW-cameraPosition);float fog=smoothstep(12.,48.,dist)+smoothstep(6.,16.,dist)*uHaze*.25;
 col=mix(col,uHor,clamp(fog,0.,1.));
 gl_FragColor=vec4(col,1.);}`;

function buildHeights(geo: THREE.BufferGeometry) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    let h = 0;
    HILLS.forEach((d, j) => { h += d * 0.95 * Math.exp(-((x + 7.2 - j * 2.4) ** 2) / 1.1 - ((z + 6) ** 2) / 7); });
    h += 0.08 * Math.sin(x * 0.45 + z * 0.6) + 0.05 * Math.sin(x * 1.3 - z * 0.9);
    p.setY(i, h);
  }
  geo.computeVertexNormals();
}

export default function WireHorizon({ hourOverride, onReady }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const hourRef = useRef<number | undefined>(hourOverride);
  hourRef.current = hourOverride;
  const readyRef = useRef(onReady);
  readyRef.current = onReady;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Low-end / data-saver devices keep the CSS poster (PLAN §2 fallbacks).
    const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
    if (nav.connection?.saveData || (navigator.hardwareConcurrency ?? 8) <= 2) return; // 4-core laptops are common for our students: keep the hills there

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: window.devicePixelRatio < 2, alpha: false, powerPreference: 'low-power' });
    } catch {
      return; // no WebGL: the CSS poster stays
    }

    const canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    host.appendChild(canvas);
    renderer.autoClear = false;

    const small = window.innerWidth < 640;
    const skyU = {
      uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() },
      uBody: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2(1, 1) },
      uMoon: { value: 0 }, uStars: { value: 0 }, uTime: { value: 0 }, uHz: { value: 0.5 },
    };
    const skyGeo = new THREE.PlaneGeometry(2, 2);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: skyU,
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: SKY_FRAG, depthTest: false, depthWrite: false,
    });
    const skyScene = new THREE.Scene();
    skyScene.add(new THREE.Mesh(skyGeo, skyMat));
    const skyCam = new THREE.Camera();

    const geo = new THREE.PlaneGeometry(130, 60, small ? 130 : 220, small ? 62 : 100);
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0, -22);
    buildHeights(geo);
    const terU = {
      uLine: { value: new THREE.Color() }, uHor: { value: new THREE.Color() },
      uFill: { value: new THREE.Color().setRGB(0.0103, 0.0015, 0.0022, THREE.LinearSRGBColorSpace) },
      uToday: { value: dhakaWeekdayIndex() }, uHaze: { value: 0.5 }, uK: { value: reduce ? 1 : 0 },
      uSun: { value: new THREE.Vector2() },
    };
    const terMat = new THREE.ShaderMaterial({ uniforms: terU, vertexShader: TER_VERT, fragmentShader: TER_FRAG });
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(geo, terMat));
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
    cam.position.set(0, 1.15, 10);
    cam.lookAt(0, 1.55, -6);
    cam.updateMatrixWorld();
    skyU.uHz.value = (new THREE.Vector3(0, 0, -2000).project(cam).y + 1) / 2;

    const set = (c: THREE.Color, v: number[]) => c.setRGB(v[0], v[1], v[2], THREE.LinearSRGBColorSpace);
    const apply = () => {
      const ph = phaseAt(hourRef.current ?? dhakaHour());
      set(skyU.uTop.value, ph.top); set(skyU.uHor.value, ph.hor); set(skyU.uGlow.value, ph.glow);
      skyU.uMoon.value = ph.body === 'moon' ? 1 : 0; skyU.uStars.value = ph.stars;
      const by = skyU.uHz.value + 0.04 + ph.by * (0.94 - skyU.uHz.value);
      // Phone: the greeting fills the lower two thirds, so keep the sun/moon in the top band, clear of the text.
      skyU.uBody.value.set(0.5 + ph.bx * 0.42, host.clientWidth < 640 ? Math.max(by, 0.84) : by);
      set(terU.uLine.value, ph.line); set(terU.uHor.value, ph.hor);
      terU.uHaze.value = ph.haze; terU.uSun.value.set(ph.bx, ph.by);
      terU.uToday.value = dhakaWeekdayIndex();
    };

    const t0 = performance.now();
    const draw = () => {
      const t = (performance.now() - t0) / 1000;
      if (!reduce) {
        const k = Math.min(t / 0.9, 1);
        terU.uK.value = 1 - Math.pow(1 - k, 3);
        skyU.uTime.value = t;
      }
      renderer.clear();
      renderer.render(skyScene, skyCam);
      renderer.render(scene, cam);
    };

    const resize = () => {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w < 640 ? 1 : 1.5));
      renderer.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      skyU.uRes.value.set(w, h);
      skyU.uHz.value = (new THREE.Vector3(0, 0, -2000).project(cam).y + 1) / 2;
      apply();
      draw();
    };

    let raf = 0;
    let inView = true;
    let tabVisible = document.visibilityState !== 'hidden';
    // Only the star twinkle moves after the rise-in, so 30 fps is plenty and halves GPU work.
    let last = 0;
    const loop = (now: number) => {
      raf = 0;
      if (now - last >= 32 || performance.now() - t0 < 900) { last = now; draw(); }
      // Keep animating (twinkle) only while visible; reduced motion never loops.
      if (!reduce && inView && tabVisible) raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      if (reduce || raf || !inView || !tabVisible) return;
      raf = requestAnimationFrame(loop);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(host);
    const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; kick(); });
    io.observe(host);
    const onVis = () => { tabVisible = document.visibilityState !== 'hidden'; kick(); };
    document.addEventListener('visibilitychange', onVis);

    // Re-read the Dhaka clock every minute.
    const tick = window.setInterval(() => { apply(); if (reduce || !raf) draw(); }, 60_000);

    resize();
    readyRef.current?.();
    kick();

    return () => {
      window.clearInterval(tick);
      if (raf) cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVis);
      io.disconnect();
      ro.disconnect();
      geo.dispose(); terMat.dispose(); skyGeo.dispose(); skyMat.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    };
  }, []);

  return <div ref={hostRef} aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} />;
}
