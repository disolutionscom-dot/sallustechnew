// Small maths helpers shared by every module.
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const sat = v => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const wrapPi = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
export const angDamp = (a, b, k, dt) => a + wrapPi(b - a) * (1 - Math.exp(-k * dt));
export const dist2 = (ax, az, bx, bz) => (ax - bx) * (ax - bx) + (az - bz) * (az - bz);
export const hyp = Math.hypot;

// Fast seeded random generator (mulberry32).
export function rng(seed) {
  let s = seed >>> 0;
  const f = () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (a, b) => a + (b - a) * f();
  f.int = n => (f() * n) | 0;
  f.pick = a => a[(f() * a.length) | 0];
  f.sign = () => (f() < .5 ? -1 : 1);
  return f;
}
export const hash2 = (x, y, s = 0) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647 ^ 0x5bd1e995);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
};
export const h01 = (x, y, s = 0) => hash2(x, y, s) / 4294967296;

// Uniform grid that stores integer ids by cell.
export class Grid {
  constructor(x0, z0, w, h, cell) {
    this.x0 = x0; this.z0 = z0; this.c = cell;
    this.nx = Math.ceil(w / cell) + 1; this.nz = Math.ceil(h / cell) + 1;
    this.cells = new Array(this.nx * this.nz);
  }
  idx(x, z) {
    const i = ((x - this.x0) / this.c) | 0, j = ((z - this.z0) / this.c) | 0;
    return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i;
  }
  add(x, z, v) { const k = this.idx(x, z); if (k >= 0) (this.cells[k] || (this.cells[k] = [])).push(v); }
  addBox(x0, z0, x1, z1, v) {
    const c = this.c, a = Math.max(0, ((Math.min(x0, x1) - this.x0) / c) | 0), b = Math.min(this.nx - 1, ((Math.max(x0, x1) - this.x0) / c) | 0);
    const d = Math.max(0, ((Math.min(z0, z1) - this.z0) / c) | 0), e = Math.min(this.nz - 1, ((Math.max(z0, z1) - this.z0) / c) | 0);
    for (let j = d; j <= e; j++) for (let i = a; i <= b; i++) { const k = j * this.nx + i; (this.cells[k] || (this.cells[k] = [])).push(v); }
  }
  near(x, z, r, fn) {
    const c = this.c, a = Math.max(0, ((x - r - this.x0) / c) | 0), b = Math.min(this.nx - 1, ((x + r - this.x0) / c) | 0);
    const d = Math.max(0, ((z - r - this.z0) / c) | 0), e = Math.min(this.nz - 1, ((z + r - this.z0) / c) | 0);
    for (let j = d; j <= e; j++) for (let i = a; i <= b; i++) {
      const l = this.cells[j * this.nx + i];
      if (l) for (let k = 0; k < l.length; k++) if (fn(l[k]) === true) return;
    }
  }
}

// Small event bus.
export class Bus {
  constructor() { this.m = {}; }
  on(k, f) { (this.m[k] || (this.m[k] = [])).push(f); }
  emit(k, a, b) { const l = this.m[k]; if (l) for (const f of l) f(a, b); }
}
// One of the packed files in assets/. Some hosts serve only the file types they know, so a pack that
// travels inside a .wasm file (as its one custom section) is unwrapped here as well.
export async function fetchPack(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url} ${r.status}`); const b = await r.arrayBuffer(), v = new DataView(b); if (v.getUint32(0, true) !== 0x6d736100) return b;
  let o = 9, n = 0, s = 0, c; do { c = v.getUint8(o++); n |= (c & 127) << s; s += 7; } while (c & 128); const end = o + n; return b.slice(o + 1 + v.getUint8(o), end);
}
