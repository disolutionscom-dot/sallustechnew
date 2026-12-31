// Boats of the Kannur coast and backwaters: a wooden fishing vallam with an outboard motor and a thatched kettuvallam.
// Front is +z, left side is +x, and y = 0 is the water line.
import { Geo } from '../world/geo.js';
import { ground, surface } from '../world/map.js';
import { clamp, damp, lerp, sat, wrapPi, hyp } from '../util.js';

const col = (b, c, r = .6, m = 0) => b.raw(m, r, 0, 0, c), paint = b => b.raw(.02, .5, 1, 0, '#ffffff'), lamp = (b, k, c) => b.raw(0, .3, 0, k, c);
// skin between two cross-sections given as points from the keel up to the gunwale; s = 1 left side, -1 right side, out = seen from outside
const skin = (b, A, B, s, out = true) => { for (let j = 0; j < A.length - 1; j++) { const a = [s * A[j][0], A[j][1], A[j][2]], c = [s * B[j][0], B[j][1], B[j][2]], d = [s * B[j + 1][0], B[j + 1][1], B[j + 1][2]], e = [s * A[j + 1][0], A[j + 1][1], A[j + 1][2]]; (s > 0) === out ? b.quad(c, a, e, d) : b.quad(a, c, d, e); } };

// closes the open end of a hull: A is one side of the last cross-section, f = 1 at the bow
const cap = (b, A, f) => { for (let j = 0; j < A.length - 1; j++) { const p = A[j], q = A[j + 1], a = [-p[0], p[1], p[2]], c = [p[0], p[1], p[2]], d = [q[0], q[1], q[2]], e = [-q[0], q[1], q[2]]; f > 0 ? b.quad(a, c, d, e) : b.quad(c, a, e, d); } };

