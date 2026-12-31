// The height of what is really drawn. The ground is a mesh of flat triangles, the road is a second skin laid a few
// centimetres over it, and footpaths, medians, yards and platforms lie higher still. Wheels and feet stand on this,
// not on the smooth formula behind it. The meshes in terrain.js and roads.js take their corners from the same tables,
// so that what is drawn and what is stood on cannot drift apart.
import M, { ground, shore, seaDist, density, edgeAt } from './map.js';
import { RT, along, shoulder, footpath, inYard } from './corridor.js';
import { Grid, hyp, lerp, clamp, smooth } from '../util.js';

// ---------------------------------------------------------------- ground
export const SIZE = 256;
const GR = new Map();
// corner heights of one ground tile, with one row more on every side for the normals
export function tile(ci, cj) {
  const k = (cj + 64) * 512 + ci + 64; let t = GR.get(k); if (t) return t; const x0 = M.X0 + ci * SIZE, z0 = M.Z0 + cj * SIZE; let near = 1e9;
  for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [.5, .5]]) near = Math.min(near, Math.abs(shore(x0 + a * SIZE, z0 + b * SIZE)));
  const n = near < 200 ? (seaDist(x0 + 128, z0 + 128) < 400 ? 48 : 32) : 14, st = SIZE / n, W = n + 3, H = new Float32Array(W * W);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) H[j * W + i] = ground(x0 + (i - 1) * st, z0 + (j - 1) * st);
  GR.set(k, t = { x0, z0, n, st, W, H }); return t;
}
export function terr(x, z) {
  const t = tile(Math.floor((x - M.X0) / SIZE), Math.floor((z - M.Z0) / SIZE)), u = (x - t.x0) / t.st, v = (z - t.z0) / t.st, i = Math.min(t.n - 1, u | 0), j = Math.min(t.n - 1, v | 0), a = u - i, b = v - j, k = (j + 1) * t.W + i + 1, H = t.H;
  return a + b <= 1 ? H[k] + a * (H[k + 1] - H[k]) + b * (H[k + t.W] - H[k]) : H[k + t.W + 1] + (1 - a) * (H[k + t.W] - H[k + t.W + 1]) + (1 - b) * (H[k + 1] - H[k + t.W + 1]);
}

// what roads and paths are laid on: never under the drawn ground
export const base = (x, z) => Math.max(ground(x, z), terr(x, z));

