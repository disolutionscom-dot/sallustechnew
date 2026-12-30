// The Kannur to Azhikkal bus line. Private buses that keep to the real road and halt at the real stops,
// a ride where the bus drives itself while you look out, and the same service with you at the wheel.
import { ground } from '../world/map.js';
import { RT, at, proj, half } from '../world/corridor.js';
import { rng, hyp, clamp, lerp, damp, wrapPi } from '../util.js';
const R = rng((Date.now() / 997) | 0), sleep = ms => new Promise(r => setTimeout(r, ms)), WHO = ['saree', 'churi', 'long', 'casual', 'pants', 'abaya', 'shawl', 'mundu', 'lungi'], COND = 'കണ്ടക്ടർ · Conductor', _p = {};
const km = m => m < 950 ? Math.max(0, Math.round(m / 10) * 10) + ' m' : (m / 1000).toFixed(1) + ' km';

export class BusLine {
  constructor(G) {
    this.G = G; this.list = []; this.t = 3; this.me = null; this.view = 0; this.yo = 0; this.po = 0; this.el = document.querySelector('#ride');
    if (this.el) this.el.addEventListener('click', e => { const b = e.target.closest('button'); if (b && this.me) ({ next: () => this.skip(), drive: () => this.wheel(), off: () => this.alight() })[b.dataset.r]?.(); });
  }
  get n() { return RT.stops.length; }
  // where the middle of the bus comes to rest for stop i, travelling in direction dir (+1 towards Azhikkal)
  mark(i, dir) { const q = RT.stops[i], h = this.G.way.halts[q.id]; return clamp(((h && h[dir]) ?? q.s) - dir * 2.5, 8, RT.L - 7); }
  // where the k-th person stands for it
  kerb(i, dir, k = 0) { const s = this.mark(i, dir) + dir * (4.6 - k * .85), p = at(s, _p), u = dir * (half(s) + 1.15 + (k % 2) * .75), q = at(s, _p); return { x: q.x + q.tz * u, z: q.z - q.tx * u, h: Math.atan2(-q.tz * dir, q.tx * dir) + (R() - .5) * .5 }; }
  // a bus on the route at distance s, with the rest of the road planned out
  put(dir, s, k, o = {}) {
    const C = RT.chain; let n = C.findIndex(c => s >= c.s && s <= c.t); if (n < 0) n = s <= C[0].s ? 0 : C.length - 1; const { e, dir: d0 } = C[n], d = d0 * dir, se = clamp((s - e.rt.s0) * d0, 0, e.L), v = this.G.traffic.spawnOn(e, d, d > 0 ? se : e.L - se, k, o);
    v.plan = (dir > 0 ? C.slice(n + 1) : C.slice(0, n).reverse()).map(q => [q.e, q.dir * dir]); v.brave = 1.12; v.v = 0; v.vf = 0; return v;
  }
  room(x, z, r, skip) { for (const v of [...this.G.fleet.list]) if (v !== skip && v !== this.G.player.v && hyp(v.x - x, v.z - z) < r) this.G.fleet.remove(v); }
  go(b) { b.i += b.dir; b.st = 'go'; b.since = 0; b.rem = 1e9; b.v.halt = null; }

