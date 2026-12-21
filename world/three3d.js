/* 布兜兜世界：第三人称 3D 开放世界的画面（Three.js）
 * 游戏逻辑还是 explore.js + combat.js（平面坐标 x, y；y 方向压扁 0.7）
 * 换成 3D：X = x / U，Z = y / SQ / U，Y = 地面高度；1 个单位 = 40 像素
 * 布兜兜：照片贴在一张细网格上，手脚按 limbs.js 的位置弯（每只走路姿势不一样）
 * 噩梦团子：3D 果冻 + 地区配饰；技能特效还是 draw.js 画在上面一层，按 3D 位置投影过去 */
import * as THREE from './vendor/three.module.js';

const BW = window.BW, D = BW.draw, SQ = 0.7, U = 40, OUT = 0x3b2a4a;
const R3 = BW.R3 = { ok: false };
let W0, renderer, scene, camera, glc, toonGrad, world, HX, HY, HS = 20, HF;
let terrain, water, waterTex, iceMesh, sky, clouds = [];
const objs = {};          // 物件：箱子、灯笼……
const plushMeshes = {};   // uid → 布兜兜网格
const foeMeshes = {};     // uid → 团子
const cam = { yaw: Math.PI, pitch: 0.42, dist: 10, tx: 0, ty: 0, tz: 0, ready: false };
R3.cam = cam;

// ---------- 小工具 ----------
function col(h) { return new THREE.Color(h); }
// 挡住镜头的东西（树、房子、石头）：靠近镜头的直接透明掉，挡住布兜兜的那一圈挖个洞
const holeU = { uHole: { value: new THREE.Vector3(-1e4, -1e4, 0) }, uHoleR: { value: 0 }, uNear: { value: 0 } };
let HOLE = true;
const HOLE_GLSL = `uniform vec3 uHole; uniform float uHoleR; uniform float uNear;
void main() {
  { vec2 hd = gl_FragCoord.xy - uHole.xy; float dd = gl_FragCoord.z; bool dz = mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) < 1.0;
    if (dd < uNear && (dz || dd < uNear - 0.004)) discard;
    if (dd < uHole.z && dot(hd, hd) < uHoleR * uHoleR) { if (length(hd) < uHoleR * 0.78 || dz) discard; } }
`;
// 镜头旁边 3.6 格以内的物件整个淡掉（镜头钻进树冠里也不会黑屏）
const FADE_V = `varying float vCamD;
void main() {
#ifdef USE_INSTANCING
  vCamD = length((modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xz - cameraPosition.xz);
#else
  vCamD = length((modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xz - cameraPosition.xz);
#endif
`;
const FADE_F = `
  if (vCamD < 4.8) { if (vCamD < 3.4 || mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) < 1.0) discard; }
`;
function patch(m, th) {
  const hole = HOLE;
  m.onBeforeCompile = s => {
    if (th) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * ' + th.toFixed(3) + ';');
    if (hole) {
      Object.assign(s.uniforms, holeU);
      s.vertexShader = s.vertexShader.replace('void main() {', FADE_V);
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vCamD;\n' + (th ? HOLE_GLSL.replace('dd < uHole.z && ', '') : HOLE_GLSL) + FADE_F);
    }
  };
  m.customProgramCacheKey = () => (hole ? 'h' : 'n') + (th ? th.toFixed(3) : '');
  return m;
}
function toon(c, o) { return patch(new THREE.MeshToonMaterial(Object.assign({ color: c, gradientMap: toonGrad }, o || {}))); }
function outlineMat(th) { return patch(new THREE.MeshBasicMaterial({ color: OUT, side: THREE.BackSide }), th); }
function at(m, x, y, z) { m.position.set(x, y, z); return m; }
function mesh(geo, mat, x, y, z) { const m = new THREE.Mesh(geo, mat); if (x != null) m.position.set(x, y, z); return m; }
function withOutline(m, th) { const o = new THREE.Mesh(m.geometry, outlineMat(th || 0.05)); m.add(o); return m; }
function mergeGeos(parts) {   // parts: [{g, m (Matrix4), c (hex)}] → 一个几何体（带颜色）
  let n = 0; const list = parts.map(p => { let g = p.g.index ? p.g.toNonIndexed() : p.g.clone(); if (p.m) g.applyMatrix4(p.m); if (!g.attributes.normal) g.computeVertexNormals(); n += g.attributes.position.count; return [g, col(p.c)]; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
  list.forEach(([g, c]) => { const a = g.attributes.position.array, b = g.attributes.normal.array; P.set(a, o * 3); N.set(b, o * 3); for (let i = 0; i < g.attributes.position.count; i++) { C[(o + i) * 3] = c.r; C[(o + i) * 3 + 1] = c.g; C[(o + i) * 3 + 2] = c.b; } o += g.attributes.position.count; });
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('color', new THREE.BufferAttribute(C, 3)); return G;
}
function M4(x, y, z, sx, sy, sz, ry) { const m = new THREE.Matrix4(); m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, 0)), new THREE.Vector3(sx, sy == null ? sx : sy, sz == null ? sx : sz)); return m; }
function glowTex(c1) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, c1); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function glow(c1, s) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(c1), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.set(s, s, 1); return sp; }
function hash(x, y) { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
function noise(x, y) { const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; }

// ---------- 地形高度 ----------
function buildHeights() {
  const T = world.T, cell = world.cell;
  HX = Math.round(world.MW / HS) + 1; HY = Math.round(world.MH / HS) + 1; HF = new Float32Array(HX * HY);
  let r0 = 1e9, r1 = -1e9; for (let gy = 0; gy < world.GH; gy++) for (let gx = 0; gx < world.GW; gx++) if (world.TY[gy * world.GW + gx] === T.RAMP) { const y = gy * world.TS; r0 = Math.min(r0, y); r1 = Math.max(r1, y + world.TS); }
  const fixed = new Uint8Array(HX * HY), PH = 2.6;
  for (let j = 0; j < HY; j++) for (let i = 0; i < HX; i++) {
    const x = Math.min(world.MW - 1, i * HS), y = Math.min(world.MH - 1, j * HS), ty = cell(x, y), n = noise(x / 300, y / 300);
    let h = (n - 0.5) * 0.5;
    if (ty === T.SNOW) h = (n - 0.3) * 1.2;
    if (ty === T.PLAT || ty === T.EDGE) { h = PH; fixed[j * HX + i] = 1; }
    if (ty === T.RAMP) { h = PH * Math.max(0, Math.min(1, (r1 - y) / (r1 - r0))); fixed[j * HX + i] = 1; }
    if (ty === T.WATER || ty === T.BRIDGE) h = -1.3;
    if (ty === T.SAND) h = -0.25;
    if (ty === T.PATH || ty === T.PLAZA) h = (n - 0.5) * 0.25;
    if (ty === T.BORDER) h = 2.5 + noise(x / 200, y / 200) * 5;
    HF[j * HX + i] = h;
  }
  for (let pass = 0; pass < 2; pass++) { const H2 = HF.slice(); for (let j = 1; j < HY - 1; j++) for (let i = 1; i < HX - 1; i++) { const k = j * HX + i; if (fixed[k]) continue; H2[k] = (HF[k] * 4 + HF[k - 1] + HF[k + 1] + HF[k - HX] + HF[k + HX]) / 8; } HF = H2; }
}
function hAt(x, y) {   // 地面高度（像素坐标）
  const fx = Math.max(0, Math.min(HX - 1.001, x / HS)), fy = Math.max(0, Math.min(HY - 1.001, y / HS)), i = Math.floor(fx), j = Math.floor(fy), a = fx - i, b = fy - j, k = j * HX + i;
  return HF[k] * (1 - a) * (1 - b) + HF[k + 1] * a * (1 - b) + HF[k + HX] * (1 - a) * b + HF[k + HX + 1] * a * b;
}
function standH(x, y) {  // 角色站的高度：桥面、冰面
  const ty = world.cell(x, y), T = world.T;
  if (ty === T.BRIDGE) return 0.35;
  if (ty === T.WATER) return -0.3;
  return Math.max(hAt(x, y), -0.3);
}
R3.hAt = hAt; R3.standH = standH;
function V(x, y, h) { return new THREE.Vector3(x / U, h == null ? hAt(x, y) : h, y / SQ / U); }

function buildTerrain() {
  const T = world.T, cell = world.cell, n = HX * HY, P = new Float32Array(n * 3), C = new Float32Array(n * 3);
  const cGrass = col('#8fd06a'), cGrass2 = col('#b4e07c'), cPath = col('#f0d49a'), cSand = col('#f4e0aa'), cSnow = col('#f4f8ff'), cSnow2 = col('#d8e6f6'), cPlaza = col('#e8dccb'), cPlat = col('#a8dc7a'), cRock = col('#c49a70'), cBed = col('#5aa0c8'), cBorder = col('#6aa856'), tmp = new THREE.Color();
  for (let j = 0; j < HY; j++) for (let i = 0; i < HX; i++) {
    const k = j * HX + i, x = i * HS, y = j * HS; P[k * 3] = x / U; P[k * 3 + 1] = HF[k]; P[k * 3 + 2] = y / SQ / U;
    const ty = cell(Math.min(world.MW - 1, x), Math.min(world.MH - 1, y)), nz = noise(x / 160, y / 160);
    let c = tmp.copy(cGrass).lerp(cGrass2, nz * 0.8);
    if (ty === T.PATH || ty === T.RAMP) c = tmp.copy(cPath).lerp(cSand, nz * 0.4);
    if (ty === T.SAND) c = tmp.copy(cSand);
    if (ty === T.SNOW) c = tmp.copy(cSnow).lerp(cSnow2, nz * 0.7);
    if (ty === T.PLAZA) c = tmp.copy(cPlaza).lerp(cPath, hash(i, j) * 0.35);
    if (ty === T.PLAT || ty === T.EDGE) c = tmp.copy(cPlat).lerp(cGrass2, nz * 0.5);
    if (ty === T.WATER || ty === T.BRIDGE) c = tmp.copy(cBed);
    if (ty === T.BORDER) c = tmp.copy(cBorder).lerp(cGrass, nz * 0.5);
    // 陡的地方是岩壁
    if (i > 0 && j > 0 && i < HX - 1 && j < HY - 1) { const s = Math.max(Math.abs(HF[k + 1] - HF[k - 1]), Math.abs(HF[k + HX] - HF[k - HX]) * SQ); if (s > 0.9 && ty !== T.BORDER && ty !== T.WATER) c = tmp.copy(cRock).lerp(col('#a87a58'), hash(i, j) * 0.5); }
    C[k * 3] = c.r; C[k * 3 + 1] = c.g; C[k * 3 + 2] = c.b;
  }
  const I = []; for (let j = 0; j < HY - 1; j++) for (let i = 0; i < HX - 1; i++) { const a = j * HX + i, b = a + 1, c = a + HX, d = c + 1; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  terrain = new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGrad })); scene.add(terrain);
  // 地图外面一圈草地，地平线不会空
  const ring = mesh(new THREE.PlaneGeometry(600, 600), toon(0x7cbf60)); ring.rotation.x = -Math.PI / 2; ring.position.set(world.MW / U / 2, -1.6, world.MH / SQ / U / 2); scene.add(ring);
  // 水面：带波纹的贴图，慢慢流
  const wc = document.createElement('canvas'); wc.width = wc.height = 128; const wg = wc.getContext('2d'); wg.fillStyle = '#5ec4ee'; wg.fillRect(0, 0, 128, 128); wg.strokeStyle = 'rgba(255,255,255,.55)'; wg.lineWidth = 3; for (let q = 0; q < 6; q++) { const x = (q * 47) % 128, y = (q * 71) % 128; wg.beginPath(); wg.arc(x, y, 10, Math.PI * 1.15, Math.PI * 1.85); wg.arc(x + 20, y, 10, Math.PI * 1.15, Math.PI * 1.85); wg.stroke(); }
  waterTex = new THREE.CanvasTexture(wc); waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping; waterTex.repeat.set(40, 40); waterTex.colorSpace = THREE.SRGBColorSpace;
  water = mesh(new THREE.PlaneGeometry(world.MW / U, world.MH / SQ / U), new THREE.MeshToonMaterial({ map: waterTex, transparent: true, opacity: 0.86, gradientMap: toonGrad })); water.rotation.x = -Math.PI / 2; water.position.set(world.MW / U / 2, -0.42, world.MH / SQ / U / 2); scene.add(water);
  // 冰块（企鹅大招冻住的水）
  iceMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 6), toon(0xe6f6ff), 900); iceMesh.count = 0; scene.add(iceMesh);
}

