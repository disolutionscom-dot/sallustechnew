// The workshop as a shop: vehicles to own, paint and wheels to put on them. Bought once, kept for good.
import { VEH } from '../vehicles/models.js';
import { nearRoad, surface } from '../world/map.js';
import { hyp } from '../util.js';
import { SET, tr, one, t as ui } from '../i18n.js';
const fmt = n => Math.round(n).toLocaleString('en-IN');
export const CARS = [['auto', 3500], ['bullet', 5000], ['jeep', 7500]];
export const PAINT = [['#eda21a', 0, 'മഞ്ഞ', 'Auto yellow'], ['#f4f4f2', 150, 'വെള്ള', 'White'], ['#a3171d', 150, 'ചുവപ്പ്', 'Red'], ['#17713f', 150, 'പച്ച', 'Green'], ['#1c5fa8', 150, 'നീല', 'Blue'], ['#1b1d20', 150, 'കറുപ്പ്', 'Black'], ['#e2571c', 200, 'ഓറഞ്ച്', 'Orange'], ['#7a3a8a', 200, 'വയലറ്റ്', 'Violet'], ['#e87fa8', 250, 'പിങ്ക്', 'Pink'], ['#c9a227', 500, 'സ്വർണ്ണം', 'Gold']];
export const WHEEL = [['steel', 0, 'സ്റ്റീൽ', 'Steel'], ['alloy', 600, 'അലോയ്', 'Alloy'], ['black', 800, 'കറുപ്പ്', 'Black'], ['chrome', 1200, 'ക്രോം', 'Chrome'], ['gold', 2000, 'സ്വർണ്ണം', 'Gold']];
const BASE = { auto: '#eda21a', bullet: '#1b1d20', jeep: '#17713f' };
const el = (t, c, ...k) => { const e = document.createElement(t); if (c) e.className = c; e.append(...k.filter(q => q != null)); return e; }, btn = (c, k, f) => { const b = el('button', c, ...[].concat(k)); b.type = 'button'; b.addEventListener('click', f); return b; };
const two = (ml, en) => { const [a, b] = tr(ml, en), n = el('b'), s = el('small'); n.textContent = a; s.textContent = b; return b ? [n, s] : [n]; };
export class Garage {
  constructor(G) { this.G = G; this.on = false; this.i = 0; const s = G.save; s.gar ||= { own: {}, look: {}, c: {}, w: {} }; if (s.own) s.gar.own.auto = 1; this.box = null; this.show = null; this.t = 0; }
  get S() { return this.G.save.gar; }
  get kind() { return CARS[this.i][0]; }
  owned() { return CARS.map(c => c[0]).filter(k => this.S.own[k] || (k === 'auto' && this.G.save.own)); }
  has(k) { return this.owned().includes(k); }
  look(k) { return this.S.look[k] || { c: BASE[k], w: 'steel' }; }
  hasC(c) { const p = PAINT.find(q => q[0] === c); return !p || !p[1] || !!this.S.c[c] || c === BASE[this.kind]; } hasW(w) { return w === 'steel' || !!this.S.w[w]; }
  dressed(k) { const l = this.look(k); return { paint: l.c, rim: l.w === 'steel' ? null : l.w }; }
  // prompts at every workshop, on foot or at the wheel
  ready() { const G = this.G; for (const s of G.life.shops) G.spots.add({ x: s.x, z: s.z, r: 6.5, car: 1, icon: 'paint', if: () => !G.jobs.cur && !G.police.h, ml: 'വണ്ടി ഗാരേജ്', en: 'Garage: paint, wheels, vehicles', sub: ['വാങ്ങാം, പെയിന്റടിക്കാം', 'Buy and customise'], on: () => this.open(s) }); }
  async open(s) {
    const G = this.G, P = G.player; if (this.on || G.state !== 'play' || G.freeze || G.race.on || G.race.busy || G.jail.on) return; if (G.police.h) { G.bus.emit('toast', 'ആദ്യം പോലീസിനെ ഒഴിവാക്ക്', 'Lose the police first'); return; } if (G.menu.on) G.menu.close(); G.deal.close(); if (G.jobs.cur) G.jobs.stop(); s ||= G.life.shops.slice().sort((a, b) => hyp(a.x - P.x, a.z - P.z) - hyp(b.x - P.x, b.z - P.z))[0]; this.on = true; this.s = s; const k = P.v?.k, i = CARS.findIndex(c => c[0] === k); if (i >= 0) this.i = i; else { const o = this.owned()[0]; if (o) this.i = CARS.findIndex(c => c[0] === o); }
    G.hud.say([], true); const n = nearRoad(s.x, s.z, 60, 3, {}); this.h = Math.atan2(n.px - s.x, n.pz - s.z); if (P.v) { const v = P.v; P.v = null; v.mode = 'left'; G.bus.emit('leave', v); if (v.own) G.fleet.remove(v); } this.out = [s.x + Math.sin(this.h) * 3.6 + Math.cos(this.h) * 2.4, s.z + Math.cos(this.h) * 3.6 - Math.sin(this.h) * 2.4]; this.hold(); await G.jump(...this.out, this.h); if (!this.on) return; this.hold(); this.pick();
  }
  hold() { const G = this.G; G.freeze = true; G.input.enabled = false; G.player.hide = true; document.body.classList.add('garage'); }
  pick(o = {}) { const l = this.look(this.kind); this.sel = { c: o.c ?? l.c, w: o.w ?? l.w }; this.preview(); this.draw(); }
  preview() { const G = this.G, s = this.s; if (this.show) G.fleet.remove(this.show); for (const v of [...G.fleet.list]) if (hyp(v.x - s.x, v.z - s.z) < 5 + v.d.hl) G.fleet.remove(v); this.show = G.make(this.kind, s.x, s.z, this.h, { mode: 'still', keep: 1, locked: 1, paint: this.sel.c, rim: this.sel.w === 'steel' ? null : this.sel.w }); G.focus = this.show; G.camFn = dt => this.orbit(dt); }
  // the camera walks round it, and the picture is shifted so that the whole vehicle stands in the part the panel leaves free
  orbit(dt) {
    const G = this.G, v = this.show, c = G.cam; if (!v) return; this.t += dt; const d = v.d, W = innerWidth, H = innerHeight, q = this.box?.querySelector('.panel')?.getBoundingClientRect(), side = q && q.left > W * .3, fw = side ? q.left / W : 1, fh = q && !side ? Math.max(.25, (q.top - 40) / H) : (H - 54) / H, T = .975, r = Math.max((d.hl * 2 + .9) / (fw * T * W / H), (d.h + .7) / (fh * T), 3.1) + d.hw, a = v.h + .9 + Math.sin(this.t * .35) * .55;
    c.position.set(v.x + Math.sin(a) * r, v.y + d.h * .5 + r * .22, v.z + Math.cos(a) * r); c.lookAt(v.x, v.y + d.h * .5, v.z); c.fov = 52; c.setViewOffset(W, H, side ? (W - q.left) / 2 : 0, side || !q ? -22 : (H - q.top - 40) / 2, W, H); c.updateMatrixWorld();
  }
  // what the chosen look would still cost
  due() { const c = this.hasC(this.sel.c) ? 0 : PAINT.find(q => q[0] === this.sel.c)[1], w = this.hasW(this.sel.w) ? 0 : WHEEL.find(q => q[0] === this.sel.w)[1]; return c + w; }
  poor(n) { const G = this.G; if (G.save.cash >= n) return false; G.bus.emit('no'); this.note = [`₹${fmt(n - G.save.cash)} കൂടി വേണം`, `You need ₹${fmt(n - G.save.cash)} more. Tasks pay well`]; this.draw(); return true; }
  buyCar() { const G = this.G, [k, p] = CARS[this.i]; if (this.has(k) || this.poor(p)) return; G.pay(-p); this.S.own[k] = 1; this.S.look[k] = { c: BASE[k], w: 'steel' }; this.note = null; G.bus.emit('win'); G.keep(); G.splash(VEH[k].ml, `${VEH[k].en}: yours`, '', ui('It will come wherever you call it, from the pause menu.')); this.pick(); }
  apply() { const G = this.G, n = this.due(); if (!this.has(this.kind) || this.poor(n)) return; if (n) { G.pay(-n); G.bus.emit('cash'); } this.S.c[this.sel.c] = 1; this.S.w[this.sel.w] = 1; this.S.look[this.kind] = { ...this.sel }; this.note = ['പുതിയ ലുക്ക്!', 'Looking good. Saved']; G.bus.emit('repair'); G.keep(); this.draw(); }
  close(drive) {
    const G = this.G, P = G.player; if (!this.on) return; this.on = false; if (this.show) { G.fleet.remove(this.show); this.show = null; } this.box?.remove(); this.box = null; this.note = null; document.body.classList.remove('garage'); G.camFn = null; G.cam.clearViewOffset(); G.focus = null; G.freeze = false; P.hide = false; G.input.enabled = !G.paused; const [x, z] = this.out; P.place(x, z, this.h); P.y = surface(x, z, P.y + 1); if (this.has(this.kind)) { const v = this.bring(this.kind, this.s.x, this.s.z, this.h); if (drive) P.board(v); } G.cc.snap(P); G.store();
  }
  // one of the hero's own vehicles, in its own colours
  bring(k, x, z, h) { const G = this.G; for (const v of [...G.fleet.list]) if (v.own && v.k === k && v !== G.player.v) G.fleet.remove(v); const v = G.make(k, x, z, h, { mode: 'left', mine: 1, own: 1, keep: 1, ...this.dressed(k) }); if (k === 'auto') G.myAuto = v; return v; }
  update(dt) { if (this.on && this.show) this.show.spin += dt * .8; }
  back() { this.close(false); }
  draw() {
    if (!this.on) return; const G = this.G, [k, price] = CARS[this.i], d = VEH[k], own = this.has(k), due = this.due(), same = own && this.look(k).c === this.sel.c && this.look(k).w === this.sel.w; let box = this.box; if (!box) { box = this.box = el('section', 'garage shop'); box.id = 'race'; document.body.append(box); }
    const cash = el('span', 'cash'); cash.textContent = '₹' + fmt(G.save.cash); const head = el('header', '', el('h2', '', ...two('വണ്ടി ഗാരേജ്', 'Garage')), cash, btn('x', '✕', () => this.close(false))), nm = el('div', 'name', ...two(d.ml, d.en)), tag = el('em', own ? 'mine' : 'price'); tag.textContent = own ? ui('Yours') : '₹' + fmt(price); nm.append(tag); const go = s => { this.i = (this.i + s + CARS.length) % CARS.length; this.note = null; this.pick(); };
    const stat = (l, v) => { const u = el('u'); u.style.width = Math.round(v * 100) + '%'; const s = el('span'); s.textContent = ui(l); return el('div', 'stat', s, el('i', '', u)); }, left = el('div', '', el('div', 'pick', btn('nav', '‹', () => go(-1)), nm, btn('nav', '›', () => go(1))), el('div', 'stats', stat('Speed', d.vmax / 40), stat('Pick-up', d.acc / 7), stat('Grip', d.grip / 10)));
    const paints = el('div', 'paints', ...PAINT.map(p => { const b = btn(this.sel.c === p[0] ? 'on' : '', '', () => { this.sel.c = p[0]; this.note = null; this.preview(); this.draw(); }); b.style.background = p[0]; b.setAttribute('aria-label', `${ui(p[3])}${p[1] ? ' ₹' + p[1] : ''}`); if (!this.hasC(p[0])) b.classList.add('lock'); return b; })), pn = PAINT.find(p => p[0] === this.sel.c), wn = WHEEL.find(w => w[0] === this.sel.w), lab = (ml, en, x, free) => { const s = el('p', 'label'), a = el('b'), e = el('span'); a.textContent = one(ml, en); e.textContent = x + (free ? '' : ''); s.append(a, ' ', e); return s; };
    const wheels = el('div', 'tracks', ...WHEEL.map(w => { const a = el('b'), s = el('small'); a.textContent = one(w[2], w[3]); s.textContent = this.hasW(w[0]) ? '✓' : '₹' + fmt(w[1]); return btn(this.sel.w === w[0] ? 'on' : '', [a, s], () => { this.sel.w = w[0]; this.note = null; this.preview(); this.draw(); }); }));
    const acts = el('div', 'acts'); if (!own) acts.append(btn('btn', two('വാങ്ങാം · ₹' + fmt(price), `Buy for ₹${fmt(price)}`), () => this.buyCar())); else { if (!same) acts.append(btn('btn', due ? two('വാങ്ങി ഇടാം · ₹' + fmt(due), `Buy and fit for ₹${fmt(due)}`) : two('ഇത് മതി', 'Fit this'), () => this.apply())); acts.append(btn('btn sky', two('ഓടിക്കാം', 'Drive it'), () => this.close(true))); }
    const right = el('div', 'side', lab('പെയിന്റ്', 'Paint', `${pn ? one(pn[2], pn[3]) : ''}${pn && !this.hasC(pn[0]) ? ' · ₹' + pn[1] : ''}`), paints, lab('വീൽ', 'Wheels', wn ? one(wn[2], wn[3]) : ''), wheels, this.note ? el('p', 'note', ...two(...this.note)) : own ? null : el('p', 'note', ...two('ആദ്യം വണ്ടി വാങ്ങണം', 'Buy the vehicle first, then dress it up')), acts); box.replaceChildren(head, el('div', 'panel', left, right));
  }
}
