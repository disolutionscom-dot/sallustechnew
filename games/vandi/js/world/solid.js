// What a body bumps into. Instead of guessing one box per house, the boxes are read off the real
// triangles: everything between knee and head height blocks the way, everything lower can be stood on.
import { hyp } from '../util.js';

export const STEP = .5, HEAD = 1.72;
const poly = new Float64Array(64), tmp = new Float64Array(64);
// cut a triangle (x,y,z triples in poly) to y >= a, or y <= a when up is false
function cut(n, a, up) { let m = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, y0 = poly[i * 3 + 1], y1 = poly[j * 3 + 1], in0 = up ? y0 >= a : y0 <= a, in1 = up ? y1 >= a : y1 <= a; if (in0) { tmp[m * 3] = poly[i * 3]; tmp[m * 3 + 1] = y0; tmp[m * 3 + 2] = poly[i * 3 + 2]; m++; } if (in0 !== in1) { const t = (a - y0) / (y1 - y0); tmp[m * 3] = poly[i * 3] + (poly[j * 3] - poly[i * 3]) * t; tmp[m * 3 + 1] = a; tmp[m * 3 + 2] = poly[i * 3 + 2] + (poly[j * 3 + 2] - poly[i * 3 + 2]) * t; m++; } } poly.set(tmp.subarray(0, m * 3)); return m; }

