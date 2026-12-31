// Things one uses with the talk button: doors, beds, notice boards, garages. The nearest one in reach shows a prompt.
import { hyp } from '../util.js';
export class Spots {
  constructor(G) { this.G = G; this.list = []; this.cur = null; this.t = 0; }
  // o: x, z, r, ml, en, sub [ml, en], icon, on(), and optionally y, if(), car (also from a vehicle)
  add(o) { this.list.push({ r: 1.6, icon: 'hand', ...o }); return this.list[this.list.length - 1]; }
  remove(o) { const i = this.list.indexOf(o); if (i >= 0) this.list.splice(i, 1); if (this.cur === o) this.cur = null; }
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = .1; const G = this.G, P = G.player; this.cur = null; if (G.state !== 'play' || G.freeze || P.enter || P.stun > 0 || P.climb || P.swim || G.line.me || G.fight.on || G.deal.cur) return;
    let bd = 1e9; for (const s of this.list) { if (P.v ? !s.car || Math.abs(P.v.vf) > 1.5 : s.car === 2) continue; const d = hyp(s.x - P.x, s.z - P.z); if (d > s.r || (s.y != null && Math.abs(s.y - P.y) > 1.5) || (s.if && !s.if())) continue; if (d / s.r < bd) { bd = d / s.r; this.cur = s; } }
    // somebody standing right in front comes first
    if (this.cur && !P.v && G.deal.tgt?.p && hyp(G.deal.tgt.p.x - P.x, G.deal.tgt.p.z - P.z) < 1.1 && bd > .45) this.cur = null;
  }
  use() { const s = this.cur; if (!s) return false; s.on(s); this.cur = null; this.t = .3; return true; }
  text(s) { return typeof s.ml === 'function' ? s.ml() : [s.ml, s.en, s.sub]; }
}
