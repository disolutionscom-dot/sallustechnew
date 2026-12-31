// The lock-up. A serious offence, or a fine one cannot pay, ends behind bars for a short spell. Bail opens the door at
// once; without the money two well-ironed politicians turn up and talk the sub-inspector into a headache.
import { hyp, clamp, lerp } from '../util.js';
import { SET, tr, one, t as ui } from '../i18n.js';
const $ = s => document.querySelector(s), fmt = n => Math.round(n).toLocaleString('en-IN');
export const FINE = [0, 300, 600, 1500], SENTENCE = [0, 20, 25, 45];
const SI = 'എസ്.ഐ. · Sub-inspector', N1 = 'കോമളൻ നേതാവ് · Leader Komalan', N2 = 'സുഗുണൻ · Sugunan', ME = 'ഉണ്ണി · Unni';
// what is said. [who, malayalam, english]
export const SCRIPT = {
  in: [[SI, 'അകത്തിരുന്ന് കൊതുകിനെ എണ്ണിക്കോ!', 'Sit in there and count the mosquitoes!'], [ME, 'സാറേ, ഒരു ചായ കിട്ടുമോ?', 'Sir, any chance of a tea?'], [SI, 'ഇത് ലോക്കപ്പാ, ഹോട്ടലല്ല!', 'This is a lock-up, not a hotel!']],
  plead: [[N1, 'സാറേ, ഇത് നമ്മുടെ പയ്യനാ!', 'Sir, this one is our boy!'], [SI, 'നിങ്ങളുടെ പയ്യനോ? പേരെന്താ?', 'Your boy? What is his name, then?'], [N2, 'പേര്... അത് ലിസ്റ്റിലുണ്ട് സാറേ!', 'His name... it is on the list, sir!'], [SI, 'കഴിഞ്ഞ ആഴ്ച ഒരു ആടിനെ ഇറക്കാനും നിങ്ങൾ വന്നിരുന്നു!', 'Last week you came here to get a goat released!'], [N1, 'ആ ആടും നമ്മുടെ ആളാ സാറേ!', 'That goat is one of our people too, sir!'], [SI, 'അയ്യോ, തലവേദന! കൊണ്ടുപൊയ്ക്കോ!', 'Ayyo, my head! Just take him away!']],
  bye: [N1, 'പിന്നെ കാണാം!', 'See you later!'],
  paid: [[SI, 'ജാമ്യം കിട്ടി. ഇനി ഈ വഴിക്ക് കാണരുത്!', 'Bail granted. I do not want to see you here again!']],
  done: [[SI, 'സമയം കഴിഞ്ഞു. വീട്ടിൽ പോ!', 'Time is up. Go home!']],
};
const WHITE = (h, fat, bot2) => ({ skin: '#8f6141', sc: 1.02, fat, top: '#fbfbf8', bot: '#fafaf4', bot2, pb: 3, old: 1, parts: [h, 't_shirt', 'g_mundu_u', 'l_sandal', 'g_thorthu'], ps: 0, top2: '#fdfdfa' });
export class Jail {
  constructor(G) { this.G = G; this.on = false; this.el = $('#jail'); this.cond = null; this.cast = []; this.el.querySelector('.pay').addEventListener('click', () => this.pay()); }
  // o: { lvl, fine, why, v }
  async lock(o) {
    const G = this.G, P = G.player, H = G.homes.cop; if (!H || this.on) return; this.on = true; Object.assign(this, { lvl: o.lvl, fine: o.fine, why: o.why, serious: o.lvl >= 3, t: SENTENCE[o.lvl], T: SENTENCE[o.lvl], state: 'in', H }); H.free = 0; document.body.classList.add('jailed'); await G.jump(H.out[0], H.out[1], H.h + Math.PI, o.v && !o.v.own && !o.v.mine ? o.v : null);
    G.hud.fade(true); G.freeze = true; const q = H.q.cell, C = this.C = (x, z) => H.w(x, z), s = C((q.x0 + q.x1) / 2 + .1, q.z0 + .32); this.seat = { x: s[0], z: s[1], y: H.fl, h: H.h }; P.drawn = false; P.sitOn(this.seat); P.y = H.fl; const add = (x, z, h, o) => { const [X, Z] = C(x, z), p = G.crowd.add({ x: X, z: Z, y: H.fl, h, keep: 1, safe: 1, free: 1, scene: 1, ...o }); p.y = H.fl; this.cast.push(p); return p; };
    for (const p of [...G.crowd.list]) if (!p.scene && hyp(p.x - H.x, p.z - H.z) < 9 && !p.brain) G.crowd.list.splice(G.crowd.list.indexOf(p), 1); this.si = add(2.5, -1.6, H.h, { o: 'police', r: .4, st: 'idle', nm: ['എസ്.ഐ.', 'Sub-inspector'], pitch: .94 }); this.pc = add(q.x1 + .55, q.z1 + 1.35, H.h + 2.6, { o: 'police', r: .77, st: 'idle', nm: ['കോൺസ്റ്റബിൾ', 'Constable'] });
    this.view = 'cell'; G.camFn = (dt, c) => this.cam(dt, c); this.ct = 9; this.draw(); this.el.hidden = false; this.run(this.story()); G.bus.emit('gate'); G.hud.fade(false);
  }
  run(g) { this.gen = g; this.step(); }
  step(v) { const r = this.gen.next(v); this.cond = r.done ? null : r.value; }
  update(dt) {
    if (!this.on) return; if (this.state === 'in') { this.t = Math.max(0, this.t - dt); const k = Math.ceil(this.t); if (k !== this.shown) { this.shown = k; this.el.querySelector('.left').textContent = `0:${String(k).padStart(2, '0')}`; this.el.querySelector('.ring').style.setProperty('--k', this.t / this.T); } } const r = this.cond && this.cond(dt); if (r) this.step(r);
  }
  wait(s) { return dt => (s -= dt) <= 0; }
  // spoken by somebody of the scene: subtitle and bubble, captions on or off
  talk(l, both) { const G = this.G, who = { [SI]: this.si, [N1]: this.a, [N2]: this.b, [ME]: G.player }; G.hud.say(l.map(([w, ml, en]) => [w, ml, en, null, { p: who[w], both }]), true); let t = .4; return dt => (t -= dt) < 0 && !G.hud.talking; }
  go(p, x, z, run = 0) { const [X, Z] = this.C(x, z); Object.assign(p, { st: 'goto', tx: X, tz: Z, near: .25, run, arrived: false }); let t = 0; return dt => (t += dt) > 9 || p.arrived || hyp(p.x - X, p.z - Z) < .35; }
  all(...f) { const d = f.map(() => 0); return dt => { f.forEach((g, i) => { if (!d[i] && g(dt)) d[i] = 1; }); return d.every(Boolean); }; }
  hero(path, sp = 1.35) { const P = this.G.player; if (P.sit) P.getUp(); P.y = this.H.fl; P.auto = { path: path.map(q => this.C(...q)), sp }; let t = 0; return dt => (t += dt) > 14 || !P.auto; }
  face(p, x, z) { const [X, Z] = this.C(x, z); p.h = Math.atan2(X - p.x, Z - p.z); p.st = 'idle'; }
  *story() {
    const G = this.G; yield this.wait(1.2); yield this.talk(SCRIPT.in.slice()); if (this.state !== 'in') { yield* this.out(); return; }
    if (this.broke) { yield this.wait(1.5); yield* this.rescue(); return; }
    // time served, unless the bail is paid first
    yield () => this.t <= 0 || this.state === 'paid'; if (this.state !== 'paid') { this.state = 'done'; this.draw(); yield this.talk(SCRIPT.done); } yield* this.out();
  }
  get broke() { return this.G.save.cash < this.fine; }
  pay() { const G = this.G; if (this.state !== 'in' || this.broke || this.saving) return; G.pay(-this.fine); this.state = 'paid'; this.draw(); G.hud.say([], true); this.run(function* () { yield this.talk(SCRIPT.paid); yield* this.out(); }.call(this)); }
  // the politicians
  *rescue() {
    const G = this.G, H = this.H, q = H.q, D = q.desk; this.saving = 1; const mk = (x, z, look, r, nm, pitch = 1) => { const [X, Z] = this.C(x, z), p = G.crowd.add({ x: X, z: Z, h: H.h + Math.PI, look, r, sk: 'm', keep: 1, safe: 1, free: 1, scene: 1, o: 'long', st: 'idle', vo: 'o', nm, pitch }); this.cast.push(p); return p; };
    this.a = mk(q.out.x - .45, q.out.z + 1.6, WHITE('h_m05', .75, '#b8892a'), .31, ['കോമളൻ നേതാവ്', 'Leader Komalan']); this.b = mk(q.out.x + .55, q.out.z + 2.4, WHITE('h_m14', .15, '#1a4a2a'), .62, ['സുഗുണൻ', 'Sugunan'], 1.09); this.view = 'door'; this.draw(); G.bus.emit('mission');
    yield this.all(this.go(this.a, q.door.x - .1, q.door.z - .9), this.go(this.b, q.door.x + .25, q.door.z - .2)); this.view = 'desk'; yield this.all(this.go(this.a, D[0] - 1.35, D[1] + 1.35), this.go(this.b, D[0] + 1.15, D[1] + 1.45)); this.face(this.a, D[0], D[1] - .8); this.face(this.b, D[0], D[1] - .8); this.si.watch = this.a;
    const L = SCRIPT.plead; for (let i = 0; i < L.length; i++) { this.view = L[i][0] === SI ? 'si' : 'desk'; const p = { [SI]: this.si, [N1]: this.a, [N2]: this.b }[L[i][0]]; p.st = 'idle'; p.act = { id: L[i][0] === SI ? (i > 4 ? 'shrug' : 'talkAngry') : i === 2 ? 'scratch' : 'talkB', fade: .25 }; yield this.talk([L[i]]); p.act = null; }
    this.view = 'gate'; this.state = 'saved'; this.draw(); H.free = 1; G.bus.emit('gate'); yield this.all(this.go(this.a, q.cell.cx + .7, q.cell.z1 + 1.3), this.go(this.b, q.cell.cx + 1.6, q.cell.z1 + 1.9)); yield this.hero([[q.cell.cx, q.cell.z1 - .5], [q.cell.cx, q.cell.z1 + .9]]);
    // out together
    this.view = 'walk'; const dz = q.door.z, dx = q.door.x; yield this.all(this.hero([[dx - .6, dz - 1.6], [dx, dz - .3], [dx - .1, q.out.z]], 1.45), (function () { let k = 0, f = null, S = [[dx - .3, dz - 1.2], [dx - .25, dz + .5], [q.out.x - 1.0, q.out.z + .2]]; const me = this; f = me.go(me.a, ...S[0]); return dt => f(dt) && (++k >= S.length || (f = me.go(me.a, ...S[k]), false)); }).call(this), (function () { let k = 0, f = null, S = [[dx + .4, dz - 1.9], [dx + .25, dz + .2], [q.out.x + 1.0, q.out.z]]; const me = this; f = me.go(me.b, ...S[0]); return dt => f(dt) && (++k >= S.length || (f = me.go(me.b, ...S[k]), false)); }).call(this));
    this.view = 'bye'; const P = G.player; for (const p of [this.a, this.b]) { p.h = Math.atan2(P.x - p.x, P.z - p.z); p.st = 'idle'; } P.h = Math.atan2(this.a.x - P.x, this.a.z - P.z); this.a.act = { id: 'wave', once: true, fade: .2 }; this.G.hud.shout(...SCRIPT.bye.slice(1)); yield this.talk([SCRIPT.bye], 1); yield this.wait(1.1); this.a.act = null; G.save.stats.saved = (G.save.stats.saved || 0) + 1;
    // they stroll off to their next engagement
    const [rx, rz] = H.road; for (const [p, k] of [[this.a, 0], [this.b, 1]]) { p.keep = 0; p.free = 1; p.st = 'goto'; p.tx = rx + (k ? 6 : 8) * Math.cos(H.dir); p.tz = rz - (k ? 6 : 8) * Math.sin(H.dir); p.near = .8; p.safe = 0; p.scene = 0; } this.end('saved');
  }
  *out() { const q = this.H.q; this.H.free = 1; this.G.bus.emit('gate'); this.view = 'gate'; yield this.wait(.6); yield this.hero([[q.cell.cx, q.cell.z1 - .5], [q.cell.cx, q.cell.z1 + 1.1]]); this.G.hud.fade(true); yield this.wait(.55); const P = this.G.player, [x, z] = this.H.out; P.auto = null; P.x = x; P.z = z; P.y = this.H.y; P.h = this.H.h; yield this.wait(.25); this.G.hud.fade(false); this.end(this.state); }
  end(how) {
    const G = this.G, P = G.player; this.on = false; this.saving = 0; this.cond = this.gen = null; this.el.hidden = true; document.body.classList.remove('jailed'); G.camFn = null; G.freeze = false; P.auto = null; P.sit = null; for (const p of this.cast) if (p !== this.a && p !== this.b) { p.keep = 0; p.gone = 1; const i = G.crowd.list.indexOf(p); if (i >= 0) G.crowd.list.splice(i, 1); } this.cast = []; this.a = this.b = null; this.H.free = 0; G.cc.snap(P); G.police.cool = 10; G.hour = (G.hour + .5) % 24;
    G.bus.emit('toast', ...(how === 'saved' ? ['ജാമ്യമില്ലാതെ പുറത്ത്!', 'Out without paying a rupee. Kerala style'] : how === 'paid' ? ['ജാമ്യത്തിൽ പുറത്ത്', 'Out on bail'] : ['ശിക്ഷ കഴിഞ്ഞു', 'Sentence served. You are free'])); G.store();
  }
  // camera places, in the station's own coordinates
  cam(dt, c) {
    const H = this.H, q = H.q, P = G_(this).player, V = { cell: [[-1.75, 1.55, 1.7], [-3.1, 1.0, -3.3], 62], door: [[-1.6, 1.75, -1.4], [1.35, 1.25, 3.6], 62], desk: [[-.6, 1.75, -2.35], [2.55, 1.15, .1], 60], si: [[.7, 1.6, 1.9], [2.55, 1.25, -1.4], 52], gate: [[.1, 1.7, 1.9], [-3.0, 1.05, -1.0], 62], walk: [[-3.6, 2.2, 3.1], [1.2, 1.0, 1.3], 66], bye: [[q.out.x + .5, 1.45 - q.FL, q.out.z + 4.0], [q.out.x - .25, 1.05 - q.FL, q.out.z], 52] }[this.view]; if (!V) return; const [e, l, f] = V, [X, Z] = H.w(e[0], e[2]), [A, B] = H.w(l[0], l[2]); this.ct = 0; c.position.set(X, H.fl + e[1] + Math.sin(this.G.time * .5) * .02, Z); c.lookAt(A, H.fl + l[1], B); if (c.fov !== f + (innerHeight > innerWidth ? 14 : 0)) { c.fov = f + (innerHeight > innerWidth ? 14 : 0); c.updateProjectionMatrix(); } c.updateMatrixWorld();
  }
  draw() {
    const G = this.G, E = this.el, q = s => E.querySelector(s), S = (s, x) => { q(s).textContent = x; }, hopeless = this.broke, [a, b] = tr('ലോക്കപ്പ്', 'In the lock-up'); S('h2 b', a); S('h2 span', b); E.dataset.s = this.state; q('.lv').replaceChildren(...[1, 2, 3].map(i => { const u = document.createElement('i'); u.className = i <= this.lvl ? 'on' : ''; return u; }));
    S('.lvt', `${one('വാണ്ടഡ് ലെവൽ', 'Wanted level')} ${this.lvl}/3 · ${this.serious ? one('വലിയ കുറ്റം', 'serious offence') : one('പിഴ അടച്ചില്ല', 'fine not paid')}`); q('.why').replaceChildren(...this.why.slice(0, 3).map(w => { const u = document.createElement('li'); u.textContent = one(...w); return u; })); S('.bail', `${this.serious ? one('ജാമ്യം', 'Bail') : one('പിഴ', 'Fine')} ₹${fmt(this.fine)}`); S('.have', `${one('കയ്യിൽ', 'You have')} ₹${fmt(G.save.cash)}`); E.classList.toggle('poor', hopeless && this.state === 'in');
    const p = q('.pay'); p.hidden = this.state !== 'in' || hopeless; p.textContent = `${this.serious ? one('ജാമ്യം അടയ്ക്കാം', 'Pay the bail') : one('പിഴ അടയ്ക്കാം', 'Pay the fine')} · ₹${fmt(this.fine)}`; S('.note', one(...(this.state === 'in' ? (this.saving ? ['വെള്ളയിട്ട രണ്ടുപേർ എസ്.ഐ.യെ കാണാൻ വന്നിട്ടുണ്ട്...', 'Two men in white have come to see the inspector…'] : hopeless ? ['പൈസയില്ല, അതുകൊണ്ട് കാത്തിരിക്കാം. ആരെങ്കിലും പറയാൻ വരുമായിരിക്കും.', 'You cannot pay, so you wait. Perhaps somebody will speak up for you.'] : ['ഇപ്പോൾ അടച്ചാൽ ഇറങ്ങാം, അല്ലെങ്കിൽ സമയം തീരും വരെ ഇരിക്കാം.', 'Pay now and walk out, or wait until your time is up.']) : this.state === 'paid' ? ['അടച്ചു. വാതിൽ തുറക്കുന്നു.', 'Paid. The door is opening.'] : this.state === 'saved' ? ['എസ്.ഐ. തോറ്റു. നീ പുറത്ത്!', 'The inspector has given up. You are free!'] : ['സമയം കഴിഞ്ഞു.', 'Your time is up.']))); q('.clock').hidden = this.state !== 'in' || !!this.saving;
  }
}
const G_ = j => j.G;
