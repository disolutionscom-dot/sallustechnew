// The houses with open doors, the hero's own house, and the station lock-up: where they stand and what they do.
import M, { ground, nearRoad, surface } from '../world/map.js';
import { pave } from '../world/top.js';
import { plot, house, station, FITS } from '../world/homes.js';
import { Geo, L } from '../world/geo.js';
import { clamp, damp, hyp, lerp, sat, wrapPi } from '../util.js';
export const PRICE = 7500;
const LIST = [
  { id: 'mine', kind: 'mine', at: [-942, -871], R: 260, pal: 1, lock: 1, seed: 4, ml: 'എന്റെ വീട്', en: 'My house' },
  { id: 'gate', kind: 'bachelor', at: [-849, -909], R: 240, pal: 0, seed: 11, ml: 'കോളനി ഗേറ്റിലെ വീട്', en: 'House at Colony Gate' },
  { id: 'azhikode', kind: 'family', at: [-1132, -1624], R: 260, pal: 3, seed: 21, ml: 'അഴീക്കോട്ടെ വീട്', en: 'House in Azhikode' },
  { id: 'beach', kind: 'store', at: [123, 2715], R: 260, pal: 2, seed: 31, ml: 'ബീച്ചിനടുത്തെ വീട്', en: 'House by the beach' },
  { id: 'station', kind: 'bachelor', at: [1494, 2753], R: 280, pal: 5, seed: 41, ml: 'സ്റ്റേഷനടുത്തെ വീട്', en: 'House near the station' },
  { id: 'harbour', kind: 'store', at: [2659, 3995], R: 300, pal: 4, seed: 51, ml: 'ഹാർബറിലെ വീട്', en: 'House at the harbour' },
];
export class Homes {
  constructor(G) { this.G = G; this.list = []; const taken = []; for (const o of LIST) this.site(o, taken); this.site({ id: 'police', police: 1, at: [1958, 2446], R: 420, ml: 'പോലീസ് സ്റ്റേഷൻ', en: 'Police station' }, taken); this.mine = this.by('mine'); this.cop = this.by('police'); this.room = null; this.t = 0; }
  by(id) { return this.list.find(h => h.id === id); }
  site(o, taken) {
    const G = this.G, W = G.world, p = plot(...o.at, o.R, W, taken, o.police ? { w0: 9.4, d0: 8.4, far: 34 } : {}); if (!p) { console.warn('no plot for', o.id); return; } taken.push(p); M.B.t[p.i] = 99; const s = Math.sin(p.h), c = Math.cos(p.h), w = (lx, lz) => [p.x + c * lx + s * lz, p.z - s * lx + c * lz];
    // the floor is set by the ground at the door, but never lets the slope behind come through it
    const dp = o.police ? [1.2, 8.6 / 2 + 1.8] : [-.9, clamp(p.d, 8.2, 9.4) / 2 + .8], g0 = ground(...w(...dp)), y = Math.max(g0 + .04, p.y - .26), q = o.police ? station({ drop: y - g0 }) : house({ w: p.w, d: p.d, pal: o.pal, seed: o.seed, lock: o.lock, drop: y - g0, fit: FITS[o.kind] }), H = { ...o, ...p, w, y, q, s, c, fl: y + q.FL, meshes: [], far: false };
    const land = G.land; land.air = 1; const add = (g, X = p.x, Y = y, Z = p.z, h = p.h) => { const m = land.mesh(g, X, Y, Z, h); H.meshes.push(m); return m; }; const sh = add(q.shell); pave(sh, 1.35); add(q.furn); land.air = 0;
    for (const k of q.cols) { const [X, Z] = w(k.x, k.z), b = W.solid(X, Z, k.hw, k.hd, p.h + (k.h || 0)); b.home = 1; if (k.top != null) { b.top = 3; b.ty = y + q.FL + k.top; } if (k.gate) H.bar = b; }
    // clear the plot, and a path from the door to the road, then pave it
    W.clear.push([p.x, p.z, hyp(q.W, q.D) / 2 + .8]); const [ox, oz] = w(q.out.x, q.out.z), n = nearRoad(ox, oz, 60, 3, {}), L0 = hyp(n.px - ox, n.pz - oz), px = (n.px - ox) / (L0 || 1), pz = (n.pz - oz) / (L0 || 1), len = Math.max(0, L0 - n.e.hw + .3); for (let k = 0; k <= L0; k += 2) W.clear.push([ox + px * k, oz + pz * k, 2.5]); if (len > 1) land.apron(ox + px * (len / 2 - .7), oz + pz * (len / 2 - .7), Math.atan2(px, pz), 1.7, len + 1.4, L.PAVER, '#b98a6a', false);
    H.out = [ox, oz]; H.road = [n.px - px * (n.e.hw + .9), n.pz - pz * (n.e.hw + .9)]; H.dir = Math.atan2(px, pz); const [dx, dz] = w(q.door.x, q.door.z); H.door = [dx, dz];
    if (o.lock) { const b = W.solid(...w(q.door.x, q.door.z), q.door.w, .09, p.h), leaf = new Geo(); b.home = 1; H.shut = b; leaf.mat(L.WOOD, '#6b4226', 0, 5); leaf.box(.5, .02, 0, 1.0, 2.04, .06); leaf.mat(L.WOOD, '#54321b', 0, 5); for (const v of [.25, 1.2]) leaf.box(.5, v, 0, .74, .7, .075); leaf.mat(L.FLAT, '#c79a3a', 0, 5); leaf.box(.9, 1.0, 0, .05, .13, .14); land.air = 1; H.leaf = add(leaf, ...((a => [a[0], H.fl, a[1]])(w(q.door.x - .52, q.door.z - .08)))); land.air = 0; H.leaf.userData.h = p.h; H.open = 0; }
    if (o.police) { land.air = 1; const [gx, gz] = w(q.cell.gx, q.cell.gz); H.gate = add(q.bars, gx, y, gz); land.air = 0; H.open = 0; const [sx, sz] = w(q.sign.x, q.sign.z); H.sign = land.board(['പോലീസ് സ്റ്റേഷൻ', 'POLICE STATION'], 3.9, .95, '#1c3f7a', '#ffffff', sx + s * .85, y + q.sign.y - .05, sz + c * .85, p.h, { edge: '#ffe08a' }); }
    q.shell = q.furn = q.bars = null; this.list.push(H); return H;
  }
  // after everything else exists: prompts, the notice board, the bed
  ready() {
    const G = this.G, H = this.mine; if (!H) return; const s = G.save, [bx, bz] = H.w(H.q.out.x + 2.6, H.q.out.z + .3), y = ground(bx, bz), b = new Geo(); b.mat(L.WOOD, '#5b3820'); for (const u of [-.75, .75]) b.box(u, -.4, 0, .09, 2.1, .09); G.land.air = 1; H.post = G.land.mesh(b, bx, y, bz, H.h); G.land.air = 0; H.meshes.push(H.post); G.world.post(bx, bz, .5, 2);
    H.sale = G.land.board(['വിൽപ്പനയ്ക്ക്', 'FOR SALE', '₹' + PRICE.toLocaleString('en-IN')], 1.75, 1.15, '#fff5d9', '#c3161c', bx + H.s * .06, y + 1.25, bz + H.c * .06, H.h, { edge: '#c3161c' }); H.name = G.land.board(['എന്റെ വീട്', 'MY HOUSE'], 1.75, .8, '#17713f', '#fff5d9', bx + H.s * .06, y + 1.25, bz + H.c * .06, H.h, { edge: '#ffe08a' }); for (const m of [H.sale, H.name]) { m.userData.home = 1; }
    G.spots.add({ x: H.out[0], z: H.out[1], r: 3.6, icon: 'home', if: () => !s.house, ml: () => ['ഈ വീട് വാങ്ങാം', 'Buy this house', ['₹' + PRICE.toLocaleString('en-IN'), '₹' + PRICE.toLocaleString('en-IN')]], on: () => this.buy() }); const [ex, ez] = H.w(H.q.pts.bed[0] - 1.25, H.q.pts.bed[1] + .3); H.bedside = [ex, ez]; G.spots.add({ x: ex, z: ez, y: H.fl, r: 1.5, icon: 'bed', if: () => s.house && !G.jobs.cur && !G.police.h, ml: 'കിടന്നുറങ്ങാം', en: 'Sleep until morning', sub: ['കളി സേവ് ചെയ്യും', 'Saves the game'], on: () => this.sleep() }); this.dress();
  }
  dress() { const H = this.mine, own = !!this.G.save.house; H.sale.userData.off = own; H.name.userData.off = !own; }
  buy() { const G = this.G; if (G.save.house) return; if (G.save.cash < PRICE) { G.bus.emit('toast', `₹${PRICE.toLocaleString('en-IN')} വേണം`, `You need ₹${PRICE.toLocaleString('en-IN')}. Tasks and fares will get you there`); G.bus.emit('no'); return; } G.pay(-PRICE); G.save.house = 1; this.dress(); G.splash?.('സ്വന്തം വീട്!', 'You own a house', '', 'The door is open. Walk in and try the bed.'); G.bus.emit('win'); G.keep(); G.store(); }
  // lie down, the screen goes dark, and it is half past six
  async sleep() {
    const G = this.G, P = G.player, H = this.mine; if (G.freeze) return; G.freeze = true; const [bx, bz] = H.w(...H.q.pts.bed); P.x = bx; P.z = bz; P.h = H.h; P.lie = { y: H.fl + .52 }; P.sp = 0; const c = H.w(H.q.pts.bed[0] - 2.4, H.q.pts.bed[1] + 2.0); G.camFn = (dt, cam) => { cam.position.set(c[0], H.fl + 2.1, c[1]); cam.lookAt(bx, H.fl + .5, bz); if (cam.fov !== 55) { cam.fov = 55; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); }; G.bus.emit('lullaby'); await G.nap(1500); G.hud.fade(true); await G.nap(900);
    if (G.hour > 4) G.day = (G.day || 0) + 1; G.hour = 6.5; G.sky.set(G.hour, true); if (G.save.set.wx !== 'rain') G.setRain(0, true); P.hp = 100; P.lie = null; P.x = H.bedside[0]; P.z = H.bedside[1]; P.y = H.fl; P.h = H.h; G.camFn = null; G.freeze = false; G.cc.snap(P); G.tasks?.morning(); G.store(); G.bus.emit('slept'); await G.nap(400); G.hud.fade(false); G.hud.pop('സുപ്രഭാതം!', 'Good morning', 'You slept well. The game is saved.');
  }
  // which room he is in, and doors that open for him
  update(dt) {
    const G = this.G, P = G.player, f = G.focus || P; if ((this.t -= dt) <= 0) { this.t = .4; for (const H of this.list) { const near = hyp(H.x - f.x, H.z - f.z) < Math.min(520, G.q.view * .8); if (H.far === near) { H.far = !near; for (const m of H.meshes) m.visible = near; } } } let R = null;
    for (const H of this.list) { if (H.far) continue; const dx = P.x - H.x, dz = P.z - H.z, lx = H.c * dx - H.s * dz, lz = H.s * dx + H.c * dz, r = H.q.room; if (!P.v && lx > r.x0 - .1 && lx < r.x1 + .1 && lz > r.z0 - .1 && lz < r.z1 + .12 && Math.abs(P.y - H.fl) < 1.2) R = H;
      if (H.leaf) { const want = G.save.house && hyp(H.door[0] - P.x, H.door[1] - P.z) < 2.6 && !P.v ? 1 : 0; H.open = damp(H.open, want, 6, dt); H.shut.off = H.open > .55; if (Math.abs(H.open - (H.was ?? -1)) > .002) { H.was = H.open; H.leaf.rotation.y = H.h + H.open * 2.95; H.leaf.updateMatrix(); H.leaf.updateMatrixWorld(true); } }
      if (H.gate) { H.open = damp(H.open, H.free ? 1 : 0, 4, dt); if (H.bar) H.bar.off = H.open > .5; if (Math.abs(H.open - (H.was ?? -1)) > .002) { H.was = H.open; H.gate.rotation.y = H.h - H.open * 1.6; H.gate.updateMatrix(); H.gate.updateMatrixWorld(true); } } }
    if (R !== this.room) { const was = this.room; this.room = R; P.room = R; if (R && !was && !G.freeze) this.enter(R); }
  }
  enter(H) { const G = this.G, k = G.save.seen || (G.save.seen = {}); if (H.police) return; if (!k[H.id]) { k[H.id] = 1; G.bus.emit('toast', H.ml, H.en); } }
}
