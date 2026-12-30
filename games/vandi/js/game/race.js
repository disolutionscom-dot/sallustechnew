// The race section: a garage to choose a local vehicle and a road, racing the computer, and racing a friend.
// The race itself is Jobs.race; this file is the screens around it and the friend's car.
import { VEH, PAINTS } from '../vehicles/models.js';
import { RACES, len } from './jobs.js';
import { nearRoad, route } from '../world/map.js';
import { NetRace, cleanCode } from './net.js';
import { tr, t } from '../i18n.js';
import { clamp, lerp, wrapPi, hyp } from '../util.js';

// the local vehicles you can race; police jeeps and ambulances stay out of it
export const GARAGE = ['auto', 'eauto', 'goods', 'moped', 'scooter', 'bike', 'bullet', 'sports', 'classic', 'hatch', 'sedan', 'mpv', 'suv', 'jeep', 'taxi', 'mini', 'fish', 'tractor', 'school', 'lorry', 'tipper', 'bus', 'ksrtc', 'cycle'];
const PLACE = ['', ['ഒന്നാം സ്ഥാനം', '1st place'], ['രണ്ടാം സ്ഥാനം', '2nd place'], ['മൂന്നാം സ്ഥാനം', '3rd place'], ['നാലാം സ്ഥാനം', '4th place']];
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.flat(Infinity).filter(k => k != null && k !== false && k !== '')); return e; };
const btn = (cls, kids, on) => { const b = el('button', cls, kids); b.type = 'button'; b.addEventListener('click', on); return b; };
// a Malayalam and English pair, as the big line and the small one under it
const words = (ml, en) => { const [a, b] = tr(ml, en); return [el('b', '', a), b ? el('small', '', b) : null]; };
const clock = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { }
  const a = document.createElement('textarea'); a.value = text; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { } a.remove(); return ok;
}
const num = (v, max) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= max;

export class RaceHub {
  constructor(G) {
    this.G = G; this.view = null; this.live = null; this.show = null; this.raced = null; this.box = null; this.net = null; this.friend = null; this.other = null; this.note = null; this.last = null; this.paint = 0; this.rivals = 3; this.t = 0; this.kms = {};
    this.vi = Math.max(0, GARAGE.indexOf(G.save.set.car || 'auto')); this.tid = RACES.some(r => r.id === G.save.set.track) ? G.save.set.track : RACES[0].id;
    this.invited = cleanCode(new URLSearchParams(location.search).get('join'));
    G.bus.on('fail', () => { if (this.live) this.ended({ fail: true }); });
  }
  get on() { return this.view !== null; }
  get kind() { return GARAGE[this.vi]; }
  get track() { return RACES.find(r => r.id === this.tid) || RACES[0]; }
  color() { const d = VEH[this.kind]; if (d.tint) return d.tint; const P = PAINTS[d.paint]; return P[this.paint % P.length]; }
  km(r) { if (!this.kms[r.id]) { const p = [r.from, ...(r.via || []), r.to]; let s = 0; for (let i = 1; i < p.length; i++) s += len(route(...p[i - 1], ...p[i]) || [p[i - 1], p[i]]); this.kms[r.id] = (s / 1000).toFixed(1); } return this.kms[r.id]; }
  // where a road begins, facing along it; lane puts two cars side by side
  start(track = this.track, lane = 0) {
    const n = nearRoad(...track.from, 60, 3, {}), w = route(...track.from, ...(track.via ? track.via[0] : track.to));
    const dir = w && w.length > 2 && (w[2][0] - w[0][0]) * n.tx + (w[2][1] - w[0][1]) * n.tz < 0 ? -1 : 1, fx = n.tx * dir, fz = n.tz * dir, u = lane * Math.min(1.7, n.e.hw * .45);
    return { x: n.px + fz * u, z: n.pz - fx * u, h: Math.atan2(fx, fz) };
  }