// ---------- 树、草、花、石头（批量画） ----------
const TREE = {
  oak: { trunk: '#8a5a3a', blobs: [['#4f9e4c', 0, 3.4, 0, 1.75], ['#5fb85a', -1.15, 2.9, 0.35, 1.25], ['#5fb85a', 1.15, 3.0, -0.25, 1.2], ['#8ad870', 0.25, 4.5, 0.1, 1.1]] },
  maple: { trunk: '#7a4a30', blobs: [['#d8502a', 0, 3.4, 0, 1.75], ['#f07a3a', -1.15, 2.9, 0.35, 1.25], ['#f07a3a', 1.15, 3.0, -0.25, 1.2], ['#ffb35c', 0.25, 4.5, 0.1, 1.1]] },
  sakura: { trunk: '#7a4a40', blobs: [['#f08ab0', 0, 3.4, 0, 1.7], ['#ffaecb', -1.1, 2.9, 0.35, 1.25], ['#ffaecb', 1.1, 3.0, -0.25, 1.2], ['#ffd6e6', 0.25, 4.4, 0.1, 1.1]] },
  pine: { trunk: '#7a5034', cones: [['#2f7a58', 2.0, 2.6, 2.3], ['#3f8a64', 1.6, 2.2, 3.5], ['#4f9a70', 1.1, 1.8, 4.6]] }
};
function treeGeo(kind, snowy) {
  const d = TREE[kind], parts = [{ g: new THREE.CylinderGeometry(0.26, 0.4, 2.6, 7), m: M4(0, 1.3, 0, 1), c: d.trunk }];
  if (d.blobs) d.blobs.forEach(b => parts.push({ g: new THREE.IcosahedronGeometry(b[4], 1), m: M4(b[1], b[2], b[3], 1), c: b[0] }));
  else d.cones.forEach(c => { parts.push({ g: new THREE.ConeGeometry(c[1], c[2], 8), m: M4(0, c[3], 0, 1), c: c[0] }); if (snowy) parts.push({ g: new THREE.ConeGeometry(c[1] * 0.55, c[2] * 0.42, 8), m: M4(0, c[3] + c[2] * 0.3, 0, 1), c: '#f6faff' }); });
  return mergeGeos(parts);
}
function instanced(geo, mat, list, outline) {
  const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((mx, i) => m.setMatrixAt(i, mx)); m.instanceMatrix.needsUpdate = true; scene.add(m);
  if (outline) { const o = new THREE.InstancedMesh(geo, outlineMat(outline), list.length); list.forEach((mx, i) => o.setMatrixAt(i, mx)); o.instanceMatrix.needsUpdate = true; scene.add(o); }
  return m;
}
function buildProps() {
  const groups = {}, shadows = [], rocks = [], bushes = [];
  world.PROPS.forEach(p => {
    const h = hAt(p.x, p.y), X = p.x / U, Z = p.y / SQ / U, ry = hash(p.x, p.y) * 6.28;
    if (p.k === 'tree') { const key = p.kind === 'pine' && world.cell(p.x, p.y) === world.T.SNOW ? 'pineS' : p.kind; const s = p.s * 1.05; (groups[key] = groups[key] || []).push(M4(X, h - 0.1, Z, s, s, s, ry)); shadows.push(M4(X, h + 0.04, Z, s * 2.1, 1, s * 2.1)); }
    else if (p.k === 'rock') rocks.push(M4(X, h + 0.2, Z, p.s * 0.9, p.s * 0.65, p.s * 0.9, ry));
    else bushes.push(M4(X, h, Z, p.s, p.s, p.s, ry));
  });
  const mat = patch(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGrad }));
  Object.keys(groups).forEach(k => instanced(treeGeo(k === 'pineS' ? 'pine' : k, k === 'pineS'), mat, groups[k], 0.07));
  const sh = new THREE.CircleGeometry(1, 16); sh.rotateX(-Math.PI / 2);
  instanced(sh, new THREE.MeshBasicMaterial({ color: 0x2a3a40, transparent: true, opacity: 0.22, depthWrite: false }), shadows);
  instanced(new THREE.DodecahedronGeometry(0.9, 0), toon(0xb8b0c8), rocks, 0.05);
  const bg = mergeGeos([{ g: new THREE.IcosahedronGeometry(0.75, 1), m: M4(-0.55, 0.55, 0, 1), c: '#4f9e4c' }, { g: new THREE.IcosahedronGeometry(0.8, 1), m: M4(0.5, 0.6, 0.1, 1), c: '#5fb85a' }, { g: new THREE.IcosahedronGeometry(0.75, 1), m: M4(0, 1.0, -0.1, 1), c: '#8ad870' }]);
  instanced(bg, mat, bushes, 0.05);
  // 草丛和小花：开放世界看起来就不会光秃秃
  const blade = new THREE.BufferGeometry(), bp = [];
  for (let b = 0; b < 3; b++) { const a = b * 2.1, cx = Math.cos(a) * 0.1, cz = Math.sin(a) * 0.1, tx = Math.cos(a + 0.6) * 0.25, tz = Math.sin(a + 0.6) * 0.25; bp.push(cx - 0.06, 0, cz, cx + 0.06, 0, cz, cx + tx, 0.55 + b * 0.08, cz + tz); }
  blade.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); blade.computeVertexNormals();
  const grass = [], flowers = [], fcol = [], T = world.T;
  for (let i = 0; i < 5200; i++) {
    const x = 100 + hash(i, 1.3) * (world.MW - 200), y = 100 + hash(i, 7.1) * (world.MH - 200), ty = world.cell(x, y);
    if (!(ty === T.GRASS || ty === T.PLAT || ty === T.SNOW)) continue;
    const h = hAt(x, y), s = 0.5 + hash(i, 3) * 0.6;
    if (i % 5 === 0 && ty !== T.SNOW) { flowers.push(M4(x / U, h + 0.18, y / SQ / U, 0.14)); fcol.push(['#ff9ab0', '#ffffff', '#ffd24a', '#c8a0ff', '#ff7a7a'][i % 5]); }
    else if (ty !== T.SNOW) grass.push(M4(x / U, h - 0.02, y / SQ / U, s, s, s, hash(i, 9) * 6));
  }
  instanced(blade, new THREE.MeshToonMaterial({ color: 0x5fae4a, side: THREE.DoubleSide, gradientMap: toonGrad }), grass);
  const fm = instanced(new THREE.IcosahedronGeometry(1, 0), toon(0xffffff), flowers); fcol.forEach((c, i) => fm.setColorAt(i, col(c))); fm.instanceColor.needsUpdate = true;
}