  // ---------------------------------------------------------------- driving to the timetable
  update(dt) {
    const G = this.G; for (let i = this.list.length - 1; i >= 0; i--) { const b = this.list[i], v = b.v; if (v.gone || b.off || v.mode === 'player' || (v.mode === 'ai' && !v.plan && !b.end)) { v.halt = null; v.pull = 0; this.list.splice(i, 1); continue; } if (v.mode === 'ai') this.keep(b, dt); }
    if (this.el) this.panel(); this.t -= dt; if (this.t > 0 || G.state !== 'play' || G.freeze) return; this.t = 3.5; const f = G.player, p = proj(f.x, f.z, 160); if (!p || this.list.filter(b => !b.me).length >= (G.q.cars < 20 ? 1 : 2)) return;
    // now and then another bus of the line comes along
    const dir = R() < .5 ? 1 : -1, s = p.s + (R() < .5 ? 1 : -1) * (150 + R() * 80); if (s < 60 || s > RT.L - 60 || RT.stops.some(q => Math.abs(q.s - s) < 16)) return; const q = at(s, {}), dx = q.x - G.cam.position.x, dz = q.z - G.cam.position.z, D = hyp(dx, dz), m = G.cam.matrixWorld.elements; if (D < 110 || ((-m[8] * dx - m[10] * dz) / D > .5 && D < 210) || G.fleet.list.some(v => hyp(v.x - q.x, v.z - q.z) < 17)) return;
    const v = this.put(dir, s, R.pick(['bus3', 'bus2', 'bus3', 'bus2', 'bus'])); v.v = 9; let i = RT.stops.findIndex((_, k) => dir > 0 ? this.mark(k, 1) > s + 20 : this.mark(this.n - 1 - k, -1) < s - 20); if (i < 0) { G.fleet.remove(v); return; } if (dir < 0) i = this.n - 1 - i; this.list.push({ v, dir, i, s, st: 'go', since: 0 });
  }
  keep(b, dt) {
    const v = b.v, p = proj(v.x, v.z, 34, b.s - 45, b.s + 70), J = this.G.jobs; if (p) b.s = p.s; b.since = (b.since || 0) + dt;
    if (b.st === 'go') {
      if (b.i < 0 || b.i >= this.n) { b.end = 1; v.halt = v.ps; if (!b.me && hyp(v.x - this.G.player.x, v.z - this.G.player.z) > 90) this.G.fleet.remove(v); return; }
      const rem = b.rem = (this.mark(b.i, b.dir) - b.s) * b.dir; v.halt = v.ps + Math.max(0, rem - .15); v.pull = rem < 26 ? .72 : 0; if ((rem < 1.7 || (rem < 6 && b.jam > 2)) && v.v < .4) { b.jam = 0; b.st = 'stop'; b.since = 0; b.t = b.me ? 1e9 : 5 + R() * 4; if (!b.me) this.G.bus.emit('halted', v); } else if (rem < -14) b.i += b.dir;
      // whatever has been blocking the bus for a long while is taken off the road
      b.jam = v.v < .3 && rem > 1.7 ? (b.jam || 0) + dt : 0;
      // people standing in the bay step back from the bus
      if (v.v < .6 && b.since > 2) { const q = this.G.traffic.ahead(v, 9, this.G.crowd.list)[2]; if (q && !q.d && !q.me) { q.x += Math.cos(v.h) * 1.4 * dt; q.z -= Math.sin(v.h) * 1.4 * dt; } }
      if (b.jam > 9) { b.jam = 5; const who = this.G.traffic.ahead(v, 14, null)[2]; if (who && who.d && who !== this.G.player.v) this.G.fleet.remove(who); }
    } else { v.halt = v.ps; if (b.since > .6) v.pull = .72; if ((b.t -= dt) <= 0) this.go(b); }
  }

