// Streams the city in 128 m cells: houses on their real footprints, walls along the lanes,
// posts, palms, parked vehicles, plus the colliders for all of them.
import * as THREE from '../../vendor/three.module.js';
import M, { ground, density, shore, seaDist, edgeAt, nearRoad, roadClear, railDist } from './map.js';
import { staticMaterial, instDepth, U } from './materials.js';
import { buildProtos, PROTO, TYPES, PAINT } from './buildings.js';
import { buildFlora, KINDS, TREE_KEYS } from './flora.js';
import { PROPS } from './props.js';
import { lin } from './geo.js';
import { proj, inYard } from './corridor.js';
import { rng, h01, hash2, clamp, lerp, TAU, hyp, sat } from '../util.js';

const CS = 128, F = 12;
// One drawable: a geometry repeated many times from a flat instance buffer.
class Pool {
  constructor(scene, geo, mat, depth, { cast = false, receive = true, order = 0 } = {}) {
    this.src = geo; this.scene = scene; this.cap = 0; this.n = 0; this.mat = mat; this.opt = { cast, receive, order, depth }; this.arr = null; this.mesh = null;
  }
  reserve(c) {
    if (c <= this.cap) return; const cap = Math.max(32, Math.ceil(c * 1.4)), a = new Float32Array(cap * F); if (this.arr) a.set(this.arr.subarray(0, this.n * F)); this.arr = a; this.cap = cap;
    const g = new THREE.InstancedBufferGeometry(); g.index = this.src.index; for (const k in this.src.attributes) g.setAttribute(k, this.src.attributes[k]);
    const b = this.buf = new THREE.InstancedInterleavedBuffer(a, F); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iPos', new THREE.InterleavedBufferAttribute(b, 4, 0)); g.setAttribute('iScl', new THREE.InterleavedBufferAttribute(b, 4, 4)); g.setAttribute('iCol', new THREE.InterleavedBufferAttribute(b, 4, 8)); g.instanceCount = 0;
    if (this.mesh) { this.mesh.geometry.dispose(); this.mesh.geometry = g; } else { const m = this.mesh = new THREE.Mesh(g, this.mat); m.frustumCulled = false; m.castShadow = this.opt.cast; m.receiveShadow = this.opt.receive; m.renderOrder = this.opt.order; m.matrixAutoUpdate = false; if (this.opt.cast) m.customDepthMaterial = this.opt.depth; this.scene.add(m); }
  }
  add(src, i0, cnt) { const need = this.n + cnt; if (need > this.cap) this.reserve(need); this.arr.set(cnt * F === src.length && !i0 ? src : src.subarray(i0 * F, (i0 + cnt) * F), this.n * F); this.n = need; }
  end() { if (!this.mesh) return; this.mesh.visible = this.n > 0; this.mesh.geometry.instanceCount = this.n; if (this.n) { this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, this.n * F); this.buf.needsUpdate = true; } }
}

