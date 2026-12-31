// The real map of Kannur: roads, footprints, coast and heights, with fast queries.
import { META, PACK } from '../data/mapdata.js';
import { unzlibSync } from '../../vendor/fflate.module.js';
import { clamp, smooth, sat, lerp, Grid, hyp, h01 } from '../util.js';

const M = {};
export default M;

// Half widths (metres): highway, main road, local road, narrow lane. The Azhikkal road is narrower than the rest.
export const HALF = [7.6, 4.1, 3.3, 2.15];
const CORNER = [46, 15, 9, 4.6];

function unpack() {
  const s = atob(PACK.replace(/\s+/g, ''));
  const b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  const raw = unzlibSync(b), t = META.toc, out = {};
  const T = { '<u2': Uint16Array, '<i2': Int16Array, '|u1': Uint8Array };
  for (const k in t) { const [o, n, d] = t[k]; out[k] = new T[d](raw.buffer.slice(raw.byteOffset + o, raw.byteOffset + o + n * T[d].BYTES_PER_ELEMENT)); }
  return out;
}

export function loadMap() {
  const D = unpack(), { X0, Z0 } = META;
  M.X0 = X0; M.Z0 = Z0; M.X1 = 5200; M.Z1 = 5300; M.names = META.names; M.pois = META.pois;
  M.origin = META.origin;
  // --- heights -------------------------------------------------------------
  const g = META.grid, H = new Float32Array(g.nx * g.nz);
  for (let j = 0; j < g.nz; j++) { let a = 0; for (let i = 0; i < g.nx; i++) { a += D.h[j * g.nx + i]; H[j * g.nx + i] = a / 20; } }
  M.g = g; M.H = H; M.CL = D.cl; M.DEN = D.den;
  // --- distance to water (metres, + inland) ---------------------------------
  const s = META.sd, SD = new Float32Array(s.nx * s.nz);
  for (let i = 0; i < SD.length; i++) { const v = (D.sd[i] - 128) / 127; SD[i] = Math.sign(v) * v * v * 254; }
  M.sdm = s; M.SD = SD; M.SDraw = D.sd; M.sea = META.sea; M.SEA = D.sea;
  buildRoads(D); buildFootprints(D);
  const r = D.rail; M.rail = [];
  for (let i = 0; i < r.length; i += 2) M.rail.push([X0 + r[i] / 4, Z0 + r[i + 1] / 4]);
  buildRail();
  return M;
}

const bil = (A, nx, nz, u, v) => {
  u = clamp(u, 0, nx - 1.001); v = clamp(v, 0, nz - 1.001);
  const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * nx + i;
  return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + nx] * (1 - a) + A[k + nx + 1] * a) * b;
};
// Signed distance to the water's edge.
export const shore = (x, z) => bil(M.SD, M.sdm.nx, M.sdm.nz, (x - M.X0) / 16 - .5, (z - M.Z0) / 16 - .5);
// Distance to the open sea (capped at about 1 km).
export const seaDist = (x, z) => bil(M.SEA, M.sea.nx, M.sea.nz, (x - M.X0) / 32 - .5, (z - M.Z0) / 32 - .5) * 4;
// How built-up a place is, 0..1.
export const density = (x, z) => bil(M.DEN, M.g.nx, M.g.nz, (x - M.X0) / 32 - .5, (z - M.Z0) / 32 - .5) / 255;
const cliff = (x, z) => bil(M.CL, M.g.nx, M.g.nz, (x - M.X0) / 32, (z - M.Z0) / 32) / 255;