  // ---------------------------------------------------------------- the screens
  async open(view = 'garage') {
    const G = this.G; if (G.state !== 'play' || this.busy) return;
    if (G.menu.on) G.menu.close(); if (!G.atlas.el.hidden) G.atlas.el.hidden = true;
    this.abandon(); G.jobs.stop(); G.police.clear(); G.hud.say([], true); this.leaveCar(); this.dropRaced();
    this.view = view; this.hold(); this.draw(); await this.goto(this.start()); if (!this.view) return; this.preview(); this.draw();
  }
  hold() { const G = this.G; G.freeze = true; G.input.enabled = false; G.player.hide = true; document.body.classList.add('garage'); }
  leaveCar() { const G = this.G, P = G.player; if (P.v) { const v = P.v; P.v = null; v.mode = 'left'; G.bus.emit('leave', v); } }
  dropRaced() { if (this.raced && !this.raced.gone) this.G.fleet.remove(this.raced); this.raced = null; }
  dropShow() { if (this.show && !this.show.gone) this.G.fleet.remove(this.show); this.show = null; }
  dropOther() { if (this.other && !this.other.v.gone) this.G.fleet.remove(this.other.v); this.other = null; }
  clearAt(x, z, r) { const G = this.G; for (const v of [...G.fleet.list]) if (v !== G.player.v && v !== this.other?.v && hyp(v.x - x, v.z - z) < r + v.d.hl) G.fleet.remove(v); }
  async goto(s) { const G = this.G; this.busy = true; try { await G.jump(s.x, s.z, s.h); } finally { this.busy = false; } if (this.view) this.hold(); }
  preview() {
    const G = this.G; if (!this.view) return; this.dropShow(); const s = this.start(); this.clearAt(s.x, s.z, 6);
    this.show = G.make(this.kind, s.x, s.z, s.h, { mode: 'still', keep: 1, locked: 1, paint: this.color() }); G.focus = this.show; G.camFn = dt => this.orbit(dt);
  }
  // the camera sways around the front of the car, which sits a little high so the panel does not cover it
  orbit(dt) {
    const G = this.G, v = this.show; if (!v) return; this.t += dt; const d = v.d, tall = innerHeight > innerWidth, r = (d.cam[0] * .85 + d.hl * .6) * (tall ? 1.7 : 1), a = v.h + .85 + Math.sin(this.t * .3) * .4;
    G.cam.position.set(v.x + Math.sin(a) * r, v.y + d.cam[1] * .7 + .4, v.z + Math.cos(a) * r); G.cam.lookAt(v.x, v.y + d.h * .5 - r * .22, v.z); G.cam.updateMatrixWorld();
  }
  draw() {
    if (!this.view) return; let box = this.box; if (!box) { box = this.box = el('section'); box.id = 'race'; box.setAttribute('aria-label', 'Race garage'); document.body.append(box); }
    box.className = this.view;
    const head = el('header', '', el('h2', '', words('റേസ് ഗാരേജ്', 'Race garage')), btn('x', '✕', () => this.back()));
    box.replaceChildren(head, ...this[this.view + 'View']());
  }
  line(note = this.note) { return note ? el('p', 'note', words(...note)) : null; }
  big(cls, ml, en, on) { return btn('btn ' + cls, words(ml, en), on); }
  garageView() {
    const d = VEH[this.kind], net = this.net, linked = !!net?.linked, guest = linked && !net.host, G = this.G;
    const stat = (name, v) => { const bar = el('i'), fill = el('u'); fill.style.width = Math.round(clamp(v, .06, 1) * 100) + '%'; bar.append(fill); return el('div', 'stat', el('span', '', t(name)), bar); };
    const P = d.tint ? [] : PAINTS[d.paint];
    const paints = P.length > 1 ? el('div', 'paints', P.map((c, i) => { const b = btn(i === this.paint % P.length ? 'on' : '', [], () => this.repaint(i)); b.style.background = c; b.setAttribute('aria-label', 'Colour ' + (i + 1)); return b; })) : null;
    const car = el('div', 'car', el('div', 'pick', btn('nav', '‹', () => this.pick(-1)), el('p', 'name', words(d.ml, d.en), el('em', '', `${this.vi + 1} / ${GARAGE.length}`)), btn('nav', '›', () => this.pick(1))), el('div', 'stats', stat('Speed', d.vmax / 48), stat('Pickup', d.acc / 8.6), stat('Grip', d.grip / 10.4)), paints);
    const tracks = el('div', 'tracks', RACES.map(r => { const best = G.save.best[r.id]; const b = btn(r.id === this.tid ? 'on' : '', [words(r.ml, r.en), el('em', '', `${this.km(r)} km${best ? ' · ' + clock(best) : ''}`)], () => this.choose(r.id)); b.disabled = guest; return b; }));
    let acts;
    if (linked) {
      const f = this.friend && VEH[this.friend.veh];
      acts = [el('p', 'note friend', words('കൂട്ടുകാരന്റെ വണ്ടി', "Friend's vehicle"), el('em', '', f ? tr(f.ml, f.en)[0] : '…')),
        el('div', 'acts', guest ? el('p', 'wait', words('ഹോസ്റ്റ് തുടങ്ങാൻ കാത്തിരിക്കുന്നു…', 'Waiting for the host to start…')) : this.big('', 'റേസ് തുടങ്ങാം', 'Start the race', () => this.netStart()), this.big('alt', 'റൂം വിടുക', 'Leave the room', () => this.leaveRoom()))];
    } else {
      const seg = el('div', 'seg', el('span', '', t('Rivals')), [1, 3].map(n => btn(n === this.rivals ? 'on' : '', String(n), () => { this.rivals = n; this.draw(); })));
      acts = [seg, el('div', 'acts', this.big('', 'കമ്പ്യൂട്ടറുമായി റേസ്', 'Race the computer', () => this.solo()), this.big('sky', 'കൂട്ടുകാരനുമായി റേസ്', 'Race a friend', () => { this.view = 'friend'; this.draw(); }))];
    }
    return [el('div', 'panel', car, el('div', 'side', tracks, this.line(), acts))];
  }
  friendView() {
    const net = this.net, rows = [];
    if (net?.host && net.code) {
      const code = net.code, web = location.protocol.startsWith('http') && !location.hostname.endsWith('androidplatform.net') ? location.origin + location.pathname + '?join=' + code : '';
      const share = el('a', 'btn wa', words('വാട്സ്ആപ്പിൽ അയക്ക്', 'Send on WhatsApp')); share.href = 'https://wa.me/?text=' + encodeURIComponent(`VANDI race! Code: ${code}` + (web ? '\n' + web : '')); share.target = '_blank'; share.rel = 'noopener';
      rows.push(el('p', 'label', words('ഇൻവൈറ്റ് കോഡ്', 'Invitation code')), el('p', 'code', code),
        el('div', 'acts', share, this.big('alt', 'കോഡ് കോപ്പി ചെയ്യ്', 'Copy code', () => copy(code).then(ok => { if (ok) { this.note = ['കോപ്പി ചെയ്തു', 'Copied']; this.draw(); } }))),
        el('p', 'wait', words('കൂട്ടുകാരനെ കാത്തിരിക്കുന്നു…', 'Waiting for your friend…')),
        el('div', 'acts', this.big('alt', 'തിരികെ', 'Back', () => { this.dropNet(); this.view = 'garage'; this.draw(); })));
    } else {
      const inp = el('input'); inp.maxLength = 6; inp.placeholder = 'CODE'; inp.value = this.typed || this.invited || ''; inp.setAttribute('autocapitalize', 'characters'); inp.autocomplete = 'off'; inp.spellcheck = false; inp.setAttribute('aria-label', 'Invitation code');
      inp.addEventListener('input', () => { this.typed = inp.value = cleanCode(inp.value); }); inp.addEventListener('keydown', e => { if (e.key === 'Enter') this.join(inp.value); });
      rows.push(el('div', 'two', el('div', '', el('p', 'label', words('നിങ്ങൾ വിളിക്കുന്നു', 'Invite a friend')), this.big('', 'റൂം ഉണ്ടാക്ക്', 'Create a room', () => this.create())),
        el('div', '', el('p', 'label', words('കോഡ് കിട്ടിയോ?', 'Got a code?')), el('div', 'join', inp, this.big('sky', 'ചേര്', 'Join', () => this.join(inp.value))))),
        el('p', 'hint', t('Both need the internet. Only car, position and time are sent; there is no chat.')),
        el('div', 'acts', this.big('alt', 'തിരികെ', 'Back', () => this.back())));
    }
    return [el('div', 'panel friend', this.line(), rows)];
  }
  resultView() {
    const R = this.last || { fail: true }, net = this.net?.linked ? this.net : null, was = R.net, head = [], lines = [];
    const mine = R.fail ? Infinity : R.time, theirs = this.theirs;
    if (was) {
      if (theirs === undefined && net) head.push(...words('കൂട്ടുകാരൻ ഇപ്പോഴും ഓടുന്നു…', 'Your friend is still racing…'));
      else if (theirs === undefined) head.push(...words(R.fail ? 'റേസ് കഴിഞ്ഞു' : 'നിങ്ങൾ ജയിച്ചു!', R.fail ? 'Race over' : 'You won!'));
      else if (R.fail && theirs === Infinity) head.push(...words('റേസ് കഴിഞ്ഞു', 'Race over'));
      else head.push(...words(...(mine < theirs ? ['നിങ്ങൾ ജയിച്ചു!', 'You won!'] : ['കൂട്ടുകാരൻ ജയിച്ചു', 'Your friend won'])));
    } else head.push(...words(...(R.fail ? ['റേസ് കഴിഞ്ഞു', 'Race over'] : PLACE[R.pos] || PLACE[4])));
    const row = (ml, en, v) => el('p', 'row', el('span', '', tr(ml, en)[0]), el('b', '', v));
    if (!R.fail) lines.push(row('സമയം', 'Time', clock(R.time)), row('മികച്ച സമയം', 'Best', clock(R.best)), R.pay ? row('സമ്മാനം', 'Prize', '₹' + R.pay) : null);
    else lines.push(row('സമയം', 'Time', '—'));
    if (was && theirs !== undefined) lines.push(row('കൂട്ടുകാരൻ', 'Friend', theirs === Infinity ? '—' : clock(theirs)));
    const acts = [];
    if (net) acts.push(net.host ? (theirs === undefined ? null : this.big('', 'വീണ്ടും ഒന്നുകൂടി', 'Rematch', () => this.netStart())) : el('p', 'wait', words('ഹോസ്റ്റ് തുടങ്ങാൻ കാത്തിരിക്കുന്നു…', 'Waiting for the host to start…')));
    else acts.push(this.big('', 'വീണ്ടും റേസ്', 'Race again', () => this.after(() => this.solo())));
    acts.push(this.big('alt', 'ഗാരേജിലേക്ക്', 'Back to the garage', () => this.after(() => this.open())), this.big('alt', 'ചുറ്റിക്കറങ്ങാം', 'Drive around', () => this.after(() => this.close(true))));
    return [el('div', 'panel result', el('h3', '', head), lines, this.line(), el('div', 'acts', acts))];
  }
  // a results screen is a natural break: the app may show its ad before carrying on (never with a friend waiting)
  after(then) { if (!this.net?.linked && this.G.ads) this.G.ads.between(then); else then(); }

