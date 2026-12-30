// Coconut palms, areca, banana, mango, rain trees, casuarina and undergrowth.
import * as THREE from '../../vendor/three.module.js';
import { rng, TAU, lerp } from '../util.js';
import { T } from './textures.js';
import { leafMaterial, U } from './materials.js';

// Vertex layout for plants: position, normal, uv (leaf atlas), color, aW (sway, flutter, phase, backlight)
class Plant {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.w = []; }
  v(x, y, z, nx, ny, nz, u, v, c, sw, fl, ph, bk) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(c[0], c[1], c[2]); this.w.push(sw, fl, ph, bk); }
  quad(a, b, c, d, N, uv, col, W) { for (const [q, i] of [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]]) this.v(q[0], q[1], q[2], N[0], N[1], N[2], uv[i * 2], uv[i * 2 + 1], col, W[i][0], W[i][1], W[i][2], W[i][3]); }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(this.w, 4)); g.tris = this.p.length / 9; return g; }
}
// atlas cells: 4 across, 2 down (canvas y is flipped in uv)
const cell = i => { const x = (i % 4) / 4, y = i < 4 ? .5 : 0, e = .004; return [x + e, y + e, x + .25 - e, y + .5 - e]; };
const FROND = cell(0), LEAFY = cell(1), BANANA = cell(2), GRASS = cell(3), BUSH = cell(4), HIB = cell(5), CASU = cell(6), BARK = cell(7);
const RING = [BARK[0], BARK[1], (BARK[0] + BARK[2]) / 2 - .004, BARK[3]], ROUGH = [(BARK[0] + BARK[2]) / 2 + .004, BARK[1], BARK[2], BARK[3]];