// Smooth cubic B-spline over the 32 m height grid.
function inland(x, z) {
  const nx = M.g.nx, nz = M.g.nz, H = M.H;
  const u = clamp((x - M.X0) / 32, 1, nx - 2.001), v = clamp((z - M.Z0) / 32, 1, nz - 2.001);
  const i = u | 0, j = v | 0, a = u - i, b = v - j;
  const a2 = a * a, a3 = a2 * a, b2 = b * b, b3 = b2 * b;
  const w0 = (1 - 3 * a + 3 * a2 - a3) / 6, w1 = (4 - 6 * a2 + 3 * a3) / 6, w2 = (1 + 3 * a + 3 * a2 - 3 * a3) / 6, w3 = a3 / 6;
  const q0 = (1 - 3 * b + 3 * b2 - b3) / 6, q1 = (4 - 6 * b2 + 3 * b3) / 6, q2 = (1 + 3 * b + 3 * b2 - 3 * b3) / 6, q3 = b3 / 6;
  let k = (j - 1) * nx + i, r = 0;
  r += q0 * (H[k - 1] * w0 + H[k] * w1 + H[k + 1] * w2 + H[k + 2] * w3); k += nx;
  r += q1 * (H[k - 1] * w0 + H[k] * w1 + H[k + 1] * w2 + H[k + 2] * w3); k += nx;
  r += q2 * (H[k - 1] * w0 + H[k] * w1 + H[k + 1] * w2 + H[k + 2] * w3); k += nx;
  r += q3 * (H[k - 1] * w0 + H[k] * w1 + H[k + 1] * w2 + H[k + 2] * w3);
  return r;
}
// Ground height in metres above sea level.
export function ground(x, z) {
  const hi = inland(x, z), sd = shore(x, z);
  if (sd > 235) return hi;
  const sea = seaDist(x, z) < 330;
  let b, k;
  if (sea) { b = sd <= 0 ? Math.max(-9, -.25 + sd * .05) : -.25 + 3.3 * (1 - Math.exp(-sd / 40)); k = smooth(70, 235, sd); }
  else { b = sd <= 0 ? Math.max(-5, -.35 + sd * .13) : -.35 + 2.1 * (1 - Math.exp(-sd / 7)); k = smooth(8, 90, sd); }
  let h = lerp(b, hi, k);
  const c = cliff(x, z);
  if (c > .01) h = lerp(h, sd < 0 ? Math.max(-9, sd * .35) : hi * smooth(-3, 13, sd), c);
  return h;
}
export function groundNormal(x, z, out, e = 1.2) {
  const a = ground(x - e, z) - ground(x + e, z), b = ground(x, z - e) - ground(x, z + e), l = 1 / Math.sqrt(a * a + b * b + 4 * e * e);
  out.x = a * l; out.y = 2 * e * l; out.z = b * l; return out;
}
// GPS helpers
export const toLatLon = (x, z) => [M.origin[0] - z / M.origin[3], M.origin[1] + x / M.origin[2]];
export const fromLatLon = (la, lo) => [(lo - M.origin[1]) * M.origin[2], -(la - M.origin[0]) * M.origin[3]];