// ---------- 房子、喷泉、帐篷、桥、箱子、灯笼…… ----------
function box(w, h, d, c, th) { return withOutline(mesh(new THREE.BoxGeometry(w, h, d), toon(c)), th || 0.04); }
function cyl(r0, r1, h, c, seg, th) { return withOutline(mesh(new THREE.CylinderGeometry(r0, r1, h, seg || 12), toon(c)), th == null ? 0.04 : th); }
function place(o, x, y, dh) { o.position.copy(V(x, y)); o.position.y += dh || 0; scene.add(o); return o; }
function house(hx, hy, roof) {
  const g = new THREE.Group();
  const wall = box(4.4, 2.8, 3.4, 0xfff3df); wall.position.y = 1.4; g.add(wall);
  const base = box(4.5, 0.5, 3.5, 0xf2dcc0); base.position.y = 0.25; g.add(base);
  const rg = new THREE.CylinderGeometry(2.3, 2.3, 5.0, 3); rg.rotateY(Math.PI / 2); rg.rotateZ(Math.PI / 2);
  const r = withOutline(mesh(rg, toon(roof)), 0.05); r.scale.set(1, 0.75, 1); r.position.y = 2.8 + 2.3 * 0.5 * 0.75; g.add(r);
  const door = box(0.9, 1.6, 0.12, 0xa8704a, 0.03); door.position.set(0, 0.9, 1.72); g.add(door);
  [-1.4, 1.4].forEach(x => { const w = box(0.8, 0.75, 0.1, 0xbfe6ff, 0.03); w.position.set(x, 1.8, 1.72); g.add(w); const fl = box(0.9, 0.18, 0.3, 0xff9ab0, 0.02); fl.position.set(x, 1.32, 1.82); g.add(fl); });
  const ch = box(0.5, 1.2, 0.5, 0xc8b8d8); ch.position.set(1.2, 4.4, -0.5); g.add(ch);
  place(g, hx, hy - 50); return g;
}
function fountain(x, y) {
  const g = new THREE.Group();
  g.add(at(cyl(2.6, 2.8, 0.7, 0xd8d0e8, 24), 0, 0.35, 0));
  const wtr = mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.1, 24), toon(0x7ad0ff)); wtr.position.y = 0.66; g.add(wtr);
  g.add(at(cyl(0.35, 0.45, 2.2, 0xd8d0e8), 0, 1.5, 0));
  g.add(at(cyl(1.1, 0.5, 0.4, 0xd8d0e8), 0, 2.6, 0));
  const jets = new THREE.Group(); for (let i = 0; i < 6; i++) { const t = mesh(new THREE.TorusGeometry(0.9, 0.08, 6, 16, Math.PI), new THREE.MeshToonMaterial({ color: 0xa8e4ff, transparent: true, opacity: 0.8, gradientMap: toonGrad })); t.rotation.y = i * Math.PI / 3; t.position.set(Math.cos(-i * Math.PI / 3) * 0.9, 2.7, Math.sin(-i * Math.PI / 3) * 0.9); jets.add(t); }
  g.add(jets); g.userData.jets = jets; return place(g, x, y);
}
function tent(x, y) { const g = new THREE.Group(); const c = withOutline(mesh(new THREE.ConeGeometry(2.3, 3.2, 4), toon(0x9a7ac8)), 0.05); c.position.y = 1.6; c.rotation.y = Math.PI / 4; g.add(c); const d = mesh(new THREE.ConeGeometry(0.8, 1.8, 3), toon(0x5a3a7a)); d.position.set(0, 0.9, 1.1); g.add(d); const f = box(0.06, 1, 0.06, 0x3b2a4a, 0.0); f.position.y = 3.5; g.add(f); const fl = box(0.7, 0.4, 0.04, 0xff6a8a, 0.02); fl.position.set(0.35, 3.8, 0); g.add(fl); return place(g, x, y); }
function campfire(x, y) {
  const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const l = cyl(0.14, 0.14, 1.4, 0x8a5a3a, 8, 0.03); l.rotation.z = Math.PI / 2; l.rotation.y = i * 1.05; l.position.y = 0.15; g.add(l); }
  const fl = new THREE.Group(); [[0xff6a2a, 0.5, 1.4], [0xffb347, 0.36, 1.1], [0xfff0a0, 0.2, 0.7]].forEach(f => { const c = mesh(new THREE.ConeGeometry(f[1], f[2], 7), new THREE.MeshBasicMaterial({ color: f[0] })); c.position.y = 0.3 + f[2] / 2; fl.add(c); }); g.add(fl);
  const gl = glow('rgba(255,180,80,.8)', 4); gl.position.y = 1; g.add(gl); g.userData.fl = fl; return place(g, x, y);
}
function chest(c) {
  const g = new THREE.Group(), big = c.big, s = big ? 1.3 : 1;
  const b = box(1.3, 0.7, 0.9, big ? 0x8a6ae0 : 0xc8844a); b.position.y = 0.35; g.add(b);
  const hinge = new THREE.Group(); hinge.position.set(0, 0.7, -0.45); const lid = withOutline(mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.3, 12, 1, false, 0, Math.PI), toon(big ? 0xb8a0ff : 0xe0a060)), 0.04); lid.rotation.z = Math.PI / 2; lid.position.set(0, 0, 0.45); hinge.add(lid); g.add(hinge);
  const lock = box(0.25, 0.3, 0.08, 0xffd24a, 0.02); lock.position.set(0, 0.62, 0.47); g.add(lock);
  const gl = glow(big ? 'rgba(210,170,255,.9)' : 'rgba(255,230,140,.9)', 3.2); gl.position.y = 0.8; g.add(gl);
  g.scale.setScalar(s); g.userData = { hinge, gl, c }; return place(g, c.x, c.y);
}
function lantern(q) {
  const g = new THREE.Group(); g.add(at(cyl(0.08, 0.1, 2.2, 0x7a6a8a, 8), 0, 1.1, 0));
  const lamp = box(0.7, 0.8, 0.7, 0xe8d8c0); lamp.position.y = 2.5; g.add(lamp); const cap = box(0.85, 0.16, 0.85, 0xe8584a); cap.position.y = 2.98; g.add(cap);
  const gl = glow('rgba(255,210,110,.7)', 3.6); gl.position.y = 2.5; gl.visible = false; g.add(gl);
  g.userData = { lamp, gl, q }; return place(g, q.x, q.y);
}
function waystone(w) {
  const g = new THREE.Group(); const b = cyl(0.9, 1.1, 0.5, 0xc8c0d8, 8); b.position.y = 0.25; g.add(b);
  const stone = withOutline(mesh(new THREE.OctahedronGeometry(0.8, 0), toon(0xc8c0d8)), 0.04); stone.scale.set(0.8, 1.9, 0.8); stone.position.y = 2.0; g.add(stone);
  const crys = mesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({ color: 0x9aa0b0 })); crys.position.set(0, 2.1, 0.55); g.add(crys);
  const gl = glow('rgba(140,220,255,.55)', 3.4); gl.position.y = 2.2; gl.visible = false; g.add(gl);
  g.userData = { crys, gl, w }; return place(g, w.x, w.y);
}
function bramble(x, y) {
  const g = new THREE.Group(), mat = toon(0x6a3a6a), om = outlineMat(0.03);
  for (let i = 0; i < 9; i++) { const pts = []; const bx = (i - 4) * 0.55; for (let k = 0; k < 5; k++) pts.push(new THREE.Vector3(bx + Math.sin(i * 3 + k) * 0.5, k * 0.6, Math.cos(i * 2 + k) * 0.6)); const tb = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.13, 6); const m = new THREE.Mesh(tb, mat); m.add(new THREE.Mesh(tb, om)); g.add(m); for (let k = 0; k < 4; k++) { const th = mesh(new THREE.ConeGeometry(0.08, 0.35, 5), toon(0x8a4a8a)); th.position.copy(pts[k + 1]).add(new THREE.Vector3(0.12, 0, 0)); th.rotation.z = -1.2; g.add(th); } }
  for (let i = 0; i < 10; i++) { const lf = mesh(new THREE.SphereGeometry(0.2, 6, 4), toon(0x6cb04a)); lf.scale.set(1, 0.5, 0.7); lf.position.set((hash(i, 2) - 0.5) * 4, 0.5 + hash(i, 5) * 2.4, (hash(i, 8) - 0.5) * 1); g.add(lf); }
  const fire = new THREE.Group(); for (let i = 0; i < 7; i++) { const f = mesh(new THREE.ConeGeometry(0.35, 1.2, 7), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff8a2a : 0xffd24a })); f.position.set((i - 3) * 0.6, 0.8 + (i % 3) * 0.6, 0.3); fire.add(f); } fire.visible = false; g.add(fire);
  g.userData.fire = fire; return place(g, x, y);
}
function sign(x, y) {
  const g = new THREE.Group(); g.add(at(cyl(0.08, 0.08, 1.6, 0xc8905a, 6), 0, 0.8, 0));
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const cg = c.getContext('2d'); cg.fillStyle = '#c8905a'; cg.fillRect(0, 0, 128, 64); cg.font = '700 40px sans-serif'; cg.textAlign = 'center'; cg.textBaseline = 'middle'; cg.fillStyle = '#fff'; cg.fillText('❄ ?', 64, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const b = withOutline(mesh(new THREE.BoxGeometry(1.4, 0.7, 0.1), [toon(0xc8905a), toon(0xc8905a), toon(0xc8905a), toon(0xc8905a), new THREE.MeshBasicMaterial({ map: t }), toon(0xc8905a)]), 0.03); b.position.y = 1.6; g.add(b); return place(g, x, y);
}
function starShape(r) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? r * 0.45 : r; i ? s.lineTo(Math.cos(a) * R, Math.sin(a) * R) : s.moveTo(Math.cos(a) * R, Math.sin(a) * R); } return s; }
let starGeo, starMat;
function starPick(x, y) { const g = new THREE.Group(); const s = mesh(starGeo, starMat); s.position.y = 0.9; g.add(s); const gl = glow('rgba(255,240,150,.9)', 2.4); gl.position.y = 0.9; g.add(gl); g.userData.s = s; return place(g, x, y); }
function bridge() {
  const y = 1480, rx = world.riverX(y), g = new THREE.Group();
  const deck = box(6.8, 0.3, 2.9, 0xc8905a, 0.05); deck.position.y = 0.2; g.add(deck);
  for (let i = -3; i <= 3; i++) { const pl = box(0.05, 0.32, 2.9, 0x9a6a40, 0); pl.position.set(i * 0.9, 0.21, 0); g.add(pl); }
  [-1.35, 1.35].forEach(z => { const r = box(6.8, 0.14, 0.14, 0xe8cfa8, 0.03); r.position.set(0, 1.0, z); g.add(r); for (let i = -3; i <= 3; i += 1.5) { const p = box(0.18, 0.85, 0.18, 0xe8cfa8, 0.03); p.position.set(i, 0.6, z); g.add(p); } });
  ['#ff8a8a', '#ffc46a', '#fff07a', '#8ee08a', '#7ac0ff', '#b08aff'].forEach((c, i) => { const t = mesh(new THREE.TorusGeometry(3.8 - i * 0.18, 0.09, 6, 30, Math.PI), new THREE.MeshBasicMaterial({ color: c })); t.position.set(0, 0.3, -1.9); g.add(t); });
  g.position.copy(V(rx, y, -0.05)); scene.add(g);
}
function fence(x0, x1, y) { for (let x = x0; x <= x1; x += 40) { const p = box(0.18, 0.9, 0.18, 0xf4e0c0, 0.03); place(p, x, y, 0.45); } }

