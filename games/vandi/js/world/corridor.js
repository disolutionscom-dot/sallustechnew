// The Kannur to Azhikkal bus road as one continuous line: distance along it, side of it,
// and which map roads belong to it. Everything on the route is placed with these helpers.
import M, { route, nearRoad, fromLatLon, edgeAt } from './map.js';
import { STOPS } from '../data/route.js';
import { Grid, hyp, sat, lerp } from '../util.js';

export const RT = { P: [], cum: [0], L: 0, stops: [], edges: new Map(), zebras: [] };
const MAIN = /Azhikkal/;

export function buildCorridor() {
  // each stop is pinned to the main road beside it
  const pin = STOPS.map((s, i) => { const [x, z] = fromLatLon(...(s.pin || [s.lat, s.lon])); let best = null; if (i > 1 && !(s.pin && s.pin[2])) M.rg.near(x, z, 60, v => { const e = M.edges[(v / 4096) | 0], k = v & 4095; if (!MAIN.test(e.name)) return; const dx = e.x[k + 1] - e.x[k], dz = e.z[k + 1] - e.z[k], t = sat(((x - e.x[k]) * dx + (z - e.z[k]) * dz) / (dx * dx + dz * dz || 1e-6)), X = e.x[k] + dx * t, Z = e.z[k] + dz * t, d = hyp(X - x, Z - z); if (!best || d < best[2]) best = [X, Z, d]; }); if (!best) { const n = nearRoad(x, z, 80, s.pin ? 3 : 1, {}); best = [n.px, n.pz, n.dist]; } return best; });
  let P = []; for (let i = 1; i < pin.length; i++) { const w = route(pin[i - 1][0], pin[i - 1][1], pin[i][0], pin[i][1], true) || []; for (const p of w) { const q = P[P.length - 1]; if (!q || hyp(p[0] - q[0], p[1] - q[1]) > .2) P.push(p); } }
  // drop any tiny there-and-back at a pinned stop
  for (let i = 1; i < P.length - 1;) { const a = P[i - 1], b = P[i], c = P[i + 1], d = (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]); if (d < 0 && Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) < Math.abs(d) * .3) { P.splice(i, 1); i = Math.max(1, i - 1); } else i++; }
  const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); RT.P = P; RT.cum = cum; RT.L = cum[cum.length - 1];
  RT.g = new Grid(M.X0, M.Z0, 11200, 11400, 64); for (let i = 0; i < P.length - 1; i++) RT.g.addBox(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], i);
  let last = 0; RT.stops = STOPS.map((s, i) => { const p = proj(pin[i][0], pin[i][1], 90, last - 5, last + 2600) || { s: last }; last = p.s; const o = { ...s, i, s: p.s }; const q = at(p.s, {}); o.x = q.x; o.z = q.z; o.tx = q.tx; o.tz = q.tz; return o; });
  for (const s of RT.stops) RT[s.id] = s;
  // which map roads make up the route, and how their own distance maps to ours
  const seen = new Map(); for (let i = 0; i < P.length - 1; i++) { const n = nearRoad((P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2, 3, 1, {}); if (!n) continue; const S = (cum[i] + cum[i + 1]) / 2, q = seen.get(n.e.id); if (!q) seen.set(n.e.id, [n.s, S, n.s, S, n.tx * (P[i + 1][0] - P[i][0]) + n.tz * (P[i + 1][1] - P[i][1])]); else { q[2] = n.s; q[3] = S; } }
  for (const [id, [a, A, b, B, d]] of seen) { const e = M.edges[id], dir = b !== a ? Math.sign((b - a) * (B - A)) || 1 : Math.sign(d) || 1; e.rt = { dir, s0: A - dir * a }; RT.edges.set(id, e); }
  // the same roads as a chain from end to end, with any short link between two junctions put back in
  const link = e => ({ e, dir: e.rt.dir, s: Math.min(along(e, 0), along(e, e.L)), t: Math.max(along(e, 0), along(e, e.L)) }), C = RT.chain = [...RT.edges.values()].map(link).sort((a, b) => a.s - b.s);
  for (let i = 0; i < C.length - 1; i++) { const a = C[i], b = C[i + 1], out = a.dir > 0 ? a.e.b : a.e.a, into = b.dir > 0 ? b.e.a : b.e.b; if (out === into) continue; const m = M.nodes[out].arms.find(q => !q.e.rt && (q.end ? q.e.a : q.e.b) === into); if (!m) continue; const dir = m.end ? -1 : 1; m.e.rt = { dir, s0: dir > 0 ? a.t : a.t + m.e.L }; RT.edges.set(m.e.id, m.e); C.splice(++i, 0, link(m.e)); }
  return RT;
}
// position and direction at distance s from the old bus stand
export function at(s, o = {}) {
  const { P, cum } = RT; s = Math.max(0, Math.min(RT.L - .001, s)); let lo = 0, hi = P.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
  const l = cum[hi] - cum[lo] || 1, t = (s - cum[lo]) / l, a = P[lo], b = P[hi]; o.x = lerp(a[0], b[0], t); o.z = lerp(a[1], b[1], t);
  // direction is eased across the bends so that walls and wires do not jump
  const u = P[Math.max(0, lo - 1)], v = P[Math.min(P.length - 1, hi + 1)]; let tx = b[0] - a[0], tz = b[1] - a[1]; const n = hyp(tx, tz) || 1; tx /= n; tz /= n; const w = t - .5, c = w < 0 ? u : v, d = w < 0 ? [a[0] - c[0], a[1] - c[1]] : [c[0] - b[0], c[1] - b[1]], m = hyp(...d); if (m > .01) { const k = Math.abs(w) * .9; tx += (d[0] / m - tx) * k * .5; tz += (d[1] / m - tz) * k * .5; }
  const q = hyp(tx, tz) || 1; o.tx = tx / q; o.tz = tz / q; o.s = s; return o;
}
// nearest point of the route: s along it, u to the left of it
export function proj(x, z, r = 60, lo = -1e9, hi = 1e9) {
  const { P, cum } = RT; let b = r * r, o = null; RT.g.near(x, z, r, i => { if (cum[i + 1] < lo || cum[i] > hi) return; const ax = P[i][0], az = P[i][1], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az, l2 = dx * dx + dz * dz || 1e-9, t = sat(((x - ax) * dx + (z - az) * dz) / l2), X = x - ax - dx * t, Z = z - az - dz * t, d = X * X + Z * Z; if (d < b) { b = d; const l = Math.sqrt(l2); o = { s: cum[i] + t * l, u: (X * dz - Z * dx) / l, d: Math.sqrt(d), tx: dx / l, tz: dz / l }; } }); return o;
}
// distance along the route of a point on one of its map roads
export const along = (e, s) => e.rt.s0 + e.rt.dir * s;
// half width of the tar at s
const _n = {};
export function half(s) { const p = at(s, _p), n = nearRoad(p.x, p.z, 6, 1, _n); return n ? n.e.hw : 3.75; }
const _p = {};

// ---- what the roadside is made of. Lists are filled by the stops themselves (see route.js).
RT.wide = []; RT.paths = []; RT.yards = [];
// open tar yards of the two bus stands
export const inYard = (x, z, g = 0) => RT.yards.some(y => { const dx = x - y.x, dz = z - y.z; return Math.abs(y.c * dx - y.s * dz) < y.hw + g && Math.abs(y.s * dx + y.c * dz) < y.hd + g; });
// width of the laterite shoulder at s on side sd (+1 left when leaving Kannur)
export function shoulder(s, sd) { let w = 2.3 + 1.1 * Math.sin(s * .031 + sd) * Math.sin(s * .0117 + 2 * sd); for (const q of RT.wide) if (q.sd === sd && s > q.a - 9 && s < q.b + 9) { const k = Math.min(1, (s - q.a + 9) / 9, (q.b + 9 - s) / 9); w = Math.max(w, w + (q.w - w) * k); } return w; }
// 0 none, 1 red pavers with a kerb, 2 concrete slabs
export function footpath(s, sd) { for (const q of RT.paths) if (q.sd === sd && s > q.a && s < q.b) return q.k; return 0; }