// ---------------------------------------------------------------------------
// Roads
function roundCorners(p, R) {
  const o = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i - 1], b = p[i], c = p[i + 1];
    const l1 = hyp(b[0] - a[0], b[1] - a[1]), l2 = hyp(c[0] - b[0], c[1] - b[1]);
    if (l1 < .01 || l2 < .01) continue;
    const u = [(a[0] - b[0]) / l1, (a[1] - b[1]) / l1], v = [(c[0] - b[0]) / l2, (c[1] - b[1]) / l2];
    const cs = clamp(u[0] * v[0] + u[1] * v[1], -1, 1), turn = Math.PI - Math.acos(cs);
    if (turn < .06) { o.push(b); continue; }
    const d = Math.min(l1 * .48, l2 * .48, R * Math.tan(turn / 2) + 1), n = Math.min(9, 2 + ((turn * 7) | 0));
    for (let k = 0; k <= n; k++) {
      const t = k / n, s = 1 - t;
      o.push([s * s * (b[0] + u[0] * d) + 2 * s * t * b[0] + t * t * (b[0] + v[0] * d), s * s * (b[1] + u[1] * d) + 2 * s * t * b[1] + t * t * (b[1] + v[1] * d)]);
    }
  }
  o.push(p[p.length - 1]); return o;
}
function buildRoads(D) {
  const { X0, Z0 } = M, N = D.nodes, nodes = [];
  for (let i = 0; i < N.length; i += 2) nodes.push({ x: X0 + N[i] / 4, z: Z0 + N[i + 1] / 4, e: [], r: 0 });
  // Colony Gate: the lane to the west meets the road beside the painted wall, 7 m nearer to Kannur than the map has it
  const cg = nodes[1604], cx = cg.x, cz = cg.z, cdx = 4.08, cdz = 6.05; cg.x += cdx; cg.z += cdz;
  const edges = [], E = D.edges; let q = 0;
  // small lanes that the map takes through the fort walls and through two bus stand buildings: closed to everybody, and not drawn
  const SHUT = new Set([80, 348, 3260]);
  // Poothappara: the bus road runs straight on; the two short links beside it are side lanes
  E[1531 * 5 + 2] = 1; E[1531 * 5 + 3] = E[158 * 5 + 3]; E[1529 * 5 + 2] = 2; E[1529 * 5 + 3] = 0; E[1532 * 5 + 2] = 3; E[1532 * 5 + 3] = 0; E[93 * 5 + 2] = 1; E[3277 * 5 + 2] = 1; E[33 * 5 + 2] = 1;
  for (let i = 0, id = 0; i < E.length; i += 5, id++) {
    const a = E[i], b = E[i + 1], c = E[i + 2], n = E[i + 3], m = E[i + 4], raw = [];
    for (let k = 0; k < m; k++, q += 2) raw.push([X0 + D.epts[q] / 4, Z0 + D.epts[q + 1] / 4]);
    raw[0] = [nodes[a].x, nodes[a].z]; raw[m - 1] = [nodes[b].x, nodes[b].z]; if (id === 1609) for (let k = 1; k < m - 1; k++) { const w = Math.min(1, Math.max(0, 1 - (hyp(raw[k][0] - cx, raw[k][1] - cz) - 20) / 38)); raw[k][0] += cdx * w; raw[k][1] += cdz * w; }
    const sm = roundCorners(raw, CORNER[c]), P = [sm[0]];
    for (let k = 1; k < sm.length; k++) {
      const u = P[P.length - 1], v = sm[k], l = hyp(v[0] - u[0], v[1] - u[1]);
      if (l < .35 && k < sm.length - 1) continue;
      const t = Math.max(1, Math.ceil(l / 9));
      for (let j = 1; j <= t; j++) P.push([lerp(u[0], v[0], j / t), lerp(u[1], v[1], j / t)]);
    }
    const e = { id, a, b, c, name: n ? M.names[n - 1] : '', hw: c === 1 && n && /Azhikkal/.test(M.names[n - 1]) ? 3.7 : HALF[c], n: P.length, x: new Float32Array(P.length), z: new Float32Array(P.length), s: new Float32Array(P.length), y: null, br: null, ra: 0, rb: 0 };
    for (let k = 0; k < P.length; k++) { e.x[k] = P[k][0]; e.z[k] = P[k][1]; e.s[k] = k ? e.s[k - 1] + hyp(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]) : 0; }
    e.L = e.s[P.length - 1]; edges.push(e); if (SHUT.has(id)) { e.off = 1; continue; } nodes[a].e.push(id); nodes[b].e.push(id);
  }
  M.nodes = nodes; M.edges = edges;
  // Bridges: raise the deck over water with ramps on both sides.
  M.bridges = [];
  for (const [id, s0, s1] of META.bridges) {
    const e = edges[id], deck = e.c === 0 ? 6.4 : e.c === 1 ? 5 : 2.9, a = clamp(s0 - 4, 0, e.L), b = clamp(s1 + 4, 0, e.L);
    const ra = Math.min(e.c < 2 ? 85 : 34, a), rb = Math.min(e.c < 2 ? 85 : 34, e.L - b);
    const B = { e, a, b, ra, rb, deck, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 };
    (e.br || (e.br = [])).push(B); M.bridges.push(B);
    for (let k = 0; k < e.n; k++) { B.x0 = Math.min(B.x0, e.x[k]); B.x1 = Math.max(B.x1, e.x[k]); B.z0 = Math.min(B.z0, e.z[k]); B.z1 = Math.max(B.z1, e.z[k]); }
  }
  for (const e of edges) {
    e.y = new Float32Array(e.n);
    for (let k = 0; k < e.n; k++) e.y[k] = Math.max(ground(e.x[k], e.z[k]), e.br ? deckAt(e, e.s[k]) : -99);
  }
  // Junction radii: how far each road's own surface is covered by the junction.
  nodes.forEach((n, i) => {
    const arms = [];
    for (const id of n.e) {
      const e = edges[id];
      if (e.a === i) arms.push({ e, end: 0, ...dirAt(e, 0) });
      if (e.b === i) arms.push({ e, end: 1, ...dirAt(e, 1) });
    }
    arms.sort((p, q2) => p.ang - q2.ang); n.arms = arms; n.y = ground(n.x, n.z); n.c = Math.min(...arms.map(a => a.e.c)); n.hw = Math.max(...arms.map(a => a.e.hw));
    const k = arms.length;
    for (let a = 0; a < k; a++) {
      const A = arms[a]; let r = k === 1 ? 0 : A.e.hw * .4;
      if (k > 1) for (const o of [(a + 1) % k, (a + k - 1) % k]) {
        if (o === a) continue;
        const B = arms[o]; let f = Math.abs(((B.ang - A.ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI); f = Math.max(f, .32);
        if (f < 3.0) r = Math.max(r, (B.e.hw + A.e.hw * Math.cos(f)) / Math.sin(f));
      }
      if (k > 2) r += A.e.c < 3 ? 2.2 : 1.1;
      r = clamp(r, 0, 24); A.r = r; if (A.end) A.e.rb = r; else A.e.ra = r;
    }
  });
  for (const e of edges) { const t = e.ra + e.rb; if (t > e.L * .9) { const f = e.L * .9 / t; e.ra *= f; e.rb *= f; } }
  for (const n of nodes) for (const A of n.arms) A.r = A.end ? A.e.rb : A.e.ra;
  // Spatial index of road segments: id = edge * 4096 + segment
  M.rg = new Grid(M.X0, M.Z0, 11200, 11400, 32);
  for (const e of edges) if (!e.off) for (let k = 0; k < e.n - 1; k++) M.rg.addBox(e.x[k], e.z[k], e.x[k + 1], e.z[k + 1], e.id * 4096 + k);
}
function dirAt(e, end) {
  // average direction over the first ~7 m, pointing away from the node
  const i0 = end ? e.n - 1 : 0, st = end ? -1 : 1; let k = i0 + st;
  while (k + st >= 0 && k + st < e.n && hyp(e.x[k] - e.x[i0], e.z[k] - e.z[i0]) < 7) k += st;
  const dx = e.x[k] - e.x[i0], dz = e.z[k] - e.z[i0], l = hyp(dx, dz) || 1;
  return { dx: dx / l, dz: dz / l, ang: Math.atan2(dz, dx) };
}
export function deckAt(e, s) {
  let y = -99;
  for (const b of e.br) {
    if (s < b.a - b.ra || s > b.b + b.rb) continue;
    const k = s < b.a ? smooth(b.a - b.ra, b.a, s) : s > b.b ? 1 - smooth(b.b, b.b + b.rb, s) : 1;
    const ga = ground(...ptArr(e, b.a - b.ra)), gb = ground(...ptArr(e, b.b + b.rb));
    y = Math.max(y, lerp(s < (b.a + b.b) / 2 ? ga : gb, b.deck, k));
  }
  return y;
}
const ptArr = (e, s) => { const o = edgeAt(e, s, _p); return [o.x, o.z]; };
const _p = {};
// Position, direction and height at arclength s along an edge.
export function edgeAt(e, s, o) {
  s = clamp(s, 0, e.L); let lo = 0, hi = e.n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (e.s[m] <= s) lo = m; else hi = m; }
  const l = e.s[hi] - e.s[lo] || 1, t = (s - e.s[lo]) / l;
  o.x = lerp(e.x[lo], e.x[hi], t); o.z = lerp(e.z[lo], e.z[hi], t); o.tx = (e.x[hi] - e.x[lo]) / l; o.tz = (e.z[hi] - e.z[lo]) / l;
  o.y = e.y ? lerp(e.y[lo], e.y[hi], t) : 0; o.k = lo; return o;
}
// Nearest road to a point. Returns {e, s, d (signed lateral), dist, tx, tz} or null.
export function nearRoad(x, z, r = 40, maxClass = 3, o = {}) {
  let best = r * r; o.e = null;
  M.rg.near(x, z, r, v => {
    const e = M.edges[(v / 4096) | 0], k = v & 4095; if (e.c > maxClass) return;
    const ax = e.x[k], az = e.z[k], dx = e.x[k + 1] - ax, dz = e.z[k + 1] - az, l2 = dx * dx + dz * dz || 1e-6, t = sat(((x - ax) * dx + (z - az) * dz) / l2);
    const px = ax + dx * t - x, pz = az + dz * t - z, d = px * px + pz * pz;
    if (d < best) { best = d; const l = Math.sqrt(l2); o.e = e; o.s = e.s[k] + t * l; o.tx = dx / l; o.tz = dz / l; o.px = x + px; o.pz = z + pz; o.d = (x - o.px) * dz / l - (z - o.pz) * dx / l; }
  });
  if (!o.e) return null; o.dist = Math.sqrt(best); return o;
}
// Smallest clearance between a point and any road surface (negative = on the road).
export function roadClear(x, z, r = 24, skip = -1) {
  let best = r;
  M.rg.near(x, z, r + 8, v => {
    const id = (v / 4096) | 0; if (id === skip) return;
    const e = M.edges[id], k = v & 4095, ax = e.x[k], az = e.z[k], dx = e.x[k + 1] - ax, dz = e.z[k + 1] - az, t = sat(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1e-6));
    const d = hyp(ax + dx * t - x, az + dz * t - z) - e.hw; if (d < best) best = d;
  });
  return best;
}
// Surface height for something at height y: bridge decks count only from above. Once world/top.js is ready this is the height of what is drawn.
export function surface(x, z, y = 1e3) {
  if (M.top) return M.top(x, z, y);
  let g = ground(x, z); if (M.decks) for (const d of M.decks) { const dx = x - d.x, dz = z - d.z; if (dx * dx + dz * dz > 6e4) continue; const s = Math.sin(d.h), c = Math.cos(d.h); if (Math.abs(dx * c - dz * s) < d.hw && Math.abs(dx * s + dz * c) < d.hd && d.top > g) g = d.top; }
  for (const b of M.bridges) {
    if (x < b.x0 - 9 || x > b.x1 + 9 || z < b.z0 - 9 || z > b.z1 + 9) continue;
    const e = b.e; let bd = 1e9, bs = 0;
    for (let k = 0; k < e.n - 1; k++) {
      const ax = e.x[k], az = e.z[k], dx = e.x[k + 1] - ax, dz = e.z[k + 1] - az, t = sat(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1e-6)), d = hyp(ax + dx * t - x, az + dz * t - z);
      if (d < bd) { bd = d; bs = e.s[k] + t * hyp(dx, dz); }
    }
    if (bd < e.hw + 1.1 && bs >= b.a - b.ra && bs <= b.b + b.rb) { const h = deckAt(e, bs); if (y > h - 2.2 && h > g) g = h; }
  }
  return g;
}