function buildObjects() {
  world.HOUSES.forEach(h => house(h.x, h.y, h.roof));
  objs.fountain = fountain(world.TOWN.x, world.TOWN.y);
  world.TENTS.forEach(t => tent(t[0], t[1]));
  objs.fire = campfire(world.FIRE.x, world.FIRE.y);
  objs.chests = world.CHESTS.map(chest);
  objs.lanterns = world.LANTERNS.map(lantern);
  objs.wps = world.WPS.map(waystone);
  objs.bramble = bramble(world.BRAMBLE.x, world.BRAMBLE.y - 20);
  sign(world.SIGN.x, world.SIGN.y);
  starGeo = new THREE.ExtrudeGeometry(starShape(0.45), { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 1 }); starGeo.center();
  starMat = new THREE.MeshToonMaterial({ color: 0xffe14a, emissive: 0x6a5000, gradientMap: toonGrad });
  objs.fruits = world.FRUITS.map(f => { const o = starPick(f.x, f.y); o.userData.f = f; return o; });
  objs.drops = [];
  bridge();
  fence(1040, 1200, 1580);
  // 天上的云
  for (let i = 0; i < 10; i++) { const g = new THREE.Group(); for (let k = 0; k < 5; k++) { const s = mesh(new THREE.IcosahedronGeometry(1.6 + hash(i, k) * 1.4, 1), toon(0xffffff)); s.position.set(k * 1.6 - 3, hash(k, i) * 0.8, hash(i * 3, k) * 1.4); g.add(s); } g.position.set(hash(i, 1) * world.MW / U, 18 + hash(i, 2) * 6, hash(i, 3) * world.MH / SQ / U); g.userData.v = 0.5 + hash(i, 4) * 0.6; scene.add(g); clouds.push(g); }
}