// src: { pos, idx, from, to } or a BufferGeometry. T = [cos, sin, x, z, y] takes the vertices back into the piece's own frame.
export function footprint(src, { cell = 0, lo = STEP, hi = HEAD, T = null, floors = true, fill = true } = {}) {
  const pos = src.pos || src.attributes.position.array, st = src.pos ? 3 : src.attributes.position.itemSize, idx = src.idx || (src.index ? src.index.array : null), from = src.from || 0, to = src.to ?? (idx ? idx.length : pos.length / st), V = new Float64Array(9);
  const get = (k, o) => { const i = (idx ? idx[k] : k) * st; let x = pos[i], y = pos[i + 1], z = pos[i + 2]; if (T) { x -= T[2]; z -= T[3]; y -= T[4]; const a = T[0] * x - T[1] * z; z = T[1] * x + T[0] * z; x = a; } V[o] = x; V[o + 1] = y; V[o + 2] = z; };
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = from; k < to; k += 3) { get(k, 0); get(k + 1, 3); get(k + 2, 6); const a = Math.min(V[1], V[4], V[7]), b = Math.max(V[1], V[4], V[7]); if (a > hi || b < .1) continue; for (let i = 0; i < 9; i += 3) { if (V[i] < x0) x0 = V[i]; if (V[i] > x1) x1 = V[i]; if (V[i + 2] < z0) z0 = V[i + 2]; if (V[i + 2] > z1) z1 = V[i + 2]; } }
  if (x1 < x0) return { w: [], f: [] }; const ext = Math.max(x1 - x0, z1 - z0), c = cell || (ext < 9 ? .1 : ext < 18 ? .14 : ext < 40 ? .2 : .3), pad = 3; x0 -= pad * c; z0 -= pad * c; const nx = Math.ceil((x1 - x0) / c) + pad, nz = Math.ceil((z1 - z0) / c) + pad, N = nx * nz, S = new Float32Array(N), F = new Float32Array(N);
  const mark = (A, n, h) => { // conservative fill of a flat polygon
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9, ar = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, x = (poly[i * 3] - x0) / c, z = (poly[i * 3 + 2] - z0) / c, X = (poly[j * 3] - x0) / c, Z = (poly[j * 3 + 2] - z0) / c; ar += x * Z - X * z; if (x < a0) a0 = x; if (x > a1) a1 = x; if (z < b0) b0 = z; if (z > b1) b1 = z; const m = Math.max(1, Math.ceil(hyp(X - x, Z - z) * 1.6)); for (let q = 0; q <= m; q++) { const u = Math.floor(x + (X - x) * q / m), v = Math.floor(z + (Z - z) * q / m), o = v * nx + u; if (u >= 0 && v >= 0 && u < nx && v < nz && A[o] < h) A[o] = h; } }
    if (Math.abs(ar) < 1.2) return; const sg = Math.sign(ar); for (let v = Math.max(0, Math.floor(b0)); v <= Math.min(nz - 1, b1); v++) for (let u = Math.max(0, Math.floor(a0)); u <= Math.min(nx - 1, a1); u++) { const px = u + .5, pz = v + .5; let ok = true; for (let i = 0; i < n && ok; i++) { const j = (i + 1) % n, x = (poly[i * 3] - x0) / c, z = (poly[i * 3 + 2] - z0) / c, X = (poly[j * 3] - x0) / c, Z = (poly[j * 3 + 2] - z0) / c; if (((X - x) * (pz - z) - (Z - z) * (px - x)) * sg < 0) ok = false; } if (ok) { const o = v * nx + u; if (A[o] < h) A[o] = h; } }
  };
  for (let k = from; k < to; k += 3) {
    get(k, 0); get(k + 1, 3); get(k + 2, 6); const a = Math.min(V[1], V[4], V[7]), b = Math.max(V[1], V[4], V[7]); if (a > hi || b < .1) continue; const ux = V[3] - V[0], uy = V[4] - V[1], uz = V[5] - V[2], vx = V[6] - V[0], vy = V[7] - V[1], vz = V[8] - V[2], ny = uz * vx - ux * vz, l = Math.hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx); if (l < 1e-7) continue;
    if (floors && b <= lo + .02 && Math.abs(ny) / l > .8) { for (let i = 0; i < 9; i++) poly[i] = V[i]; mark(F, 3, b); continue; } if (b < lo) continue; for (let i = 0; i < 9; i++) poly[i] = V[i]; let n = cut(3, lo, true); if (n > 2) n = cut(n, hi, false); if (n > 1) mark(S, n, b);
  }
  // anything a body cannot reach from outside counts as inside the walls
  if (fill) { const D = new Uint8Array(N), g = Math.max(1, Math.round(.16 / c)); for (let v = 0; v < nz; v++) for (let u = 0; u < nx; u++) if (S[v * nx + u] > 0) for (let q = -g; q <= g; q++) for (let p = -g; p <= g; p++) { const U = u + p, W = v + q; if (U >= 0 && W >= 0 && U < nx && W < nz) D[W * nx + U] = 1; } const R = new Uint8Array(N), Qe = new Int32Array(N); let h = 0, t = 0; const add = o => { if (!D[o] && !R[o]) { R[o] = 1; Qe[t++] = o; } }; for (let u = 0; u < nx; u++) { add(u); add((nz - 1) * nx + u); } for (let v = 0; v < nz; v++) { add(v * nx); add(v * nx + nx - 1); } while (h < t) { const o = Qe[h++], u = o % nx; if (u > 0) add(o - 1); if (u < nx - 1) add(o + 1); if (o >= nx) add(o - nx); if (o < N - nx) add(o + nx); }
    const near = new Uint8Array(N); for (let o = 0; o < N; o++) if (R[o]) { const u = o % nx, v = (o / nx) | 0; for (let q = -g; q <= g; q++) for (let p = -g; p <= g; p++) { const U = u + p, W = v + q; if (U >= 0 && W >= 0 && U < nx && W < nz) near[W * nx + U] = 1; } } for (let o = 0; o < N; o++) if (!near[o] && !S[o]) S[o] = 99; }
  const rects = (A, cls, out, min) => { const K = new Int16Array(N); for (let o = 0; o < N; o++) K[o] = cls(A[o], o); for (let v = 0; v < nz; v++) for (let u = 0; u < nx; u++) { const k = K[v * nx + u]; if (!k) continue; let w = 1; while (u + w < nx && K[v * nx + u + w] === k) w++; let h = 1; grow: while (v + h < nz) { for (let i = 0; i < w; i++) if (K[(v + h) * nx + u + i] !== k) break grow; h++; } let top = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = (v + j) * nx + u + i; K[o] = 0; if (A[o] > top) top = A[o]; } if (w * h * c * c < min) continue; out.push([x0 + (u + w / 2) * c, z0 + (v + h / 2) * c, w * c / 2, h * c / 2, top > 2 ? 99 : top]); } return out; };
  const w = rects(S, v => v <= 0 ? 0 : v > 2 ? 1 : 2 + Math.round(v * 6), [], .004), f = floors ? rects(F, (v, o) => v > .11 && S[o] <= 0 ? 1 + Math.round(v * 12) : 0, [], .05) : [];
  // boxes were rounded out to whole cells: take half a cell back on every side
  for (const q of w) { q[2] = Math.max(.03, q[2] - c * .3); q[3] = Math.max(.03, q[3] - c * .3); } return { w, f };
}