// ---- a planked canoe, tarred below, a painted band above, with nets, a fish crate and a motor on the stern
export function vallam() {
  const b = new Geo(), n = 14, L = 8.6, S = []; for (let i = 0; i <= n; i++) { const t = i / n, z = (t - .5) * L, w = .8 * Math.pow(Math.sin(Math.PI * clamp(t * .9 + .075, 0, 1)), .62), up = Math.pow(Math.max(0, t - .55) / .45, 2.4) * .95 + Math.pow(Math.max(0, .35 - t) / .35, 2.4) * .42; S.push({ z, w, k: -.3 + up * .72, g: .52 + up * .78, up }); }
  const pt = (q, x, y) => [x, y, q.z], hull = q => [pt(q, 0, q.k), pt(q, q.w * .55, q.k + .05), pt(q, q.w * .9, q.k + .24), pt(q, q.w, lerp(q.k + .24, q.g, .55))], band = q => [pt(q, q.w, lerp(q.k + .24, q.g, .55)), pt(q, q.w * 1.03, q.g - .06)], rail = q => [pt(q, q.w * 1.03, q.g - .06), pt(q, q.w * 1.06, q.g), pt(q, q.w * .95, q.g)], inn = q => [pt(q, q.w * .5, Math.max(.1, q.k + .2)), pt(q, q.w * .95, q.g)];
  for (let i = 0; i < n; i++) { const A = S[i], B = S[i + 1]; for (const s of [1, -1]) { col(b, '#2b2320', .8); skin(b, hull(A), hull(B), s); paint(b); skin(b, band(A), band(B), s); col(b, '#e9d9a6', .6); skin(b, rail(A), rail(B), s); col(b, '#8a6a45', .85); skin(b, inn(A), inn(B), s, false); } col(b, '#7a5c3c', .9); const a = Math.max(.1, A.k + .2), c = Math.max(.1, B.k + .2); b.quad([A.w * .5, a, A.z], [-A.w * .5, a, A.z], [-B.w * .5, c, B.z], [B.w * .5, c, B.z]); }
  col(b, '#2b2320', .8); for (const [q, f] of [[S[n], 1], [S[0], -1]]) { cap(b, hull(q), f); cap(b, band(q), f); }
  // ribs and seats
  col(b, '#6b4e32', .85); for (let i = 2; i < n - 1; i += 2) { const q = S[i]; for (const s of [1, -1]) b.quad([s * q.w * .5, .11, q.z - .04], [s * q.w * .94, q.g - .03, q.z - .04], [s * q.w * .94, q.g - .03, q.z + .04], [s * q.w * .5, .11, q.z + .04].map(v => v)); }
  col(b, '#a07a4c', .8); for (const z of [-2.9, -1.2, .7, 2.3]) { const w = .8 * Math.pow(Math.sin(Math.PI * ((z / L + .5) * .9 + .075)), .62); b.box(0, .36, z, w * 1.84, .05, .26); }
  // the prow: a painted eye and a garland, for luck
  for (const s of [1, -1]) { b.push().move(s * .5, .72, 3.18).ry(s * 1.18).rx(-.1); col(b, '#ffffff', .5); b.push().rx(Math.PI / 2).scale(1, 1, .6); b.cyl(0, .004, 0, .12, .12, .012, 14); b.pop(); col(b, '#17181a', .4); b.push().rx(Math.PI / 2); b.cyl(0, .018, 0, .05, .05, .01, 10); b.pop(); b.pop(); }
  for (let i = 0; i < 9; i++) { col(b, i % 2 ? '#f2a516' : '#e2571c', .8); const a = (i / 8 - .5) * 2.2; b.sphere(Math.sin(a) * .2, 1.42 - Math.cos(a) * .3, 4.02 - Math.cos(a) * .12, .055, 6, 4); }
  // nets, floats, a crate of the morning catch and an oar
  col(b, '#2d7f86', .95); b.sphere(.08, .16, 1.5, .52, 9, 5, .5); col(b, '#e2742a', .6); for (let i = 0; i < 7; i++) b.sphere(.08 + Math.cos(i * 2.4) * .36, .34 + (i % 3) * .035, 1.5 + Math.sin(i * 2.4) * .3, .065, 6, 4);
  col(b, '#2a6fc0', .5); b.box(-.05, .12, -.2, .74, .3, .5); for (let i = 0; i < 10; i++) { col(b, i % 3 ? '#b9c6cf' : '#8fa3b0', .25, .5); b.push().move(-.3 + (i % 5) * .125, .43, -.36 + (i / 5 | 0) * .26).ry(.4 + i).scale(1, .5, 2.6); b.sphere(0, 0, 0, .045, 6, 4); b.pop(); }
  col(b, '#b08a55', .8); b.push().move(.52, .5, .6).ry(.03).rx(Math.PI / 2 - .04); b.cyl(0, -1.7, 0, .025, .025, 3.1, 6); b.box(0, 1.4, 0, .17, .6, .03); b.pop();
  // outboard motor with its tiller
  const y = S[1].g; col(b, '#1b1d20', .35, .1); b.box(0, y - .02, -4.12, .34, .42, .36); col(b, '#c3161c', .4); b.box(0, y + .4, -4.12, .35, .07, .37); col(b, '#3a3e42', .5, .4); b.box(0, y - .95, -4.2, .1, .95, .16); b.box(0, y - 1.0, -4.2, .05, .2, .34); col(b, '#17181a', .6); b.push().move(0, y + .16, -3.92).rx(-.25); b.box(0, 0, .28, .05, .05, .62); b.pop(); return b;
}