// ---------- 布兜兜：照片 + 手脚网格变形 ----------
const LIMB_N = 26, LM = 0.25, LIMB_K = ['aL', 'aR', 'fL', 'fR'];
const plushTex = {}, plushGeo = {};
function smooth(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
function limbGeo(id) {
  if (plushGeo[id]) return plushGeo[id];
  const L = (window.BDD_LIMBS || {})[id], N = LIMB_N, P = [], Wt = [], UV = [];
  for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) {
    const px = -LM + (1 + 2 * LM) * x / N, py = -LM + (1 + 2 * LM) * y / N; let sum = 0; const ws = [0, 0, 0, 0];
    if (L) for (let i = 0; i < 4; i++) { const e = L[LIMB_K[i]]; if (!e) continue; const r = Math.sqrt(Math.pow((px - e[0]) / e[2], 2) + Math.pow((py - e[1]) / e[3], 2)); ws[i] = 1 - smooth(i < 2 ? 0.65 : 0.5, i < 2 ? 1.2 : 1.15, r); sum += ws[i]; }
    if (sum > 1) for (let i = 0; i < 4; i++) ws[i] /= sum;
    P.push(px, py, 0); UV.push(px, py); Wt.push(ws[0], ws[1], ws[2], ws[3]);
  }
  const tris = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = y * (N + 1) + x, b = a + 1, c = a + N + 1, d = c + 1; const arm = Math.max(Wt[a * 4], Wt[a * 4 + 1], Wt[d * 4], Wt[d * 4 + 1]), foot = Math.max(Wt[a * 4 + 2], Wt[a * 4 + 3], Wt[d * 4 + 2], Wt[d * 4 + 3]); const key = arm - foot * 0.5; tris.push([key, a, c, b], [key, b, c, d]); }
  tris.sort((p, q) => p[0] - q[0]); const I = []; tris.forEach(t => I.push(t[1], t[2], t[3]));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('limbW', new THREE.Float32BufferAttribute(Wt, 4)); g.setIndex(I);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 100);
  return plushGeo[id] = g;
}
const PV = `attribute vec4 limbW; uniform vec3 L[4]; uniform vec2 T[4]; uniform vec3 fit; varying vec2 vUv;
void main(){ vec2 p = position.xy; vec2 q = p;
  for (int i = 0; i < 4; i++) { float a = L[i].z * limbW[i]; float c = cos(a), s = sin(a); vec2 d = p - L[i].xy; q += vec2(c*d.x - s*d.y, s*d.x + c*d.y) - d + T[i] * limbW[i]; }
  vUv = p; vec3 pos = vec3((q.x - fit.x) * fit.z, (fit.y - q.y) * fit.z, 0.0);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0); }`;
const PF = `uniform sampler2D map; uniform float flash; uniform float alpha; uniform float frozen; varying vec2 vUv;
void main(){ if (vUv.x < 0.0 || vUv.y < 0.0 || vUv.x > 1.0 || vUv.y > 1.0) discard; vec4 c = texture2D(map, vec2(vUv.x, 1.0 - vUv.y)); if (c.a < 0.45) discard;
  vec3 col = mix(c.rgb, vec3(1.0), flash); col = mix(col, vec3(0.7, 0.88, 1.0), frozen * 0.5);
  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}`;
