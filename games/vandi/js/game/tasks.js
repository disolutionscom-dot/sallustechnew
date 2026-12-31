// The task list: three small jobs that change as they are finished, and one bonus task for each day of the calendar.
import M, { nearRoad, shore, ground, surface, edgeAt } from '../world/map.js';
import { Geo, L } from '../world/geo.js';
import { PLACES } from '../data/places.js';
import { len } from './jobs.js';
import { route } from '../world/map.js';
import { hyp, clamp, rng } from '../util.js';
import { SET, tr, one, t as ui } from '../i18n.js';
const $ = s => document.querySelector(s), fmt = n => Math.round(n).toLocaleString('en-IN'), at = id => PLACES.find(p => p.id === id), R = Math.random;
const MARKET = [{ x: 1475, z: 3060, ml: 'കണ്ണൂർ മാർക്കറ്റ്', en: 'Kannur market' }, { x: -1183, z: -1651, ml: 'അഴീക്കോട് മാർക്കറ്റ്', en: 'Azhikode market' }, { x: 1060, z: -2110, ml: 'പുതിയതെരു മാർക്കറ്റ്', en: 'Puthiyatheru market' }];
export const TASKS = {
  parcel: { ml: 'പാഴ്സൽ മാർക്കറ്റിലേക്ക്', en: 'Parcel to the market', pay: 250 }, station: { ml: 'ആളെ സ്റ്റേഷനിലേക്ക്', en: 'Passenger to the station', pay: 300 },
  fish: { ml: 'മീൻ കടയിലേക്ക്', en: 'Harbour fish to the shop', pay: 350 }, drive: { ml: 'സമയത്തോട് മത്സരം', en: 'Timed drive', pay: 300 },
  lunch: { ml: 'ഉച്ചയൂണ് മൂന്ന് വീട്ടിൽ', en: 'Lunch for three houses', pay: 220 }, nets: { ml: 'കടലിലെ വല', en: 'Nets in by boat', pay: 450 }, cans: { ml: 'പാട്ട വെടി', en: 'Knock down the cans', pay: 200 },
};
const DAILY = ['parcel', 'station', 'fish', 'drive', 'lunch', 'nets'], today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export class Tasks {
  constructor(G) {
    this.G = G; this.el = $('#tasks'); this.key = ''; this.t = 0; const s = G.save; s.task ||= { list: ['parcel', 'drive', 'fish'], n: 0, day: '', daily: null, streak: 0 }; s.task.list = s.task.list.filter(k => TASKS[k]); while (s.task.list.length < 3) this.add();
    this.el.querySelector('header').addEventListener('click', () => { s.set.tl = s.set.tl ? 0 : 1; this.key = ''; G.keep(); }); this.el.querySelector('.rows').addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.start(b.dataset.k, b.dataset.d === '1'); }); this.day();
  }
  get S() { return this.G.save.task; }
  has(k) { return k !== 'cans' || !!this.G.save.bag?.gun; }
  add() { const L = this.S?.list || this.G.save.task.list, D = this.S?.daily, P = Object.keys(TASKS).filter(k => !L.includes(k) && k !== this.last && !(D && !D.done && D.k === k) && this.has(k)); L.push(P[R() * P.length | 0] || 'parcel'); }
  // a new date brings a new bonus task; missing a day ends the run of days
  day() { const s = this.S, d = today(); if (s.day === d && s.daily) return; const y = new Date(Date.now() - 864e5), was = `${y.getFullYear()}-${y.getMonth() + 1}-${y.getDate()}`; if (!(s.day === was && s.daily?.done)) s.streak = 0; let h = 7; for (const c of d) h = h * 31 + c.charCodeAt(0) >>> 0; s.day = d; s.daily = { k: DAILY[h % DAILY.length], done: 0 }; const i = s.list.indexOf(s.daily.k); if (i >= 0) { s.list.splice(i, 1); this.add(); } this.key = ''; }
  bonus() { return 500 + Math.min(6, this.S.streak) * 100; }
  pay(k, daily) { return TASKS[k].pay * (daily ? 2 : 1) + (daily ? this.bonus() : 0); }
  // rows for the list and for the menu: [key, daily, names, reward, done]
  rows() { const s = this.S; return [...s.list.map(k => [k, 0, TASKS[k], this.pay(k)]), [s.daily.k, 1, TASKS[s.daily.k], this.pay(s.daily.k, 1), s.daily.done]]; }
  morning() { this.last = null; this.S.list = []; for (let i = 0; i < 3; i++) this.add(); this.key = ''; }
  start(k, daily) {
    const G = this.G, J = G.jobs; if (G.state !== 'play' || G.freeze || G.jail.on || G.race?.on) return; if (G.police.h) { G.bus.emit('toast', 'ആദ്യം പോലീസിനെ ഒഴിവാക്ക്', 'Lose the police first'); return; } if (daily && this.S.daily.done) { G.bus.emit('toast', 'ഇന്നത്തേത് കഴിഞ്ഞു, നാളെ വാ!', 'Done for today. Come back tomorrow'); return; } if (J.cur) { if (J.cur.task) return; J.stop(); } if (G.menu.on) G.menu.close(); G.deal.close();
    const T = TASKS[k]; G.bus.emit('mission'); G.hud.pop(T.ml, T.en); J.start({ ml: T.ml, en: T.en, task: k, daily }, this[k](J, G, daily));
  }
  // paid in full, sometimes with something on top for good work
  finish(k, daily, extra = 0, why = '') {
    const G = this.G, s = this.S, base = this.pay(k, daily), sum = base + Math.round(extra); G.pay(sum); s.n++; G.save.stats.tasks = (G.save.stats.tasks || 0) + 1; if (daily) { s.daily.done = 1; s.streak++; } else { const i = s.list.indexOf(k); this.last = k; if (i >= 0) { s.list.splice(i, 1); this.add(); } } this.key = ''; const T = TASKS[k];
    G.splash(daily ? 'ഇന്നത്തെ ബോണസ്!' : 'പണി തീർന്നു!', daily ? 'Daily bonus done' : 'Task complete', sum, [one(T.ml, T.en), extra ? `${ui(why)} +₹${fmt(extra)}` : '', daily ? `${ui('Days in a row')}: ${s.streak}` : ''].filter(Boolean).join(' · ')); G.bus.emit('win'); G.bus.emit('break'); G.jobs.stop(); G.store();
  }
  // a fair average speed for what he is driving, in metres a second
  pace() { const v = this.G.player.v; return v ? clamp(v.d.vmax * .42, 4, 9.5) : 3.4; }
  far(x, z) { const P = this.G.player, w = route(P.x, P.z, x, z); return w ? len(w) : hyp(P.x - x, P.z - z) * 1.4; }
  // beside the road nearest to a place
  kerb(p) { const n = nearRoad(p.x, p.z, 400, 2, {}) || nearRoad(p.x, p.z, 600, 3, {}), sd = Math.sign((p.x - n.px) * n.tz - (p.z - n.pz) * n.tx) || 1, u = n.e.hw + 1.2; return { ...p, x: n.px + n.tz * u * sd, z: n.pz - n.tx * u * sd, px: n.px + n.tz * n.e.hw * .45 * sd, pz: n.pz - n.tx * n.e.hw * .45 * sd, h: Math.atan2(-n.tz * sd, n.tx * sd) }; }
  near(L, min) { const P = this.G.player, S = L.slice().sort((a, b) => hyp(a.x - P.x, a.z - P.z) - hyp(b.x - P.x, b.z - P.z)); return S.find(p => hyp(p.x - P.x, p.z - P.z) > min) || S[S.length - 1]; }
  // ---------------------------------------------------------------- the tasks, each read top to bottom
  *parcel(J, G, d) {
    const a = J.spot(60, 220), p = J.ped(a, 'long', 'wave'); yield J.go(a.px, a.pz, { r: 5, ml: 'പാഴ്സൽ വാങ്ങണം', en: `Pick up the parcel near ${a.en}` }); G.bus.emit('seat'); p.st = 'idle'; G.player.carry = 'bag'; const m = this.kerb(this.near(MARKET, 350)); J.say([['കടക്കാരൻ · Shopkeeper', 'ഇത് മാർക്കറ്റിൽ എത്തിക്കണേ, പൊട്ടിക്കല്ലേ!', 'Take this to the market, and please do not break it!']]);
    J.hurt = 0; J.limit(m.x, m.z, this.pace(), 50); yield J.go(m.px, m.pz, { r: 8, ml: m.ml, en: `Deliver the parcel to ${m.en}`, tick: () => { J.note = J.hurt ? ui('Careful with it!') : ''; } }); this.finish('parcel', d, J.hurt < 2 ? 60 : 0, 'Not a scratch');
  }
  *station(J, G, d) {
    const S = this.kerb(at('station')), P = G.player, ok = v => v && !v.d.boat && !['cycle', 'moped', 'bike', 'bullet', 'scooter', 'sports'].includes(v.k); if (!ok(P.v)) { J.aim('ഒരു വണ്ടി വേണം', 'Find a vehicle with a seat for a passenger'); yield () => ok(P.v) && Math.abs(P.v.vf) < 9; } const v = P.v; if (!v.keep) { v.keep = 1; J.cars.push(v); } J.veh = v;
    const far = hyp(P.x - S.x, P.z - S.z), a = far > 260 ? J.spot(50, 200) : J.spot(420, 900), p = J.ped(a, 'pants', 'wave'); yield J.go(a.px, a.pz, { r: 8, veh: v, ml: 'യാത്രക്കാരൻ കാത്തുനിൽക്കുന്നു', en: `Passenger waiting near ${a.en}` }); J.say([['യാത്രക്കാരൻ · Passenger', 'വേഗം സ്റ്റേഷനിലേക്ക്! ട്രെയിൻ പോകും!', 'To the station, quick! I will miss my train!']]); J.aim('കയറട്ടെ...', 'He is getting in'); yield J.getIn(p, v);
    const L = this.far(S.x, S.z); J.limit(S.x, S.z, this.pace(), 45); yield J.go(S.px, S.pz, { r: 9, veh: v, ml: 'റെയിൽവേ സ്റ്റേഷൻ', en: 'Drive to the railway station' }); const left = J.t; J.t = null; J.getOut(v, 1, p.o); J.say([['യാത്രക്കാരൻ · Passenger', 'ട്രെയിൻ കിട്ടി! നന്ദി ചേട്ടാ!', 'I made my train! Thank you, chetta!']]); yield J.wait(1.2); this.finish('station', d, L * .07 + Math.min(120, left * 2), 'Distance and time left');
  }
  *fish(J, G, d) {
    const h = [at('ayikkara'), at('azhikkal'), ...G.harbour.docks.filter(q => q.k === 'vallam')].sort((a, b) => hyp(a.x - G.player.x, a.z - G.player.z) - hyp(b.x - G.player.x, b.z - G.player.z)).slice(0, 4).map(q => this.kerb(q)).map(q => ({ q, L: this.far(q.x, q.z) })).sort((a, b) => a.L - b.L)[0].q; yield J.go(h.px, h.pz, { r: 9, ml: h.ml, en: `Fetch the fish from the boats: ${h.en}` }); G.bus.emit('seat'); G.player.carry = 'fish'; J.say([['മീൻകാരൻ · Fisherman', 'നല്ല അയലയാ! ഐസ് ഉരുകും മുമ്പ് എത്തിക്ക്!', 'Fresh mackerel! Get it there before the ice melts!']]); const s = J.spot(600, 1500); J.ped(s, 'lungi', 'wave');
    const L = this.far(s.x, s.z); J.limit(s.x, s.z, this.pace(), 40); const T = J.t; yield J.go(s.px, s.pz, { r: 8, ml: 'മീൻ കട', en: `Take the fish to the shop at ${s.en}`, tick: () => { J.note = ''; } }); const fresh = J.t / T; J.t = null; this.finish('fish', d, L * .06 + (fresh > .35 ? 80 : 0), fresh > .35 ? 'Still fresh' : 'Distance');
  }
  *drive(J, G, d) {
    const P = G.player; if (!P.v || P.v.d.boat) { J.aim('ഒരു വണ്ടി എടുക്ക്', 'Get into any vehicle'); yield () => P.v && !P.v.d.boat; } const v = P.v, N = 5, w = [P.v]; let from = P.v; const S = []; for (let i = 0; i < N; i++) { const s = J.spot(220, 480, { from }); S.push(s); from = s; } J.say([['', 'അഞ്ച് വളയം, ഒരു വണ്ടി, ഒരു ക്ലോക്ക്!', 'Five rings, one vehicle and a clock!']]); let L = 0; for (let i = 0; i < N; i++) { const a = i ? S[i - 1] : w[0], q = route(a.x, a.z, S[i].x, S[i].z); L += q ? len(q) : 400; } J.t = Math.round(L / this.pace() + 25); J.veh = null;
    for (let i = 0; i < N; i++) { J.note = `${i + 1}/${N}`; yield J.go(S[i].px, S[i].pz, { r: 9, stop: false, ml: `വളയം ${i + 1} / ${N}`, en: `Ring ${i + 1} of ${N}` }); G.bus.emit('beep', 1); } const left = J.t; J.t = null; this.finish('drive', d, Math.min(200, left * 4), 'Time left');
  }
  *lunch(J, G, d) { const S = []; let from = G.player; for (let i = 0; i < 3; i++) { const s = J.spot(90, 260, { from, cls: 3 }); S.push(s); from = s; } G.player.carry = 'bag'; J.t = 200; for (let i = 0; i < 3; i++) { const p = J.ped(S[i], ['saree', 'long', 'churi'][i], 'wave'); yield J.go(S[i].px, S[i].pz, { r: 6, ml: `ഊണ് ${i + 1} / 3`, en: `Lunch box ${i + 1} of 3` }); p.st = 'idle'; G.bus.emit('seat'); if (i === 0) J.say([['വീട്ടുകാരി · Lady of the house', 'ആഹാ, ചൂടോടെ എത്തിയല്ലോ!', 'Ah, it is still warm!']]); } const left = J.t; J.t = null; this.finish('lunch', d, left > 90 ? 50 : 0, 'Served warm'); }
  *nets(J, G, d) {
    const P = G.player, D = G.harbour.docks.slice().sort((a, b) => hyp(a.x - P.x, a.z - P.z) - hyp(b.x - P.x, b.z - P.z))[0], q = () => D.v && !D.v.gone ? D.v : D; if (!P.v?.d.boat) { J.aim(`${D.ml}: ബോട്ടിൽ കയറ്`, `Board a boat at ${D.en}`); const K = this.kerb(D); G.gps.job = { x: K.px, z: K.pz }; yield () => { const o = q(); J.tgt = P.v?.d.boat ? null : { x: o.x, z: o.z, r: 4, y: .1 }; if (hyp(o.x - P.x, o.z - P.z) < 90) G.gps.job = null; return P.v?.d.boat; }; } G.gps.job = null; const v = P.v; v.job = 1; const from = { x: v.x, z: v.z }, F = []; const a0 = R() * 6.28; for (const strict of [1, 0]) for (let k = 0; k < 400 && F.length < 3; k++) { const a = a0 + k * .7, r = 60 + R() * 140, x = from.x + Math.sin(a) * r, z = from.z + Math.cos(a) * r; if (ground(x, z) < -1.6 && shore(x, z) > -420 && F.every(f => hyp(f.x - x, f.z - z) > 45) && [[7, 0], [-7, 0], [0, 7], [0, -7], [0, 0]].every(([u, v]) => surface(x + u, z + v, 9) < .3) && (!strict || (this.open(F[F.length - 1] || from, { x, z }) && (F.length < 2 || this.open({ x, z }, from))))) F.push({ x, z }); } if (!F.length) { J.fail('ഇവിടെ വലയില്ല', 'No nets near here. Try another landing place'); return; }
    this.floats(F); try { for (let i = 0; i < F.length; i++) { const f = F[i]; J.note = `${i}/${F.length}`; J.aim(`വല ${i + 1} / ${F.length}`, `Pull in net ${i + 1} of ${F.length}`); J.tgt = { x: f.x, z: f.z, r: 5, y: .1 }; yield () => P.v?.d.boat && hyp(P.v.x - f.x, P.v.z - f.z) < P.v.d.hw + 5.5; f.m.visible = false; G.bus.emit('splash', .3); G.bus.emit('beep', 1); } J.note = `${F.length}/${F.length}`; J.aim('കരയിലേക്ക് തിരിച്ച്', 'Bring the catch back to the shore'); J.tgt = { x: D.x, z: D.z, r: 9, y: .1 }; yield () => hyp((P.v || P).x - D.x, (P.v || P).z - D.z) < 16 && (!P.v || Math.abs(P.v.vf) < 2.5); } finally { this.floats(null); v.job = 0; } this.finish('nets', d, F.length * 30, 'A good catch');
  }
  *cans(J, G, d) { const A = G.gun.nearest(); if (!A) { J.fail('സ്ഥലമില്ല', 'No range near here'); return; } if (!G.save.ammo) G.save.ammo = 12; const n0 = nearRoad(A.x, A.z, 200, 3, {}); G.gps.job = { x: n0.px, z: n0.pz }; J.aim('പാട്ടകളുടെ അടുത്തേക്ക്', 'Go to the row of cans'); J.tgt = { x: A.x, z: A.z, r: 7 }; yield () => hyp(A.x - G.player.x, A.z - G.player.z) < 15 && !G.player.v; G.gps.job = null; J.tgt = null; G.gun.stand(A); J.t = 60; J.aim('എല്ലാം വീഴ്ത്ത്!', 'Knock them all down'); yield () => { const n = A.t.filter(q => q.st).length; J.note = `${n}/${A.t.length}`; return n === A.t.length; }; const left = J.t; J.t = null; this.finish('cans', d, left * 2, 'Time left'); }
  // open water all the way between two points: no shallows, no jetty
  open(a, b) { const n = Math.ceil(hyp(b.x - a.x, b.z - a.z) / 3); for (let i = 1; i < n; i++) { const t = i / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; if (surface(x, z, 9) > .3 || (i > 6 && ground(x, z) > -1.2)) return false; } return true; }
  // orange floats that ride the swell
  floats(F) { const G = this.G; if (this.fl) for (const f of this.fl) { G.S.remove(f.m); } this.fl = F; if (!F) return; if (!this.fg) { const b = new Geo(); b.mat(L.FLAT, '#ff7a1a', 0, 5); b.sphere(0, .16, 0, .42, 12, 8); b.mat(L.FLAT, '#f6f2e6', 0, 5); b.cyl(0, .5, 0, .03, .03, 1.1, 6); b.mat(L.FLAT, '#c3161c', 0, 5); b.box(.2, 1.25, 0, .4, .3, .02); this.fg = b.build(); this.fg.computeBoundingSphere(); } for (const f of F) { f.m = new G.THREE.Mesh(this.fg, G.land.mat); f.m.position.set(f.x, 0, f.z); G.S.add(f.m); } }
  // ---------------------------------------------------------------- on screen
  update(dt) {
    const G = this.G, P = G.player; if (this.fl) for (const f of this.fl) { f.m.position.y = G.wat.height(f.x, f.z); f.m.rotation.z = Math.sin(G.time * 1.3 + f.x) * .12; } if (P.carry && (!G.jobs.cur?.task || P.v)) { if (!G.jobs.cur?.task) P.carry = null; } if ((this.t -= dt) > 0) return; this.t = .25; this.day(); const hide = !!G.jobs.cur || G.police.h > 0 || G.jail.on || !!G.deal.cur || !!G.line.me || !!G.race?.on || !!G.race?.busy || G.freeze, open = !G.save.set.tl && !(P.v && (Math.abs(P.v.vf) > 8 || innerWidth < innerHeight)) && !G.homes.room && !G.gun.out, key = [hide, open, SET.lang, this.S.list, this.S.daily.k, this.S.daily.done, this.S.streak].join();
    if (key === this.key) return; this.key = key; this.el.hidden = hide; if (hide) return; this.el.classList.toggle('shut', !open); const [a] = tr('പണികൾ', 'Tasks'); this.el.querySelector('header b').textContent = a; this.el.querySelector('header span').textContent = SET.lang === 'ml' ? 'Tasks' : ''; this.el.querySelector('.rows').replaceChildren(...this.rows().map(([k, daily, T, pay, done]) => { const b = document.createElement('button'), n = document.createElement('b'), m = document.createElement('em'); b.dataset.k = k; b.dataset.d = daily; b.className = (daily ? 'daily' : '') + (done ? ' done' : ''); n.textContent = (daily ? '★ ' : '') + one(T.ml, T.en); m.textContent = done ? '✓' : '₹' + fmt(pay); b.append(n, m); return b; }));
  }
}