  // ---------------------------------------------------------------- choices
  pick(by) { this.vi = (this.vi + by + GARAGE.length) % GARAGE.length; this.paint = 0; this.G.save.set.car = this.kind; this.changed(); }
  repaint(i) { this.paint = i; this.changed(); }
  changed() { if (!this.busy) this.preview(); this.draw(); this.tell(); }
  async choose(id) {
    if (this.busy || id === this.tid || (this.net?.linked && !this.net.host)) return; this.tid = id; this.G.save.set.track = id; this.draw(); this.tell(); await this.moveTo();
  }
  async moveTo() { if (this.view !== 'garage' && this.view !== 'friend') return; this.dropShow(); await this.goto(this.start()); this.preview(); this.draw(); }
  tell() { const n = this.net; if (!n?.linked) return; n.send({ t: 'veh', veh: this.kind, c: this.color() }); if (n.host) n.send({ t: 'track', id: this.tid }); }
  back() {
    if (!this.view || this.busy) return;
    if (this.view === 'friend') { if (!this.net?.linked) this.dropNet(); this.view = 'garage'; this.note = null; return this.draw(); }
    if (this.view === 'result') return this.after(() => this.open());
    this.close();
  }
  // give up a race that is running
  abandon() { const G = this.G; if (this.live?.net) this.net?.send({ t: 'fin', time: null }); this.live = null; G.raceTraffic = 1; G.police.cool = 0; }