// ---------------------------------------------------------------- roads
export const LIFT = [.085, .078, .07, .062], SHO = [2.2, 2.6, 2.1, 1.3], KERB = .2, PATH = [.08, 1.95], MEDIAN = [.3, .34];
// the drawn cross-section of road e at its point q: five corners from right to left. Bridges and their ramps follow the deck
export function row(e, q) {
  const R = e.rows || (e.rows = new Array(e.n)); let o = R[q]; if (o) return o; const p = Math.max(0, q - 1), r = Math.min(e.n - 1, q + 1); let tx = e.x[r] - e.x[p], tz = e.z[r] - e.z[p]; const l = hyp(tx, tz) || 1; tx /= l; tz /= l;
  const X = e.x[q], Z = e.z[q], g = ground(X, Z), up = e.br ? e.y[q] - g : 0, br = up > .35, rt = e.rt, S = rt ? along(e, e.s[q]) : 0, wa = rt ? shoulder(S, -rt.dir) : SHO[e.c], wb = rt ? shoulder(S, rt.dir) : SHO[e.c], hw = e.hw, L = LIFT[e.c];
  const u = br ? [-hw - .37, -hw * .5, 0, hw * .5, hw + .37] : [-hw - wa, -hw, 0, hw, hw + wb]; /* on a bridge the tar meets the parapet */ o = { tx, tz, br, wa, wb, u, x: [], z: [], y: [] };
  for (let i = 0; i < 5; i++) { const x = X + tz * u[i], z = Z - tx * u[i], out = !br && (i === 0 || i === 4), b = base(x, z); o.x.push(x); o.z.push(z); o.y.push(br ? e.y[q] + L : out ? b + .012 : (up > .01 ? Math.max(b, e.y[q]) : b) + L); }
  return R[q] = o;
}
// one stretch of road under x, z, or -1e9. The two triangles of each strip are the ones that are drawn
function span(e, k, x, z) {
  const A = row(e, k), B = row(e, k + 1), ax = x - e.x[k], az = z - e.z[k], a = ax * A.tx + az * A.tz, b = (x - e.x[k + 1]) * B.tx + (z - e.z[k + 1]) * B.tz; if (a < -.02 || b > .02) return -1e9;
  const t = clamp(a / (a - b || 1e-6), 0, 1), nx = lerp(A.tz, B.tz, t), nz = -lerp(A.tx, B.tx, t), cx = ax - (e.x[k + 1] - e.x[k]) * t, cz = az - (e.z[k + 1] - e.z[k]) * t; let u = (cx * nx + cz * nz) / (nx * nx + nz * nz || 1); if (A.br || B.br) { const w = e.hw + .37; if (Math.abs(u) > w && Math.abs(u) < w + .7) u = Math.sign(u) * w; }
  let fade = 0; for (let i = 0; i < 4; i++) {
    const u0 = lerp(A.u[i], B.u[i], t), u1 = lerp(A.u[i + 1], B.u[i + 1], t); if (u < u0 - .001 || u > u1 + .001) continue; if ((i === 0 || i === 3) && !A.br) { const s = lerp(e.s[k], e.s[k + 1], t); if (s < e.ra - .6 || s > e.L - e.rb + .6) return -1e9; fade = (Math.abs(u) - e.hw) / (Math.abs(i ? u1 : u0) - e.hw || 1); }
    const f = clamp((u - u0) / (u1 - u0 || 1), 0, 1), p = A.y[i], q = A.y[i + 1], r = B.y[i], s = B.y[i + 1]; let h = t + f <= 1 ? p + t * (r - p) + f * (q - p) : s + (1 - t) * (q - s) + (1 - f) * (r - s); if (fade > .6) h -= smooth(.6, .95, fade) * .03; /* the soil thins out to nothing here */ if (e.c < 2) h = Math.max(h, kerb(e, k, t, u)); return h;
  }
  return e.c < 2 ? kerb(e, k, t, u) : -1e9;
}
// which stretches have a raised footpath, for both sides: worked out once, used here and by roads.js
export function paved(e, k, sd) {
  if (e.c > 1 || e.L < 18) return 0; const P = e.pave || (e.pave = new Int8Array(e.n * 2).fill(-1)), i = k * 2 + (sd > 0 ? 1 : 0); if (P[i] >= 0) return P[i];
  const x = (e.x[k] + e.x[k + 1]) / 2, z = (e.z[k] + e.z[k + 1]) / 2, a = Math.max(e.ra + 1.2, e.s[k]), b = Math.min(e.L - e.rb - 1.2, e.s[k + 1]); let v = b - a < .05 ? 0 : e.rt ? footpath(along(e, (a + b) / 2), sd * e.rt.dir) : density(x, z) < .29 ? 0 : 1;
  if (v && (shore(x, z) < 24 || inYard(x, z, -1))) v = 0; if (v && e.br) { const p = edgeAt(e, a, {}); if (p.y > ground(p.x, p.z) + .3) v = 0; } return P[i] = v;
}
function kerb(e, k, t, u) {
  const s = lerp(e.s[k], e.s[k + 1], t), w = Math.abs(u); let up = 0;
  if (w >= e.hw + PATH[0] && w <= e.hw + PATH[1]) { if (s < e.ra + 1.2 || s > e.L - e.rb - 1.2 || !paved(e, k, u > 0 ? 1 : -1)) return -1e9; up = KERB - .01; }
  else if (e.c === 0 && w < MEDIAN[0]) { if (s < e.ra + 8 || s > e.L - e.rb - 8) return -1e9; up = MEDIAN[1]; } else return -1e9;
  const A = row(e, k), B = row(e, k + 1), h = R => { const x = e.x[R === A ? k : k + 1] + R.tz * u, z = e.z[R === A ? k : k + 1] - R.tx * u; return Math.max(base(x, z), e.br ? e.y[R === A ? k : k + 1] : -99); }; return lerp(h(A), h(B), t) + up;
}

