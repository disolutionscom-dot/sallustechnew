// Draws every vehicle with a couple of calls per type, and holds the driving physics.
import * as THREE from '../../vendor/three.module.js';
import { VEH, PAINTS, buildVehicles, buildAtlas } from './models.js';
import { vehicleMaterial } from '../world/materials.js';
import { lin } from '../world/geo.js';
import { surface, nearRoad, shore, ground } from '../world/map.js';
import { clamp, lerp, sat, damp, wrapPi, hyp, TAU, rng } from '../util.js';

let UID = 1; const R = rng(991);
export function makeVehicle(k, x, z, h, o = {}) {
  const d = VEH[k], P = PAINTS[d.paint], c = d.tint ? lin(d.tint) : lin(o.paint || P[(R() * P.length) | 0]);
  return { id: UID++, k, d, x, z, y: o.y ?? surface(x, z), h, vx: 0, vz: 0, vy: 0, w: 0, pitch: 0, roll: 0, bp: 0, br: 0, steer: 0, spin: 0, sus: 0, air: false, mode: o.mode || 'parked', c, lit: [0, 0, 0, 0], driver: null, pax: [], hp: 100, t: 0, vf: 0, ...o };
}
export const fwd = v => [Math.sin(v.h), Math.cos(v.h)];

export class Fleet {
  constructor(scene, q) {
    this.q = q; this.list = []; const at = buildAtlas(), { G, W } = buildVehicles(); this.mat = vehicleMaterial(at); this.B = {}; this.W = {}; this.scene = scene;
    const mk = (g, cap, wheel) => { const p = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3), l = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); p.setUsage(THREE.DynamicDrawUsage); l.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iPaint', p); g.setAttribute('iLit', l); const m = new THREE.InstancedMesh(g, this.mat, cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); return { m, p, l, cap, n: 0 }; };
    for (const k in G) this.B[k] = mk(G[k], VEH[k].big ? 18 : 40); for (const k in W) this.W[k] = mk(W[k], k === 'car' ? 420 : 200, true);
  }
  add(v) { this.list.push(v); return v; }
  remove(v) { const i = this.list.indexOf(v); if (i >= 0) this.list.splice(i, 1); v.gone = true; }
  matrix(v, o) { _e.set(v.pitch + v.bp, v.h, v.roll + v.br, 'YXZ'); _q.setFromEuler(_e); return o.compose(_p.set(v.x, v.y + v.sus, v.z), _q, _1); }
  render(cam, night) {
    for (const k in this.B) this.B[k].n = 0; for (const k in this.W) this.W[k].n = 0; const e = cam.matrixWorld.elements, fx = -e[8], fy = -e[9], fz = -e[10], cx = cam.position.x, cy = cam.position.y, cz = cam.position.z, far = this.q.view * .55;
    for (const v of this.list) {
      const dx = v.x - cx, dz = v.z - cz, d = hyp(dx, dz); if (d > far || (d > 45 && dx * fx + (v.y - cy) * fy + dz * fz < -8)) continue; const b = this.B[v.k]; if (b.n >= b.cap) continue; this.matrix(v, _m); b.m.setMatrixAt(b.n, _m); const o = b.n * 3, q = b.n * 4; b.p.array[o] = v.c[0] + (v.id * 7 % 13 & 3) * 2; b.p.array[o + 1] = v.c[1]; b.p.array[o + 2] = v.c[2]; b.l.array[q] = v.lit[0]; b.l.array[q + 1] = v.lit[1]; b.l.array[q + 2] = v.lit[2]; b.l.array[q + 3] = v.lit[3]; b.n++;
      if (d < 150) for (const w of v.d.wheels) { const W = this.W[w.t]; if (W.n >= W.cap) continue; _e.set(v.spin / (w.y || .3), w.st ? v.steer : 0, 0, 'YXZ'); _q.setFromEuler(_e); _m2.compose(_p.set(w.x, w.y - v.sus, w.z), _q, _s.set(w.s, w.s, w.s)); _m2.premultiply(_m); W.m.setMatrixAt(W.n++, _m2); }
    }
    for (const S of [this.B, this.W]) for (const k in S) { const b = S[k]; b.m.count = b.n; b.m.visible = b.n > 0; if (b.n) { b.m.instanceMatrix.clearUpdateRanges(); b.m.instanceMatrix.addUpdateRange(0, b.n * 16); b.m.instanceMatrix.needsUpdate = true; if (S === this.B) { b.p.needsUpdate = true; b.l.needsUpdate = true; } } }
  }
}
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _1 = new THREE.Vector3(1, 1, 1), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();