  // leave the screens. From the garage you drive off in the car on show; keep = stay in the car you raced
  close(keep = false) {
    const G = this.G; if (!this.view || this.busy) return; const s = !keep && this.show && { x: this.show.x, z: this.show.z, h: this.show.h }, kind = this.kind, paint = this.color(); this.hide(); this.dropNet();
    if (keep) this.raced = null; else if (s) G.player.board(G.make(kind, s.x, s.z, s.h, { mode: 'left', mine: 1, paint }));
    G.jobs.quiet = s ? [s.x, s.z] : [G.player.x, G.player.z]; G.freeze = false; G.input.enabled = true; G.cc.snap(G.player); G.store();
  }
  hide() { const G = this.G; this.view = null; this.box?.remove(); this.box = null; this.dropShow(); G.camFn = null; G.focus = null; G.player.hide = false; this.note = null; document.body.classList.remove('garage'); }

  // ---------------------------------------------------------------- the race
  // both cars on the line, then hand over to the race script
  async lineUp(o) {
    const G = this.G, track = this.track, s = this.start(track, o.lane || 0), kind = this.kind, paint = this.color();
    if (G.menu.on) G.menu.close(); this.hide(); this.busy = true;
    G.freeze = true; this.leaveCar(); this.dropRaced(); this.dropOther();
    try { await G.jump(s.x, s.z, s.h); } finally { this.busy = false; }
    this.clearAt(s.x, s.z, 5); G.police.clear(); G.police.cool = 900; G.raceTraffic = o.net ? 0 : .4;
    if (o.net) for (const c of [...G.traffic.cars]) if (!c.keep) G.fleet.remove(c);
    const v = this.raced = G.make(kind, s.x, s.z, s.h, { mode: 'left', mine: 1, keep: 1, paint }); G.player.board(v); G.cc.snap(G.player); G.input.enabled = true;
    G.jobs.start({ ml: track.ml, en: track.en, race: 1 }, G.jobs.race(track, v, { ...o, onFinish: res => this.ended(res) }));
    this.live = { gen: G.jobs.gen, car: v, net: !!o.net, started: false };
  }
  async solo() {
    if (this.busy) return; const kind = this.kind; await this.lineUp({ ai: Array(this.rivals).fill(kind) });
  }
  ended(res) {
    const live = this.live, G = this.G; if (!live) return; this.live = null; G.raceTraffic = 1; G.police.cool = 0;
    this.last = { ...res, net: live.net };
    if (live.net) this.net?.send({ t: 'fin', time: res.fail ? null : res.time });
    G.hud.say([], true); this.view = 'result'; G.freeze = true; G.input.enabled = false; document.body.classList.add('garage'); this.draw();
  }

