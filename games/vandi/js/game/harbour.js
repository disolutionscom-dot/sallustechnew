// Boats waiting at jetties, on the river bank and off the beaches, and how far out one may go.
import M, { ground, shore, surface } from '../world/map.js';
import { adrift } from '../vehicles/boats.js';
import { hyp } from '../util.js';
export const FAR = { swim: 150, boat: 700 };
// from a point near the coast to where the water is `deep` metres deep: [x, z, heading along the shore, heading out to sea]
export function waterline(x, z, deep) {
  const g = (X, Z) => [shore(X + 6, Z) - shore(X - 6, Z), shore(X, Z + 6) - shore(X, Z - 6)]; for (let i = 0; i < 400; i++) { const d = ground(x, z) + deep; if (Math.abs(d) < .06) break; const [a, b] = g(x, z), l = hyp(a, b) || 1, k = Math.sign(d) * Math.min(4, Math.max(.4, Math.abs(d) * 3)); x -= a / l * k; z -= b / l * k; }
  const [a, b] = g(x, z), l = hyp(a, b) || 1; return [x, z, Math.atan2(b / l, -a / l), Math.atan2(-a / l, -b / l)];
}
export class Harbour {
  constructor(G) {
    this.G = G; this.docks = []; this.t = 0; this.find();
    // the painted boats lying about the harbours: none in a berth, across the way out of one, or on top of each other, and solid to the touch
    const all = []; for (const f of G.world.fixed.values()) f.inst = f.inst.filter(q => { if (q[0] !== 'boat') return true; const [, x, y, z, h, s] = q; if (ground(x, z) > y + .3 || this.docks.some(d => { const S = Math.sin(d.h), C = Math.cos(d.h), dx = x - d.x, dz = z - d.z, big = d.k === 'kettu'; const al = dx * S + dz * C; return al > (big ? -34 : -22) && al < (big ? 52 : 44) && Math.abs(dx * C - dz * S) < (big ? 9.5 : 6.5); }) || all.some(b => hyp(b[0] - x, b[1] - z) < 5.4)) return false; all.push([x, z]); f.col.push({ x, z, hw: 1.05 * s, hd: 4.7 * s, c: Math.cos(h), s: Math.sin(h), top: 3, ty: y + .72 * s, r: 4.9 * s, kind: 'boat', fix: 1 }); return true; });
  }
  dock(k, x, z, h, ml, en) { this.docks.push({ k, x, z, h, ml, en, v: null }); }
  find() {
    const D = M.decks || [], side = (d, along, off, k, ml, en) => { const s = Math.sin(d.h), c = Math.cos(d.h), hw = { vallam: .84, kettu: 2.1 }[k]; for (const sd of off > 0 ? [1, -1] : [-1, 1]) { const u = sd * (d.hw + hw + .45), x = d.x + c * u + s * along, z = d.z - s * u + c * along; if ([-1, -.5, 0, .5, 1].every(q => ground(x + s * q * (k === 'kettu' ? 9 : 4.4), z + c * q * (k === 'kettu' ? 9 : 4.4)) < (k === 'kettu' ? -.95 : -.6))) { this.dock(k, x, z, d.h, ml, en); return true; } } return false; };
    const any = (d, list, off, k, ml, en) => list.some(a => side(d, a, off, k, ml, en));
    if (D[0]) { const d = D[0]; any(d, [-90, -70, -50, -30, 0, 30], -1, 'vallam', 'ആയിക്കര ജെട്ടി', 'Ayikkara jetty'); any(d, [-60, -40, -20, 20, 60, 100], 1, 'kettu', 'ആയിക്കര ജെട്ടി', 'Ayikkara jetty'); any(d, [40, 70, 100, 130], -1, 'vallam', 'ആയിക്കര ജെട്ടി', 'Ayikkara jetty'); }
    if (D[3]) { const d = D[3]; any(d, [-34, -24, -14, 0, 14, 24, 34], -1, 'kettu', 'അഴീക്കൽ ജെട്ടി', 'Azhikkal jetty'); any(d, [40, 30, 20, 10, -40, -30], 1, 'vallam', 'അഴീക്കൽ ജെട്ടി', 'Azhikkal jetty'); }
    for (const [x, z, k, ml, en] of [[-150, 2690, 'vallam', 'പയ്യാമ്പലം ബീച്ച്', 'Payyambalam Beach'], [-4290, -3060, 'vallam', 'ചാൽ ബീച്ച്', 'Chal Beach'], [196, -3738, 'kettu', 'വളപട്ടണം പുഴ', 'Valapattanam river'], [262, -3664, 'vallam', 'വളപട്ടണം പുഴ', 'Valapattanam river']]) { const deep = k === 'kettu' ? 1.15 : .62, [X, Z, h] = waterline(x, z, deep); if (Math.abs(ground(X, Z) + deep) < .4) this.dock(k, X, Z, h, ml, en); else console.warn('no water at', en); }
  }
  // the boats a map or the player should know about
  get boats() { return this.docks.map(d => d.v && !d.v.gone ? d.v : d); }
  update(dt, f) {
    const G = this.G, P = G.player; if ((this.t -= dt) <= 0) { this.t = .5; for (const d of this.docks) { const v = d.v && !d.v.gone ? d.v : null, D = hyp((v || d).x - f.x, (v || d).z - f.z); if (!v && hyp(d.x - f.x, d.z - f.z) < 380) { if (G.fleet.list.some(o => o.d.boat && hyp(o.x - d.x, o.z - d.z) < 12)) continue; d.v = G.make(d.k, d.x, d.z, d.h, { mode: 'left', mine: 1, keep: 1, dock: d }); } else if (v && v !== P.v && !v.job && D > 460) { G.fleet.remove(v); d.v = null; } } }
    for (const v of G.fleet.list) if (v.d.boat && v !== P.v) { if (hyp(v.x - f.x, v.z - f.z) < 220) adrift(v, dt, G.wat, G.world); }
  }
}
