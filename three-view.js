/* 3D view for the Chhaya necklace designer.
   Builds the chain and charms as real 3D objects with three.js:
   drag to rotate, scroll or pinch to zoom, tap a charm to edit it, drag it along the chain. */
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {SVGLoader} from 'three/addons/loaders/SVGLoader.js';
import {FontLoader} from 'three/addons/loaders/FontLoader.js';

const C = window.CHH;
const wrap = document.getElementById('v3'), canvas = document.getElementById('c3');
const OZ = 110;                       // 2D y that maps to the scene's z = 0
const to3 = (x, y) => new THREE.Vector3((x - 300) / 100, 0, (y - OZ) / 100);

let renderer;
try {
  renderer = new THREE.WebGLRenderer({canvas, antialias: true});
} catch (e) { C.ready(false, 'webgl: ' + e.message); throw e; }
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const BG = new THREE.Color('#e8ded2');
scene.background = BG;
scene.fog = new THREE.Fog(BG, 13, 26);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
const narrow = wrap.parentElement.clientWidth < 520;
cam.position.set(0, narrow ? 5.3 : 6.4, narrow ? 7.1 : 7.4);
const controls = new OrbitControls(cam, canvas);
controls.target.set(0, 0, narrow ? 1.6 : 1.05);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enablePan = false;
controls.minDistance = 1.6;
controls.maxDistance = 16;
controls.maxPolarAngle = Math.PI * 0.46;
controls.zoomSpeed = 0.9;
controls.update();
controls.saveState();

/* lights: soft sky, one warm sun that throws real shadows */
scene.add(new THREE.HemisphereLight(0xfff6ea, 0x8f7f70, 0.55));
const sun = new THREE.DirectionalLight(0xfff0d8, 3.2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30});
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.01;
sun.shadow.radius = 5;
scene.add(sun, sun.target);