// put a footprint into the world: placement x, y, z, heading h and scale
export function place(fp, x, y, z, h, sx = 1, sy = 1, sz = 1, out = [], kind = 'b') {
  const c = Math.cos(h), s = Math.sin(h); for (const [L, fl] of [[fp.w, 0], [fp.f, 1]]) for (const [a, b, hw, hd, top] of L) { const lx = a * sx, lz = b * sz, H = top > 50 ? 99 : top * sy; out.push({ x: x + c * lx + s * lz, z: z - s * lx + c * lz, hw: hw * sx, hd: hd * sz, c, s, r: hyp(hw * sx, hd * sz), top: H, ty: H > 50 ? 1e9 : y + H, fl, kind }); } return out;
}

// a loose grid of colliders, 12 m to a square
const GS = 12;
export class Grid {
  constructor() { this.m = new Map(); this.n = 0; }
  add(o) { o.k = 0; for (let j = Math.floor((o.z - o.r) / GS); j <= Math.floor((o.z + o.r) / GS); j++) for (let i = Math.floor((o.x - o.r) / GS); i <= Math.floor((o.x + o.r) / GS); i++) { const k = j * 65536 + i; let l = this.m.get(k); if (!l) this.m.set(k, l = []); l.push(o); } }
  near(x, z, r, fn, stamp) { for (let j = Math.floor((z - r) / GS); j <= Math.floor((z + r) / GS); j++) for (let i = Math.floor((x - r) / GS); i <= Math.floor((x + r) / GS); i++) { const l = this.m.get(j * 65536 + i); if (l) for (const o of l) { if (o.k === stamp || o.off) continue; const dx = o.x - x, dz = o.z - z, R = o.r + r; if (dx * dx + dz * dz < R * R) { o.k = stamp; fn(o); } } } }
}
// how far a round body has to move to clear one collider; writes into hit.x, hit.z and returns true when it touches
export const hit = { x: 0, z: 0 };
export function touch(o, x, z, r) {
  const dx = x - o.x, dz = z - o.z; if (o.cyl) { const d = hyp(dx, dz) || .001, m = o.r + r - d; if (m <= 0) return false; hit.x = dx / d * m; hit.z = dz / d * m; return true; }
  const a = o.c * dx - o.s * dz, b = o.s * dx + o.c * dz, ax = Math.abs(a) - o.hw, bz = Math.abs(b) - o.hd; if (ax >= r || bz >= r) return false; let u = 0, v = 0;
  if (ax > 0 || bz > 0) { const p = Math.max(ax, 0), q = Math.max(bz, 0), d = hyp(p, q); if (d >= r) return false; const m = (r - d) / d; u = Math.sign(a) * p * m; v = Math.sign(b) * q * m; } else if (ax > bz) u = Math.sign(a || 1) * (r - ax); else v = Math.sign(b || 1) * (r - bz);
  hit.x = o.c * u + o.s * v; hit.z = -o.s * u + o.c * v; return true;
}