  // ---------------------------------------------------------------- riding along
  async ride(dir = 1, i = 0, quick) {
    const G = this.G, P = G.player; if (this.busy) return; this.busy = 1; G.jobs.stop(); G.police.clear(); G.freeze = true; if (!quick) { G.hud.fade(true); await sleep(G.test ? 0 : 420); } if (P.v) { const v = P.v; P.v = null; v.mode = 'left'; G.bus.emit('leave', v); }
    const s = this.mark(i, dir), q = at(s, {}); this.room(q.x, q.z, 15); const v = this.put(dir, s, 'bus3', { mine: 1, keep: 1 }), b = this.me = { v, dir, i, s, st: 'stop', t: 1e9, me: 1, since: 0 }; this.list.push(b); P.enter = null; P.v = v; P.x = v.x; P.z = v.z; P.y = v.y; this.view = 0; G.cc.mode = 0;
    await G.warm(v.x, v.z); G.traffic.warm = false; G.traffic.pt = 19; for (let k = 0; k < 12; k++) G.tick(1 / 30, true); G.cc.snap(P); G.freeze = false; this.busy = 0; G.jobs.start({ ml: 'കണ്ണൂർ – അഴീക്കൽ ബസ്', en: 'Kannur to Azhikkal bus', ride: 1 }, this.tour(G.jobs)); G.camFn = (d, c, l) => this.look(d, c, l); G.hud.fade(false);
  }
  *tour(J) {
    const G = this.G, n = this.n, b0 = this.me, end = b0.dir > 0 ? n - 1 : 0, D = RT.stops[end], num = i => b0.dir > 0 ? i + 1 : n - i, first = RT.stops[b0.i]; let got = 1; const line = J.cur ? J.cur : {}; line.line = { i: b0.i, dir: b0.dir };
    G.hud.pop(first.ml, first.en, `Stop ${num(b0.i)} of ${n}`); J.say([[COND, `${D.ml}, ${D.ml}, ${D.ml}! വേഗം കേറ്!`, `${D.en}, ${D.en}, ${D.en}! Get in, quick!`]]); J.aim(`${first.ml} – ${D.ml}`, 'The bus is about to leave'); yield J.wait(G.test ? .5 : 3.4); G.bus.emit('bell', 2); if (this.me && this.me.st === 'stop') this.go(this.me);
    for (;;) {
      let b = this.me; if (!b) return; const i = b.i, q = RT.stops[i], last = i === end, k = last ? 0 : 1 + R.int(4), ps = Array.from({ length: k }, (_, m) => J.ped(this.kerb(i, b.dir, m), R.pick(WHO), m === 1 ? 'phone' : 'idle')); let told = false; J.cur.line = { i, dir: b.dir }; const T = [`${last ? 'അവസാന സ്റ്റോപ്പ്: ' : 'അടുത്ത സ്റ്റോപ്പ്: '}${q.ml}`, `${last ? 'Last stop' : 'Next stop'}: ${q.en}`]; J.aim(...T);
      const r = yield () => { const b = this.me; if (!b) return 'off'; if (b.i !== i) return 'skip'; const d = Math.max(0, b.rem || 0); J.goal = [T[0], `${T[1]} · ${d > 1e8 ? '' : km(d)}`]; J.note = `${num(i)}/${n}`; if (!told && d < 105) { told = true; if (!G.hud.talking) J.say([[COND, `${q.ml}! ${q.ml} ഇറങ്ങാനുണ്ടോ?`, `${q.en}! Anyone for ${q.en}?`]]); } return b.st === 'stop' ? 'here' : false; };
      if (r === 'off') return; if (r === 'skip') { for (const p of ps) p.keep = false; continue; }
      b = this.me; const v = b.v; got++; G.bus.emit('bell', 1); G.hud.pop(q.ml, q.en, `Stop ${num(i)} of ${n}`); J.aim(q.ml, q.en); yield J.wait(.7); this.getDown(v, last ? 4 : R.int(3)); if (ps.length) yield J.getIn(ps, v); v.pax = []; J.peds = J.peds.filter(p => !p.in); yield J.wait(last ? 2.6 : 1.5); if (!this.me) return;
      if (this.me.want || last) { if (last) { G.hud.ticket('കണ്ണൂർ – അഴീക്കൽ', `Arrived at ${q.en}`, [['സ്റ്റോപ്പ് · Stops seen', `${Math.min(got, n)} / ${n}`], ['ദൂരം · Distance', (RT.L / 1000).toFixed(1) + ' km']], null); G.bus.emit('win'); G.bus.emit('break'); } J.stop(); return; }
      if (this.me.i === i && this.me.st === 'stop') { G.bus.emit('bell', 2); this.go(this.me); }
    }
  }
  getDown(v, n) { const s = Math.sin(v.h), c = Math.cos(v.h); for (let i = 0; i < n; i++) { const X = v.x + c * (v.d.hw + .5) + s * (-1.8 + i * .5), Z = v.z - s * (v.d.hw + .5) + c * (-1.8 + i * .5); this.G.crowd.add({ x: X, z: Z, o: R.pick(WHO), r: R(), h: v.h + 1.5, st: 'goto', tx: X + c * 2.6 - s * (3 + i), tz: Z - s * 2.6 - c * (3 + i), near: .6, free: 1, safe: 1 }); } if (n) this.G.bus.emit('seat'); }
  // on to 90 m before the next stop
  async skip() {
    const G = this.G, b = this.me; if (!b || this.busy) return; let i = b.i + (b.st === 'stop' ? b.dir : 0); if (i < 0 || i >= this.n) return; this.busy = 1; G.freeze = true; G.hud.fade(true); await sleep(G.test ? 0 : 340); const old = b.v, s = clamp(this.mark(i, b.dir) - b.dir * 88, 8, RT.L - 7), q = at(s, {}); this.room(q.x, q.z, 16, old); const v = this.put(b.dir, s, old.k, { mine: 1, keep: 1 }); v.v = 7; G.player.v = v; G.fleet.remove(old); Object.assign(b, { v, i, s, st: 'go', since: 9, rem: 88, jam: 0 }); this.yo = 0;
    G.player.x = v.x; G.player.z = v.z; await G.warm(v.x, v.z); G.traffic.warm = false; G.traffic.pt = 19; for (let k = 0; k < 6; k++) G.tick(1 / 30, true); G.cc.snap(G.player); G.freeze = false; this.busy = 0; G.hud.fade(false);
  }
  alight() { const b = this.me; if (!b) return; if (b.st === 'stop' || b.v.v < 1) { this.G.jobs.stop(); return; } b.want = 1; this.G.bus.emit('toast', 'അടുത്ത സ്റ്റോപ്പിൽ ഇറക്കാം', 'You will get off at the next stop'); }
  // step down on the kerb side; the bus carries on without you
  leave() { const b = this.me; if (!b) return; this.me = null; b.me = 0; b.want = 0; const P = this.G.player, v = b.v, s = Math.sin(v.h), c = Math.cos(v.h); v.keep = 0; v.mine = 0; b.t = 2.2; if (P.v === v) { P.v = null; P.x = v.x + c * (v.d.hw + .9) + s * 4; P.z = v.z - s * (v.d.hw + .9) + c * 4; P.y = ground(P.x, P.z); P.h = v.h + Math.PI / 2; P.sp = 0; P.air = false; this.G.cc.mode = 0; this.G.cc.snap(P); } if (b.st === 'go') b.off = v.v > 1 ? 0 : b.off; }
  wheel() { const G = this.G, b = this.me; if (!b || this.busy) return; const v = b.v, dir = b.dir, i = b.i + (b.st === 'stop' && b.i !== (dir > 0 ? this.n - 1 : 0) ? dir : 0); this.me = null; b.off = 1; Object.assign(v, { mode: 'player', plan: null, halt: null, pull: 0, driver: null, path: null, w: 0, mine: 1, keep: 1 }); v.lit = [0, 0, 0, 0]; G.camFn = null; G.cc.mode = 0; G.hud.popT = .01; G.hud.say([], true); G.jobs.start({ ml: 'അഴീക്കൽ ബസ് സർവീസ്', en: 'Azhikkal bus service', duty: 1 }, this.service(G.jobs, v, dir, i)); G.jobs.veh = v; G.jobs.must = true; const sn = Math.sin(v.h), cs = Math.cos(v.h); for (const o of [...G.fleet.list]) if (o !== v && o.mode === 'ai' && !o.keep) { const dx = o.x - v.x, dz = o.z - v.z, f = dx * sn + dz * cs; if (f < -v.d.hl && f > -26 && Math.abs(dx * cs - dz * sn) < 4.5) G.fleet.remove(o); } /* nothing between the bus and the camera */ G.cc.snap(G.player); }