// ---------------------------------------------------------------- junctions: a fan of triangles from the middle, and the soil round the corners
export function junction(N) {
  if (N.jn) return N.jn; const jc = N.arms.some(a => a.e.rt) ? 1.2 : N.c, A = N.arms, k = A.length, ring = [], rims = [], H = 50, up = LIFT[Math.min(N.c, 3)] + .006, _a = {}, at = (x, z, u, d = 0) => [x, base(x, z) + up - d, z, u];
  const pt = A.map(a => { const e = a.e, s = a.end ? e.L - a.r : a.r; edgeAt(e, s, _a); const q = a.end ? -1 : 1; return { x: _a.x, z: _a.z, dx: _a.tx * q, dz: _a.tz * q, hw: e.hw }; }); let near = 40;
  for (let i = 0; i < k; i++) {
    const p = pt[i], q = pt[(i + 1) % k], on = u => [p.x + p.dz * u, p.z - p.dx * u], R = on(-p.hw), Lq = [q.x + q.dz * q.hw, q.z - q.dx * q.hw], g = Math.min(1.7, p.hw * .8), C = [R];
    // across the mouth the tar runs on, so only its two edges count as edges
    ring.push([...on(p.hw), H], [...on(p.hw - g), H - g], [...on(0), H - p.hw], [...on(g - p.hw), H - g], [...R, H]);
    const den = p.dx * q.dz - p.dz * q.dx; let cx = (R[0] + Lq[0]) / 2, cz = (R[1] + Lq[1]) / 2;
    if (Math.abs(den) > .12) { const tt = ((Lq[0] - R[0]) * q.dz - (Lq[1] - R[1]) * q.dx) / den; if (tt < 0 && tt > -40) { cx = R[0] + p.dx * tt; cz = R[1] + p.dz * tt; } }
    const l = hyp(R[0] - Lq[0], R[1] - Lq[1]); if (l > .5) for (let j = 1; j < 6; j++) { const u = j / 6, v = 1 - u, w = [v * v * R[0] + 2 * u * v * cx + u * u * Lq[0], v * v * R[1] + 2 * u * v * cz + u * u * Lq[1]]; ring.push([...w, H]); C.push(w); near = Math.min(near, hyp(w[0] - N.x, w[1] - N.z)); }
    C.push(Lq); if (l > .5) rims.push(C); near = Math.min(near, hyp(R[0] - N.x, R[1] - N.z));
  }
  const W = jc === 1.2 ? 2.2 : 1.5, J = N.jn = { jc, c: at(N.x, N.z, H - Math.max(1.5, near)), ring: ring.map(p => at(...p)), rims: [], r: 0 };
  // soil shoulder round the corners between the roads, falling away to the ground
  for (const C of rims) { const n = C.length, a = [], b = []; for (let i = 0; i < n; i++) { const [x, z] = C[i], p = C[Math.max(0, i - 1)], q = C[Math.min(n - 1, i + 1)]; let nx = q[1] - p[1], nz = p[0] - q[0]; const l = hyp(nx, nz) || 1; nx /= l; nz /= l; if (nx * (x - N.x) + nz * (z - N.z) < 0) { nx = -nx; nz = -nz; } a.push(at(x, z, H)); b.push(at(x + nx * W, z + nz * W, H + W, up - .012)); } J.rims.push([a, b]); }
  for (const p of J.ring) J.r = Math.max(J.r, hyp(p[0] - N.x, p[2] - N.z)); for (const [, b] of J.rims) for (const p of b) J.r = Math.max(J.r, hyp(p[0] - N.x, p[2] - N.z)); return J;
}
const tri = (a, b, c, x, z) => { const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(d) < 1e-7) return -1e9; const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d, w = 1 - u - v; return u < -1e-4 || v < -1e-4 || w < -1e-4 ? -1e9 : u * a[1] + v * b[1] + w * c[1]; };
function fan(N, x, z) {
  const J = junction(N); if (hyp(x - N.x, z - N.z) > J.r) return -1e9; let h = -1e9; const R = J.ring, m = R.length; for (let i = 0; i < m; i++) { const q = tri(J.c, R[i], R[(i + 1) % m], x, z); if (q > h) h = q; } if (h > -1e8) return h;
  for (const [a, b] of J.rims) for (let i = 0; i < a.length - 1; i++) h = Math.max(h, tri(a[i], b[i], a[i + 1], x, z), tri(a[i + 1], b[i], b[i + 1], x, z)); return h;
}