function trunk(P, pts, r0, r1, sides, uvc, col, swayAt) {
  const n = pts.length; for (let i = 0; i < n - 1; i++) { const a = pts[i], b = pts[i + 1], q = lerp(r0, r1, Math.pow(i / (n - 1), .7)), s = lerp(r0, r1, Math.pow((i + 1) / (n - 1), .7)), wa = swayAt(i / (n - 1)), wb = swayAt((i + 1) / (n - 1)); for (let k = 0; k < sides; k++) { const t = k / sides * TAU, v = (k + 1) / sides * TAU, ct = Math.cos(t), st = Math.sin(t), cv = Math.cos(v), sv = Math.sin(v), N = (c, z) => [c, 0, z]; const u0 = lerp(uvc[0], uvc[2], k / sides), u1 = lerp(uvc[0], uvc[2], (k + 1) / sides), v0 = lerp(uvc[1], uvc[3], (i % 3) / 3), v1 = lerp(uvc[1], uvc[3], (i % 3 + 1) / 3); const A = [a[0] + cv * q, a[1], a[2] + sv * q], B = [a[0] + ct * q, a[1], a[2] + st * q], C = [b[0] + ct * s, b[1], b[2] + st * s], D = [b[0] + cv * s, b[1], b[2] + sv * s]; for (const [p, m, uu, vv, w] of [[A, N(cv, sv), u1, v0, wa], [B, N(ct, st), u0, v0, wa], [C, N(ct, st), u0, v1, wb], [A, N(cv, sv), u1, v0, wa], [C, N(ct, st), u0, v1, wb], [D, N(cv, sv), u1, v1, wb]]) P.v(...p, ...m, uu, vv, col, w, 0, 0, 0); } }
}
function frond(P, o, az, el, len, width, seg, uvc, col, sway, droop, ph, vee = .35) {
  // a leaf that rises then bends down under its own weight, folded along its rib
  const ca = Math.cos(az), sa = Math.sin(az); let x = o[0], y = o[1], z = o[2], e = el; const L = len / seg, pts = [];
  for (let i = 0; i <= seg; i++) { pts.push([x, y, z, e]); x += ca * Math.cos(e) * L; z += sa * Math.cos(e) * L; y += Math.sin(e) * L; e -= droop / seg * (1 + i * .5 / seg); }
  for (let i = 0; i < seg; i++) for (const s of [-1, 1]) {
    const a = pts[i], b = pts[i + 1], W = t => width * (vee > 0 ? 1 : 1), wa = W(i / seg), wb = W((i + 1) / seg), px = -sa * s, pz = ca * s, dy = -vee * width;
    const A = [a[0], a[1], a[2]], B = [b[0], b[1], b[2]], C = [b[0] + px * wb, b[1] + dy, b[2] + pz * wb], D = [a[0] + px * wa, a[1] + dy, a[2] + pz * wa];
    const u0 = lerp(uvc[0], uvc[2], i / seg), u1 = lerp(uvc[0], uvc[2], (i + 1) / seg), vm = (uvc[1] + uvc[3]) / 2, ve = s > 0 ? uvc[3] : uvc[1];
    const ny = Math.cos(a[3]) * .8 + .35, N = [px * .45 - ca * Math.sin(a[3]) * .5, ny, pz * .45 - sa * Math.sin(a[3]) * .5], q = Math.hypot(...N); N[0] /= q; N[1] /= q; N[2] /= q;
    const fa = i / seg, fb = (i + 1) / seg, S = [[sway, fa, ph, 1], [sway, fb, ph, 1], [sway, fb * 1.4, ph + .1, 1], [sway, fa * 1.4 + .1, ph + .1, 1]]; const uv = [u0, vm, u1, vm, u1, ve, u0, ve];
    s > 0 ? P.quad(A, B, C, D, N, uv, col, S) : P.quad(B, A, D, C, N, [u1, vm, u0, vm, u0, ve, u1, ve], col, [S[1], S[0], S[3], S[2]]);
  }
}
function palm(det, seed) {
  const P = new Plant(), r = rng(seed), h = 11 + r() * 3.2, lean = 1.4 + r() * 2.6, n = det ? 9 : 4, pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([lean * t * t * (1.5 - .5 * t), h * t, Math.sin(t * 2.2 + seed) * .3]); }
  trunk(P, pts, .2, .105, det ? 7 : 4, RING, [.60, .56, .52], t => t * t); const top = pts[n], N = det ? 29 : 14;
  for (let i = 0; i < N; i++) { const t = i / N, az = i * 2.39996 + r() * .35, el = lerp(1.22, -.95, Math.pow(t, .78)), old = t > .9, k = .9 + r() * .2, col = old ? [1.05, .74, .42] : [lerp(.86, .56, t) * k, lerp(.92, .66, t) * k, lerp(.52, .50, t) * k]; frond(P, [top[0] + Math.cos(az) * .12, top[1] - .1, top[2] + Math.sin(az) * .12], az, el, (4.3 + r() * 1.0) * (t < .12 ? .8 : 1), det ? .86 : .95, det ? 7 : 3, FROND, col, 1, lerp(1.55, .75, t) * (old ? .5 : 1), r(), det ? .92 : .7); }
  if (det) for (let i = 0; i < 11; i++) { const a = r() * TAU, q = .34 + r() * .16, x = top[0] + Math.cos(a) * q, y = top[1] - .5 - r() * .35, z = top[2] + Math.sin(a) * q, s = .15; const c = r() < .55 ? [.55, .70, .34] : [.92, .68, .34], u = (RING[0] + RING[2]) / 2, v = (RING[1] + RING[3]) / 2; for (let k = 0; k < 5; k++) { const e = k / 5 * TAU, f = (k + 1) / 5 * TAU; for (const m of [1, -1]) { const A = [x + Math.cos(e) * s, y, z + Math.sin(e) * s], B = [x + Math.cos(f) * s, y, z + Math.sin(f) * s], C = [x, y + m * s * 1.25, z]; for (const q2 of m > 0 ? [B, A, C] : [A, B, C]) P.v(...q2, (q2[0] - x) / s, (q2[1] - y) / s, (q2[2] - z) / s, u, v, c, 1, 0, 0, 0); } } }
  return P.build();
}
function areca(det, seed) { const P = new Plant(), r = rng(seed), h = 8 + r() * 2, n = det ? 4 : 2, pts = []; for (let i = 0; i <= n; i++) pts.push([Math.sin(i) * .06, h * i / n, 0]); trunk(P, pts, .1, .07, det ? 6 : 3, RING, [.62, .68, .52], t => t * t * .7); for (let i = 0; i < (det ? 9 : 6); i++) frond(P, [pts[n][0], h - .1, 0], i * 2.4, 1.1 - i * .12, 1.75, .5, det ? 4 : 2, FROND, [.66, .90, .58], .7, 1.5, r(), .3); return P.build(); }
function banana(det, seed) { const P = new Plant(), r = rng(seed); for (let k = 0; k < (det ? 3 : 1); k++) { const ox = k ? (r() - .5) * 2 : 0, oz = k ? (r() - .5) * 2 : 0, h = 2 + r() * 1.2; trunk(P, [[ox, -.1, oz], [ox, h * .5, oz], [ox, h, oz]], .15, .09, det ? 6 : 4, RING, [.62, .82, .42], t => t * .35); for (let i = 0; i < (det ? 8 : 7); i++) frond(P, [ox, h - .05, oz], i * 2.4 + k, 1.3 - i * .13, 1.9 + r() * .5, .36, det ? 4 : 2, BANANA, [.84, .94, .70], .35, 1.7, r(), .12); } return P.build(); }
// Broad crowns: uneven clumps of leaf sprays on spreading limbs, each clump bright on top and dark below
function broad(det, seed, o) {
  const P = new Plant(), r = rng(seed), { h, R, th, tr, cell: uv = LEAFY, col = [1, 1, 1], flat = .7, lobes = 9, per: pn = 34, new: young = 0 } = o; trunk(P, [[0, -.2, 0], [.1, th * .5, .05], [.04, th, 0]], tr, tr * .74, det ? 8 : 5, ROUGH, [.9, .86, .8], t => t * .1);
  const Ls = []; for (let i = 0; i < lobes; i++) { const t = (i + .5) / lobes, a = i * 2.39996 + r() * .9, d = R * Math.sqrt(t) * (.62 + r() * .26), q = R * (.30 + r() * .20) * (1.12 - t * .28), y = lerp(h - q * flat, th + q * flat * .55, Math.pow(t, 1.25)) + (r() - .5) * (h - th) * .16; Ls.push([Math.cos(a) * d, y, Math.sin(a) * d, q, r() < young ? 1 : 0]); if (det && i % 2 === 0 && tr > .1) trunk(P, [[.04, th * .92, 0], [Math.cos(a) * d * .45, lerp(th, y, .55), Math.sin(a) * d * .45], [Math.cos(a) * d * .85, y - q * .2, Math.sin(a) * d * .85]], tr * .42, tr * .13, 5, ROUGH, [.9, .86, .8], t => .1 + t * .25); }
  const per = det ? pn : 9, V = (a, b, c) => new THREE.Vector3(a, b, c);
  for (const [x, y, z, q, nw] of Ls) for (let i = 0; i < per; i++) {
    const u = 1 - 2 * (i + .5) / per, a = i * 2.39996 + x * 7, s = Math.sqrt(1 - u * u), n = [Math.cos(a) * s, u, Math.sin(a) * s], in_ = i % 4 === 3 ? .45 : .8, cx = x + n[0] * q * in_, cy = y + n[1] * q * flat * in_, cz = z + n[2] * q * in_, sz = q * (det ? .50 + r() * .16 : .82);
    const f = V(n[0] + (r() - .5) * 1.5, n[1] + (r() - .5) * 1.5, n[2] + (r() - .5) * 1.5).normalize(), t1 = V(-f.z, .001, f.x).normalize(), t2 = V(0, 0, 0).crossVectors(f, t1).normalize(), rot = (r() - .5) * 1.6, c = Math.cos(rot), d = Math.sin(rot), X = t1.clone().multiplyScalar(c).addScaledVector(t2, d).multiplyScalar(sz), Y = t1.clone().multiplyScalar(-d).addScaledVector(t2, c).multiplyScalar(sz);
    const g = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, m]) => [cx + X.x * p + Y.x * m, cy + X.y * p + Y.y * m, cz + X.z * p + Y.z * m]), sh = lerp(.66, 1.18, Math.min(1, Math.max(0, .5 + .62 * n[1]))) * lerp(.86, 1.08, Math.min(1, Math.max(0, (cy - th) / (h - th)))) * (.88 + r() * .24), K = nw && n[1] > -.2 ? [col[0] * sh * 1.35, col[1] * sh * 1.08, col[2] * sh * .8] : [col[0] * sh, col[1] * sh, col[2] * sh], N = [n[0] * .95, n[1] * .8 + .34, n[2] * .95], l = Math.hypot(...N), ph = r();
    P.quad(...g, N.map(v => v / l), [uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]], K, [[.4, .5, ph, .7], [.4, .6, ph, .7], [.45, .9, ph, .7], [.45, .7, ph, .7]]);
  }
  return P.build();
}
// creeper hanging over a wall top, 4 m long
function vine(seed) { const P = new Plant(), r = rng(seed); for (let i = 0; i < 16; i++) { const x = -2.1 + i / 15 * 4.2 + (r() - .5) * .3, w = .42 + r() * .3, top = .12 + r() * .34, dn = -.35 - r() * .75, z = .16 + r() * .1, sh = .7 + r() * .45, ph = r(), c = [.95 * sh, 1.02 * sh, .85 * sh], uv = [BUSH[0], BUSH[1], BUSH[2], BUSH[1], BUSH[2], BUSH[3], BUSH[0], BUSH[3]], W = [[0, .4, ph, .5], [0, .4, ph, .5], [.05, .2, ph, .5], [.05, .2, ph, .5]]; P.quad([x - w, dn, z + .1], [x + w, dn, z + .1], [x + w, top, z], [x - w, top, z], [0, .5, .86], uv, c, W); P.quad([x - w, top - .5, z - .3], [x + w, top - .5, z - .3], [x + w, top + .34, z - .16], [x - w, top + .34, z - .16], [0, .7, .7], uv, c, W); } return P.build(); }
// a dry frond lying by the road
function fallen() { const P = new Plant(); frond(P, [-1.9, .06, 0], .1, .10, 3.9, .55, 5, FROND, [1.28, .86, .56], 0, .16, .3, -.04); return P.build(); }
function tuft(seed, uvc, w, h, n, col, bk = .5) { const P = new Plant(), r = rng(seed); for (let i = 0; i < n; i++) { const a = i / n * Math.PI + r() * .4, c = Math.cos(a) * w / 2, s = Math.sin(a) * w / 2, ph = r(); P.quad([-c, 0, -s], [c, 0, s], [c, h, s], [-c, h, -s], [0, 1, 0], [uvc[0], uvc[1], uvc[2], uvc[1], uvc[2], uvc[3], uvc[0], uvc[3]], col, [[0, 0, ph, bk], [0, 0, ph, bk], [.16, .5, ph, bk], [.16, .5, ph, bk]]); } return P.build(); }