  // ---------------------------------------------------------------- the camera while riding: front seat, and the kerb across the road at each stop
  look(dt, cam, l = [0, 0]) {
    const b = this.me, G = this.G; if (!b) return; if (this.view === 1) { G.cc.update(dt, G.player, G.input, l); return; }
    const v = b.v, tall = innerWidth < innerHeight; const come = b.st === 'go' && b.rem < 27, out = b.st === 'stop' || come || b.since < 2.2; if (out !== this.out) { this.out = out; this.yo = this.po = 0; this.dol = 0; } if (l[0] || l[1]) { this.yo = clamp(this.yo - l[0], -2.4, 2.4); this.po = clamp(this.po + l[1], -.6, .7); this.lt = 2.2; } else if ((this.lt = (this.lt || 0) - dt) < 0) { this.yo = damp(this.yo, 0, 1.6, dt); this.po = damp(this.po, 0, 1.6, dt); }
    if (out) { const i = b.st === 'stop' || come ? b.i : b.i - b.dir; if (i < 0 || i >= this.n) return; this.dol = (this.dol || 0) + dt; const m = this.mark(i, b.dir), sg = b.dir, p = at(clamp(m + sg * (15.5 - this.dol * .35), 1, RT.L - 1), {}), u = -sg * (half(m) + .5), x = p.x + p.tz * u, z = p.z - p.tx * u, t = at(clamp(m + sg * 2.2, 0, RT.L), {}), w = sg * (half(m) + 1.2), y = ground(x, z) + 3.5; cam.up.set(0, 1, 0); cam.position.set(x, y, z); const tx = t.x + t.tz * w - x, tz = t.z - t.tx * w - z, a = Math.atan2(tx, tz) + this.yo; cam.lookAt(x + Math.sin(a) * 10, y - .95 - this.po * 8, z + Math.cos(a) * 10); this.fovTo(cam, tall ? 78 : 58, dt, true); }
    else { const s = Math.sin(v.h), c = Math.cos(v.h), ex = .15, ey = 2.32, ez = v.d.hl + .12; cam.position.set(v.x + s * ez + c * ex, v.y + v.sus + ey, v.z + c * ez - s * ex); this.hd = this.hd == null || Math.abs(wrapPi(v.h - this.hd)) > 1 ? v.h : this.hd + wrapPi(v.h - this.hd) * (1 - Math.exp(-dt * 5)); cam.rotation.order = 'YXZ'; cam.rotation.set(-v.pitch * .8 - .035 - this.po * .9, this.hd + Math.PI + this.yo, -v.br * .5); this.fovTo(cam, tall ? 86 : 72, dt); }
    cam.updateMatrixWorld(); G.cc.yaw = wrapPi(v.h + Math.PI);
  }
  fovTo(cam, f, dt, snap) { cam.fov = snap || !this.f ? f : damp(cam.fov, f, 3, dt); this.f = 1; cam.updateProjectionMatrix(); }
  panel() { const on = !!this.me && this.G.state === 'play'; if (on !== this.shown) { this.shown = on; this.el.hidden = !on; document.body.classList.toggle('ride', on); } }