// Circles where nothing grows or gets built, looked up through a 32 m grid.
class Clear {
  constructor() { this.g = new Map(); }
  push(...l) { for (const c of l) { const R = c[2] + 6; for (let i = Math.floor((c[0] - R) / 32); i <= Math.floor((c[0] + R) / 32); i++) for (let j = Math.floor((c[1] - R) / 32); j <= Math.floor((c[1] + R) / 32); j++) { const k = i * 8192 + j; let a = this.g.get(k); if (!a) this.g.set(k, a = []); a.push(c); } } }
  hit(x, z, r) { const a = this.g.get(Math.floor(x / 32) * 8192 + Math.floor(z / 32)); if (a) for (const c of a) if ((c[0] - x) ** 2 + (c[1] - z) ** 2 < (c[2] + r) ** 2) return true; return false; }
}
const UNDER = new Set(['bush', 'hibi', 'grass', 'fern', 'shrub', 'vine', 'fallen']), WORSHIP = ['temple', 'mosque', 'church'], FINE = new Set(['rail', 'gate', 'gateB', 'picket', 'pot', 'stall', 'lampArm', 'bench', 'bin']), FLATP = new Set(['rail', 'picket', 'pot', 'lampArm']);
export class World {
  constructor(scene, renderer, q) {
    this.scene = scene; this.q = q; this.cells = new Map(); this.stat = staticMaterial(); this.depth = instDepth(); this.leafDepth = instDepth(true); this.pools = {}; this.last = { x: 1e9, z: 0, yaw: 9, p: 9 }; this.queue = []; this.clear = new Clear(); this.extra = []; this.fixed = new Map();
    const near = buildProtos(1), far = buildProtos(0); for (const k in PROTO) { this.pools[k] = [new Pool(scene, near[k], this.stat, this.depth, { cast: true }), new Pool(scene, far[k], this.stat, this.depth, { cast: false })]; }
    const fl = this.flora = buildFlora(renderer); for (const k in KINDS) { const f = fl[k]; this.pools[k] = TREE_KEYS.includes(k) ? [new Pool(scene, f.near, fl.leafMat, this.leafDepth, { cast: true }), new Pool(scene, f.mid, fl.leafMat, this.leafDepth, { cast: false }), new Pool(scene, f.far, fl.farMat, null, {})] : [new Pool(scene, f.near, fl.leafMat, this.leafDepth, { cast: k !== 'grass' && k !== 'fern' && k !== 'fallen' })]; }
    for (const k in PROPS) this.pools[k] = [new Pool(scene, PROPS[k]().build(), this.stat, this.depth, { cast: !FLATP.has(k) })];
    // glow pools under lamps at night
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,214,150,1)'); gr.addColorStop(.35, 'rgba(255,190,110,.45)'); gr.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); this.glowTex = new THREE.CanvasTexture(c);
    this.glowMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: this.glowTex }, uNight: U.uNight }, vertexShader: 'attribute vec4 iPos,iScl; varying vec2 v; void main(){ v=uv; vec3 p=position*iScl.xyz+iPos.xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: 'uniform sampler2D t; uniform float uNight; varying vec2 v; void main(){ gl_FragColor=vec4(texture2D(t,v).rgb*texture2D(t,v).a*uNight*.62,1.); }' });
    const pg = new THREE.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2); this.pools.glow = [new Pool(scene, pg, this.glowMat, null, { order: -12, receive: false })];
    this.wireMat = new THREE.LineBasicMaterial({ color: 0x1c1d1f, transparent: true, opacity: .8 });
    this.sites();
  }
  // Temples, mosques and churches stand where the map marks them.
  sites() {
    const B = M.B; this.worship = [];
    for (const [k, px, pz] of M.pois) {
      if (!WORSHIP.includes(k)) continue; let x = px, z = pz; const R = k === 'church' ? 13.5 : 13;
      for (let i = 0; i < 14; i++) { const n = nearRoad(x, z, 40, 3, {}); if (!n || n.dist - n.e.hw >= R - 2) break; const l = Math.max(n.dist, .01), p = (R - 2 - (n.dist - n.e.hw)) * .6 + .2; x += (x - n.px) / l * p; z += (z - n.pz) / l * p; }
      if (roadClear(x, z, 30) < 7 || railDist(x, z) < 16) continue; const n = nearRoad(x, z, 80, 3, {}), h = n ? Math.atan2(n.px - x, n.pz - z) : 0; const s = clamp(roadClear(x, z, 30) / (R - 2), .62, 1); this.worship.push({ k, x, z, h, s }); this.clear.push([x, z, R * s]);
      M.bg.near(x, z, 30, i => { if (hyp(B.x[i] - x, B.z[i] - z) < R * s + Math.max(B.w[i], B.d[i]) * .5 - 1) B.t[i] = 99; });
    }
  }
  // hand-placed things: instances, colliders and parking spots that belong to a cell
  at(x, z) { const k = Math.floor((z - M.Z0) / CS) * 4096 + Math.floor((x - M.X0) / CS); let f = this.fixed.get(k); if (!f) this.fixed.set(k, f = { inst: [], park: [], col: [] }); return f; }
  put(k, x, z, h = 0, { y = null, s = 1, sx = s, sy = s, sz = s, seed = .5, c = [1, 1, 1], idx = 0, dy = 0 } = {}) { this.at(x, z).inst.push([k, x, (y ?? ground(x, z)) + dy, z, h, sx, sy, sz, seed, c[0], c[1], c[2], idx]); }
  solid(x, z, hw, hd, h, top = 99, y = 0) { this.at(x, z).col.push({ x, z, hw, hd, c: Math.cos(h), s: Math.sin(h), top, r: hyp(hw, hd), kind: 'b', y }); }
  post(x, z, r, top = 8) { this.at(x, z).col.push({ x, z, r, kind: 'p', cyl: 1, top }); }
  blocked(x, z, r) { return this.clear.hit(x, z, r) || inYard(x, z, r); }
  gen(ci, cj) {
    if (this.route) this.route.run(cj * 4096 + ci);
    const x0 = M.X0 + ci * CS, z0 = M.Z0 + cj * CS, L = {}, col = [], park = [], r = rng(hash2(ci, cj, 17)), B = M.B, self = this; let wires = [];
    const put = (k, x, y, z, h, sx = 1, sy = 1, sz = 1, seed = r(), c = null, idx = 0) => { (L[k] || (L[k] = [])).push(x, y, z, h, sx, sy, sz, seed, c ? c[0] : 1, c ? c[1] : 1, c ? c[2] : 1, idx); };
    const box = (x, z, hw, hd, h, top, kind) => col.push({ x, z, hw, hd, c: Math.cos(h), s: Math.sin(h), top, r: hyp(hw, hd), kind });
    const inside = (x, z) => x >= x0 && x < x0 + CS && z >= z0 && z < z0 + CS;
    // --- buildings
    const own = M.bg.cells[cj * M.bg.nx + ci] || [], mine = [];
    for (const i of own) {
      const t = B.t[i]; if (t === 99 || self.blocked(B.x[i], B.z[i], 2)) continue; const cand = TYPES[t] || TYPES[1], w = B.w[i], d = B.d[i]; let best = cand[0], bs = 1e9; const j = r();
      cand.forEach((k, q) => { const [a, b] = PROTO[k], s = Math.abs(Math.log(w / a)) + Math.abs(Math.log(d / b)) + ((j * cand.length + q) % cand.length) * .22; if (s < bs) { bs = s; best = k; } });
      const [a, b] = PROTO[best], sx = clamp(w / a, .55, 1.9), sz = clamp(d / b, .55, 1.9), sy = clamp(Math.sqrt((sx + sz) / 2), .84, 1.12) * (.96 + r() * .1), x = B.x[i], z = B.z[i], c = lin(r.pick(PAINT)), y = ground(x, z);
      put(best, x, y, z, B.a[i], sx, sy, sz, r(), c, r.int(64) / 255); box(x, z, a * sx / 2, b * sz / 2, B.a[i], 99, 'b'); mine.push(i);
      if (t < 6 && r() < .17) put('well', x + Math.cos(B.a[i]) * (a * sx / 2 + 3), y, z - Math.sin(B.a[i]) * (a * sx / 2 + 3), 0);
      if (t < 6 && w > 9 && r() < .22) { const f = b * sz / 2 + 3, X = x + Math.sin(B.a[i]) * f, Z = z + Math.cos(B.a[i]) * f; if (roadClear(X, Z, 12) > 2.4) park.push({ x: X, z: Z, h: B.a[i] + (r() < .5 ? 0 : Math.PI), home: 1 }); }
    }
    for (const w of this.worship) if (inside(w.x, w.z)) { put(w.k, w.x, ground(w.x, w.z), w.z, w.h, w.s, w.s, w.s, .5, null, 0); const [a, b] = PROTO[w.k]; box(w.x, w.z, a * w.s / 2, b * w.s / 2, w.h, 99, 'b'); }
    // --- everything that follows the roads
    const segs = new Map(); M.rg.near(x0 + 64, z0 + 64, 66, v => { const id = (v / 4096) | 0, k = v & 4095, e = M.edges[id], q = segs.get(id) || [1e9, -1]; q[0] = Math.min(q[0], e.s[k]); q[1] = Math.max(q[1], e.s[k + 1]); segs.set(id, q); });
    const p = {}, p2 = {};
    for (const [id, [sa, sb]] of segs) {
      const e = M.edges[id]; if (e.rt) continue; const each = (step, off, fn) => { for (let k = Math.max(0, Math.ceil((sa - off) / step)); k * step + off <= sb; k++) { const s = k * step + off; if (s < e.ra + .8 || s > e.L - e.rb - .8) continue; edgeAt(e, s, p); if (inside(p.x, p.z)) fn(k, s, h01(id, k, 3), h01(id, k, 4)); } };
      const onBridge = s => e.br && e.br.some(b => s > b.a - b.ra - 3 && s < b.b + b.rb + 3);
      const side = (u, s = 0) => [p.x + p.tz * u, p.z - p.tx * u], along = Math.atan2(p.tx, p.tz);
      // walls and gates
      if (e.c > 0) for (const sd of [1, -1]) each(4, 2, (k, s, a) => {
        const blk = Math.floor(k / 6), ty = h01(id * 2 + (sd > 0), blk, 5), off = e.hw + [0, 3.1, 2, .62][e.c]; let [x, z] = side(sd * off); const dn = density(x, z); if (dn > .5 || dn < .015 || onBridge(s) || ty > .86) return; const sh = shore(x, z); if (sh < 14 || (sh < 95 && seaDist(x, z) < 260)) return;
        if (roadClear(x, z, 9, id) < 1.1 || railDist(x, z) < 6 || self.blocked(x, z, 0)) return; const wx = p.tx * 2, wz = p.tz * 2, need = e.c === 3 ? .34 : .9; if (roadClear(x, z, 9) < need || roadClear(x + wx, z + wz, 9) < need || roadClear(x - wx, z - wz, 9) < need) return; for (const c of col) if (c.kind === 'b' && inBox(c, x, z, .35)) return; let hit = false; M.bg.near(x, z, 24, i => { if (B.t[i] !== 99 && Math.abs(B.x[i] - x) < 24 && Math.abs(B.z[i] - z) < 24) { const cc = Math.cos(B.a[i]), ss = Math.sin(B.a[i]), dx = x - B.x[i], dz = z - B.z[i]; if (Math.abs(cc * dx - ss * dz) < B.w[i] / 2 + .3 && Math.abs(ss * dx + cc * dz) < B.d[i] / 2 + .3) { hit = true; return true; } } }); if (hit) return;
        const h = Math.atan2(-p.tz, p.tx), y = ground(x, z), gate = k % 6 === ((ty * 60) | 0) % 6, tint = lin(PAINT[(ty * 997 | 0) % PAINT.length]);
        if (gate) { put('gate', x, y, z, h, 1, 1, 1, a, lin(['#2f5f8f', '#7a2f28', '#3d6b45', '#3a3d40', '#b07a2c'][(ty * 371 | 0) % 5])); box(x - Math.cos(h) * 1.95, z + Math.sin(h) * 1.95, .24, .24, h, 2.2, 'w'); box(x + Math.cos(h) * 1.95, z - Math.sin(h) * 1.95, .24, .24, h, 2.2, 'w'); return; }
        if (ty > .78) { put('hibi', x, y - .1, z, a * 6, 1.25, .95, 1.25, a, [.8, .95, .8]); put('bush', x + p.tx * 2, y - .1, z + p.tz * 2, a * 9, 1.1, .85, 1.1, a, [.8, .95, .75]); return; }
        const kind = ty < .5 ? (ty < .12 ? 'wallH' : 'wallL') : 'wallP'; put(kind, x, y, z, h, 1, .84 + h01(id, blk, 8) * .3, 1, a, tint); box(x, z, 2.02, .16, h, 1.5, 'w');
      });
      // electric posts with wires
      const town = density((e.x[0] + e.x[e.n - 1]) / 2, (e.z[0] + e.z[e.n - 1]) / 2), has = e.c < 3 || h01(id, 1, 9) < .72, ps = h01(id, 2, 9) < .5 ? 1 : -1, pu = ps * (e.hw + (e.c === 0 ? 2.3 : e.c === 1 ? 2.2 : e.c === 2 ? 1.2 : .34)), stp = e.c < 3 ? 34 : 38;
      if (has) each(stp, 9, (k, s, a, b) => {
        if (onBridge(s)) return; const [x, z] = side(pu); if (roadClear(x, z, 6, id) < .4 || roadClear(x, z, 6) < .2 || shore(x, z) < 8 || self.blocked(x, z, 0)) return; const y = ground(x, z), h = Math.atan2(p.tx, p.tz), lamp = e.c < 3 ? true : b < .4, face = h - ps * Math.PI / 2;
        if (e.c < 2 && a < .06) { put('xfmr', x, y, z, h); } else put(lamp ? 'poleL' : 'pole', x, y, z, face); col.push({ x, z, r: .2, kind: 'p', cyl: 1, top: 8 }); if (lamp) put('glow', x + Math.sin(face) * 1.6, y + .12, z + Math.cos(face) * 1.6, 0, 15, 1, 15);
        const s2 = s + stp; if (s2 < e.L - e.rb - .8 && !onBridge(s2)) { edgeAt(e, s2, p2); const X = p2.x + p2.tz * pu, Z = p2.z - p2.tx * pu; if (roadClear(X, Z, 6, id) >= .4) { const Y = ground(X, Z); for (const q of [-.78, 0, .78]) { const ax = x + p.tz * q, az = z - p.tx * q, bx = X + p2.tz * q, bz = Z - p2.tx * q; for (let j = 0; j < 5; j++) { const t = j / 5, u = (j + 1) / 5, sg = v => -.55 * 4 * v * (1 - v); wires.push(lerp(ax, bx, t), lerp(y, Y, t) + 7.95 + sg(t), lerp(az, bz, t), lerp(ax, bx, u), lerp(y, Y, u) + 7.95 + sg(u), lerp(az, bz, u)); } } } }
      });
      if (e.c === 0) each(32, 16, (k, s) => { if (s < e.ra + 9 || s > e.L - e.rb - 9 || onBridge(s)) return; const y = ground(p.x, p.z); put('lamp2', p.x, y + .2, p.z, Math.atan2(p.tx, p.tz)); col.push({ x: p.x, z: p.z, r: .16, kind: 'p', cyl: 1, top: 9 }); for (const u of [-3, 3]) { const [x, z] = side(u); put('glow', x, y + .13, z, 0, 21, 1, 21); } });
      if (e.c === 0) each(5, 2.5, (k, s, a) => { if (s < e.ra + 9 || s > e.L - e.rb - 9 || onBridge(s) || a < .3) return; put('fern', p.x, ground(p.x, p.z) + .3, p.z, a * 6, .4, .55, .4, a, [.9, 1, .8]); });
      // town: railings, parking, shelters, stalls, hoardings, bins
      if (e.c < 2) {
        const strict = /Fort Road|Station Road|Collectorate|Talap|NH 66/.test(e.name);
        if (strict) for (const sd of [1, -1]) each(2, 1, (k, s, a) => { const [x, z] = side(sd * (e.hw + .42)); if (density(x, z) < .3 || onBridge(s) || (k % 14) < 3 || self.blocked(x, z, 0)) return; put('rail', x, ground(x, z) + .19, z, Math.atan2(-p.tz, p.tx)); });
        for (const sd of [1, -1]) each(9, 4 + sd, (k, s, a, b) => { const [x, z] = side(sd * (e.hw + (density(p.x, p.z) > .2 ? .3 : 1.1))), dn = density(x, z); if (strict || onBridge(s) || s < e.ra + 9 || s > e.L - e.rb - 9 || (e.c === 0 && dn < .3)) return; if (h01(id * 2 + sd, k, 6) < .10 + dn * .32) park.push({ x, z, h: Math.atan2(p.tx, p.tz) + (sd > 0 ? 0 : Math.PI), r: b }); });
        each(260, 90 + (id % 5) * 9, (k, s) => { const sd = k % 2 ? 1 : -1, [x, z] = side(sd * (e.hw + 3.4)); if (onBridge(s) || roadClear(x, z, 9, id) < 3 || col.some(c => c.kind === 'b' && inBox(c, x, z, 3.2))) return; const h = Math.atan2(-p.tz * -sd, p.tx * -sd) + Math.PI; const f = Math.atan2(p.x - x, p.z - z); put('shelter', x, ground(x, z), z, f, 1, 1, 1, .4, null, (id * 7 % 64) / 255); box(x, z, 3, 1.3, f, 2.6, 'b'); });
        each(170, 60 + (id % 7) * 11, (k, s, a) => { const sd = a < .5 ? 1 : -1, [x, z] = side(sd * (e.hw + 5.2)); if (onBridge(s) || roadClear(x, z, 9, id) < 3 || shore(x, z) < 20 || col.some(c => c.kind === 'b' && inBox(c, x, z, 4))) return; put('hoard', x, ground(x, z), z, Math.atan2(p.tx, p.tz) + (sd > 0 ? Math.PI : 0) - sd * .35, 1, 1, 1, a, null, ((id * 3 + k) % 8) / 255); col.push({ x, z, r: .5, kind: 'p', cyl: 1, top: 7 }); });
        each(58, 21, (k, s, a, b) => { const sd = b < .5 ? 1 : -1, [x, z] = side(sd * (e.hw + 2.6)); if (onBridge(s) || a > .42 || roadClear(x, z, 7, id) < 1.5 || col.some(c => c.kind === 'b' && inBox(c, x, z, 1))) return; const f = Math.atan2(p.x - x, p.z - z); put('stall', x, ground(x, z) + .02, z, f, 1, 1, 1, a, lin(['#2f7fc4', '#d9772b', '#3f9a5a', '#c0392b', '#e8c13a'][(b * 91 | 0) % 5])); box(x, z, 1.3, .6, f, 2.3, 'w'); });
        each(1000, 14, (k, s) => { const [x, z] = side(e.hw + .9); put('stone', x, ground(x, z), z, Math.atan2(-p.tx, -p.tz)); });
        // avenue trees
        if (e.c === 1 || town < .3) for (const sd of [1, -1]) each(27, 13 + sd * 5, (k, s, a, b) => { const [x, z] = side(sd * (e.hw + 3.2 + b * 2)); if (a > .34 || onBridge(s) || density(x, z) > .42 || shore(x, z) < 30 || roadClear(x, z, 9, id) < 2 || col.some(c => c.kind === 'b' && inBox(c, x, z, 1.4))) return; const kk = a < .1 ? 'rain' : a < .22 ? 'mango' : 'teak', q = .8 + b * .35; put(kk, x, ground(x, z), z, b * 6.3, q, q, q, a, [1, 1, 1]); col.push({ x, z, r: KINDS[kk][1] * q, kind: 't', cyl: 1, top: 9 }); });
      } else each(11, 5, (k, s, a, b) => { if (a < .035 && !onBridge(s)) { const [x, z] = side(e.hw - .75); park.push({ x, z, h: Math.atan2(p.tx, p.tz), r: b, small: 1 }); } });
    }
    // --- plants in the plots between
    const FX = this.fixed.get(cj * 4096 + ci); if (FX) for (const c of FX.col) col.push(c); const place = (n, pick, clr, minShore) => { for (let i = 0; i < n; i++) { const x = x0 + r() * CS, z = z0 + r() * CS, s = shore(x, z); if (s < minShore) continue; const k = pick(x, z, s); if (!k) continue; const rad = KINDS[k][1]; if (roadClear(x, z, 7) < clr + rad || railDist(x, z) < 5.5 || self.blocked(x, z, 1) || (self.route && proj(x, z, 17))) continue; let bad = false; for (const c of col) if (c.kind === 'b' ? inBox(c, x, z, rad ? 1.1 : .5) : rad && c.kind === 't' && (c.x - x) ** 2 + (c.z - z) ** 2 < 6) { bad = true; break; } if (bad) continue; const q = .82 + r() * .4, v = .84 + r() * .3; put(k, x, ground(x, z), z, r() * TAU, q, q * (.92 + r() * .16), q, r(), [v * (.95 + r() * .12), v, v * (.86 + r() * .14)]); if (rad) col.push({ x, z, r: rad * q, kind: 't', cyl: 1, top: 9 }); } };
    const cx = x0 + 64, cz = z0 + 64, dn = density(cx, cz), sh = shore(cx, cz), sea = seaDist(cx, cz); if (sh > -80 && cx < M.X1 + 1200) {
      const k = this.q.trees, g = sat(1 - dn * 1.35); place(Math.round((12 + 66 * g) * k), (x, z, s) => { const u = r(); if (seaDist(x, z) < 190 && s < 140) return u < .62 ? 'palmA' : u < .9 ? 'casu' : 'palmB'; return u < .30 ? 'palmA' : u < .58 ? 'palmB' : u < .68 ? 'areca' : u < .77 ? 'banana' : u < .92 ? 'mango' : u < .96 ? 'teak' : 'rain'; }, .5, sea < 260 ? 62 : 7);
      place(Math.round((18 + 150 * g) * k), () => { const u = r(); return u < .34 ? 'bush' : u < .44 ? 'hibi' : u < .74 ? 'fern' : 'grass'; }, .35, sea < 260 ? 66 : 5);
    }
    const fx = this.fixed.get(cj * 4096 + ci); if (fx) { for (const [k, ...a] of fx.inst) (L[k] || (L[k] = [])).push(...a); for (const q of fx.park) park.push(q); if (fx.wires) for (const v of fx.wires) wires.push(v); }
    for (const k in L) L[k] = new Float32Array(L[k]);
    let wl = null; if (wires.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); g.computeBoundingSphere(); wl = new THREE.LineSegments(g, this.wireMat); wl.matrixAutoUpdate = false; wl.visible = false; this.scene.add(wl); }
    return { ci, cj, cx, cz, y: ground(cx, cz), L, col, park, wl, seen: 0 };
  }
  // nearest collider scan around a point
  near(x, z, r, fn) { const a = Math.floor((x - r - M.X0) / CS), b = Math.floor((x + r - M.X0) / CS), c = Math.floor((z - r - M.Z0) / CS), d = Math.floor((z + r - M.Z0) / CS); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const k = this.cells.get(j * 4096 + i); if (k) for (const o of k.col) if ((o.x - x) ** 2 + (o.z - z) ** 2 < (o.r + r) ** 2) fn(o); } for (const o of this.extra) if ((o.x - x) ** 2 + (o.z - z) ** 2 < (o.r + r) ** 2) fn(o); }
  load(x, z, R, budget) {
    const ci = Math.floor((x - M.X0) / CS), cj = Math.floor((z - M.Z0) / CS), n = Math.ceil(R / CS); let made = 0;
    if (this.ring !== n) { this.ring = n; this.off = []; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const d = Math.hypot(i, j); if (d <= n + .5) this.off.push([d, i, j]); } this.off.sort((a, b) => a[0] - b[0]); }
    const t0 = performance.now(); for (const [, i, j] of this.off) { const a = ci + i, b = cj + j; if (a < 0 || b < 0 || a > 100 || b > 100) continue; const k = b * 4096 + a; if (this.cells.has(k)) continue; if (made >= 1 && performance.now() - t0 > budget) return false; this.cells.set(k, this.gen(a, b)); made++; this.dirty = true; }
    if (this.cells.size > this.off.length * 1.5) for (const [k, c] of this.cells) if (Math.hypot(c.cx - x, c.cz - z) > R + 420) { if (c.wl) { this.scene.remove(c.wl); c.wl.geometry.dispose(); } this.cells.delete(k); this.dirty = true; }
    return true;
  }
  update(cam, focus, budget = 5) {
    const q = this.q; this.load(focus.x, focus.z, q.view, budget); const L = this.last, e = cam.matrixWorld.elements, fx = -e[8], fz = -e[10], fy = -e[9];
    const mv = hyp(cam.position.x - L.x, cam.position.z - L.z), rot = Math.abs(fx - L.fx) + Math.abs(fz - L.fz) + Math.abs(fy - L.fy); if (!this.dirty && mv < 5 && rot < .09) return; this.dirty = false; L.x = cam.position.x; L.z = cam.position.z; L.fx = fx; L.fz = fz; L.fy = fy;
    _m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _f.setFromProjectionMatrix(_m); for (const k in this.pools) for (const p of this.pools[k]) p.n = 0;
    const X = cam.position.x, Z = cam.position.z, half = CS * .74;
    for (const c of this.cells.values()) {
      const d = hyp(c.cx - X, c.cz - Z), dn = Math.max(0, d - half); if (dn > q.view) { if (c.wl) c.wl.visible = false; continue; } _s.center.set(c.cx, c.y + 7, c.cz); _s.radius = 108; const vis = _f.intersectsSphere(_s); if (!vis && dn > q.shadowKeep) { if (c.wl) c.wl.visible = false; continue; } if (c.wl) c.wl.visible = vis && dn < 260;
      for (const k in c.L) {
        const a = c.L[k], n = a.length / F, P = this.pools[k];
        if (P.length === 3) { if (dn > q.mid + CS) P[2].add(a, 0, n); else for (let i = 0; i < n; i++) { const o = i * F, t = hyp(a[o] - X, a[o + 2] - Z); P[t < q.near ? 0 : t < q.mid ? 1 : 2].add(a, i, 1); } }
        else if (P.length === 2) { if (dn > q.lod) P[1].add(a, 0, n); else if (d + half < q.lod) P[0].add(a, 0, n); else for (let i = 0; i < n; i++) { const o = i * F; P[hyp(a[o] - X, a[o + 2] - Z) < q.lod ? 0 : 1].add(a, i, 1); } }
        else { const lim = UNDER.has(k) ? q.under : k === 'glow' ? (U.uNight.value > .02 ? q.view : -1) : FINE.has(k) ? q.props * .6 : q.props; if (dn > lim) continue; if (UNDER.has(k)) { for (let i = 0; i < n; i++) { const o = i * F; if (hyp(a[o] - X, a[o + 2] - Z) < lim) P[0].add(a, i, 1); } } else P[0].add(a, 0, n); }
      }
    }
    for (const k in this.pools) for (const p of this.pools[k]) p.end();
  }
}
const _m = new THREE.Matrix4(), _f = new THREE.Frustum(), _s = new THREE.Sphere();
// is a point inside an oriented box (grown by g)?
export function inBox(c, x, z, g = 0) { const dx = x - c.x, dz = z - c.z; return Math.abs(c.c * dx - c.s * dz) < c.hw + g && Math.abs(c.s * dx + c.c * dz) < c.hd + g; }