/* linen ground in dappled leaf shade */
function dapple() {
  const N = 1024, cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const x = cv.getContext('2d');
  x.fillStyle = '#ebe2d6'; x.fillRect(0, 0, N, N);
  const img = x.getImageData(0, 0, N, N), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 10; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  x.putImageData(img, 0, 0);
  x.globalAlpha = 0.5; x.strokeStyle = '#d9cdbf'; x.lineWidth = 1;
  for (let i = 0; i < N; i += 3) { x.beginPath(); x.moveTo(0, i); x.lineTo(N, i + (Math.random() - 0.5) * 2); x.stroke(); }
  x.globalAlpha = 1;
  x.shadowColor = 'rgba(52,34,38,.30)'; x.shadowBlur = 46; x.shadowOffsetX = 4000; x.fillStyle = '#000';
  const br = [[-40, 120, 30, 15], [1080, 60, 150, 13], [980, 980, 215, 11], [60, 1060, -40, 10]];
  for (const [bx, by, ang, n] of br) for (let i = 0; i < n; i++) {
    const t = i / n, a = ang * Math.PI / 180, px = bx + Math.cos(a) * t * 520, py = by + Math.sin(a) * t * 520,
      la = a + (i % 2 ? 1 : -1), lx = px + Math.cos(la) * 46, ly = py + Math.sin(la) * 46;
    x.beginPath(); x.ellipse(lx - 4000, ly, 56, 20, la, 0, Math.PI * 2); x.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshStandardMaterial({map: dapple(), roughness: 0.95, envMapIntensity: 0.35}));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

/* materials */
const MAT = {};
const metal = m => MAT['m' + m] || (MAT['m' + m] = new THREE.MeshPhysicalMaterial({
  color: m === 'gold' ? 0xdca545 : 0xdfe2e7, metalness: 1, roughness: m === 'gold' ? 0.26 : 0.2, envMapIntensity: 1}));
const pearl = new THREE.MeshPhysicalMaterial({color: 0xf5ede6, roughness: 0.3, sheen: 1, sheenColor: new THREE.Color(0xffd7e4),
  sheenRoughness: 0.35, iridescence: 0.5, iridescenceIOR: 1.6, clearcoat: 0.7, clearcoatRoughness: 0.18});
const crystal = new THREE.MeshPhysicalMaterial({color: 0xffffff, metalness: 0.9, roughness: 0.02, flatShading: true, envMapIntensity: 3.2, emissive: 0x30343c});
const glossy = (hex, extra = {}) => MAT[hex] || (MAT[hex] = new THREE.MeshPhysicalMaterial(Object.assign(
  {color: new THREE.Color(hex), roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08}, extra)));
const gemMat = n => MAT['gem' + n] || (MAT['gem' + n] = new THREE.MeshPhysicalMaterial({
  color: new THREE.Color(C.MONTHS[n - 1][2]), metalness: 0.25, roughness: 0.04, clearcoat: 1, flatShading: true, envMapIntensity: 2.2}));
const STONE = {mop: () => glossy('#efe9f1', {iridescence: 0.8, iridescenceIOR: 1.5, roughness: 0.2}), onyx: () => glossy('#121216'),
  mala: () => glossy('#1d8a58'), carn: () => glossy('#d4592c'), cherry: () => glossy('#c2102b')};
const selMat = new THREE.MeshBasicMaterial({color: 0xc93a64, transparent: true, opacity: 0.85});

const URLS = [];
function unurl(src) { return src.replace(/url\(#([\w-]+)\)/g, (a, id) => { let i = URLS.indexOf(id); if (i < 0) { URLS.push(id); i = URLS.length - 1; } return '#0a0b' + i.toString(16).padStart(2, '0'); }); }
function matFor(fill, m) {
  if (!fill || fill === 'none' || fill === 'transparent') return null;
  const sx = /^#0a0b([0-9a-f]{2})$/i.exec(fill);
  if (sx) fill = 'url(#' + URLS[parseInt(sx[1], 16)] + ')';
  const u = /url\(#([\w-]+)\)/.exec(fill);
  if (u) {
    const k = u[1];
    if (k.startsWith('gf-') || k.startsWith('cs-')) return {mat: metal(k.slice(3)), kind: 'metal'};
    if (k === 'pearl') return {mat: pearl, kind: 'puff'};
    if (k === 'cherry') return {mat: STONE.cherry(), kind: 'puff'};
    if (k === 'crys') return {mat: crystal, kind: 'gem'};
    if (k.startsWith('gem-')) return {mat: gemMat(+k.slice(4)), kind: 'gem'};
    if (STONE[k]) return {mat: STONE[k](), kind: 'dome'};
    return null;
  }
  const hx = fill.toLowerCase();
  if (hx === '#fff' || hx === '#ffffff') return null;
  for (const mm in C.METAL) { const c = C.METAL[mm]; if ([c.lt, c.mid, c.dk, c.edge].includes(hx)) return {mat: metal(m), kind: 'metal'}; }
  return {mat: glossy(hx), kind: 'enamel'};
}

/* ---------- charms: drawn from the same SVG as the 2D view, then extruded ---------- */
const svgLoader = new SVGLoader();
const HITGEO = new THREE.BoxGeometry(44, 54, 8), HITMAT = new THREE.MeshBasicMaterial({visible: false});
let font = null;
new FontLoader().load('fonts/gentilis_bold.typeface.json', f => { font = f; TEMPL.clear(); live.clear(); charmsG.clear(); render(); });

function bbox(shapes) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const s of shapes) for (const p of s.getPoints(8)) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  return {x0, y0, x1, y1, w: x1 - x0, h: y1 - y0};
}
const PRESET = {
  metal: mn => ({depth: 1.1, bt: 0.75, bs: Math.min(0.65, mn * 0.22), seg: 3, cs: 14}),
  enamel: mn => ({depth: 0.7, bt: 0.45, bs: Math.min(0.45, mn * 0.18), seg: 2, cs: 14}),
  puff: mn => ({depth: 0.3, bt: mn * 0.3, bs: mn * 0.36, seg: 8, cs: 20}),
  dome: mn => ({depth: 0.3, bt: mn * 0.16, bs: mn * 0.2, seg: 5, cs: 16}),
  gem: mn => ({depth: 0.4, bt: mn * 0.3, bs: mn * 0.3, seg: 2, cs: 8})};

function addExtrude(inner, shapes, fm, layer, out, base) {
  if (!shapes.length) return;
  const b = bbox(shapes), mn = Math.max(0.5, Math.min(b.w, b.h));
  const p = PRESET[fm.kind](mn);
  p.bs = Math.min(p.bs, mn * 0.45);
  const g = new THREE.ExtrudeGeometry(shapes, {depth: p.depth, bevelEnabled: true, bevelThickness: p.bt, bevelSize: p.bs,
    bevelOffset: -p.bs, bevelSegments: p.seg, curveSegments: p.cs});
  const h = p.depth + 2 * p.bt;
  g.translate(0, 0, -h);
  const mesh = new THREE.Mesh(g, fm.mat);
  const lift = base ?? layer * 0.22;
  mesh.position.z = -lift;
  mesh.castShadow = mesh.receiveShadow = true;
  inner.add(mesh);
  out.top = Math.max(out.top, h + lift);
}
function addTube(inner, sp, fm, sw, layer) {
  const pts = sp.getPoints(28);
  if (pts.length < 2) return;
  const closed = pts[0].distanceTo(pts[pts.length - 1]) < 0.01;
  if (closed) pts.pop();
  const curve = new THREE.CatmullRomCurve3(pts.map(v => new THREE.Vector3(v.x, v.y, 0)), closed, 'centripetal');
  const g = new THREE.TubeGeometry(curve, Math.max(16, pts.length * 3), sw / 2, 10, closed);
  const mesh = new THREE.Mesh(g, fm.mat);
  mesh.position.z = -(sw / 2) - layer * 0.22;
  mesh.castShadow = mesh.receiveShadow = true;
  inner.add(mesh);
}
function textShapes(node, size) {
  if (!font) return [];
  const str = node.textContent || '';
  if (!str.trim()) return [];
  const raw = font.generateShapes(str, size);
  const b = bbox(raw);
  const x = +(node.getAttribute('x') || 0), y = +(node.getAttribute('y') || 0);
  const anchor = node.getAttribute('text-anchor');
  const dx = anchor === 'middle' ? x - (b.x0 + b.w / 2) : x - b.x0;
  const flip = pts => pts.map(p => new THREE.Vector2(p.x + dx, y - p.y));
  return raw.map(s => {
    const e = s.extractPoints(10), sh = new THREE.Shape(flip(e.shape));
    sh.holes = e.holes.map(h => new THREE.Path(flip(h)));
    return sh;
  });
}
function crescent(cx, cy, r, mx, my, mr) {
  const d = Math.hypot(mx - cx, my - cy), dir = Math.atan2(my - cy, mx - cx);
  const a = (r * r - mr * mr + d * d) / (2 * d), del = Math.acos(Math.max(-1, Math.min(1, a / r)));
  const pts = [];
  for (let i = 0; i <= 48; i++) { const t = dir + del + (2 * Math.PI - 2 * del) * i / 48; pts.push(new THREE.Vector2(cx + r * Math.cos(t), cy + r * Math.sin(t))); }
  const pA = pts[pts.length - 1], pB = pts[0];
  let fA = Math.atan2(pA.y - my, pA.x - mx), fB = Math.atan2(pB.y - my, pB.x - mx);
  let span = fB - fA; while (span < 0) span += 2 * Math.PI;
  const mid = dir + Math.PI; let rel = mid - fA; while (rel < 0) rel += 2 * Math.PI; while (rel > 2 * Math.PI) rel -= 2 * Math.PI;
  if (rel > span) span -= 2 * Math.PI;
  for (let i = 1; i < 32; i++) { const t = fA + span * i / 32; pts.push(new THREE.Vector2(mx + mr * Math.cos(t), my + mr * Math.sin(t))); }
  return [new THREE.Shape(pts)];
}
function inside(pt, shape) {
  const test = (poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j]; if (((a.y > pt.y) !== (b.y > pt.y)) && (pt.x < (b.x - a.x) * (pt.y - a.y) / (b.y - a.y) + a.x)) c = !c; } return c; };
  const e = shape.extractPoints(10);
  return test(e.shape) && !e.holes.some(test);
}
const crystalGeo = new THREE.IcosahedronGeometry(1.65, 0);
function addPave(inner, shapes, top) {
  const pts = [], step = 3.7;
  const b = bbox(shapes);
  for (let y = b.y0 + step / 2; y < b.y1; y += step) for (let x = b.x0 + step / 2 + ((Math.round(y / step) % 2) ? step / 2 : 0); x < b.x1; x += step) {
    const ok = [[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]].every(([ox, oy]) => shapes.some(s => inside({x: x + ox, y: y + oy}, s)));
    if (ok) pts.push([x, y]);
  }
  if (!pts.length) return;
  const im = new THREE.InstancedMesh(crystalGeo, crystal, pts.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  pts.forEach(([x, y], i) => { e.set(Math.random() * 3, Math.random() * 3, Math.random() * 3); q.setFromEuler(e);
    m4.compose(new THREE.Vector3(x, y, -top + 0.3), q, new THREE.Vector3(1, 1, 0.7)); im.setMatrixAt(i, m4); });
  im.castShadow = true;
  inner.add(im);
}

function buildCharm(c) {
  const m = C.metalOf(c);
  const body = C.DRAW[c.type](m, c.o || {}, 'z');
  const src = `<svg xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  const doc = new DOMParser().parseFromString(src, 'image/svg+xml');
  const root = new THREE.Group(), inner = new THREE.Group();
  inner.rotation.x = Math.PI / 2;           // SVG y (down the chain) becomes z, depth points up
  root.add(inner);
  const out = {top: 0};
  let layer = 0;
  const data = svgLoader.parse(unurl(src));
  const opac = n => { let o = 1; for (let e = n; e && e.getAttribute; e = e.parentNode) o *= +(e.getAttribute('opacity') ?? 1); return o; };
  for (const p of data.paths) {
    const node = p.userData.node;
    if (!node || node.closest('clipPath,mask,defs')) continue;
    if (/^#0a0b/.test(node.getAttribute('fill') || '') && matFor(node.getAttribute('fill'), m) === null) continue;
    if (opac(node) < 0.6) continue;
    const st = p.userData.style;
    const fm = matFor(st.fill, m);
    if (fm) {
      let shapes;
      const mk = node.getAttribute('mask');
      if (mk && node.tagName === 'circle') {
        const id = /#([\w-]+)/.exec(mk)[1], cut = [...node.ownerDocument.querySelectorAll('mask')].find(e => e.id === id)?.querySelector('circle');
        shapes = cut ? crescent(+node.getAttribute('cx'), +node.getAttribute('cy'), +node.getAttribute('r'), +cut.getAttribute('cx'), +cut.getAttribute('cy'), +cut.getAttribute('r')) : SVGLoader.createShapes(p);
      } else shapes = SVGLoader.createShapes(p);
      addExtrude(inner, shapes, fm, layer, out);
      layer++;
    } else if (st.stroke && st.stroke !== 'none' && +st.strokeWidth >= 1) {
      const sm = matFor(st.stroke, m);
      if (sm) { p.subPaths.forEach(sp => addTube(inner, sp, sm, +st.strokeWidth, layer)); layer++; }
    }
  }
  /* letters and engraving */
  for (const t of doc.querySelectorAll('text')) {
    if (t.closest('clipPath,mask,defs') || opac(t) < 0.6) continue;
    const fill = t.getAttribute('fill');
    const fm = fill === 'none' ? null : matFor(fill, m);
    if (!fm) continue;
    const shapes = textShapes(t, +t.getAttribute('font-size') * 1.02);
    const small = +t.getAttribute('font-size') < 20;
    addExtrude(inner, shapes, small ? {mat: glossy(fill), kind: 'enamel'} : fm, layer, out, small ? out.top - 0.5 : undefined);
    layer++;
  }
  /* pave crystals clipped to a letter or a heart */
  for (const r of doc.querySelectorAll('rect')) {
    if (!(r.getAttribute('fill') || '').includes('pave')) continue;
    const id = /#([\w-]+)/.exec(r.getAttribute('clip-path') || '')?.[1];
    const clip = id && [...doc.querySelectorAll('clipPath')].find(e => e.id === id);
    if (!clip) continue;
    const ch = clip.firstElementChild;
    let shapes = [];
    if (ch.tagName === 'text') shapes = textShapes(ch, +ch.getAttribute('font-size') * 1.02);
    else shapes = svgLoader.parse(unurl(`<svg xmlns="http://www.w3.org/2000/svg">${ch.outerHTML}</svg>`)).paths.flatMap(pp => SVGLoader.createShapes(pp));
    addPave(inner, shapes, out.top);
  }
  const hitBox = new THREE.Mesh(HITGEO, HITMAT); hitBox.position.set(0, 26, -4); inner.add(hitBox);
  root.userData.top = out.top;
  return root;
}
const TEMPL = new Map(), live = new Map();
function charmObj(c) {
  const key = c.type + '|' + JSON.stringify(c.o || {}) + '|' + C.metalOf(c) + '|' + (font ? 1 : 0);
  const have = live.get(c.id);
  if (have && have.key === key) return have.obj;
  if (have) charmsG.remove(have.obj);
  if (!TEMPL.has(key)) TEMPL.set(key, buildCharm(c));
  const obj = TEMPL.get(key).clone();
  obj.traverse(o => { o.userData.cid = c.id; });
  live.set(c.id, {key, obj});
  charmsG.add(obj);
  return obj;
}

/* ---------- chain ---------- */
function fullCurve(len) {
  const cv = C.curve('3d', len);
  const pts = [];
  for (let i = 0; i < cv.pts.length; i += 6) pts.push(to3(cv.pts[i][0], cv.pts[i][1]));
  const end = cv.pts[cv.pts.length - 1]; pts.push(to3(end[0], end[1]));
  for (let i = 1; i < 16; i++) { const t = i / 16 * Math.PI; pts.push(to3(300 + 252 * Math.cos(t), -40 - 170 * Math.sin(t))); }
  return new THREE.CatmullRomCurve3(pts, true, 'centripetal');
}
const GEO = {};
function capsuleCurve(len, w) {
  const r = w / 2, h = len / 2 - r, pts = [];
  for (let i = 0; i <= 12; i++) pts.push(new THREE.Vector3(-h + (2 * h) * i / 12, -r, 0));
  for (let i = 1; i < 12; i++) { const a = -Math.PI / 2 + Math.PI * i / 12; pts.push(new THREE.Vector3(h + r * Math.cos(a), r * Math.sin(a), 0)); }
  for (let i = 0; i <= 12; i++) pts.push(new THREE.Vector3(h - (2 * h) * i / 12, r, 0));
  for (let i = 1; i < 12; i++) { const a = Math.PI / 2 + Math.PI * i / 12; pts.push(new THREE.Vector3(-h + r * Math.cos(a), r * Math.sin(a), 0)); }
  return new THREE.CatmullRomCurve3(pts, true);
}
function ovalTorus(rx, ry, r) { const g = new THREE.TorusGeometry(ry, r, 10, 36); g.scale(rx / ry, 1, 1); return g; }
function geo(key, fn) { return GEO[key] || (GEO[key] = fn()); }

/* Each spec: list of link kinds placed along the curve in a repeating pattern.
   A link's local x runs along the chain, local y is up. 'stand' rotates nothing (link stands on edge),
   'flat' lays it down. lift = height of the link centre above the table. */
function linkSpec(style, g) {
  const s = g;
  switch (style) {
    case 'paperclip': {
      const len = 0.25 * s, w = 0.088 * s, r = 0.011 * s;
      const G = geo('pc' + s, () => new THREE.TubeGeometry(capsuleCurve(len, w), 64, r, 8, true));
      return {pitch: 0.205 * s, seq: [{g: G, flat: true, lift: r}, {g: G, flat: false, lift: w / 2 + r}]};
    }
    case 'cable': {
      const r = 0.0105 * s, G = geo('cb' + s, () => ovalTorus(0.062 * s, 0.043 * s, r));
      return {pitch: 0.088 * s, seq: [{g: G, flat: true, lift: r}, {g: G, flat: false, lift: 0.043 * s + r}]};
    }
    case 'figaro': {
      const r = 0.0095 * s, A = geo('fa' + s, () => ovalTorus(0.045 * s, 0.031 * s, r)), B = geo('fb' + s, () => ovalTorus(0.1 * s, 0.033 * s, r));
      const sa = {g: A, flat: true, lift: r, len: 0.076 * s}, sb = {g: A, flat: false, lift: 0.031 * s + r, len: 0.076 * s};
      return {seq: [sa, sb, sa, {g: B, flat: false, lift: 0.033 * s + r, len: 0.184 * s}], varPitch: true};
    }
    case 'rope': {
      const r = 0.0135 * s, G = geo('rp' + s, () => { const c = new THREE.CapsuleGeometry(r, 0.05 * s, 4, 8); c.rotateZ(Math.PI / 2); c.rotateY(0.75); return c; });
      return {pitch: 0.031 * s, seq: [{g: G, flat: false, lift: r * 1.4}], core: 0.02 * s};
    }
    case 'box': {
      const a = 0.052 * s, G = geo('bx' + s, () => new THREE.BoxGeometry(a, a, a));
      return {pitch: 0.055 * s, seq: [{g: G, flat: false, lift: a * 0.71, roll: Math.PI / 4}]};
    }
    default: { /* satellite */
      const G = geo('st' + s, () => new THREE.SphereGeometry(0.029 * s, 18, 12));
      return {pitch: 0.19 * s, seq: [{g: G, flat: false, lift: 0.029 * s}], core: 0.0075 * s};
    }
  }
}
function chainMeshes(curve, style, gauge, m) {
  const s = {fine: 0.8, classic: 1, bold: 1.3}[gauge] || 1;
  const spec = linkSpec(style, s), L = curve.getLength(), mat = metal(m), out = [];
  const place = [];
  let d = 0, i = 0;
  while (d < L - 0.01) {
    const it = spec.seq[i % spec.seq.length], step = spec.varPitch ? it.len : spec.pitch;
    place.push([d + step / 2, it]); d += step; i++;
  }
  const byGeo = new Map();
  place.forEach(([dd, it]) => { if (!byGeo.has(it.g)) byGeo.set(it.g, []); byGeo.get(it.g).push([dd, it]); });
  const up = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4(), rot = new THREE.Matrix4(), x = new THREE.Vector3(), z = new THREE.Vector3();
  for (const [G, list] of byGeo) {
    const im = new THREE.InstancedMesh(G, mat, list.length);
    list.forEach(([dd, it], k) => {
      const t = Math.min(1, dd / L), p = curve.getPointAt(t);
      x.copy(curve.getTangentAt(t)); x.y = 0; x.normalize();
      z.crossVectors(x, up);
      m4.makeBasis(x, up, z);
      if (it.flat) m4.multiply(rot.makeRotationX(Math.PI / 2));
      if (it.roll) m4.multiply(rot.makeRotationX(it.roll));
      m4.setPosition(p.x, it.lift, p.z);
      im.setMatrixAt(k, m4);
    });
    im.castShadow = true; im.receiveShadow = true;
    out.push(im);
  }
  if (spec.core) {
    const t = new THREE.Mesh(new THREE.TubeGeometry(curve, 900, spec.core, 8, true), style === 'rope' ? glossy(C.METAL[m].edge, {metalness: 1, roughness: 0.4}) : mat);
    t.position.y = spec.core; t.castShadow = true; t.userData.own = true;
    out.push(t);
  }
  return out;
}
function clasp(curve, m) {
  const g = new THREE.Group(), mat = metal(m);
  const top = to3(300, -210);
  const body = new THREE.Mesh(geo('clb', () => { const c = new THREE.CapsuleGeometry(0.045, 0.12, 6, 16); c.rotateZ(Math.PI / 2); return c; }), mat);
  const ring = new THREE.Mesh(geo('clr', () => new THREE.TorusGeometry(0.045, 0.011, 10, 28)), mat);
  body.position.set(0.06, 0.045, 0); ring.position.set(-0.09, 0.056, 0); ring.rotation.y = Math.PI / 2;
  g.add(body, ring); g.position.copy(top);
  g.traverse(o => { o.castShadow = true; });
  return g;
}

/* ---------- scene graph ---------- */
const chainG = new THREE.Group(), charmsG = new THREE.Group();
scene.add(chainG, charmsG);
const selRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.012, 8, 64), selMat);
selRing.rotation.x = Math.PI / 2; selRing.visible = false; scene.add(selRing);
let chainKey = '', dirty = true;

function clearChain() {
  for (const o of [...chainG.children]) { chainG.remove(o); if (o.isInstancedMesh) o.dispose(); if (o.userData.own) o.geometry.dispose(); }
}
function placeCharms() {
  const S = C.S, cv = C.curve('3d', S.length), sc = cv.ck / 100;
  const ids = new Set(S.charms.map(c => c.id));
  for (const [id, v] of live) if (!ids.has(id)) { charmsG.remove(v.obj); live.delete(id); }
  S.charms.forEach((c, i) => {
    const o = charmObj(c), p = cv.at(c.u * cv.L);
    if (!(drag && drag.i === i && drag.off)) o.position.copy(to3(p.x, p.y));
    o.scale.setScalar(sc * (drag && drag.i === i && drag.off ? 0.85 : 1));
    o.userData.i = i;
    o.traverse(x => { x.userData.i = i; });
  });
  const si = C.sel;
  if (si >= 0 && S.charms[si]) { const o = live.get(S.charms[si].id).obj; selRing.visible = true;
    selRing.position.set(o.position.x, 0.004, o.position.z + 27 * sc); selRing.scale.setScalar(sc * 100 / 1.3); }
  else selRing.visible = false;
  dirty = true;
}
function render() {
  const S = C.S;
  if (!S) return;
  const key = [S.style, S.gauge, S.finish, S.length, S.layer ? S.layer.style + S.layer.length : ''].join('|');
  if (key !== chainKey) {
    chainKey = key; clearChain();
    const cur = fullCurve(S.length);
    chainMeshes(cur, S.style, S.gauge, S.finish).forEach(o => chainG.add(o));
    chainG.add(clasp(cur, S.finish));
    if (S.layer) chainMeshes(fullCurve(S.layer.length), S.layer.style, S.gauge === 'bold' ? 'classic' : S.gauge, S.finish).forEach(o => chainG.add(o));
  }
  placeCharms();
  light(S.light);
}
function light(v) {
  const t = (v ?? 35) / 100, a = (-150 + t * 120) * Math.PI / 180;
  sun.position.set(-Math.cos(a) * 8, 6, -Math.sin(a) * 8 * 0.6 + 2);
  dirty = true;
}

/* ---------- interaction: rotate/zoom by OrbitControls, charms by tap and drag ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
let drag = null, tap = null;
function setRay(e) { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam); }
function pick(e) { setRay(e); const h = ray.intersectObjects(charmsG.children, true)[0]; return h ? h.object.userData.i : -1; }
canvas.addEventListener('pointerdown', e => {
  const i = pick(e);
  tap = {x: e.clientX, y: e.clientY, i};
  if (i < 0) return;
  e.stopImmediatePropagation();
  canvas.setPointerCapture(e.pointerId);
  drag = {i, x: e.clientX, y: e.clientY, moved: false, before: C.snapshot(), off: false};
}, {capture: true});
canvas.addEventListener('pointermove', e => {
  if (!drag) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
  drag.moved = true;
  setRay(e);
  if (!ray.ray.intersectPlane(plane, hit)) return;
  const S = C.S, cv = C.curve('3d', S.length);
  const n = C.nearestU(hit.x * 100 + 300, hit.z * 100 + OZ - 22 * cv.ck);
  drag.off = n.d > 110;
  C.tip(drag.off);
  if (!drag.off) S.charms[drag.i].u = n.u;
  placeCharms();
  if (drag.off) { const o = live.get(S.charms[drag.i].id).obj; o.position.set(hit.x, 0.15, hit.z - 0.25); }
}, {capture: true});
function up(e) {
  if (drag) {
    const d = drag; drag = null; C.tip(false);
    if (!d.moved) C.select(C.sel === d.i ? -1 : d.i);
    else C.finishDrag(d.before, d.off ? d.i : -1);
    tap = null; return;
  }
  if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 5 && C.sel >= 0) C.select(-1);
  tap = null;
}
canvas.addEventListener('pointerup', up, {capture: true});
canvas.addEventListener('pointercancel', up, {capture: true});
controls.addEventListener('change', () => { dirty = true; });
document.getElementById('reset3').addEventListener('click', () => { controls.reset(); dirty = true; });

function size() { const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); dirty = true; }
new ResizeObserver(size).observe(wrap);
function loop() {
  requestAnimationFrame(loop);
  if (wrap.hidden) return;
  const moved = controls.update();
  if (moved || dirty) { renderer.render(scene, cam); dirty = false; }
}

window.CHH3D = {
  _t: {cam, controls, pick: (x, y) => pick({clientX: x, clientY: y}), kids: () => charmsG.children.map(o => [o.position.x.toFixed(2), o.position.z.toFixed(2), o.children.length, o.userData.i]), get dirty() { return dirty; }, set dirty(v) { dirty = v; }},
  render() { render(); },
  light(v) { light(v); },
  snapshot() { renderer.render(scene, cam); return renderer.domElement.toDataURL('image/png'); }
};
size();
loop();
C.ready(true);