// kind -> [near geometry, light geometry, trunk radius, impostor size [w,h]]
export const KINDS = {
  palmA: [d => palm(d, 11), .24, [12.5, 17.5]], palmB: [d => palm(d, 29), .24, [12.5, 17.5]], areca: [d => areca(d, 5), .12, [4.6, 11.5]], banana: [d => banana(d, 8), .2, [5, 5.2]],
  mango: [d => broad(d, 3, { h: 9.6, R: 5, th: 2.5, tr: .32, col: [1.0, 1.03, .92], lobes: 11, new: .22 }), .38, [12, 11]], rain: [d => broad(d, 17, { h: 13.5, R: 8, th: 4.2, tr: .5, col: [1.18, 1.2, .95], flat: .5, lobes: 13, per: 30 }), .6, [19, 14.5]], teak: [d => broad(d, 23, { h: 13, R: 3.3, th: 4.6, tr: .2, col: [1.12, 1.12, .78], flat: 1.0, lobes: 9 }), .25, [9, 14.4]],
  jack: [d => broad(d, 51, { h: 10.5, R: 3.7, th: 2.4, tr: .28, col: [.86, .96, .74], flat: 1.0, lobes: 10 }), .32, [9.6, 12]],
  casu: [d => broad(d, 41, { h: 14, R: 2.6, th: 3.4, tr: .2, cell: CASU, col: [.95, 1, .95], flat: 1.7, lobes: 8 }), .22, [7.4, 15.4]], bush: [() => broad(1, 7, { h: 1.75, R: 1.35, th: .1, tr: .04, cell: BUSH, col: [.95, .98, .82], lobes: 5, per: 11 }), 0, [3, 2]], shrub: [() => broad(1, 77, { h: 3.0, R: 1.7, th: .2, tr: .05, cell: LEAFY, col: [.98, 1.02, .82], lobes: 7, per: 12, new: .2 }), 0, [4, 3]], hibi: [() => broad(1, 9, { h: 2.1, R: 1.25, th: .15, tr: .04, cell: HIB, col: [1.02, 1.04, .95], lobes: 5, per: 11 }), 0, [3, 2.4]], vine: [() => vine(61), 0, null], fallen: [() => fallen(), 0, null], grass: [() => tuft(2, GRASS, 1.5, .85, 3, [1, 1.05, .8]), 0, null], fern: [() => tuft(6, GRASS, 2.2, 1.35, 4, [.8, 1, .7]), 0, null],
};
export const TREE_KEYS = ['palmA', 'palmB', 'areca', 'banana', 'mango', 'rain', 'teak', 'casu', 'jack'];

