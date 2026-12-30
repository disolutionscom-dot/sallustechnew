// Everything drawn over the game: map, meter, tickets, subtitles, touch pads.
import M, { nearRoad } from '../world/map.js';
import { PLACES } from '../data/places.js';
import { Mini } from './atlas.js';
import { clamp, hyp } from '../util.js';
const $ = s => document.querySelector(s), fmt = n => Math.round(n).toLocaleString('en-IN');
export { fmt };
export const DUTY = { auto: ['ഓട്ടം എടുക്കാം', 'Take passengers'], taxi: ['സവാരി എടുക്കാം', 'Take passengers'], ksrtc: ['സർവീസ് തുടങ്ങാം', 'Start the bus service'], bus: ['സർവീസ് തുടങ്ങാം', 'Start the bus service'], bus2: ['സർവീസ് തുടങ്ങാം', 'Start the bus service'], bus3: ['സർവീസ് തുടങ്ങാം', 'Start the bus service'], goods: ['ലോഡ് എടുക്കാം', 'Deliver goods'], mini: ['ലോഡ് എടുക്കാം', 'Deliver goods'], lorry: ['ലോഡ് എടുക്കാം', 'Deliver goods'], amb: ['എമർജൻസി', 'Answer an emergency'], bullet: ['ബിരിയാണി ഡെലിവറി', 'Deliver biriyani'], bike: ['ബിരിയാണി ഡെലിവറി', 'Deliver biriyani'], scooter: ['ബിരിയാണി ഡെലിവറി', 'Deliver biriyani'], cycle: ['പത്രം ഇടാം', 'Deliver newspapers'] };
export class Hud {
  constructor(G) {
    this.G = G; const B = G.bus; this.mini = new Mini($('#mini canvas')); this.q = []; this.sayT = 0; this.popT = 0; this.area = null; this.rt = 0; this.shown = 0; this.tip = 0; this.el = {}; for (const k of ['where', 'cash', 'delta', 'time', 'wx', 'heat', 'goal', 'toast', 'say', 'prompt', 'meter', 'spd', 'fare', 'pop', 'ticket', 'ring', 'pads', 'hud', 'fade']) this.el[k] = $('#' + k);
    B.on('toast', (ml, en) => this.toast(ml, en)); B.on('board', () => { this.tip = 9; }); B.on('leave', () => { this.tip = 0; }); $('#b-map').addEventListener('click', () => B.emit('act', 'map'));
    document.querySelectorAll('#pads button').forEach(b => G.input.bindButton(b, { hold: b.dataset.hold, act: b.dataset.act })); this.job = $('#pads .job');
  }
  set(e, v) { if (e._t !== v) { e._t = v; e.textContent = v; } }
  cls(e, c, on) { const k = '_' + c; if (e[k] !== !!on) { e[k] = !!on; e.classList.toggle(c, !!on); } }
  toast(ml, en) { const T = this.el.toast, now = this.G.time; if (this.lt === en && now - this.lw < 2.5) return; this.lt = en; this.lw = now; const d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = ml; s.textContent = en; d.append(b, s); T.append(d); while (T.children.length > 2) T.firstChild.remove(); setTimeout(() => d.classList.add('out'), 2900); setTimeout(() => d.remove(), 3250); }
  goal(ml, en, em = '', low = false) { const e = this.el.goal, [a, b, c] = e.children; this.cls(e, 'on', !!ml); if (!ml) return; this.set(a, ml); this.set(b, en); this.set(c, em); this.cls(c, 'low', low); }
  // the bus line as a string of stops
  line(l) { const e = this.dots || (this.dots = $('#dots')), k = l ? l.i + ',' + l.dir : ''; if (e._k === k) return; e._k = k; e.hidden = !l; if (!l) return; const n = this.G.RT.stops.length; if (e.children.length !== n) e.replaceChildren(...Array.from({ length: n }, () => document.createElement('i'))); const at = l.dir > 0 ? l.i : n - 1 - l.i; [...e.children].forEach((d, j) => { d.className = j < at ? 'p' : j === at ? 'n' : ''; }); }
  // subtitle queue: [who, malayalam, english]
  say(l, clear) { if (clear) { this.q = []; this.sayT = 0; } for (const x of l) this.q.push(x); }
  get talking() { return this.q.length > 0 || this.sayT > 0; }
  pop(ml, en, note = '') { const e = this.el.pop, [a, b, c] = e.children; a.textContent = ml; b.textContent = en; c.textContent = note; e.classList.add('on'); this.popT = note ? 7 : 4.2; }
  money(n) { const s = document.createElement('span'); s.textContent = (n > 0 ? '+' : '−') + '₹' + fmt(Math.abs(n)); s.style.color = n > 0 ? '#9ff0a8' : '#ff9a8c'; this.el.delta.replaceChildren(s); setTimeout(() => s.remove(), 1800); }
  ticket(h, sub, rows, sum) { const t = this.el.ticket; t.replaceChildren(); const H = document.createElement('h2'), p = document.createElement('p'); H.textContent = h; p.textContent = sub; t.append(H, p); for (const [a, b] of rows) { const d = document.createElement('div'), x = document.createElement('span'), y = document.createElement('span'); x.textContent = a; y.textContent = b; d.append(x, y); t.append(d); } if (sum != null) { const d = document.createElement('div'); d.className = 'sum'; const x = document.createElement('span'), y = document.createElement('span'); x.textContent = 'ആകെ'; y.textContent = '₹' + fmt(sum); d.append(x, y); t.append(d); } t.className = ''; t.hidden = false; t.style.animation = 'none'; void t.offsetWidth; t.style.animation = ''; clearTimeout(this.tk); this.tk = setTimeout(() => { t.classList.add('out'); this.tk = setTimeout(() => { t.hidden = true; }, 420); }, 4300); }
  fade(on) { this.el.fade.classList.toggle('on', on); }
  update(dt, i) {
    const G = this.G, P = G.player, v = P.v, E = this.el, b = document.body; if (G.state !== 'play') return; this.cls(b, 'drive', !!v); this.cls(b, 'foot', !v); this.cls(b, 'talk', this.talking);
    this.mini.draw(P, G.cc.yaw, dt, G.marks(), G.gps.path);
    // money rolls up like a meter
    const c = G.save.cash; this.shown += (c - this.shown) * Math.min(1, dt * 7); if (Math.abs(c - this.shown) < 1) this.shown = c; this.set(E.cash.children[1], fmt(this.shown)); const h = G.hour | 0, m = ((G.hour % 1) * 60) | 0; this.set(E.time.firstChild, `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`); this.set(E.wx, G.sky.rain > .05 ? ' · മഴ' : '');
    this.cls(E.heat, 'on', G.police.h > 0); this.cls(E.heat, 'lost', G.police.unseen > 2); [...E.heat.children].forEach((s, k) => this.cls(s, 'on', k < G.police.h));
    // where am I
    this.rt -= dt; if (this.rt <= 0) { this.rt = .4; const n = nearRoad(P.x, P.z, 45, 3, {}); let best = null, bd = 900; for (const p of PLACES) { if (!p.sign) continue; const d = hyp(p.x - P.x, p.z - P.z); if (d < bd) { bd = d; best = p; } } const nm = n && n.e.name ? n.e.name.split('|') : null; this.set(E.where.children[0], nm ? nm[1] || nm[0] : best ? best.ml : 'കണ്ണൂർ'); this.set(E.where.children[1], nm ? nm[0] : best ? best.en : 'Kannur'); if (best && best !== this.area && bd < 520 && !(G.jobs.cur && G.jobs.cur.line) && !(this.popT > 0) && G.time - (this.at || -99) > 14) { if (this.area) this.pop(best.ml, best.en); this.area = best; this.at = G.time; } this.near = v ? null : P.nearest(); this.cls(b, 'near', !!this.near); }
    if (this.popT > 0) { this.popT -= dt; if (this.popT <= 0) E.pop.classList.remove('on'); }
    // prompt
    const d = v && DUTY[v.k], working = G.jobs.cur; this.tip = Math.max(0, this.tip - dt); this.cls(this.job, 'go', d && !working && this.tip > 0); this.job.style.visibility = d ? '' : 'hidden'; let pr = null; if (this.near && !P.enter && P.stun <= 0) pr = ['E', this.near.d.ml, `Take the ${this.near.k === 'bullet' ? 'Bullet' : /^(KSRTC|SUV)/.test(this.near.d.en) ? this.near.d.en : this.near.d.en[0].toLowerCase() + this.near.d.en.slice(1)}`]; else if (d && !working && this.tip > 0 && !this.talking) pr = ['Q', ...d]; this.cls(E.prompt, 'on', !!pr); if (pr) { this.set(E.prompt.children[0], pr[0]); this.set(E.prompt.children[1].children[0], pr[1]); this.set(E.prompt.children[1].children[1], pr[2]); }
    // meter
    this.cls(E.meter, 'on', !!v); if (v) { const k = Math.round(Math.abs(v.vf) * 3.6); this.set(E.spd, String(k)); const j = G.jobs.meter; this.cls(E.meter, 'duty', !!j); if (j) { this.set(E.fare, fmt(j.n)); this.set(E.meter.querySelector('.flag b'), j.ml); this.set(E.meter.querySelector('.flag span'), j.en); } const f = E.meter.querySelector('.hp i'); if (f._h !== (v.hp | 0)) { f._h = v.hp | 0; f.style.width = v.hp + '%'; f.style.background = v.hp > 55 ? '#58b368' : v.hp > 25 ? '#f0b429' : '#e5483a'; } this.set(E.meter.querySelector('.name'), `${v.d.ml} · ${v.d.en}`); }
    // subtitles
    if (this.sayT > 0) { this.sayT -= dt; if (this.sayT <= 0) E.say.classList.remove('on'); } else if (this.q.length) { const [who, ml, en, t] = this.q.shift(), [a, p, s] = E.say.children; a.textContent = who; p.textContent = ml; s.textContent = en; E.say.classList.add('on'); this.sayT = t || clamp(1.5 + en.length * .052, 2.3, 6.2); G.bus.emit('line', who); }
    // stick
    const s = G.input.stick; if (G.input.touch) { this.cls(E.ring, 'on', s.on); const st = E.ring.style; if (s.on) { st.left = s.ox + 'px'; st.top = s.oy + 'px'; E.ring.firstElementChild.style.transform = `translate(${s.x * 40}px,${s.y * 40}px)`; } else if (E.ring._w !== 0) { st.left = st.top = ''; E.ring.firstElementChild.style.transform = ''; } E.ring._w = s.on ? 1 : 0; }
  }
}
