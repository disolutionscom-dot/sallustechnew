// A tiny modelling kit: every building, vehicle and prop is assembled from these shapes.
import * as THREE from '../../vendor/three.module.js';
import { L } from './textures.js';
import { TAU } from '../util.js';

const C = new THREE.Color();
const cache = {};
export const lin = h => cache[h] || (cache[h] = (C.set(h), [C.r, C.g, C.b]));
// metres covered by one texture repeat, per layer
const SZ = { [L.FLAT]: [2, 2], [L.PLASTER]: [3.4, 3.4], [L.TILE]: [1.88, 1.6], [L.LATERITE]: [1.52, 1.2], [L.CONCRETE]: [3.2, 3.2], [L.SHEET]: [1.07, 2.1], [L.PAVER]: [2.4, 2.4], [L.WOOD]: [1.2, 2], [L.CURTAIN]: [4.8, 4.8], [L.WALL]: [3, 1], [L.JALI]: [1, 1], [L.MOSS]: [4, 1], [L.PLANK]: [1.6, 2.4], [L.ZIG]: [2, 2], [L.TARP]: [3, 3], [L.PANEL]: [2.1, 1], [L.SCALLOP]: [1.25, 1], [L.CLAD]: [2.2, 2.2], [L.TILES]: [3, 3], [L.GRAVEL]: [1.8, 1.8], [L.THATCH]: [1.6, 1.6], [L.BRICK]: [1.7, 1.7] };
const FIT = new Set([L.SHUTTER, L.WIN, L.WINM, L.DOOR, L.SHOP, L.BUNK, L.SIGN, L.BOARD]), TALL = new Set([L.WALL, L.MOSS, L.PANEL, L.SCALLOP]);