function getTex(id) {
  if (plushTex[id]) return plushTex[id];
  const t = new THREE.TextureLoader().load((window.BW_IMG_BASE || '../images/illus/') + id + '.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return plushTex[id] = t;
}
function makePlushMesh(id, hPx) {
  const I = D.plushImg(id), S = 320, bot = I ? (I.by + I.bh) / S : 0.95, cx = I ? (I.bx + I.bw / 2) / S : 0.5, bh = I ? I.bh / S : 0.9;
  const Lu = []; for (let i = 0; i < 4; i++) Lu.push(new THREE.Vector3());
  const mat = new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, side: THREE.DoubleSide, transparent: true,
    uniforms: { map: { value: getTex(id) }, L: { value: Lu }, T: { value: [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()] }, fit: { value: new THREE.Vector3(cx, bot, hPx / U / bh) }, flash: { value: 0 }, alpha: { value: 1 }, frozen: { value: 0 } } });
  const m = new THREE.Mesh(limbGeo(id), mat); m.frustumCulled = false;
  const inner = new THREE.Group(); inner.position.y = hPx / U * 0.45; m.position.y = -hPx / U * 0.45; inner.add(m);
  const outer = new THREE.Group(); outer.add(inner);
  const sh = mesh(new THREE.CircleGeometry(hPx / U * 0.33, 18), new THREE.MeshBasicMaterial({ color: 0x2a2040, transparent: true, opacity: 0.25, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.04; outer.add(sh);
  const aura = glow('rgba(255,255,255,1)', hPx / U * 1.7); aura.position.set(0, hPx / U * 0.45, -0.35); aura.material.opacity = 0; aura.renderOrder = -1; outer.add(aura);
  outer.userData = { aura, m, inner, sh, mat, L: (window.BDD_LIMBS || {})[id], phase: 0, lx: null, ly: null, vf: 1, h: hPx };
  scene.add(outer); return outer;
}
// 每只布兜兜走路的样子：bob 上下跳、roll 左右摇、arm 手摆、flap 两手一起扇、leg 抬脚、lean 前倾、stride 一步多长（像素）
const GAIT = {
  teddy: { bob: 0.07, roll: 0.09, arm: 16, flap: 0, lift: 0.045, lean: 0, stride: 70, squash: 0.06 },          // 慢吞吞的大熊步，一步一晃
  penguin: { bob: 0.015, roll: 0.22, arm: 0, flap: 22, lift: 0.025, lean: 0, stride: 34, squash: 0.02, belly: true },   // 左右大摇摆的小碎步，跑起来趴下滑
  fox: { bob: 0.24, roll: 0.03, arm: 8, flap: 0, lift: 0.05, both: true, lean: 0.14, stride: 80, squash: 0.12 },   // 一蹦一蹦，身体前倾
  duck: { bob: 0.05, roll: 0.13, arm: 0, flap: 34, flapX2: true, lift: 0.035, lean: 0, stride: 36, squash: 0.07 },  // 摇摇摆摆小跑，翅膀一直扇
  panda: { bob: 0.05, roll: 0.15, arm: 28, flap: 0, lift: 0.035, lean: -0.05, stride: 64, squash: 0.04 },      // 慢悠悠晃着走，手甩很大
  dog: { bob: 0.12, roll: 0.05, arm: 30, flap: 0, lift: 0.05, lean: 0.09, stride: 56, squash: 0.08, gallop: true }, // 小狗颠颠跑，前爪后脚错开
  piggy: { bob: 0.06, roll: 0.1, arm: 14, flap: 0, lift: 0.04, lean: 0, stride: 46, squash: 0.06 }
};
const ATK_ARMS = { swipe: [70, -20], throw: [0, -130], poke: [0, -70], tail: [30, -30], quack: [50, -50], bark: [40, -40], raise: [120, -120], grab: [90, -90], slam: [100, -100], stomp: [40, -40], sing: [60, -60], spin: [80, -80], flip: [60, -60] };
function animPlush(o, u, t, dt, camR) {
  const ud = o.userData, G = GAIT[u.id] || GAIT.teddy, mat = ud.mat;
  // 走了多远 → 步子的相位（走得快步子也快）
  if (ud.lx != null) { const d = Math.hypot(u.x - ud.lx, (u.y - ud.ly) / SQ); ud.phase += d / G.stride * Math.PI; }
  ud.lx = u.x; ud.ly = u.y;
  const mv = u.moving && u.alive, sp = u.sprint ? 1.3 : 1, ph = ud.phase, s = Math.sin(ph), c = Math.cos(ph), as = Math.abs(s);
  let bob = 0, roll = 0, sx = 1, sy = 1, aL = 0, aR = 0, fL = 0, fR = 0, tL = 0, tR = 0, dx = 0, dy = 0, lean = 0;
  ud.mv = mv ? Math.min(1, (ud.mv || 0) + dt * 6) : Math.max(0, (ud.mv || 0) - dt * 6); const k = ud.mv;
  if (k > 0) {
    const A = k * sp;
    bob = (G.gallop ? Math.abs(Math.sin(ph * 2)) * 0.6 + as * 0.4 : as) * G.bob * A;
    roll = s * G.roll * A; lean = G.lean * A;
    aL = G.arm * s * A + G.flap * A * (G.flapX2 ? (0.5 + 0.5 * Math.sin(ph * 4)) : as); aR = G.arm * s * A - G.flap * A * (G.flapX2 ? (0.5 + 0.5 * Math.sin(ph * 4)) : as);
    if (G.both) { tL = tR = -G.lift * as * A; } else { tL = -G.lift * Math.max(0, s) * A; tR = -G.lift * Math.max(0, -s) * A; }
    fL = -10 * s * A; fR = -10 * s * A;
    const land = 1 - as; sy = 1 - G.squash * land * A; sx = 1 + G.squash * 0.7 * land * A;
    if (G.belly && u.sprint && mv) { roll = 1.45; bob = 0.05; aL = -70; aR = 70; tL = tR = 0; sx = 1.05; sy = 0.95; lean = 0; }
  } else { const br = Math.sin(t * 2.4 + u.uid); sy = 1 + br * 0.025; sx = 1 - br * 0.015; aL = 4 * Math.sin(t * 2 + u.uid); aR = -aL; }
  // 技能 / 攻击动作
  if (u.anim) { const kk = Math.min(1, u.anim.t / u.anim.d), q = D.pose(u.anim.n, kk); if (q) { roll = q.rot || 0; dx = q.dx || 0; dy = q.dy || 0; sx = q.sx || 1; sy = q.sy || 1; bob = 0; lean = 0; } const ar = ATK_ARMS[u.anim.n]; if (ar) { const e = Math.sin(kk * Math.PI); aL = ar[0] * e; aR = ar[1] * e; } }
  if (u.st && (u.st.stun > 0)) { roll = Math.sin(t * 3) * 0.1; aL = 30; aR = -30; }
  if (!u.alive) { roll = 1.4; bob = 0; aL = 40; aR = -40; }
  // 往屏幕哪边走 → 脸朝哪边
  const dir = u.dir || { dx: u.face, dy: 0 }, side = dir.dx * camR.x + dir.dy * camR.z; if (Math.abs(side) > 0.12) ud.vf = side > 0 ? 1 : -1;
  const vf = ud.vf;
  const L = ud.L, Lu = mat.uniforms.L.value, Tu = mat.uniforms.T.value, ang = [aL, aR, fL, fR], ty = [0, 0, tL, tR], R = Math.PI / 180;
  for (let i = 0; i < 4; i++) { const e = L && L[LIMB_K[i]]; if (e) Lu[i].set(e[4], e[5], ang[i] * R); else Lu[i].set(0, 0, 0); Tu[i].set(0, ty[i]); }
  const H = ud.h / U, z = (u.z || 0) / U;
  o.position.set(u.x / U, standH(u.x, u.y), u.y / SQ / U);
  ud.inner.position.set(dx / U * vf, H * 0.45 + bob * H - dy / U + z, 0);
  ud.inner.rotation.z = -(roll + lean) * vf;
  ud.inner.scale.set(sx * vf, sy, 1);
  ud.sh.scale.setScalar(Math.max(0.5, 1 - z / 6)); ud.sh.position.y = 0.04;
  const au = ud.aura; au.material.opacity = u.star >= 2 && u.alive ? (u.star >= 3 ? 0.55 : 0.4) + 0.1 * Math.sin(t * 3) : 0; au.material.color.set(u.star >= 3 ? 0xffd25a : 0xaac8ff); au.position.y = H * 0.45 + z;
  mat.uniforms.flash.value = u.flash > 0 ? Math.min(0.6, u.flash * 5) : 0;
  mat.uniforms.frozen.value = u.st && u.st.freeze > 0 ? 1 : 0;
  mat.uniforms.alpha.value = u.alive ? 1 : Math.max(0.3, 1 - (u.deadT || 0));
}

// ---------- 噩梦团子：3D 果冻 ----------
const FOE_COL = { pinecone: ['#e0a466', '#b8763e', '#8a5226'], maple: ['#ffb36a', '#ff8a3a', '#d8621f'], shroom: ['#fff4dc', '#f2dcb4', '#c8a878'], syrupking: ['#ffd27a', '#ffad3a', '#d8781a'], snowball: ['#ffffff', '#e6f3ff', '#a8c8e8'], icicle: ['#e2f6ff', '#a8dcff', '#6aaee0'], gust: ['#f0fdff', '#c8f0f6', '#88c8d4'], auroraqueen: ['#d6f0ff', '#8fc8ff', '#7a6ae0'] };
function leafShape(r) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? r * 0.45 : r; i ? s.lineTo(Math.cos(a) * R, Math.sin(a) * R) : s.moveTo(Math.cos(a) * R, Math.sin(a) * R); } return s; }
function makeFoeMesh(u) {
  HOLE = false; try { return makeFoeMesh2(u); } finally { HOLE = true; }
}
function makeFoeMesh2(u) {
  const S = u.h / U, w = S * 0.5, h = S * 0.82, cl = FOE_COL[u.id] || FOE_COL.maple, pts = [];
  pts.push(new THREE.Vector2(0.001, 0)); for (let i = 0; i <= 14; i++) { const t = i / 14, mt = 1 - t; const x = mt * mt * mt * w + 3 * mt * mt * t * w * 1.08 + 3 * mt * t * t * w * 0.62 + t * t * t * 0.001, y = 3 * mt * mt * t * h * 0.55 + 3 * mt * t * t * h + t * t * t * h; pts.push(new THREE.Vector2(Math.max(0.001, x), y)); }
  const geo = new THREE.LatheGeometry(pts, 24), cc = [], top = col(cl[0]), mid = col(cl[1]), bot = col(cl[2]), tmp = new THREE.Color();
  const pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) { const k = pa.getY(i) / h; if (k > 0.55) tmp.copy(mid).lerp(top, (k - 0.55) / 0.45); else tmp.copy(bot).lerp(mid, k / 0.55); cc.push(tmp.r, tmp.g, tmp.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
  const bm = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGrad, transparent: true });
  const body = new THREE.Mesh(geo, bm); body.add(new THREE.Mesh(geo, outlineMat(Math.max(0.035, S * 0.025))));
  const face = new THREE.Group(), R = w * 0.95; body.add(face);
  const eyeM = new THREE.MeshBasicMaterial({ color: OUT }), whiteM = new THREE.MeshBasicMaterial({ color: 0xffffff }), blushM = new THREE.MeshBasicMaterial({ color: 0xff9ab8, transparent: true, opacity: 0.7 });
  [-1, 1].forEach(sd => {
    const ex = sd * w * 0.36, ey = h * 0.5, ez = Math.sqrt(Math.max(0.01, R * R - ex * ex)) * 0.93;
    const e = mesh(new THREE.SphereGeometry(S * 0.075, 10, 8), eyeM); e.scale.set(0.85, 1.2, 0.5); e.position.set(ex, ey, ez); face.add(e);
    const hl = mesh(new THREE.SphereGeometry(S * 0.028, 8, 6), whiteM); hl.position.set(ex + S * 0.02, ey + S * 0.03, ez + S * 0.03); face.add(hl);
    const bl = mesh(new THREE.CircleGeometry(S * 0.07, 14), blushM); bl.scale.set(1.3, 0.7, 1); bl.position.set(sd * w * 0.58, h * 0.36, Math.sqrt(Math.max(0.01, R * R - (w * 0.58) * (w * 0.58))) * 0.98); bl.lookAt(bl.position.clone().multiplyScalar(2)); face.add(bl);
    if (u.boss) { const br = mesh(new THREE.BoxGeometry(S * 0.16, S * 0.03, S * 0.02), eyeM); br.position.set(ex - sd * S * 0.01, ey + S * 0.13, ez); br.rotation.z = sd * -0.4; face.add(br); }
  });
  const mouth = mesh(new THREE.TorusGeometry(S * 0.045, S * 0.012, 6, 12, Math.PI), eyeM); mouth.rotation.z = Math.PI; mouth.position.set(0, h * 0.37, R * 0.96); face.add(mouth);
  // 地区配饰
  const acc = new THREE.Group(); body.add(acc);
  if (u.id === 'pinecone') { for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - r * 2; i++) { const a = i / (6 - r * 2) * Math.PI * 2 + r, sc = mesh(new THREE.SphereGeometry(S * 0.11, 8, 6), toon(r % 2 ? 0x8a5226 : 0xa8683a)); sc.scale.set(1, 0.55, 1); sc.position.set(Math.cos(a) * w * (0.5 - r * 0.18), h * (0.86 + r * 0.08), Math.sin(a) * w * (0.5 - r * 0.18)); withOutline(sc, 0.015); acc.add(sc); } }
  if (u.id === 'maple' || u.id === 'syrupking') { const n = u.id === 'syrupking' ? 5 : 1; const lg = new THREE.ExtrudeGeometry(leafShape(S * (n > 1 ? 0.14 : 0.2)), { depth: 0.04, bevelEnabled: false }); for (let i = 0; i < n; i++) { const lf = withOutline(mesh(lg, toon(n > 1 ? 0xffd24a : 0xe8402a)), 0.02); const a = n > 1 ? (i / n) * Math.PI * 2 : 0; lf.position.set(Math.sin(a) * w * 0.35, h * 0.98, Math.cos(a) * w * 0.35); lf.rotation.y = a; lf.rotation.z = n > 1 ? 0 : 0.3; acc.add(lf); } }
  if (u.id === 'syrupking') { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3, dr = mesh(new THREE.CapsuleGeometry(S * 0.035, S * 0.12, 4, 8), toon(0xd8781a, { transparent: true, opacity: 0.9 })); dr.position.set(Math.sin(a) * w * 0.98, S * 0.05, Math.cos(a) * w * 0.98); acc.add(dr); } }
  if (u.id === 'shroom') { const cap = withOutline(mesh(new THREE.SphereGeometry(w * 1.3, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon(0xe84a4a)), 0.04); cap.scale.set(1, 0.7, 1); cap.position.y = h * 0.62; acc.add(cap); for (let i = 0; i < 6; i++) { const a = i * 1.1, rr = w * (0.4 + (i % 2) * 0.45), dot = mesh(new THREE.SphereGeometry(S * 0.07, 8, 6), toon(0xffffff)); dot.position.set(Math.cos(a) * rr, h * 0.62 + Math.sqrt(Math.max(0, (w * 1.3) ** 2 - rr * rr)) * 0.7, Math.sin(a) * rr); dot.scale.y = 0.5; acc.add(dot); } }
  if (u.id === 'snowball') { const sc = withOutline(mesh(new THREE.TorusGeometry(w * 0.86, S * 0.06, 8, 24), toon(0xe84a5a)), 0.02); sc.rotation.x = Math.PI / 2; sc.position.y = h * 0.28; acc.add(sc); const tl = box(S * 0.14, S * 0.3, S * 0.06, 0xe84a5a, 0.02); tl.position.set(w * 0.4, h * 0.14, w * 0.75); acc.add(tl); }
  if (u.id === 'icicle' || u.id === 'auroraqueen') { const n = u.id === 'icicle' ? 3 : 5, cols = [0x9ff7d0, 0xc8a8ff, 0xffd6f0, 0x9fdcff, 0xffffff]; for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.5, hh = S * (i === (n - 1) / 2 ? 0.5 : 0.32); const c = withOutline(mesh(new THREE.ConeGeometry(S * 0.09, hh, 7), toon(u.id === 'icicle' ? 0xe6f8ff : cols[i])), 0.02); c.position.set(Math.sin(a) * w * 0.4, h * 0.9 + hh / 2, Math.cos(a) * w * 0.25); acc.add(c); } }
  if (u.id === 'auroraqueen') { const cape = mesh(new THREE.CylinderGeometry(w * 0.9, w * 1.3, h * 0.85, 16, 1, true, Math.PI * 0.6, Math.PI * 0.8), new THREE.MeshToonMaterial({ color: 0x9a7aff, side: THREE.DoubleSide, transparent: true, opacity: 0.75, gradientMap: toonGrad })); cape.position.y = h * 0.42; cape.rotation.y = Math.PI; acc.add(cape); }
  if (u.id === 'gust') { for (let i = 0; i < 3; i++) { const sw = mesh(new THREE.TorusGeometry(w * (0.35 + i * 0.12), S * 0.025, 6, 20, Math.PI * 1.3), new THREE.MeshBasicMaterial({ color: 0x5aa0b4 })); sw.rotation.x = Math.PI / 2; sw.position.y = h * (1.02 + i * 0.07); acc.add(sw); } acc.userData.spin = true; }
  const ice = mesh(new THREE.BoxGeometry(w * 2.3, h * 1.15, w * 2.3), new THREE.MeshToonMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.45, gradientMap: toonGrad })); ice.position.y = h * 0.55; ice.visible = false; body.add(ice);
  const sh = mesh(new THREE.CircleGeometry(w * 0.95, 18), new THREE.MeshBasicMaterial({ color: 0x2a2040, transparent: true, opacity: 0.25, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.04;
  const o = new THREE.Group(); o.add(body); o.add(sh); o.userData = { body, bm, ice, acc, yaw: 0 }; scene.add(o); return o;
}
function wrapA(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
function animFoe(o, u, t, dt, camYaw) {
  const ud = o.userData; let sx = 1, sy = 1, rot = 0, dx = 0;
  const bob = Math.sin(t * 4 + u.uid) * 0.04; sx += bob; sy -= bob;
  if (u.moving) { const ph = (t * 8 + u.uid) % Math.PI; sy = 1 - Math.abs(Math.cos(ph)) * 0.12; sx = 1 + Math.abs(Math.cos(ph)) * 0.08; }
  if (u.anim) { const k = u.anim.t / u.anim.d; if (u.anim.n === 'bump') dx = Math.sin(k * Math.PI) * 0.4; if (u.anim.n === 'spin' || u.anim.n === 'roll') rot = k * Math.PI * 6; if (u.anim.n === 'puff') { sx += Math.sin(k * Math.PI) * 0.25; sy += Math.sin(k * Math.PI) * 0.2; } }
  const g = u.grow ? 1.35 : 1;
  if (!u.alive) { const dk = Math.min(1, (u.deadT || 0) / 0.35); sx *= 1 + dk * 0.6; sy *= 1 - dk * 0.85; ud.bm.opacity = 1 - dk; }
  // 面向：朝着镜头，往走的方向偏一点
  const base = camYaw + Math.PI, dir = u.dir, want = base + (dir ? wrapA(Math.atan2(dir.dx, dir.dy) - base) : 0) * 0.45;
  ud.yaw += wrapA(want - ud.yaw) * Math.min(1, dt * 6);
  o.position.set(u.x / U, standH(u.x, u.y) + (u.z || 0) / U, u.y / SQ / U);
  ud.body.rotation.set(0, ud.yaw, 0); if (rot) ud.body.rotation.x = rot;
  ud.body.scale.set(sx * g, sy * g, sx * g); ud.body.position.z = dx;
  ud.bm.emissive = ud.bm.emissive || new THREE.Color(); ud.bm.emissive.setScalar(u.flash > 0 ? Math.min(0.5, u.flash * 4) : 0);
  ud.ice.visible = !!(u.st && u.st.freeze > 0);
  if (ud.acc.userData.spin) ud.acc.rotation.y = t * 3;
}

// ---------- 初始化 ----------
R3.init = function (w) {
  if (R3.ok || R3.failed) return R3.ok;
  world = w; W0 = BW.W;
  glc = document.createElement('canvas'); glc.id = 'gl'; glc.style.cssText = 'position:absolute;left:0;top:0;width:1280px;height:720px;display:block';
  const stage = document.getElementById('stage'); stage.insertBefore(glc, stage.firstChild);
  try { renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, powerPreference: 'high-performance' }); } catch (e) { R3.failed = true; glc.remove(); return false; }
  renderer.setPixelRatio(Math.min(2, BW.pixelK)); renderer.setSize(1280, 720, false);
  scene = new THREE.Scene();
  const sc = document.createElement('canvas'); sc.width = 2; sc.height = 256; const sg = sc.getContext('2d'), gr = sg.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#6cc0f4'); gr.addColorStop(0.55, '#b8e2fa'); gr.addColorStop(1, '#fff1dc'); sg.fillStyle = gr; sg.fillRect(0, 0, 2, 256);
  sky = new THREE.CanvasTexture(sc); sky.colorSpace = THREE.SRGBColorSpace; scene.background = sky;
  scene.fog = new THREE.Fog(0xdcefff, 34, 80);
  camera = new THREE.PerspectiveCamera(50, 1280 / 720, 0.1, 300);
  const gm = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]); toonGrad = new THREE.DataTexture(gm, 3, 1, THREE.RGBAFormat); toonGrad.minFilter = toonGrad.magFilter = THREE.NearestFilter; toonGrad.needsUpdate = true;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb8a8d0, 1.9));
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.2); sun.position.set(-30, 50, 20); scene.add(sun);
  try { buildHeights(); buildTerrain(); buildProps(); buildObjects(); } catch (e) { console.error('3D build failed', e); R3.failed = true; glc.remove(); return false; }
  R3.ok = true; return true;
};
R3.show = function (on) { if (glc) glc.style.display = on ? 'block' : 'none'; };
R3.resize = function () { if (renderer) renderer.setPixelRatio(Math.min(2, BW.pixelK)); };
window.addEventListener('resize', () => R3.resize());