export function buildFlora(renderer) {
  const F = {}; for (const k in KINDS) { const [f] = KINDS[k]; F[k] = { near: f(1), mid: TREE_KEYS.includes(k) ? f(0) : null }; }
  // Far trees are photographed once into an atlas and drawn as crossed cards.
  const W = 256, H = 384, rt = new THREE.WebGLRenderTarget(W * 5, H * 2, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, samples: 4 });
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 100), m = new THREE.MeshBasicMaterial({ map: T.leaf, vertexColors: true, alphaTest: .4, side: THREE.DoubleSide, fog: false }), mesh = new THREE.Mesh(F.palmA.near, m); mesh.frustumCulled = false; sc.add(mesh);
  const old = renderer.getRenderTarget(), cc = renderer.getClearColor(new THREE.Color()).clone(), ca = renderer.getClearAlpha(), ac = renderer.autoClear; renderer.setRenderTarget(rt); renderer.setClearColor(0x2c4016, 0); renderer.clear(); renderer.autoClear = false; rt.scissorTest = true;
  TREE_KEYS.forEach((k, i) => { const [w, h] = KINDS[k][2]; mesh.geometry = F[k].near; cam.left = -w / 2; cam.right = w / 2; cam.bottom = -.1; cam.top = h; cam.position.set(k.startsWith('palm') ? 1.2 : 0, 0, 40); cam.updateProjectionMatrix(); rt.viewport.set((i % 5) * W, ((i / 5) | 0) * H, W, H); rt.scissor.copy(rt.viewport); renderer.setRenderTarget(rt); renderer.render(sc, cam); });
  rt.scissorTest = false; rt.viewport.set(0, 0, W * 5, H * 2); rt.scissor.set(0, 0, W * 5, H * 2); renderer.setRenderTarget(old); renderer.setClearColor(cc, ca); renderer.autoClear = ac;
  TREE_KEYS.forEach((k, i) => { const [w, h] = KINDS[k][2], u = (i % 5) / 5, v = ((i / 5) | 0) / 2, e = .003, P = new Plant(), ox = k.startsWith('palm') ? 1.2 : 0; for (const a of [.4, .4 + Math.PI / 2]) { const c = Math.cos(a) * w / 2, s = Math.sin(a) * w / 2, qx = ox * Math.cos(a), qz = ox * Math.sin(a), N = [0, .82, .57]; P.quad([qx - c, -.1, qz - s], [qx + c, -.1, qz + s], [qx + c, h, qz + s], [qx - c, h, qz - s], N, [u + e, v + e, u + .2 - e, v + e, u + .2 - e, v + .5 - e, u + e, v + .5 - e], [1, 1, 1], [[0, 0, 0, .5], [0, 0, 0, .5], [.8, 0, 0, .5], [.8, 0, 0, .5]]); } F[k].far = P.build(); });
  F.cards = rt.texture; F.leafMat = leafMaterial({}); F.farMat = leafMaterial({ map: rt.texture, alphaTest: .32 }); return F;
}