export class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.m = []; this.h = []; this.gy = null; this.hasH = false; this.M = new THREE.Matrix4(); this.st = []; this.col = [1, 1, 1]; this.lay = 0; this.tint = 0; this.em = 0; this.rnd = 0; this.v = new THREE.Vector3(); this.q = new THREE.Vector3(); this.k = 1; }
  // --- state
  // height above the ground of whatever is being modelled, for the contact shading of one-off meshes (0 = unknown, else 100 + metres)
  floorAt(y) { this.gy = y; if (y !== null) this.hasH = true; return this; }
  color(h) { this.col = typeof h === 'string' ? lin(h) : h; return this; }
  mat(layer, color = '#ffffff', tint = 0, em = 0, rnd = 0) { this.lay = layer; this.color(color); this.tint = tint; this.em = em; this.rnd = rnd; return this; }
  raw(a, b, c, d, color) { this.lay = a; this.tint = b; this.em = c; this.rnd = d; if (color) this.color(color); return this; }
  push() { this.st.push(this.M.clone()); return this; }
  pop() { this.M.copy(this.st.pop()); return this; }
  move(x, y, z) { this.M.multiply(T1.makeTranslation(x, y, z)); return this; }
  ry(a) { this.M.multiply(T1.makeRotationY(a)); return this; }
  rx(a) { this.M.multiply(T1.makeRotationX(a)); return this; }
  rz(a) { this.M.multiply(T1.makeRotationZ(a)); return this; }
  scale(x, y, z) { this.M.multiply(T1.makeScale(x, y ?? x, z ?? x)); return this; }
  // --- primitives
  vert(x, y, z, nx, ny, nz, u, v, k = 1) {
    const e = this.M.elements, a = e[0] * x + e[4] * y + e[8] * z + e[12], b = e[1] * x + e[5] * y + e[9] * z + e[13], c = e[2] * x + e[6] * y + e[10] * z + e[14];
    this.p.push(a, b, c); this.h.push(this.gy === null ? 0 : 100 + b - this.gy); this.q.set(nx, ny, nz).transformDirection(this.M); this.n.push(this.q.x, this.q.y, this.q.z); this.u.push(u, v); this.c.push(this.col[0] * k, this.col[1] * k, this.col[2] * k); this.m.push(this.lay, this.tint, this.em, this.rnd);
  }
  // quad a(bottom-left) b(bottom-right) c(top-right) d(top-left), counter-clockwise from outside
  quad(a, b, c, d, uv, ka = 1, kb = ka) {
    let ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; let l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) { ux = c[0] - b[0]; uy = c[1] - b[1]; uz = c[2] - b[2]; nx = uy * vz - uz * vy; ny = uz * vx - ux * vz; nz = ux * vy - uy * vx; l = Math.hypot(nx, ny, nz) || 1; }
    nx /= l; ny /= l; nz /= l;
    if (!uv) { if (FIT.has(this.lay)) uv = [0, 0, 1, 0, 1, 1, 0, 1]; else { const s = SZ[this.lay] || [1, 1], W = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / s[0], H = TALL.has(this.lay) ? 1 : Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / s[1]; uv = [0, 0, W, 0, W, H, 0, H]; } }
    this.vert(a[0], a[1], a[2], nx, ny, nz, uv[0], uv[1], ka); this.vert(b[0], b[1], b[2], nx, ny, nz, uv[2], uv[3], ka); this.vert(c[0], c[1], c[2], nx, ny, nz, uv[4], uv[5], kb);
    this.vert(a[0], a[1], a[2], nx, ny, nz, uv[0], uv[1], ka); this.vert(c[0], c[1], c[2], nx, ny, nz, uv[4], uv[5], kb); this.vert(d[0], d[1], d[2], nx, ny, nz, uv[6], uv[7], kb); return this;
  }
  tri(a, b, c, uv) { this.quad(a, b, c, c, uv || [0, 0, 1, 0, .5, 1, .5, 1]); this.p.length -= 9; this.n.length -= 9; this.u.length -= 6; this.c.length -= 9; this.m.length -= 12; this.h.length -= 3; return this; }
  // axis box from centre-bottom. f: which faces to skip, e.g. 'yY' ; low/high shade for wall gradients
  box(x, y, z, w, h, d, skip = '', lo = 1, hi = 1) {
    const a = x - w / 2, b = x + w / 2, e = y, f = y + h, g = z - d / 2, i = z + d / 2;
    if (!skip.includes('Z')) this.quad([a, e, i], [b, e, i], [b, f, i], [a, f, i], null, lo, hi);
    if (!skip.includes('z')) this.quad([b, e, g], [a, e, g], [a, f, g], [b, f, g], null, lo, hi);
    if (!skip.includes('X')) this.quad([b, e, i], [b, e, g], [b, f, g], [b, f, i], null, lo, hi);
    if (!skip.includes('x')) this.quad([a, e, g], [a, e, i], [a, f, i], [a, f, g], null, lo, hi);
    if (!skip.includes('Y')) this.quad([a, f, i], [b, f, i], [b, f, g], [a, f, g], null, hi, hi);
    if (!skip.includes('y')) this.quad([a, e, g], [b, e, g], [b, e, i], [a, e, i], null, lo * .7, lo * .7);
    return this;
  }
  cyl(x, y, z, r0, r1, h, s = 8, cap = true, uvs = 1) {
    for (let i = 0; i < s; i++) {
      const a = i / s * TAU, b = (i + 1) / s * TAU, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), sl = (r0 - r1) / h, l = Math.hypot(1, sl), u0 = i / s * uvs, u1 = (i + 1) / s * uvs;
      const V = (c, q, r, yy, u, v) => this.vert(x + c * r, yy, z + q * r, c / l, sl / l, q / l, u, v);
      V(cb, sb, r0, y, u1, 0); V(ca, sa, r0, y, u0, 0); V(ca, sa, r1, y + h, u0, 1); V(cb, sb, r0, y, u1, 0); V(ca, sa, r1, y + h, u0, 1); V(cb, sb, r1, y + h, u1, 1);
      if (cap && r1 > .001) { this.vert(x, y + h, z, 0, 1, 0, .5, .5); this.vert(x + cb * r1, y + h, z + sb * r1, 0, 1, 0, 1, 1); this.vert(x + ca * r1, y + h, z + sa * r1, 0, 1, 0, 0, 1); }
      if (cap === 2 && r0 > .001) { this.vert(x, y, z, 0, -1, 0, .5, .5); this.vert(x + ca * r0, y, z + sa * r0, 0, -1, 0, 0, 1); this.vert(x + cb * r0, y, z + sb * r0, 0, -1, 0, 1, 1); }
    } return this;
  }
  // tube through a list of points
  tube(pts, r, s = 6, r1 = r) {
    const n = pts.length, P = pts.map(p => new THREE.Vector3(...p)), up = new THREE.Vector3(0, 1, 0), rings = [];
    for (let i = 0; i < n; i++) {
      const t = P[Math.min(n - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize(), a = Math.abs(t.y) > .95 ? new THREE.Vector3(1, 0, 0) : up, u = new THREE.Vector3().crossVectors(a, t).normalize(), v = new THREE.Vector3().crossVectors(t, u), R = r + (r1 - r) * i / (n - 1);
      rings.push(Array.from({ length: s }, (_, k) => { const q = k / s * TAU, d = u.clone().multiplyScalar(Math.cos(q)).addScaledVector(v, Math.sin(q)); return [P[i].x + d.x * R, P[i].y + d.y * R, P[i].z + d.z * R, d.x, d.y, d.z]; }));
    }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < s; k++) { const a = rings[i][k], b = rings[i][(k + 1) % s], c = rings[i + 1][(k + 1) % s], d = rings[i + 1][k]; for (const q of [a, b, c, a, c, d]) this.vert(...q, 0, 0); }
    return this;
  }
  // surface of revolution about y; prof = [[r,y],...]
  lathe(prof, s = 12, x = 0, y = 0, z = 0) {
    for (let j = 0; j < prof.length - 1; j++) {
      const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], dy = y1 - y0, dr = r1 - r0, l = Math.hypot(dy, dr) || 1, nr = dy / l, ny = -dr / l;
      for (let i = 0; i < s; i++) { const a = i / s * TAU, b = (i + 1) / s * TAU, V = (q, r, yy, u, v) => this.vert(x + Math.cos(q) * r, y + yy, z + Math.sin(q) * r, Math.cos(q) * nr, ny, Math.sin(q) * nr, u, v); V(b, r0, y0, 1, 0); V(a, r0, y0, 0, 0); V(a, r1, y1, 0, 1); V(b, r0, y0, 1, 0); V(a, r1, y1, 0, 1); V(b, r1, y1, 1, 1); }
    } return this;
  }
  sphere(x, y, z, r, s = 10, t = 7, sy = 1) { const p = []; for (let i = 0; i <= t; i++) { const a = -Math.PI / 2 + i / t * Math.PI; p.push([Math.max(0, Math.cos(a)) * r, Math.sin(a) * r * sy]); } return this.lathe(p, s, x, y, z); }
  // --- roofs. y = eave height, h = rise, o = overhang
  hip(w, d, y, h, o = .7, x = 0, z = 0, under = true) {
    const W = w / 2 + o, D = d / 2 + o, dr = h / (Math.min(w, d) / 2) * o, e = y - dr, r = Math.max(0, W - D), q = Math.max(0, D - W), t = y + h;
    const A = [x - W, e, z + D], B = [x + W, e, z + D], CC = [x + W, e, z - D], DD = [x - W, e, z - D], P1 = W >= D ? [x - r, t, z] : [x, t, z + q], P2 = W >= D ? [x + r, t, z] : [x, t, z - q];
    const sl = Math.hypot(Math.min(W, D), h + dr) / 1.6, uW = 2 * W / 1.88, uD = 2 * D / 1.88;
    if (W >= D) { this.quad(A, B, P2, P1, [0, 0, uW, 0, uW / 2 + r / 1.88, sl, uW / 2 - r / 1.88, sl]); this.quad(CC, DD, P1, P2, [0, 0, uW, 0, uW / 2 + r / 1.88, sl, uW / 2 - r / 1.88, sl]); this.tri(B, CC, P2, [0, 0, uD, 0, uD / 2, sl]); this.tri(DD, A, P1, [0, 0, uD, 0, uD / 2, sl]); }
    else { this.quad(B, CC, P2, P1, [0, 0, uD, 0, uD / 2 + q / 1.88, sl, uD / 2 - q / 1.88, sl]); this.quad(DD, A, P1, P2, [0, 0, uD, 0, uD / 2 + q / 1.88, sl, uD / 2 - q / 1.88, sl]); this.tri(A, B, P1, [0, 0, uW, 0, uW / 2, sl]); this.tri(CC, DD, P2, [0, 0, uW, 0, uW / 2, sl]); }
    if (under) { const s = [this.lay, this.tint, this.em, this.rnd, this.col]; this.mat(L.WOOD, '#8a6a4c'); this.quad(DD, CC, B, A, null, .45); [this.lay, this.tint, this.em, this.rnd, this.col] = s; }
    return this;
  }
  // gable roof with ridge along x (axis 'x') or z
  gable(w, d, y, h, o = .6, x = 0, z = 0, axis = 'x', wall = null, under = true) {
    this.push().move(x, 0, z); if (axis === 'z') { this.ry(Math.PI / 2);[w, d] = [d, w]; }
    const W = w / 2 + o * .8, D = d / 2 + o, dr = h / (d / 2) * o, e = y - dr, t = y + h, sl = Math.hypot(D, h + dr) / 1.6, u = 2 * W / 1.88;
    this.quad([-W, e, D], [W, e, D], [W, t, 0], [-W, t, 0], [0, 0, u, 0, u, sl, 0, sl]); this.quad([W, e, -D], [-W, e, -D], [-W, t, 0], [W, t, 0], [0, 0, u, 0, u, sl, 0, sl]);
    const s = [this.lay, this.tint, this.em, this.rnd, this.col];
    if (under) { this.mat(L.WOOD, '#7d5f44'); this.quad([W, e - .02, D], [-W, e - .02, D], [-W, t - .02, 0], [W, t - .02, 0], null, .5); this.quad([-W, e - .02, -D], [W, e - .02, -D], [W, t - .02, 0], [-W, t - .02, 0], null, .5); }
    if (wall) { this.mat(...wall); for (const q of [-1, 1]) { const X = q * w / 2; q > 0 ? this.tri([X, y, d / 2], [X, y, -d / 2], [X, t, 0]) : this.tri([X, y, -d / 2], [X, y, d / 2], [X, t, 0]); } }
    // barge boards
    s[0] === L.SHEET ? this.mat(L.FLAT, '#59636a') : this.mat(L.WOOD, '#5d3a22'); for (const q of [-1, 1]) for (const r of [-1, 1]) { const X = q * W; const a = [X, e - .16, r * D], b = [X, t - .16, 0], c = [X, t + .03, 0], f = [X, e + .03, r * D]; q * r > 0 ? this.quad(a, b, c, f) : this.quad(b, a, f, c); }
    [this.lay, this.tint, this.em, this.rnd, this.col] = s; this.pop(); return this;
  }
  // average normals across edges softer than `deg`, from vertex index i0
  soften(i0 = 0, deg = 38) {
    const p = this.p, n = this.n, N = p.length / 3, lim = Math.cos(deg * Math.PI / 180), map = new Map(), out = new Float32Array((N - i0) * 3);
    for (let i = i0; i < N; i++) { const k = Math.round(p[i * 3] * 500) + ',' + Math.round(p[i * 3 + 1] * 500) + ',' + Math.round(p[i * 3 + 2] * 500); const l = map.get(k); l ? l.push(i) : map.set(k, [i]); }
    for (const l of map.values()) for (const i of l) { let x = 0, y = 0, z = 0; const a = n[i * 3], b = n[i * 3 + 1], c = n[i * 3 + 2]; for (const j of l) { const d = n[j * 3], e = n[j * 3 + 1], f = n[j * 3 + 2]; if (a * d + b * e + c * f > lim) { x += d; y += e; z += f; } } const q = Math.hypot(x, y, z) || 1, o = (i - i0) * 3; out[o] = x / q; out[o + 1] = y / q; out[o + 2] = z / q; }
    for (let i = 0; i < out.length; i++) n[i0 * 3 + i] = out[i]; return this;
  }
  get count() { return this.p.length / 3; }
  // fast build for one-off meshes: shares corners only with the triangles just before
  quick() {
    const N = this.count, { p, n, u, c, m } = this, idx = new Uint32Array(N), P = new Float32Array(N * 3), Nn = new Float32Array(N * 3), Uv = new Float32Array(N * 2), Cc = new Float32Array(N * 3), Mm = new Float32Array(N * 4), Hh = new Float32Array(N), src = new Uint32Array(N); let k = 0;
    for (let i = 0; i < N; i++) {
      const a = i * 3, b = i * 2, q = i * 4; let hit = -1;
      for (let j = i - 1; j >= 0 && j >= i - 5; j--) { const d = j * 3, e = j * 2, f = j * 4; if (p[a] === p[d] && p[a + 1] === p[d + 1] && p[a + 2] === p[d + 2] && n[a] === n[d] && n[a + 1] === n[d + 1] && n[a + 2] === n[d + 2] && u[b] === u[e] && u[b + 1] === u[e + 1] && c[a] === c[d] && c[a + 1] === c[d + 1] && c[a + 2] === c[d + 2] && m[q] === m[f] && m[q + 3] === m[f + 3]) { hit = src[j]; break; } }
      if (hit < 0) { hit = k++; P[hit * 3] = p[a]; P[hit * 3 + 1] = p[a + 1]; P[hit * 3 + 2] = p[a + 2]; Nn[hit * 3] = n[a]; Nn[hit * 3 + 1] = n[a + 1]; Nn[hit * 3 + 2] = n[a + 2]; Uv[hit * 2] = u[b]; Uv[hit * 2 + 1] = u[b + 1]; Cc[hit * 3] = c[a]; Cc[hit * 3 + 1] = c[a + 1]; Cc[hit * 3 + 2] = c[a + 2]; Mm[hit * 4] = m[q]; Mm[hit * 4 + 1] = m[q + 1]; Mm[hit * 4 + 2] = m[q + 2]; Mm[hit * 4 + 3] = m[q + 3]; Hh[hit] = this.h[i]; }
      src[i] = hit; idx[i] = hit;
    }
    const g = new THREE.BufferGeometry(), A = (nm, a, s) => g.setAttribute(nm, new THREE.BufferAttribute(a.slice(0, k * s), s)); A('position', P, 3); A('normal', Nn, 3); A('aUv', Uv, 2); A('color', Cc, 3); A('aM', Mm, 4); if (this.hasH) A('aH', Hh, 1); g.setIndex(new THREE.BufferAttribute(k < 65536 ? new Uint16Array(idx) : idx, 1)); g.tris = N / 3; return g;
  }
  build() {
    // weld identical vertices so the GPU caches them
    const N = this.count, map = new Map(), idx = new Uint32Array(N), P = [], Nn = [], Uv = [], Cc = [], Mm = [], Hh = []; let k = 0;
    for (let i = 0; i < N; i++) {
      const a = i * 3, b = i * 2, c = i * 4, key = `${Math.round(this.p[a] * 1e3)},${Math.round(this.p[a + 1] * 1e3)},${Math.round(this.p[a + 2] * 1e3)},${Math.round(this.n[a] * 60)},${Math.round(this.n[a + 1] * 60)},${Math.round(this.n[a + 2] * 60)},${Math.round(this.u[b] * 500)},${Math.round(this.u[b + 1] * 500)},${Math.round(this.c[a] * 200)},${Math.round(this.c[a + 1] * 200)},${Math.round(this.c[a + 2] * 200)},${this.m[c]},${this.m[c + 1]},${this.m[c + 2]},${Math.round(this.m[c + 3] * 999)}`;
      let j = map.get(key); if (j === undefined) { j = k++; map.set(key, j); P.push(this.p[a], this.p[a + 1], this.p[a + 2]); Nn.push(this.n[a], this.n[a + 1], this.n[a + 2]); Uv.push(this.u[b], this.u[b + 1]); Cc.push(this.c[a], this.c[a + 1], this.c[a + 2]); Mm.push(this.m[c], this.m[c + 1], this.m[c + 2], this.m[c + 3]); Hh.push(this.h[i]); } idx[i] = j;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('aUv', new THREE.Float32BufferAttribute(Uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(Mm, 4)); if (this.hasH) g.setAttribute('aH', new THREE.Float32BufferAttribute(Hh, 1)); g.setIndex(new THREE.BufferAttribute(k < 65536 ? new Uint16Array(idx) : idx, 1)); g.tris = N / 3; return g;
  }
}
const T1 = new THREE.Matrix4();
export { L };