// ---------- 镜头 ----------
R3.camRight = function () { return { x: -Math.cos(cam.yaw), z: Math.sin(cam.yaw) }; };
R3.camFwd = function () { return { x: Math.sin(cam.yaw), z: Math.cos(cam.yaw) }; };
R3.rotate = function (dx, dy) { cam.yaw -= dx * 0.006; cam.pitch = Math.max(0.12, Math.min(1.2, cam.pitch + dy * 0.004)); };
R3.zoom = function (d) { cam.dist = Math.max(5, Math.min(16, cam.dist * (1 + d * 0.001))); };
function updateCam(p, dt) {
  const tx = p.x / U, tz = p.y / SQ / U, ty = standH(p.x, p.y) + p.h / U * 0.75;
  if (!cam.ready) { cam.tx = tx; cam.ty = ty; cam.tz = tz; cam.ready = true; }
  const k = Math.min(1, dt * 8); cam.tx += (tx - cam.tx) * k; cam.ty += (ty - cam.ty) * k; cam.tz += (tz - cam.tz) * k;
  const f = R3.camFwd(), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  // 镜头被山坡挡住就往前拉
  const ox = -f.x * cam.dist * cp, oz = -f.z * cam.dist * cp, oy = cam.dist * sp; let kk = 1;
  for (let i = 1; i <= 12; i++) { const k = i / 12, px = cam.tx + ox * k, pz = cam.tz + oz * k, py = cam.ty + oy * k; if (hAt(px * U, pz * SQ * U) + 0.45 > py) { kk = Math.max(0.22, k - 0.12); break; } }
  cam.k = cam.k == null ? kk : (kk < cam.k ? kk : cam.k + (kk - cam.k) * Math.min(1, dt * 2.5));
  let cx = cam.tx + ox * cam.k, cz = cam.tz + oz * cam.k, cy = cam.ty + oy * cam.k;
  const gh = hAt(cx * U, cz * SQ * U) + 0.6; if (cy < gh) cy = gh;
  camera.position.set(cx, cy, cz); camera.lookAt(cam.tx, cam.ty + 0.4, cam.tz);
  camera.updateMatrixWorld();
  // 挖洞的位置：布兜兜身体中间
  const pr = renderer.getPixelRatio(), mid = new THREE.Vector3(p.x / U, standH(p.x, p.y) + p.h / U * 0.5, p.y / SQ / U), toCam = camera.position.clone().sub(mid).normalize();
  const sc = mid.clone().project(camera), front = mid.clone().addScaledVector(toCam, 0.9).project(camera);
  holeU.uHole.value.set((sc.x + 1) * 640 * pr, (sc.y + 1) * 360 * pr, front.z * 0.5 + 0.5);
  holeU.uHoleR.value = Math.min(300, (p.h / U) * 500 / Math.max(2, camera.position.distanceTo(mid))) * pr;
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir); holeU.uNear.value = camera.position.clone().addScaledVector(dir, 2.4).project(camera).z * 0.5 + 0.5;
}
// 投影：像素坐标 (x, y, 离地高度像素) → 屏幕（1280×720）
const pv = new THREE.Vector3(), pvc = new THREE.Vector3();
R3.proj = function (x, y, hpx, abs) {
  pv.set(x / U, abs != null ? abs : standH(x, y) + (hpx || 0) / U, y / SQ / U);
  pvc.copy(pv).applyMatrix4(camera.matrixWorldInverse); if (pvc.z > -0.3) return null;
  pv.project(camera); const depth = -pvc.z, f = (720 / 2) / Math.tan(camera.fov * Math.PI / 360);
  return { x: (pv.x + 1) * 640, y: (1 - pv.y) * 360, s: f / depth / U, d: depth };
};
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
R3.pick = function (sx, sy) { if (!terrain) return null; ndc.set(sx / 640 - 1, 1 - sy / 360); ray.setFromCamera(ndc, camera); const hit = ray.intersectObject(terrain)[0]; if (!hit) return null; return { x: hit.point.x * U, y: hit.point.z * SQ * U }; };