// ---------------------------------------------------------------------------
// Buildings: struct-of-arrays plus a 128 m cell index.
function buildFootprints(D) {
  const n = D.bxz.length / 2, B = { n, x: new Float32Array(n), z: new Float32Array(n), w: new Float32Array(n), d: new Float32Array(n), a: new Float32Array(n), t: D.bdim.filter((_, i) => i % 4 === 3) };
  M.CELL = 128; M.bg = new Grid(M.X0, M.Z0, 11200, 11400, M.CELL);
  for (let i = 0; i < n; i++) {
    B.x[i] = M.X0 + D.bxz[i * 2] / 4; B.z[i] = M.Z0 + D.bxz[i * 2 + 1] / 4; B.w[i] = D.bdim[i * 4] / 2; B.d[i] = D.bdim[i * 4 + 1] / 2;
    B.a[i] = Math.PI / 2 - D.bdim[i * 4 + 2] / 256 * Math.PI * 2; M.bg.add(B.x[i], B.z[i], i);
  }
  M.B = B;
}
function buildRail() {
  const R = M.rail, e = { n: R.length, x: new Float32Array(R.length), z: new Float32Array(R.length), s: new Float32Array(R.length), y: new Float32Array(R.length), hw: 3 };
  R.forEach((p, i) => { e.x[i] = p[0]; e.z[i] = p[1]; e.s[i] = i ? e.s[i - 1] + hyp(p[0] - R[i - 1][0], p[1] - R[i - 1][1]) : 0; });
  e.L = e.s[e.n - 1];
  for (let i = 0; i < e.n; i++) e.y[i] = shore(e.x[i], e.z[i]) < 26 ? 6.6 : ground(e.x[i], e.z[i]) + .10;
  for (let p = 0; p < 9; p++) for (let i = 1; i < e.n - 1; i++) if (shore(e.x[i], e.z[i]) >= 26) e.y[i] = Math.max((e.y[i - 1] + 2 * e.y[i] + e.y[i + 1]) / 4, ground(e.x[i], e.z[i]) + .10);
  M.railE = e; M.railG = new Grid(M.X0, M.Z0, 11200, 11400, 64);
  for (let k = 0; k < e.n - 1; k++) M.railG.addBox(e.x[k], e.z[k], e.x[k + 1], e.z[k + 1], k);
}
export function railDist(x, z) {
  let b = 60; const e = M.railE;
  M.railG.near(x, z, 60, k => { const ax = e.x[k], az = e.z[k], dx = e.x[k + 1] - ax, dz = e.z[k + 1] - az, t = sat(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); b = Math.min(b, hyp(ax + dx * t - x, az + dz * t - z)); });
  return b;
}

