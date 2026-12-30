// Chase camera with collision, speed feel and a few driving views.
import * as THREE from '../../vendor/three.module.js';
import { surface } from '../world/map.js';
import { touch } from '../world/solid.js';
import { clamp, damp, lerp, wrapPi, hyp, sat } from '../util.js';
export class ChaseCam {
  constructor(cam, world) { this.cam = cam; this.world = world; this.yaw = 0; this.pitch = .16; this.d = 5; this.mode = 0; this.shake = 0; this.t = new THREE.Vector3(); this.fov = 62; this.roll = 0; this.k = 1; }
  update(dt, p, inp, look, free) {
    const v = p.v, idle = performance.now() - inp.lastLook > (inp.touch ? 1300 : 1500); this.yaw = wrapPi(this.yaw - look[0]); this.pitch = clamp(this.pitch + look[1], -.55, 1.25); const sp = v ? Math.abs(v.vf) : p.sp || 0; let D, H, tx, ty, tz;
    if (v) {
      const rev = v.vf < -2; if (idle && sp > 1.5) { const tgt = v.h + (rev && this.revT > .8 ? Math.PI : 0), rate = clamp(sp * .22, .6, 3.4); this.revT = rev ? (this.revT || 0) + dt : 0; this.yaw = wrapPi(this.yaw + wrapPi(tgt + Math.PI - this.yaw) * (1 - Math.exp(-rate * dt))); this.pitch = damp(this.pitch, .17, 1.6, dt); }
      [D, H] = v.d.cam; const m = this.mode; if (m === 1) { D *= 1.55; H *= 1.35; } if (m === 2) { // driver's eye
        const s = Math.sin(v.h), c = Math.cos(v.h), tri = v.k === 'auto' || v.k === 'goods' || v.k === 'eauto', e = v.k === 'tractor' ? [0, 2.25, -.3] : v.d.two ? [0, 1.62, .1] : v.d.big ? [-.42, 2.12, v.d.hl - .4] : tri ? [0, 1.44, 1.02] : [v.d.open ? -.38 : -.3, v.d.open ? 1.5 : 1.3, v.d.open ? .32 : .75]; this.cam.position.set(v.x + s * e[2] + c * e[0], v.y + v.sus + e[1], v.z + c * e[2] - s * e[0]); this.cam.rotation.order = 'YXZ'; const off = wrapPi(this.yaw - v.h - Math.PI); this.cam.rotation.set(-v.pitch - v.bp - (this.pitch - .17) * .9, v.h + Math.PI + off, v.d.two ? -v.roll * .55 : -(v.roll + v.br) * .8); this.setFov(70 + sat(sp / 40) * 10, dt); this.cam.updateMatrixWorld(); return; }
      D *= 1 + sat(sp / 45) * .16; tx = v.x; tz = v.z; ty = v.y + H * .62; this.roll = damp(this.roll, v.d.two ? clamp(v.roll * .16, -.09, .09) : clamp(v.w * sp * .0016, -.03, .03), 3, dt);
    } else { D = this.mode === 1 ? 5.2 : 3.5; H = 1.55; tx = p.x; ty = p.y + 1.48; tz = p.z; this.roll = damp(this.roll, 0, 5, dt); if (idle && sp > 2.4 && inp.touch) this.yaw = wrapPi(this.yaw + wrapPi(p.h + Math.PI - this.yaw) * (1 - Math.exp(-dt * .9))); }
    D *= 1 + inp.zoom; const k = v ? 14 : 18; this.t.x = damp(this.t.x, tx, k, dt); this.t.y = damp(this.t.y, ty, 9, dt); this.t.z = damp(this.t.z, tz, k, dt); if (hyp(this.t.x - tx, this.t.z - tz) > 9) this.t.set(tx, ty, tz); if (v) { this.t.x = lerp(this.t.x, tx, .7); this.t.z = lerp(this.t.z, tz, .7); }
    const cp = Math.cos(this.pitch), sx = Math.sin(this.yaw) * cp, sy = Math.sin(this.pitch), sz = Math.cos(this.yaw) * cp; const side = v ? 0 : -.42, ox = this.t.x - Math.cos(this.yaw) * side * -1, oz = this.t.z + Math.sin(this.yaw) * side * -1;
    // pull in when a wall is in the way
    let lim = D; for (let q = .5; q <= D; q += .3) { const x = ox + sx * q, y = this.t.y + sy * q, z = oz + sz * q; let hit = y < surface(x, z, y + 1) + .28; if (!hit) this.world.near(x, z, .3, c => { if (!hit && !c.fl && !(c.cyl && c.r < .3) && (c.ty == null || y < c.ty + .1) && (c.by == null || y > c.by - .1) && touch(c, x, z, .2)) hit = true; }); if (hit) { lim = Math.max(.9, q - .5); break; } } this.d = lim < this.d ? damp(this.d, lim, 22, dt) : damp(this.d, lim, 3.2, dt);
    const c = this.cam; c.position.set(ox + sx * this.d, this.t.y + sy * this.d, oz + sz * this.d); const gy = surface(c.position.x, c.position.z, c.position.y + 1) + .32; if (c.position.y < gy) c.position.y = gy; if (this.shake > .001) { this.shake *= Math.exp(-dt * 6); c.position.x += (Math.random() - .5) * this.shake; c.position.y += (Math.random() - .5) * this.shake; }
    c.up.set(0, 1, 0); c.lookAt(ox, this.t.y + (v ? .1 : .04), oz); if (Math.abs(this.roll) > .001) c.rotateZ(this.roll); this.setFov((v ? 60 : 58) + sat(sp / 42) * 17, dt); c.updateMatrixWorld();
  }
  setFov(f, dt) { const a = innerWidth / innerHeight; if (a < .8) f += 14; this.fov = damp(this.fov, f, 3, dt); if (Math.abs(this.cam.fov - this.fov) > .02) { this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); } }
  snap(p) { const o = p.v || p; this.t.set(o.x, o.y + 1.5, o.z); this.yaw = wrapPi(o.h + Math.PI); this.pitch = .16; }
}