// ---------- 每帧 ----------
let lastT = 0;
R3.frame = function (st) {
  const t = BW.time, dt = Math.min(0.05, t - lastT || 0.016); lastT = t;
  const p = st.me, C = st.C, S = st.S;
  updateCam(p, dt);
  const camR = R3.camRight(), bill = cam.yaw + Math.PI;
  // 布兜兜（自己 + 跟班 + 草莓）
  const live = {};
  const plushList = st.party.slice(); if (st.npc) plushList.push(st.npc);
  plushList.forEach(u => {
    let o = plushMeshes[u.uid]; if (!o) o = plushMeshes[u.uid] = makePlushMesh(u.id, u.h);
    live[u.uid] = 1; o.rotation.y = bill;
    animPlush(o, u, t, dt, camR);
    if (u !== p && u.kind === 'plush') { o.userData.inner.scale.multiplyScalar(0.82); o.userData.mat.uniforms.alpha.value = u.alive ? 0.95 : 0.4; }
  });
  Object.keys(plushMeshes).forEach(k => { if (!live[k]) { scene.remove(plushMeshes[k]); delete plushMeshes[k]; } });
  // 团子
  const lf = {};
  C.ents.forEach(u => { if (u.kind !== 'foe' || u.hidden) return; if (!u.alive && (u.deadT || 0) > 0.4) return; let o = foeMeshes[u.uid]; if (!o) o = foeMeshes[u.uid] = makeFoeMesh(u); lf[u.uid] = 1; animFoe(o, u, t, dt, cam.yaw); });
  Object.keys(foeMeshes).forEach(k => { if (!lf[k]) { scene.remove(foeMeshes[k]); delete foeMeshes[k]; } });
  // 物件状态
  objs.chests.forEach(o => { const c = o.userData.c, got = !!S.got[c.id], vis = !(c.hidden && !st.lanternsDone); o.visible = vis; const want = got ? -1.9 : 0; o.userData.hinge.rotation.x += (want - o.userData.hinge.rotation.x) * Math.min(1, dt * 6); o.userData.gl.visible = !got; o.userData.gl.material.opacity = 0.6 + 0.4 * Math.sin(t * 3); });
  objs.lanterns.forEach(o => { const lit = !!S.lit[o.userData.q.i]; o.userData.gl.visible = lit; o.userData.lamp.material.color.set(lit ? 0xffcf5a : 0xe8d8c0); o.userData.lamp.material.emissive = o.userData.lamp.material.emissive || new THREE.Color(); o.userData.lamp.material.emissive.set(lit ? 0x8a5a10 : 0); });
  objs.wps.forEach(o => { const on = o.userData.w.id === 'town' || !!(S.wps || {})[o.userData.w.id]; o.userData.gl.visible = on; o.userData.crys.material.color.set(on ? 0x8fe4ff : 0x9aa0b0); o.userData.crys.rotation.y = t * 2; o.userData.crys.position.y = 2.1 + Math.sin(t * 2) * 0.1; });
  const br = objs.bramble; if (S.burned) br.visible = false; else if (st.burnT) { br.userData.fire.visible = true; br.scale.y = Math.max(0.05, 1 - st.burnT / 1.3); br.userData.fire.children.forEach((f, i) => f.scale.setScalar(0.8 + 0.3 * Math.sin(t * 20 + i))); }
  objs.fruits.forEach(o => { o.visible = !S.got[o.userData.f.id]; o.userData.s.rotation.y = t * 2.5; o.userData.s.position.y = 0.9 + Math.sin(t * 3 + o.userData.f.x) * 0.15; });
  // 掉落的星星
  while (objs.drops.length < st.picks.length) objs.drops.push(starPick(0, 0));
  objs.drops.forEach((o, i) => { const k = st.picks[i]; o.visible = !!k; if (k) { o.position.copy(V(k.x, k.y, standH(k.x, k.y) + k.z / U)); o.userData.s.rotation.y = t * 4; } });
  const fl = objs.fire.userData.fl; fl.children.forEach((c, i) => { c.scale.set(1 + 0.1 * Math.sin(t * 13 + i), 1 + 0.2 * Math.sin(t * 9 + i * 2), 1); });
  objs.fountain.userData.jets.rotation.y = t * 0.6;
  // 冻住的水
  let n = 0; const m4 = new THREE.Matrix4();
  for (const key in st.frozen) { if (n >= 900) break; const left = st.frozen[key] - C.time; if (left <= 0) continue; const pr = key.split(','), x = +pr[0] * world.TS + 20, y = +pr[1] * world.TS + 20, s = Math.min(1, left / 1.2); m4.compose(new THREE.Vector3(x / U, -0.36, y / SQ / U), new THREE.Quaternion(), new THREE.Vector3(s * 1.05, 1, s * 1.2)); iceMesh.setMatrixAt(n++, m4); }
  iceMesh.count = n; iceMesh.instanceMatrix.needsUpdate = true;
  waterTex.offset.x = t * 0.01; waterTex.offset.y = t * 0.006;
  clouds.forEach(c => { c.position.x += c.userData.v * dt; if (c.position.x > world.MW / U + 30) c.position.x = -30; });
  // 雪原里天色偏冷一点
  const snowy = st.area === 'a_snow'; scene.fog.color.lerp(col(snowy ? '#e6f0ff' : '#dcefff'), Math.min(1, dt * 2));
  renderer.render(scene, camera);
};
BW.R3ready = true;