// ---------------------------------------------------------------- driving model
const _n = {};
export function drive(v, inp, dt) {
  const d = v.d; let s = Math.sin(v.h), c = Math.cos(v.h); let vf = v.vx * s + v.vz * c, vl = v.vx * c - v.vz * s; const sp = Math.abs(vf);
  // surface: roads grip best, sand drags
  v.rt = (v.rt || 0) - dt; if (v.rt <= 0) { v.rt = .12; const n = nearRoad(v.x, v.z, 22, 3, _n); v.onroad = !!n && n.dist < n.e.hw + .9; v.edge = n ? n.e : null; const sh = shore(v.x, v.z); v.sand = !v.onroad && sh < 70 && sh > -40 && ground(v.x, v.z) < 4; v.sea = ground(v.x, v.z) < -.55 && v.y < .4; }
  const grip = d.grip * (v.onroad ? 1 : v.sand ? .62 : .78) * (inp.wet ? .84 : 1), drag = v.onroad ? 0 : v.sand ? 2.2 : 1.1; let a = 0; const thr = inp.thr;
  if (!v.air) {
    if (thr > 0) a = vf < -.6 ? d.brake * thr : d.acc * thr * Math.max(0, 1 - Math.pow(sat(vf / d.vmax), 1.7)) * (vf < 4 ? 1.12 : 1);
    else if (thr < 0) a = vf > .6 ? d.brake * thr : d.acc * .6 * thr * Math.max(0, 1 - sat(-vf / Math.max(3.4, d.vmax * .24)));
    else a = -Math.sign(vf) * Math.min(sp / dt, 1.0 + sp * .035); if (inp.hand) a -= Math.sign(vf) * Math.min(sp / dt, d.brake * .62); a -= Math.sign(vf) * Math.min(sp / dt, drag * sat(sp / 5)); a += 9.8 * Math.sin(v.pitch) * .7; if (v.sea) a -= vf * 2.5;
    vf += a * dt; if (thr === 0 && Math.abs(vf) < .08) vf = 0;
    const lim = d.steer / (1 + sp * sp / (d.two ? 210 : 260) + sp * .035), tgt = -inp.steer * lim, rate = Math.abs(tgt) < Math.abs(v.steer) || Math.sign(tgt) !== Math.sign(v.steer) ? 5.2 : 2.9; v.steer += clamp(tgt - v.steer, -rate * dt, rate * dt);
    let wd = vf * Math.tan(v.steer) / d.wb; const wl = grip * 1.12 / Math.max(sp, 2.5); wd = clamp(wd, -wl, wl); if (inp.hand && sp > 5) wd *= 1.55; v.w += (wd - v.w) * (1 - Math.exp(-dt * (inp.hand ? 4 : 9)));
    const f = grip * (inp.hand && sp > 5 ? .3 : 1.5) * dt; v.slip = Math.abs(vl); vl -= clamp(vl, -f, f); v.skid = v.slip > 2.4 || (inp.hand && sp > 6) || (thr < 0 && vf > 9 && !inp.soft);
  }
  v.h = wrapPi(v.h + v.w * dt); s = Math.sin(v.h); c = Math.cos(v.h); v.vx = vf * s + vl * c; v.vz = vf * c - vl * s; v.vf = vf; v.acc = a; settle(v, dt, a, vf);
}
// ride height, slope and body movement
export function settle(v, dt, a = 0, vf = 0) {
  v.x += v.vx * dt; v.z += v.vz * dt; const d = v.d, s = Math.sin(v.h), c = Math.cos(v.h), l = d.wb * .5, t = d.two ? .25 : d.hw * .8, Y = v.y + 1.1;
  const F = surface(v.x + s * l, v.z + c * l, Y), B = surface(v.x - s * l, v.z - c * l, Y), L = surface(v.x + c * t, v.z - s * t, Y), Rr = surface(v.x - c * t, v.z + s * t, Y), g = (F + B + L + Rr) / 4, sp = Math.abs(vf);
  const vyG = (g - v.y) / Math.max(dt, .004); if (v.air) { v.vy -= 9.8 * dt; v.y += v.vy * dt; if (v.y <= g) { v.land = -v.vy; v.y = g; v.air = false; v.susV = v.vy * .35; v.vy = 0; } } else if (sp > 11 && v.y + v.vy * dt - 6 * dt * dt > g + .05) { v.air = true; v.y += v.vy * dt; } else { v.vy = clamp(vyG, -6, 6); v.y = Math.abs(g - v.y) > .8 ? g : lerp(v.y, g, 1 - Math.exp(-dt * 22)); }
  if (!v.air) { v.pitch = damp(v.pitch, Math.atan2(B - F, d.wb), 14, dt); v.gr = damp(v.gr || 0, Math.atan2(L - Rr, 2 * t), 12, dt); } else v.pitch = damp(v.pitch, .06, 1, dt);
  if (d.two) { v.lean = damp(v.lean || 0, clamp(-Math.atan(vf * v.w / 9.8) * 1.05, -.82, .82), 9, dt); v.roll = v.lean + (sp < .4 && !v.driver && v.mode !== 'player' ? .17 : 0); v.bp = 0; } else { v.roll = v.gr; v.br = damp(v.br, clamp(vf * v.w * d.roll * .16, -.16, .16), 7, dt); v.bp = damp(v.bp, clamp(-a * d.roll * .14, -.07, .07), 6, dt); }
  v.susV = (v.susV || 0) + (-v.sus * 130 - (v.susV || 0) * 11) * dt; v.sus = clamp(v.sus + v.susV * dt, -.12, .1); if (!v.onroad && sp > 3) v.susV += (Math.sin(v.x * 2.1) + Math.sin(v.z * 2.7)) * sp * .02 * dt * 20; v.spin += vf * dt;
}