// Shortest drivable route between two points (A* over the road graph). Returns [[x,z],...]
export function route(ax, az, bx, bz, big = false) {
  const A = nearRoad(ax, az, 600, 3, {}), B = nearRoad(bx, bz, 600, 3, {}); if (!A || !B) return null;
  if (A.e === B.e) return clip(A.e, A.s, B.s);
  const N = M.nodes, g = new Map(), from = new Map(), open = [], W = big ? [.8, 1, 1.8, 12] : [.8, 1, 1.3, 2.3];
  const push = (n, c, f) => { if (c < (g.get(n) ?? 1e18)) { g.set(n, c); from.set(n, f); const p = c + hyp(N[n].x - B.px, N[n].z - B.pz) * .8; let i = open.length; open.push([p, n, c]); while (i) { const j = (i - 1) >> 1; if (open[j][0] <= open[i][0]) break; [open[i], open[j]] = [open[j], open[i]]; i = j; } } };
  const pop = () => { const t = open[0], l = open.pop(); if (open.length) { open[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= open.length) break; if (c + 1 < open.length && open[c + 1][0] < open[c][0]) c++; if (open[i][0] <= open[c][0]) break; [open[i], open[c]] = [open[c], open[i]]; i = c; } } return t; };
  push(A.e.a, A.s * W[A.e.c], null); push(A.e.b, (A.e.L - A.s) * W[A.e.c], null);
  let end = -1, bestEnd = 1e18, it = 0;
  while (open.length && it++ < 9000) {
    const [p, n, c] = pop(); if (p > bestEnd) break; if (c > g.get(n)) continue;
    if (n === B.e.a && c + B.s < bestEnd) { bestEnd = c + B.s; end = n; }
    if (n === B.e.b && c + B.e.L - B.s < bestEnd) { bestEnd = c + B.e.L - B.s; end = n; }
    for (const id of N[n].e) { const e = M.edges[id], m = e.a === n ? e.b : e.a; push(m, c + e.L * W[e.c], [n, id]); }
  }
  if (end < 0) return null;
  const seq = []; let n = end; while (from.get(n)) { const [p, id] = from.get(n); seq.push([id, p, n]); n = p; } seq.reverse();
  let out = clip(A.e, A.s, n === A.e.a ? 0 : A.e.L);
  for (const [id, p] of seq) { const e = M.edges[id]; out = out.concat(e.a === p ? clip(e, 0, e.L) : clip(e, e.L, 0)); }
  return out.concat(clip(B.e, end === B.e.a ? 0 : B.e.L, B.s));
}
function clip(e, s0, s1) {
  const o = [], p = {}; edgeAt(e, s0, p); o.push([p.x, p.z]);
  if (s0 < s1) { for (let k = 0; k < e.n; k++) if (e.s[k] > s0 + .5 && e.s[k] < s1 - .5) o.push([e.x[k], e.z[k]]); }
  else for (let k = e.n - 1; k >= 0; k--) if (e.s[k] < s0 - .5 && e.s[k] > s1 + .5) o.push([e.x[k], e.z[k]]);
  edgeAt(e, s1, p); o.push([p.x, p.z]); return o;
}
