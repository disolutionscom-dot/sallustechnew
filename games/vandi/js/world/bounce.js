// Stand-in for path tracing: sunlight bounced off the ground back onto walls, people and vehicles.
// A small map of light probes around you records what colour the ground is (red soil, tar, grass, sand,
// water) and how high it lies. The shaders (materials.js) add that colour to whatever faces the ground or
// stands beside it. It is refilled a few rows at a time as you move.
import * as THREE from '../../vendor/three.module.js';
import { U } from './materials.js';
import { ground, shore, seaDist, density, nearRoad } from './map.js';
import { sat, lerp, smooth } from '../util.js';

const N = 64, SPAN = 128, DEPTH = 32;
// average ground colours (linear): undergrowth, laterite soil, swept yard, sand, tar, water
const GRASS = [.14, .118, .036], SOIL = [.48, .212, .1], YARD = [.33, .2, .12], SAND = [.66, .5, .29], TAR = [.12, .108, .094], SEA = [.05, .085, .095];
const mix = (a, b, t) => { a[0] = lerp(a[0], b[0], t); a[1] = lerp(a[1], b[1], t); a[2] = lerp(a[2], b[2], t); };

export class Bounce {
  constructor(G) {
    this.G = G; this.data = new Uint8Array(N * N * 4); this.next = new Uint8Array(N * N * 4); this.row = -1; this.cx = 1e9; this.cz = 1e9; this.o = {};
    const t = this.tex = new THREE.DataTexture(this.data, N, N, THREE.RGBAFormat, THREE.UnsignedByteType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; U.uBounce.value = t;
  }
  sample(x, z, out) {
    const g = ground(x, z), c = GRASS.slice(), sd = shore(x, z), se = seaDist(x, z), dn = density(x, z);
    mix(c, SOIL, Math.max(smooth(.46, .66, .45 + dn * .24), smooth(.62, 1, dn) * .6)); mix(c, YARD, smooth(.2, .5, dn) * .9);
    mix(c, SAND, smooth(330, 250, se) * smooth(104, 58, sd));
    const r = nearRoad(x, z, 14, 3, this.o); if (r) { if (r.dist < r.e.hw) mix(c, TAR, 1); else if (r.dist < r.e.hw + 3.5) mix(c, SOIL, .75); }
    if (g <= .02 && sd < 0) mix(c, SEA, 1);
    out[0] = c[0]; out[1] = c[1]; out[2] = c[2]; return g;
  }
  // rows: how many of the 64 rows to fill now
  update(x, z, rows = 4) {
    if (this.row >= 0 && (Math.abs(x - this.tx) > 48 || Math.abs(z - this.tz) > 48)) this.row = -1; // jumped elsewhere mid-fill: start again
    if (this.row < 0) {
      if (Math.abs(x - this.cx) < 14 && Math.abs(z - this.cz) < 14) return;
      this.tx = Math.round(x / 4) * 4; this.tz = Math.round(z / 4) * 4; this.base = ground(this.tx, this.tz) - DEPTH / 2; this.row = 0;
    }
    const D = this.next, step = SPAN / N, x0 = this.tx - SPAN / 2, z0 = this.tz - SPAN / 2, c = _c;
    for (let k = 0; k < rows && this.row < N; k++, this.row++) for (let i = 0; i < N; i++) {
      const g = this.sample(x0 + (i + .5) * step, z0 + (this.row + .5) * step, c), o = (this.row * N + i) * 4;
      D[o] = c[0] * 255; D[o + 1] = c[1] * 255; D[o + 2] = c[2] * 255; D[o + 3] = sat((g - this.base) / DEPTH) * 255;
    }
    if (this.row < N) return;
    this.data.set(D); this.tex.needsUpdate = true; this.cx = this.tx; this.cz = this.tz; this.row = -1; U.uBounceR.value.set(x0, z0, 1 / SPAN, this.base);
  }
  // how much sunlight there is to bounce
  light(sky) { const y = Math.max(0, U.uSunDir.value.y), k = 1.4 * sat(y * 6) * (.45 + .55 * y) * (1 - sky.over * .7) * (1 - U.uWet.value * .4) * (1 - U.uNight.value); U.uBounceL.value.copy(U.uSunCol.value).multiplyScalar(k); }
}
const _c = [0, 0, 0];