// ---------------------------------------------------------------- collisions (oriented boxes in plan view)
const O = {};
// separation of box A from box B; returns push-out normal for A or null
export function hitBox(ax, az, ah, ahw, ahl, b) {
  const as = Math.sin(ah), ac = Math.cos(ah), dx = ax - b.x, dz = az - b.z; let best = 1e9, nx = 0, nz = 0; const A = [[ac, -as], [as, ac]], B = [[b.c, -b.s], [b.s, b.c]];
  for (const [X, Z] of [A[0], A[1], B[0], B[1]]) { const ra = ahw * Math.abs(A[0][0] * X + A[0][1] * Z) + ahl * Math.abs(A[1][0] * X + A[1][1] * Z), rb = b.hw * Math.abs(B[0][0] * X + B[0][1] * Z) + b.hd * Math.abs(B[1][0] * X + B[1][1] * Z), p = dx * X + dz * Z, o = ra + rb - Math.abs(p); if (o <= 0) return null; if (o < best) { best = o; const s = p < 0 ? -1 : 1; nx = X * s; nz = Z * s; } }
  O.nx = nx; O.nz = nz; O.d = best; return O;
}
export function hitCircle(ax, az, ah, ahw, ahl, x, z, r) {
  const s = Math.sin(ah), c = Math.cos(ah), dx = x - ax, dz = z - az, lx = dx * c - dz * s, lz = dx * s + dz * c, qx = clamp(lx, -ahw, ahw), qz = clamp(lz, -ahl, ahl); let ex = lx - qx, ez = lz - qz, d = hyp(ex, ez); if (d > r) return null;
  if (d < 1e-4) { const px = ahw - Math.abs(lx), pz = ahl - Math.abs(lz); if (px < pz) { ex = Math.sign(lx) || 1; ez = 0; d = -px; } else { ex = 0; ez = Math.sign(lz) || 1; d = -pz; } O.d = r - d; } else { ex /= d; ez /= d; O.d = r - d; } O.nx = -(ex * c + ez * s); O.nz = -(-ex * s + ez * c); return O;
}
const corner = (v, nx, nz) => { // support point of v facing -n
  const s = Math.sin(v.h), c = Math.cos(v.h), a = nx * c - nz * s, b = nx * s + nz * c, lx = Math.abs(a) < .12 ? 0 : -Math.sign(a) * v.d.hw, lz = Math.abs(b) < .12 ? 0 : -Math.sign(b) * v.d.hl; return [lx * c + lz * s, -lx * s + lz * c];
};
// bounce off something solid; returns impact speed
export function bounce(v, nx, nz, depth, e = .18) {
  v.x += nx * depth; v.z += nz * depth; const [rx, rz] = corner(v, nx, nz), I = v.d.hl * v.d.hl * .55 + .4, cx = v.vx + v.w * rz, cz = v.vz - v.w * rx, vn = cx * nx + cz * nz; if (vn >= 0) return 0; const k = rz * nx - rx * nz, j = -(1 + e) * vn / (1 + k * k / I); v.vx += nx * j; v.vz += nz * j; v.w += clamp(k * j / I, -2.2, 2.2) * .7; const tx = -nz, tz = nx, vt = v.vx * tx + v.vz * tz, fr = clamp(vt, -.22 * j, .22 * j); v.vx -= tx * fr; v.vz -= tz * fr; return -vn;
}
// two vehicles; returns impact speed
export function clash(a, b) {
  const s = Math.sin(b.h), c = Math.cos(b.h), H = hitBox(a.x, a.z, a.h, a.d.hw, a.d.hl, { x: b.x, z: b.z, hw: b.d.hw, hd: b.d.hl, c, s }); if (!H || Math.abs(a.y - b.y) > 2.2) return -1; const { nx, nz, d } = H, ma = a.d.mass, mb = b.d.mass * (b.mode === 'parked' ? 1.4 : 1), t = ma + mb; a.x += nx * d * mb / t; a.z += nz * d * mb / t; b.x -= nx * d * ma / t; b.z -= nz * d * ma / t;
  const [rx, rz] = corner(a, nx, nz), px = a.x + rx, pz = a.z + rz, qx = px - b.x, qz = pz - b.z, vn = (a.vx + a.w * rz - b.vx - b.w * qz) * nx + (a.vz - a.w * rx - b.vz + b.w * qx) * nz; if (vn >= 0) return 0; const Ia = ma * (a.d.hl * a.d.hl * .55 + .3), Ib = mb * (b.d.hl * b.d.hl * .55 + .3), ka = rz * nx - rx * nz, kb = qz * nx - qx * nz, j = -1.25 * vn / (1 / ma + 1 / mb + ka * ka / Ia + kb * kb / Ib); a.vx += nx * j / ma; a.vz += nz * j / ma; b.vx -= nx * j / mb; b.vz -= nz * j / mb; a.w += clamp(ka * j / Ia, -2.4, 2.4) * .7; b.w -= clamp(kb * j / Ib, -3, 3) * .8; return -vn;
}
// free-rolling body after a knock: friction brings it to rest
export function coast(v, dt) {
  const s = Math.sin(v.h), c = Math.cos(v.h); let vf = v.vx * s + v.vz * c, vl = v.vx * c - v.vz * s; const g = v.d.grip; vf -= clamp(vf, -3.2 * dt, 3.2 * dt); vl -= clamp(vl, -g * .75 * dt, g * .75 * dt); v.w *= Math.exp(-dt * 2.6); v.h = wrapPi(v.h + v.w * dt); const s2 = Math.sin(v.h), c2 = Math.cos(v.h); v.vx = vf * s2 + vl * c2; v.vz = vf * c2 - vl * s2; v.vf = vf; settle(v, dt, 0, vf); return hyp(v.vx, v.vz);
}