  // ---------------------------------------------------------------- you drive
  *service(J, v, dir, i) {
    const G = this.G, n = this.n; let on = 3 + R.int(5), total = 0;
    for (;;) {
      const end = dir > 0 ? n - 1 : 0, D = RT.stops[end]; let sum = 0, served = 0, missed = 0; const m = J.meter = { n: 0, ml: dir > 0 ? 'അഴീക്കൽ' : 'കണ്ണൂർ', en: '' }; J.say([[COND, `${D.ml}, ${D.ml}, ${D.ml}! വേഗം കേറ്!`, `${D.en}, ${D.en}, ${D.en}! Get in, quick!`]]);
      for (; i >= 0 && i < n; i += dir) {
        const q = RT.stops[i], last = i === end, s = this.mark(i, dir), p = at(s, {}), u = dir * (half(s) - 1.5), X = p.x + p.tz * u, Z = p.z - p.tx * u, ps = last ? [] : Array.from({ length: 1 + R.int(4) }, (_, k) => J.ped(this.kerb(i, dir, k), R.pick(WHO), k ? 'idle' : 'wave')), T = [`${last ? 'അവസാന സ്റ്റോപ്പ്: ' : 'അടുത്ത സ്റ്റോപ്പ്: '}${q.ml}`, `${last ? 'Last stop' : 'Next stop'}: ${q.en}`], a = proj(v.x, v.z, 80), leg = a ? Math.abs(a.s - s) : 500; let t = 0;
        const left = Math.abs(end - i) + 1; m.en = left === 1 ? 'last stop' : `${left} stops`; J.cur.line = { i, dir }; J.note = `${dir > 0 ? i + 1 : n - i}/${n}`; J.aim(...T); J.tgt = { x: X, z: Z, r: 6.5 }; G.gps.job = { x: X, z: Z };
        const r = yield dt => { t += dt; if (G.player.v !== v) { J.alt = ['വണ്ടിയിൽ തിരിച്ചു കയറ്', 'Get back in your bus']; return; } J.alt = null; const d = hyp(v.x - X, v.z - Z); if (d < 9.5 && Math.abs(v.vf) < 1.4) return 'ok'; if (last) return; const w = proj(v.x, v.z, 45); if (w && (w.s - s) * dir > 60 && d > 60) return 'miss'; };
        J.tgt = null; G.gps.job = null; if (r === 'miss') { missed++; for (const p of ps) { p.keep = false; p.st = 'angry'; } G.bus.emit('toast', `${q.ml} വിട്ടുപോയി!`, `You drove past ${q.en}`); continue; }
        G.bus.emit('bell', 1); G.hud.pop(q.ml, q.en, `Stop ${dir > 0 ? i + 1 : n - i} of ${n}`); J.aim('ആളിറങ്ങട്ടെ, കേറട്ടെ...', 'Passengers getting on and off'); const off = last ? Math.min(on, 5) : Math.min(on, R.int(4)); this.getDown(v, Math.min(off, 4)); on = last ? 0 : on - off; if (ps.length) { yield J.getIn(ps, v); on += ps.length; } else yield J.wait(1.6); v.pax = []; const f = (last ? 40 : 0) + ps.length * 12 + off * 4 + (t < leg / 6.5 + 16 ? 10 : 0); sum += f; served++; m.n = sum; G.save.stats.stops = (G.save.stats.stops || 0) + 1; G.bus.emit('bell', 2); if (!last && !G.hud.talking) J.say([[COND, 'പോട്ടെ... റൈറ്റ്!', 'Right... go!']]);
      }
      total += sum; G.pay(sum + 60); G.bus.emit('break'); G.hud.ticket('അഴീക്കൽ ബസ് സർവീസ്', `Arrived at ${D.en}`, [['ടിക്കറ്റ് · Tickets', '₹' + sum], ['ബത്ത · Allowance', '₹60'], ['സ്റ്റോപ്പ് · Stops', `${served}${missed ? ` · ${missed} missed` : ''}`]], sum + 60); G.bus.emit('win'); G.bus.emit('break'); G.store(); dir = -dir; i = dir > 0 ? 1 : n - 2; J.aim('തിരിച്ചു പോകാം', 'Turn the bus round for the trip back'); yield J.wait(4.5);
    }
  }
  // start work at the wheel of a bus that is on the route already
  duty(v) { const p = proj(v.x, v.z, 60); if (!p) return null; const f = Math.sin(v.h) * p.tx + Math.cos(v.h) * p.tz, dir = p.s < 150 ? 1 : p.s > RT.L - 150 ? -1 : f >= 0 ? 1 : -1; let i = dir > 0 ? RT.stops.findIndex((_, k) => this.mark(k, 1) > p.s + 25) : -1; if (dir < 0) for (let k = this.n - 1; k >= 0; k--) if (this.mark(k, -1) < p.s - 25) { i = k; break; } return i < 0 ? null : this.service(this.G.jobs, v, dir, i); }
}