// ---- kettuvallam: a long tarred hull of planks sewn with coir, and a house of bamboo matting on it
export function kettu() {
  const b = new Geo(), n = 20, L = 17.4, S = []; for (let i = 0; i <= n; i++) { const t = i / n, z = (t - .5) * L, w = 2.05 * Math.pow(Math.sin(Math.PI * clamp(t * .988 + .006, 0, 1)), .46), up = Math.pow(Math.max(0, t - .72) / .28, 2.2) * 1.5 + Math.pow(Math.max(0, .24 - t) / .24, 2.2) * 1.2; S.push({ z, w, k: -.55 + up * .75, g: .62 + up }); }
  const pt = (q, x, y) => [x, y, q.z], hull = q => [pt(q, 0, q.k), pt(q, q.w * .7, q.k + .06), pt(q, q.w * .97, q.k + .5), pt(q, q.w, q.g - .16)], rail = q => [pt(q, q.w, q.g - .16), pt(q, q.w * 1.04, q.g - .1), pt(q, q.w * 1.04, q.g), pt(q, q.w * .94, q.g)], inn = q => [pt(q, q.w * .94, .5), pt(q, q.w * .94, q.g)];
  for (let i = 0; i < n; i++) { const A = S[i], B = S[i + 1]; for (const s of [1, -1]) { col(b, i % 2 ? '#241d1a' : '#2a221e', .75); skin(b, hull(A), hull(B), s); col(b, '#6b4a2c', .7); skin(b, rail(A), rail(B), s); col(b, '#5a3f28', .85); if (Math.min(A.g, B.g) > .52) skin(b, inn(A), inn(B), s, false); } col(b, i % 2 ? '#8d6b46' : '#84633f', .85); b.quad([A.w * .94, .5, A.z], [-A.w * .94, .5, A.z], [-B.w * .94, .5, B.z], [B.w * .94, .5, B.z]); }
  // coir stitches along the planks, and a brass-tipped prow
  col(b, '#b79a68', .9); for (let i = 3; i < n - 2; i++) for (const s of [1, -1]) { const q = S[i]; b.box(s * (q.w * .985 + .012), .1, q.z, .02, .28, .03); } col(b, '#c79a3a', .3, .8); b.sphere(0, 2.98, 9.14, .1, 8, 6, 1.5); col(b, '#241d1a', .7); b.tube([[0, .1, 8.5], [0, 1.1, 8.72], [0, 2.1, 8.84], [0, 2.9, 9.12]], .1, 7, .05); b.tube([[0, .0, -8.55], [0, 1.0, -8.74], [0, 2.0, -8.95]], .1, 7, .06); cap(b, hull(S[n]), 1); cap(b, hull(S[0]), -1); cap(b, [...hull(S[n]).slice(-1), pt(S[n], S[n].w, S[n].g)], 1); cap(b, [...hull(S[0]).slice(-1), pt(S[0], S[0].w, S[0].g)], -1);
  // the house: arched matting with a window arch in each bay, ribs of cane outside
  const Z0 = -6.6, Z1 = 2.6, W = 1.92, m = 8, arch = (t, r = 1) => { const a = Math.PI * t; return [Math.cos(a) * W * r * (1 + .06 * Math.sin(a)), .5 + 1.15 + Math.sin(a) * 1.25 * r]; }, bay = (Z1 - Z0) / m, mats = ['#b3905a', '#a98650', '#b89662', '#a27f4b'];
  for (let i = 0; i < m; i++) { const z0 = Z0 + i * bay, z1 = z0 + bay; for (let j = 0; j < 8; j++) { const [x0, y0] = arch(j / 8), [x1, y1] = arch((j + 1) / 8); col(b, mats[(i + j) % 4], .95); b.quad([x0, y0, z1], [x0, y0, z0], [x1, y1, z0], [x1, y1, z1]); col(b, '#6f5735', .95); b.quad([x0 * .97, y0 - .03, z0], [x0 * .97, y0 - .03, z1], [x1 * .97, y1 - .03, z1], [x1 * .97, y1 - .03, z0]); }
    for (const s of [1, -1]) { const x = s * W, q = (a, c, d, e) => s > 0 ? b.quad(a, c, d, e) : b.quad(c, a, e, d), open = i % 2 === 1; col(b, mats[(i * 3) % 4], .95); if (!open) q([x, .5, z1], [x, .5, z0], [x, 1.65, z0], [x, 1.65, z1]); else { q([x, .5, z1], [x, .5, z0], [x, .98, z0], [x, .98, z1]); col(b, '#4a3420', .8); for (const y of [.98, 1.62]) b.box(x, y, (z0 + z1) / 2, .07, .06, bay); for (const z of [z0, z1]) b.box(x, .98, z, .07, .68, .07); col(b, '#c9463a', .9); q([x * .985, 1.0, z1 - .02], [x * .985, 1.0, z1 - .3], [x * .985, 1.62, z1 - .3], [x * .985, 1.62, z1 - .02]); } } }
  col(b, '#5d4427', .85); for (let i = 0; i <= m; i++) { const z = Z0 + i * bay, P = []; for (let j = 0; j <= 10; j++) { const [x, y] = arch(j / 10, 1.012); P.push([x, y, z]); } b.tube(P, .035, 5); } for (const t of [.12, .31, .5, .69, .88]) { const [x, y] = arch(t, 1.012); b.tube([[x, y, Z0 - .1], [x, y, Z1 + .1]], .03, 4); }
  for (const [z, f] of [[Z0, -1], [Z1, 1]]) { col(b, '#9c7a47', .95); const c = [0, 1.7, z]; for (let j = 0; j < 8; j++) { const [x0, y0] = arch(j / 8), [x1, y1] = arch((j + 1) / 8), a = [x0, y0, z], d = [x1, y1, z]; f > 0 ? b.tri(c, a, d) : b.tri(c, d, a); } for (const s of [1, -1]) { const p = [s * W, .5, z], q = [s * .55, .5, z], r = [s * .55, 1.7, z], t = [s * W, 1.65, z]; (s > 0) === (f > 0) ? b.quad(q, p, t, r) : b.quad(p, q, r, t); } col(b, '#1c1712', .9); f > 0 ? b.quad([-.55, .5, z - .01], [.55, .5, z - .01], [.55, 1.7, z - .01], [-.55, 1.7, z - .01]) : b.quad([.55, .5, z + .01], [-.55, .5, z + .01], [-.55, 1.7, z + .01], [.55, 1.7, z + .01]); }
  // the open lounge in front: a low roof on posts, cane chairs, a table with tender coconuts
  col(b, '#5d4427', .8); for (const s of [1, -1]) for (const z of [2.75, 4.5, 6.1]) b.box(s * 1.62, .5, z, .08, 1.95, .08); for (let i = 0; i < 6; i++) { const a = i / 6, c = (i + 1) / 6, X = t => (t * 2 - 1) * 1.9, Y = t => 2.42 + Math.sin(Math.PI * t) * .5; col(b, mats[i % 4], .95); b.quad([X(c), Y(c), 2.5], [X(a), Y(a), 2.5], [X(a), Y(a), 6.4], [X(c), Y(c), 6.4]); col(b, '#6f5735', .95); b.quad([X(a), Y(a) - .03, 2.5], [X(c), Y(c) - .03, 2.5], [X(c), Y(c) - .03, 6.4], [X(a), Y(a) - .03, 6.4]); }
  for (const [x, z, r] of [[1.0, 3.5, -1.2], [-1.0, 3.5, 1.2], [1.0, 4.9, -1.9]]) { b.push().move(x, .5, z).ry(r); col(b, '#a67c45', .85); b.box(0, .36, 0, .56, .07, .54); b.box(0, .4, -.26, .56, .55, .06); for (const s of [1, -1]) { b.box(s * .27, 0, .22, .05, .6, .05); b.box(s * .27, 0, -.24, .05, .6, .05); b.box(s * .27, .6, -.01, .06, .04, .54); } col(b, '#b8322a', .9); b.box(0, .43, .02, .48, .06, .44); b.pop(); }
  col(b, '#6b4a2c', .7); b.cyl(0, .5, 4.1, .34, .34, .5, 12); for (const [x, z] of [[-.13, 4.05], [.12, 4.0], [0, 4.22]]) { col(b, '#5f9a35', .6); b.sphere(x, 1.1, z, .11, 8, 6, 1.15); col(b, '#f0ead6', .7); b.cyl(x, 1.2, z, .045, .045, .02, 8); }
  // the helm in the bows, lamps, and pots of plants along the rail
  col(b, '#6b4a2c', .6); b.box(-.05, .5, 6.75, .7, .75, .34); b.push().move(-.05, 1.35, 6.55).rx(.35); const R = .33; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, c = (i + 1) / 12 * 6.2832; b.tube([[Math.cos(a) * R, Math.sin(a) * R, 0], [Math.cos(c) * R, Math.sin(c) * R, 0]], .022, 4); } for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; b.tube([[0, 0, 0], [Math.cos(a) * R, Math.sin(a) * R, 0]], .014, 4); } b.pop(); col(b, '#a67c45', .85); b.box(-.05, .5, 5.95, .52, .42, .4);
  for (const [x, z] of [[1.55, 6.15], [-1.55, 6.15]]) { lamp(b, 1, '#ffe2a0'); b.box(x, 2.1, z, .16, .22, .16); col(b, '#3a2a1a', .5); b.box(x, 2.32, z, .2, .04, .2); } lamp(b, 2, '#a51216'); b.box(0, 1.55, -8.0, .16, .12, .06);
  for (const [x, z] of [[1.62, 5.35], [-1.62, 5.35], [-1.55, 3.9]]) { col(b, '#b5563a', .8); b.cyl(x, .5, z, .13, .16, .26, 8); col(b, '#3f7f35', .9); b.sphere(x, .9, z, .2, 7, 5, 1.1); } return b;
}