  // ---------------------------------------------------------------- with a friend
  async connect(make) {
    if (this.busy || this.net?.linked) return; this.dropNet(); const net = this.net = new NetRace((k, m) => this.hear(net, k, m));
    this.note = ['ബന്ധിപ്പിക്കുന്നു…', 'Connecting…']; this.draw();
    try { await make(net); if (this.net !== net) return net.close(); if (net.host) this.note = null; }
    catch (e) {
      if (this.net !== net) return; this.net = null; net.close();
      this.note = e.code === 'noroom' ? ['ആ കോഡിൽ റൂം ഇല്ല', 'No room with that code'] : ['ബന്ധിപ്പിക്കാൻ പറ്റിയില്ല. ഇന്റർനെറ്റ് നോക്ക്', 'Could not connect. Check your internet'];
    }
    this.draw();
  }
  create() { return this.connect(n => n.create()); }
  join(code) { return this.connect(n => n.join(code)); }
  leaveRoom() { this.dropNet(); this.draw(); }
  dropNet(note = null) { const n = this.net; this.net = null; n?.close(); this.friend = null; this.peerReady = this.ready = false; this.goAt = 0; this.dropOther(); if (note) this.note = note; }
  read(m) { return { veh: GARAGE.includes(m.veh) ? m.veh : 'auto', c: /^#[0-9a-f]{6}$/i.test(m.c) ? m.c : '#f4f4f2' }; }
  hear(net, kind, m) {
    if (this.net !== net) return;
    if (kind === 'link') { this.note = ['കൂട്ടുകാരൻ വന്നു', 'Your friend has joined']; net.send({ t: 'hi', veh: this.kind, c: this.color() }); if (this.view === 'friend') this.view = 'garage'; if (net.host) net.send({ t: 'track', id: this.tid }); }
    else if (kind === 'hi') { if (m.v !== NetRace.version) return this.dropNet(['ഗെയിം അപ്ഡേറ്റ് ചെയ്യ്', 'Update the game to race together']), this.draw(); this.friend = this.read(m); if (net.host) net.send({ t: 'track', id: this.tid }); }
    else if (kind === 'veh') this.friend = this.read(m);
    else if (kind === 'track') { if (net.host || !RACES.some(r => r.id === m.id) || m.id === this.tid) return; this.tid = m.id; this.draw(); if (this.view === 'garage' && !this.busy) this.moveTo(); return; }
    else if (kind === 'load') { if (net.host || !RACES.some(r => r.id === m.id)) return; this.tid = m.id; this.friend = this.read(m); return this.netStart(); }
    else if (kind === 'ready') { this.peerReady = true; return this.maybeGo(); }
    else if (kind === 'go') { if (!net.host && num(m.in, 10000)) this.goAt = performance.now() + clamp(m.in, 500, 10000); return; }
    else if (kind === 's') return this.sample(m);
    else if (kind === 'fin') { this.theirs = m.time === null ? Infinity : num(m.time, 36000) ? m.time : Infinity; }
    else if (kind === 'full') this.dropNet(['ആ റൂം നിറഞ്ഞു', 'That room already has two players']);
    else if (kind === 'gone') { this.dropNet(['കൂട്ടുകാരൻ പോയി', 'Your friend left']); if (this.live) this.G.bus.emit('toast', ...this.note); }
    else return;
    this.draw();
  }
  // both sides drive to the start line, then the host gives the signal
  async netStart() {
    const net = this.net; if (!net?.linked) return;
    while (this.busy) await new Promise(r => setTimeout(r, 100)); if (this.net !== net) return;
    this.theirs = undefined; this.goAt = 0; this.ready = false; if (net.host) { this.peerReady = false; net.send({ t: 'load', id: this.tid, veh: this.kind, c: this.color() }); }
    const lane = net.host ? 1 : -1;
    await this.lineUp({ ai: [], lane, net: true, go: () => this.goAt, others: () => this.others() });
    if (this.net !== net) return;
    this.spawnOther(-lane); this.ready = true; if (net.host) this.maybeGo(); else net.send({ t: 'ready' });
  }
  maybeGo() { const n = this.net; if (!n?.host || !this.ready || !this.peerReady) return; this.ready = this.peerReady = false; n.send({ t: 'go', in: 3000 }); this.goAt = performance.now() + 3000 + n.rtt / 2; }
  others() { return this.other ? [{ prog: this.other.p, fin: this.theirs !== undefined && this.theirs !== Infinity }] : []; }
  spawnOther(lane) {
    const G = this.G, s = this.start(this.track, lane), f = this.friend || { veh: 'auto', c: '#f4f4f2' };
    this.dropOther(); const v = G.make(f.veh, s.x, s.z, s.h, { mode: 'net', keep: 1, ghost: 1, locked: 1, paint: f.c }); v.driver = { o: 'casual', r: .35 }; this.other = { v, buf: [], p: 0 };
  }
  sample(m) {
    const f = this.other; if (!f || !(num(m.x, 2e4) && num(m.z, 2e4) && num(m.y, 500) && num(m.h, 7) && num(m.vx, 120) && num(m.vz, 120))) return;
    f.buf.push({ at: performance.now(), x: m.x, y: m.y, z: m.z, h: m.h, vx: m.vx, vz: m.vz, pi: num(m.pi, 2) ? m.pi : 0, ro: num(m.ro, 2) ? m.ro : 0 }); if (f.buf.length > 24) f.buf.shift();
    if (num(m.p, 1.01)) f.p = m.p;
  }
  // show the friend's car a moment in the past, so there is usually a sample on either side to glide between
  glide(dt) {
    const f = this.other, B = f.buf; if (!B.length) return; const v = f.v, at = performance.now() - 140; let i = B.length - 1; while (i > 0 && B[i].at > at) i--;
    const a = B[i], b = B[i + 1]; let x, y, z, h;
    if (b) { const k = clamp((at - a.at) / (b.at - a.at || 1), 0, 1); x = lerp(a.x, b.x, k); y = lerp(a.y, b.y, k); z = lerp(a.z, b.z, k); h = a.h + wrapPi(b.h - a.h) * k; }
    else { const e = clamp((at - a.at) / 1000, 0, .25); x = a.x + a.vx * e; y = a.y; z = a.z + a.vz * e; h = a.h; }
    v.x = x; v.y = y; v.z = z; v.h = h; v.vx = a.vx; v.vz = a.vz; v.vf = a.vx * Math.sin(h) + a.vz * Math.cos(h); v.spin += v.vf * dt; v.pitch = a.pi; v.roll = a.ro;
  }
  send(dt) {
    this.pt = (this.pt || 0) - dt; if (this.pt > 0) return; this.pt = 1 / 12; const v = this.live?.car || this.raced; if (!v || v.gone) return; const r = q => Math.round(q * 100) / 100;
    this.net.send({ t: 's', x: r(v.x), y: r(v.y), z: r(v.z), h: r(v.h), vx: r(v.vx), vz: r(v.vz), pi: r(v.pitch), ro: r(v.roll), p: r(this.G.jobs.prog || 0) });
  }
  update(dt) {
    const G = this.G, live = this.live;
    if (live) {
      if (live.net && this.goAt && performance.now() >= this.goAt) live.started = true;
      // the race can also be given up from the pause menu
      if (G.jobs.gen !== live.gen) { this.abandon(); this.dropOther(); }
      else if (live.net && !live.started && !this.net?.linked) { G.jobs.stop(); this.abandon(); this.open(); }
    }
    if (this.other && this.net?.linked) { this.glide(dt); this.send(dt); }
  }
}