// ---------------------------------------------------------------- low flat things of the landmarks: platforms, paving, slabs, rails at a crossing
const LOW = { g: null, T: [] }, tri9 = (T, o, x, z) => { const ax = T[o], az = T[o + 2], bx = T[o + 3], bz = T[o + 5], cx = T[o + 6], cz = T[o + 8], d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-7) return -1e9; const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, w = 1 - u - v; return u < -1e-4 || v < -1e-4 || w < -1e-4 ? -1e9 : u * T[o + 1] + v * T[o + 4] + w * T[o + 7]; };
// take in the upward faces of a finished mesh that lie within reach of a foot or a wheel
export function pave(m, top = .72) {
  const g = m.geometry, p = g.attributes.position.array, st = g.attributes.position.itemSize, I = g.index ? g.index.array : null, n = I ? I.length : p.length / st, e = m.matrixWorld.elements, V = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; m.updateMatrixWorld?.(true); if (!LOW.g) LOW.g = new Grid(M.X0, M.Z0, 11200, 11400, 24);
  for (let k = 0; k < n; k += 3) {
    for (let q = 0; q < 3; q++) { const i = (I ? I[k + q] : k + q) * st, x = p[i], y = p[i + 1], z = p[i + 2], v = V[q]; v[0] = e[0] * x + e[4] * y + e[8] * z + e[12]; v[1] = e[1] * x + e[5] * y + e[9] * z + e[13]; v[2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    const [a, b, c] = V, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], ny = uz * vx - ux * vz, l = hyp(uy * vz - uz * vy, ny, ux * vy - uy * vx), wide = l / Math.max(hyp(ux, uy, uz), hyp(vx, vy, vz), hyp(ux - vx, uy - vy, uz - vz)); if (wide < .12 || ny / l < .9) continue; // rails and edges are too narrow to stand on
    const X = (a[0] + b[0] + c[0]) / 3, Z = (a[2] + b[2] + c[2]) / 3, G = ground(X, Z), y = (a[1] + b[1] + c[1]) / 3; if (y > G + top || y < G - .35) continue;
    LOW.g.addBox(Math.min(a[0], b[0], c[0]), Math.min(a[2], b[2], c[2]), Math.max(a[0], b[0], c[0]), Math.max(a[2], b[2], c[2]), LOW.T.push(...a, ...b, ...c) / 9 - 1);
  }
}

// ---------------------------------------------------------------- all of it together
const NG = { g: null }, yard = (Y, x, z) => { const dx = x - Y.x, dz = z - Y.z; return Math.abs(Y.c * dx - Y.s * dz) < Y.hw + 1.4 && Math.abs(Y.s * dx + Y.c * dz) < Y.hd + 1.4; };
export function initTop() { for (const e of M.edges) e.rows = e.pave = null; NG.g = new Grid(M.X0, M.Z0, 11200, 11400, 32); M.nodes.forEach((n, i) => { if (n.arms.length > 1 && !inYard(n.x, n.z)) NG.g.addBox(n.x - 20, n.z - 20, n.x + 20, n.z + 20, i); }); M.top = top; }
// y: about a metre above the feet or the wheels, so that a bridge overhead or a table top does not count
export function top(x, z, y = 1e3) {
  let g = terr(x, z); const r = road(x, z, y); if (r > g) g = r; for (const Y of RT.yards) if (yard(Y, x, z)) g = Math.max(g, base(x, z) + LIFT[1] - .004);
  if (LOW.g) { const l = LOW.g.cells[LOW.g.idx(x, z)]; if (l) for (const i of l) { const h = tri9(LOW.T, i * 9, x, z); if (h > g && h < y - .5) g = h; } }
  if (M.decks) for (const d of M.decks) { const dx = x - d.x, dz = z - d.z; if (dx * dx + dz * dz > 6e4 || d.top <= g || y < d.top - .6) continue; const s = Math.sin(d.h), c = Math.cos(d.h); if (Math.abs(dx * c - dz * s) < d.hw && Math.abs(dx * s + dz * c) < d.hd) g = d.top; }
  return g;
}
// the tar alone, or -1e9 beside it
export function road(x, z, y = 1e3) {
  let g = -1e9; M.rg.near(x, z, 12, v => { const e = M.edges[(v / 4096) | 0], k = v & 4095, m = (e.x[k] + e.x[k + 1]) / 2 - x, n = (e.z[k] + e.z[k + 1]) / 2 - z; if (m * m + n * n > 340) return; if (RT.yards.length && inYard((e.x[k] + e.x[k + 1]) / 2, (e.z[k] + e.z[k + 1]) / 2, -1)) return; const h = span(e, k, x, z); if (h > g && (!e.br || h < y + .35)) g = h; });
  const l = NG.g.cells[NG.g.idx(x, z)]; if (l) for (const i of l) { const h = fan(M.nodes[i], x, z); if (h > g) g = h; } return g;
}