export const BOATS = {
  vallam: { ml: 'മീൻ വള്ളം', en: 'Fishing boat', geo: vallam, paint: 'boat', hl: 4.3, hw: .84, h: 1.3, vmax: 8.2, acc: 1.9, turn: .82, grip: 1.5, draft: .34, mass: .7, snd: 'outb', cam: [8.6, 3.1], eye: [0, 1.25, -2.4], seat: [0, .5, -2.85, 'pax'], pax: [[0, .52, .72], [0, .52, 2.3]], wheels: [], wb: 5, roll: .05, brake: 2, steer: .5, open: true, boat: true },
  kettu: { ml: 'കെട്ടുവള്ളം', en: 'Kettuvallam houseboat', geo: kettu, paint: 'one', tint: '#ffffff', hl: 8.7, hw: 2.1, h: 3.1, vmax: 4.6, acc: .62, turn: .3, grip: .9, draft: .6, mass: 9, snd: 'tug', cam: [19, 6.4], eye: [-.05, 1.95, 5.8], seat: [-.05, .98, 5.98, 'car'], pax: [[1.0, .98, 3.5], [-1.0, .98, 3.5]], wheels: [], wb: 11, roll: .02, brake: .8, steer: .4, open: true, boat: true, big: true },
};

// ---------------------------------------------------------------- afloat
// W: the Water object, which knows the height of the swell. Throttle, a rudder that bites only when the boat is moving, slow astern
export function sail(v, inp, dt, W, world) {
  const d = v.d; let s = Math.sin(v.h), c = Math.cos(v.h), vf = v.vx * s + v.vz * c, vl = v.vx * c - v.vz * s; const thr = inp.thr || 0;
  const a = thr > 0 ? d.acc * thr * Math.max(0, 1 - (vf / d.vmax) ** 2) : thr < 0 ? (vf > .3 ? d.brake : d.acc * .55) * thr * Math.max(0, 1 - sat(-vf / (d.vmax * .28))) : 0; vf += a * dt; vf *= Math.exp(-dt * (thr ? .05 : .28)); vl *= Math.exp(-dt * d.grip);
  // the wash of the screw turns the boat even when it hardly moves
  v.steer = damp(v.steer, -(inp.steer || 0) * .5, 4, dt); const bite = clamp(Math.abs(vf) / (d.vmax * .45), 0, 1) * Math.sign(vf || 1) + (thr > 0 ? .28 * thr : 0), want = v.steer * 2 * d.turn * clamp(bite, -.6, 1); v.w += (want - v.w) * (1 - Math.exp(-dt * (d.big ? 1.1 : 2.4)));
  v.h = wrapPi(v.h + v.w * dt); s = Math.sin(v.h); c = Math.cos(v.h); v.vx = vf * s + vl * c; v.vz = vf * c - vl * s; v.vf = vf; v.acc = a; float(v, dt, W, world);
}
// bobbing on the swell, leaning into turns, and taking the ground where it is shallow. Also for boats nobody is steering
export function float(v, dt, W, world) {
  const d = v.d; v.x += v.vx * dt; v.z += v.vz * dt; const s = Math.sin(v.h), c = Math.cos(v.h), l = d.hl * .72, w = d.hw * .8;
  // keep water under the keel: each corner that touches is pushed towards the deeper side
  let hit = 0; for (const [a, b] of [[0, d.hl], [0, -d.hl], [w, d.hl * .55], [-w, d.hl * .55], [w, -d.hl * .55], [-w, -d.hl * .55], [w, 0], [-w, 0]]) { const x = v.x + c * a + s * b, z = v.z - s * a + c * b, g = ground(x, z) + d.draft; if (g <= 0) continue; const gx = ground(x + 1.5, z) - ground(x - 1.5, z), gz = ground(x, z + 1.5) - ground(x, z - 1.5), q = hyp(gx, gz) || 1e-4, slope = Math.max(q / 3, .035), m = Math.min(g / slope, .5), nx = -gx / q, nz = -gz / q; v.x += nx * m; v.z += nz * m; const vn = v.vx * nx + v.vz * nz; if (vn < 0) { hit = Math.max(hit, -vn); v.vx -= nx * vn * 1.05; v.vz -= nz * vn * 1.05; v.w += clamp((b * (nx * c - nz * s) - a * (nx * s + nz * c)) * .02, -.05, .05); } }
  v.aground = hit; const H = (a, b) => W.height(v.x + c * a + s * b, v.z - s * a + c * b), F = H(0, l), B = H(0, -l), P = H(w, 0), Q = H(-w, 0), y = (F + B + P + Q) / 4, vf = v.vf || 0, t = v.bob = (v.bob ?? v.id * 1.7) + dt, k = d.big ? .35 : 1;
  v.y = damp(v.y, y + Math.sin(t * 1.35) * .025, 5, dt); v.pitch = damp(v.pitch, Math.atan2(B - F, 2 * l) * .85 + Math.sin(t * 1.05) * .012 * k - clamp(vf / d.vmax, 0, 1) * .045 * k, 3, dt); v.roll = damp(v.roll, Math.atan2(P - Q, 2 * w) * .55 + Math.sin(t * .82 + 1) * .022 * k + clamp(vf * v.w * .06, -.2, .2) * k, 2.6, dt); v.sus = v.bp = v.br = 0; v.air = false; v.onroad = false; v.spin += vf * dt; return hit;
}
// a boat adrift: way comes off it slowly
export function adrift(v, dt, W, world) { const k = Math.exp(-dt * .5); v.vx *= k; v.vz *= k; v.w *= Math.exp(-dt * .9); v.h = wrapPi(v.h + v.w * dt); v.vf = v.vx * Math.sin(v.h) + v.vz * Math.cos(v.h); return float(v, dt, W, world); }

// The nearest place to step ashore: dry land, a beach shallow enough to wade, or the top of a jetty. null when there is none
export function landing(v, reach, M, world) {
  const s = Math.sin(v.h), c = Math.cos(v.h); let best = null, bd = 1e9; for (let i = 0; i < 48; i++) { const a = i / 48 * 6.2832, dx = Math.sin(a), dz = Math.cos(a), e = Math.min(d2(v.d.hw, Math.abs(dx * c - dz * s)), d2(v.d.hl, Math.abs(dx * s + dz * c))); for (let q = .5; q <= reach; q += .6) { const r = e + q, x = v.x + dx * r, z = v.z + dz * r, g = surface(x, z, 3.2); if (g < -.75) continue; if (q >= bd) break; if (!world.room(x, z, .3, g)) continue; bd = q; best = [x, z, g]; break; } } return best;
}
const d2 = (a, b) => b < 1e-4 ? 1e9 : a / b;
