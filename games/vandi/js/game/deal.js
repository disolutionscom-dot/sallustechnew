// Dealing with people: talking, helping, buying, and helping yourself. Also the bag and your good name.
import { GOODS, TRADES, TRADE, tradeOf } from '../data/shops.js';
import { SIGNS } from '../data/signs.js';
import { RT, at } from '../world/corridor.js';
import { surface, nearRoad } from '../world/map.js';
import { FEMALE, dress } from '../people/looks.js';
import { clamp, hyp, wrapPi, rng } from '../util.js';
import { SET, tr, one, t as ui } from '../i18n.js';
import { TOPICS, ask, converse } from './chat.js';
const $ = s => document.querySelector(s), R = rng(6161), any = l => l[Math.random() * l.length | 0], rnd = (a, b) => a + Math.random() * (b - a);
const SHIRTS = [{ top: '#7a1e2c' }, { top: '#e9e4d6' }, { top: '#c9d3da', top2: '#7a2a30', pa: 7 }, { top: '#2f4a6a' }, { top: '#8fa3b5', top2: '#2f3f55', pa: 6 }, { top: '#3f7f57' }, { top: '#d9a637' }, { top: '#d8c8a0', top2: '#6a4a30', pa: 7 }], MUNDUS = [{ bot: '#f4efe0', bot2: '#b8892a', pb: 2 }, { bot: '#f4efe0', bot2: '#7a1e2c', pb: 3 }, { bot: '#2a5a7a', bot2: '#7a2a2a', pb: 1 }, { bot: '#e6dcc2', bot2: '#1a4a2a', pb: 2 }, { bot: '#2f6a4a', bot2: '#8a7a2a', pb: 1 }];
const NAME = [[-60, 'പേരുകേട്ട കള്ളൻ', 'Known thief'], [-24, 'കുഴപ്പക്കാരൻ', 'Trouble'], [-8, 'സൂക്ഷിക്കണം', 'Watched closely'], [8, 'പുതിയ മുഖം', 'New face'], [24, 'നല്ല ചെക്കൻ', 'Decent fellow'], [60, 'നാട്ടുകാരുടെ ചങ്ങായി', 'Friend of the Gate'], [999, 'നാടിന്റെ മുത്ത്', 'Pride of the place']];
export class Deal {
  constructor(G) {
    this.G = G; G.save.bag ||= {}; G.save.ban ||= {}; G.save.folk ||= {}; G.save.rep ||= 0; G.save.fit ||= [0, 0]; G.player.G = G; this.el = $('#deal'); this.shops = []; this.rows = []; this.cur = null; this.pt = 0; this.find(); this.thin(); this.scenes(); this.fit();
    this.el.querySelector('.x').addEventListener('click', () => this.close()); this.list = this.el.querySelector('.list'); this.list.addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.pick(+b.dataset.i); });
    G.bus.on('board', () => this.close()); G.bus.on('caught', () => this.close());
  }
  get bag() { return this.G.save.bag; }
  has(k) { return this.bag[k] || 0; }
  give(k, n = 1) { this.bag[k] = Math.max(0, (this.bag[k] || 0) + n); if (!this.bag[k]) delete this.bag[k]; }

  // ---------------------------------------------------------------- where the shops are
  find() {
    const G = this.G; for (const T of G.way.sites) T.items.forEach((P, pi) => {
      const o = P.o || {}, c = Math.cos(P.h), s = Math.sin(P.h), W = (lx, lz) => [P.x + c * lx + s * lz, P.z - s * lx + c * lz], r = rng(Math.abs(P.x * 7 + P.z * 3) | 0), key = Math.round(P.x) + '_' + Math.round(P.z), add = (id, lx, zf, zk, fl, trade, nm, who = null) => { const [x, z] = W(lx, zf), [kx, kz] = W(lx, zk); this.shops.push({ id: id[0] === 'c' ? id : key + ':' + id, x, z, kx, kz, ky: P.y + fl, h: P.h, trade, ml: nm?.[0] || TRADE[trade][0], en: nm?.[1] || TRADE[trade][1], who, r: r(), site: T.id }); };
      if (P.kind === 'cgTea') add('cgTea', -.1, .35, -1.28, 0, 'tea', ['രാഘവേട്ടന്റെ ചായക്കട', "Raghavettan's tea"], 'raghavan'); else if (P.kind === 'cgOld') add('cgOld', 3.1, -.75, -2.05, .28, 'books', ['ലീല സ്റ്റോർ', 'Leela Store'], 'leela'); else if (P.kind === 'cgBlue') [['hardware', 'ഗേറ്റ് ഹാർഡ്‌വെയർസ്', 'Gate Hardwares', 'dinesan'], ['cool', 'കുളിർമ കൂൾബാർ', 'Kulirma Coolbar', 'rasheed'], ['general', 'അമ്മൂസ് സ്റ്റോർ', 'Ammus Store', 'bindu']].forEach(([t, ml, en, w], i) => add('cgBlue' + i, -4.5 + i * 4.5, -.75, -2.2, .22, t, [ml, en], w));
      else if (P.kind === 'stall') { const t = tradeOf(o.id) || 'tea'; add('s', 0, .7, -(o.d || 1.9) * .5, .15, t); }
      else if (P.kind === 'block' && /[obh]/.test(o.g || '') && !o.far) { const g = o.g.split(''), n = g.length, bw = o.w / n, bd = (o.bd || []).filter(b => tradeOf(b[0]) && b[2] < (o.G || 3.35) + 2), L = []; g.forEach((k, i) => { if ('obh'.includes(k)) L.push([k, -o.w / 2 + bw * (i + .5)]); }); let k = 0; for (const b of bd.slice(0, 2)) { L.sort((a, q) => Math.abs(a[1] - b[1]) - Math.abs(q[1] - b[1])); const q = L.shift(); if (!q) break; add('b' + k++, q[1], q[0] === 'h' ? -.4 : .55, q[0] === 'h' ? -2.3 : -.6, o.p ?? .32, tradeOf(b[0]), typeof b[0] === 'number' ? SIGNS[b[0]] : null); } if (k < 2 && L.length && (T.id || pi % 2)) { const q = L[r() * L.length | 0]; add('b' + k, q[1], q[0] === 'h' ? -.4 : .55, q[0] === 'h' ? -2.3 : -.6, o.p ?? .32, q[0] === 'h' ? 'fish' : q[0] === 'b' ? r.pick(['general', 'tea', 'veg', 'general']) : r.pick(['general', 'tea', 'cool', 'hotel', 'bakery', 'textile', 'general'])); } }
    });
  }
  thin() { const k = []; for (const S of this.shops) if (S.who || !k.some(q => hyp(q.x - S.x, q.z - S.z) < (q.trade === S.trade ? 60 : 13))) k.push(S); this.shops = k; }
  // a keeper stands in each shop while it is open and somebody is near
  scenes() { const G = this.G; for (const S of this.shops) if (!S.who) G.life.S.push({ x: S.x, z: S.z, r: 62, live: null, shop: S, on: () => G.hour > 7 && G.hour < 21.5, build: () => { const o = ['long', 'mundu', 'pants', 'casual', 'kurta', 'churi', 'saree', 'shawl'][S.r * 8 | 0], p = G.life.add(S.kx, S.kz, o, 'idle', S.h); p.y = S.ky; p.r = S.r; p.fix = 1; p.shop = S.id; p.spot = { x: S.kx, z: S.kz, h: S.h }; p.do = ['കച്ചോടം', 'Minding the shop']; const F = G.folk; F.run(p, (function* () { while (true) { yield* F.keep(p); p.y = S.ky; } })(), true); S.live = p; return [p]; } }); }
  keeperOf(S) { const p = S.who ? this.G.folk.byId[S.who] : S.live; return p && !p.hidden && !p.gone && p.st !== 'fall' && !p.fight ? p : null; }
  nearShop(x, z, r, only) { let b = null, d = r; for (const S of this.shops) { if (only && !only.includes(S.trade)) continue; const q = hyp(S.x - x, S.z - z); if (q < d && this.keeperOf(S)) { d = q; b = S; } } return b; }

  // ---------------------------------------------------------------- who or what is in front of the hero
  look() {
    const G = this.G, P = G.player; if (P.v || P.enter || P.stun > 0 || P.sit || G.line.me || G.fight.on) return null; let S = null, sd = 1.75; for (const q of this.shops) { const d = hyp(q.x - P.x, q.z - P.z); if (d < sd && Math.abs(q.ky - P.y) < 1.6 && this.keeperOf(q)) { const a = Math.abs(wrapPi(Math.atan2(q.kx - P.x, q.kz - P.z) - P.h)); if (a < 1.5) { sd = d; S = q; } } }
    let b = null, bs = 2.75; for (const p of G.crowd.list) { if (p.hidden || p.gone || p.st === 'fall' || p.fight || p.o === 'theyyam' || (p.o === 'police' && G.police.h) || p.shop && p.id !== 'shantha') continue; const dx = p.x - P.x, dz = p.z - P.z; if (Math.abs(dx) > 2.2 || Math.abs(dz) > 2.2 || Math.abs(p.y - P.y) > 1.5) continue; const d = hyp(dx, dz), a = Math.abs(wrapPi(Math.atan2(dx, dz) - P.h)); if (d < 2.15 && a < 1.45 && d + a * .75 < bs) { bs = d + a * .75; b = p; } } if (S && !(b && bs < 1.1)) return { shop: S, p: this.keeperOf(S) }; return b ? { p: b } : null;
  }
  update(dt) {
    const G = this.G, P = G.player; if (G.state !== 'play') return; this.pt -= dt; if (this.pt <= 0) { this.pt = .12; this.tgt = this.cur && this.cur.kind !== 'bag' ? this.cur : this.look(); if (this.tgt?.p) G.folk.meet(this.tgt.p); }
    if (this.cur) { const c = this.cur, q = c.shop || c.p; if (c.kind !== 'bag') { if (c.p) { G.folk.attend(c.p); if (!c.shop && !c.p.sit) { const d = hyp(q.x - P.x, q.z - P.z); if (d > 3.4) this.close(); } } if (c.p && (c.p.gone || c.p.hidden || c.p.fight || c.p.st === 'fall') || hyp(q.x - P.x, q.z - P.z) > 3.6) this.close(); if (P.sp < .4 && c.p && !P.act) P.h = wrapPi(P.h + wrapPi(Math.atan2(c.p.x - P.x, c.p.z - P.z) - P.h) * Math.min(1, dt * 5)); } if (P.v || G.fight.on) this.close(); }
    this.lift(dt); if (this.lost && (this.lost.t -= dt) <= 0) { const p = this.lost.p; this.lost = null; if (!p.gone && !p.hidden && !p.fight && p.D < 40) { G.voice.say(p, 'took'); if (p.D < 9 && G.world.sight(p.x, p.z, P.x, P.z, P.y + 1.4)) setTimeout(() => this.accuse(p), 1600); } }
    // umbrellas come out in the rain
    if ((this.ut = (this.ut || 0) - dt) <= 0) { this.ut = 1; const w = G.sky.rain > .3; for (const p of G.crowd.list) if (p.e && !p.brain) { if (w && !p.hold && p.r % .1 < .066) p.hold = 'umbrella'; else if (!w && p.hold === 'umbrella') p.hold = null; } }
  }

  // ---------------------------------------------------------------- the menu
  use() { const t = this.look(); if (!t) return false; if (this.cur) { this.close(); return true; } this.cur = t; if (t.shop) { t.kind = 'shop'; this.G.voice.say(t.p, this.G.save.ban[t.shop.id] ? 'ban' : 'shop'); } else t.kind = 'person'; this.draw(); return true; }
  close() { if (!this.cur) return; this.cur = null; this.sub = null; this.el.hidden = true; document.body.classList.remove('dealing'); }
  openBag() { if (this.cur?.kind === 'bag') return this.close(); if (this.G.player.v || this.G.line.me) return; this.cur = { kind: 'bag' }; this.draw(); }
  title(a, b) { const h = this.el.querySelector('header').children; h[0].textContent = a; h[1].textContent = b; }
  draw() {
    const G = this.G, c = this.cur; if (!c) return; this.rows = c.kind === 'bag' ? this.bagRows() : c.kind === 'shop' ? this.shopRows(c.shop, c.p) : this.personRows(c.p); this.list.replaceChildren(...this.rows.map((r, i) => { const b = document.createElement('button'); b.dataset.i = i; b.className = r.c || ''; if (r.off) b.disabled = true; const k = document.createElement('kbd'), t = document.createElement('div'), m = document.createElement('b'), e = document.createElement('span'), x = document.createElement('em'); k.textContent = i < 9 ? i + 1 : ''; const [big, small] = tr(r.ml, r.en); m.textContent = big; e.textContent = small; x.textContent = Array.isArray(r.x) ? one(...r.x) : r.x || ''; t.append(m, e); b.append(k, t, x); return b; })); this.el.hidden = false; document.body.classList.add('dealing');
  }
  pick(i) { const r = this.rows[i]; if (!this.cur || !r || r.off) return; G_click(this.G); r.fn(); }

  personRows(p) {
    const G = this.G, s = G.save, L = []; G.folk.meet(p); { const mal = SET.lang === 'ml', [big, small] = tr(p.nm[0], p.nm[1]); this.title(big, [small, p.do ? (mal ? p.do[1] : one(p.do[0], p.do[1])) : ''].filter(Boolean).join(' · ')); } if (this.sub === 'gift') { for (const k in this.bag) if (GOODS[k]?.gift) L.push({ ml: GOODS[k].ml, en: GOODS[k].en, x: '×' + this.bag[k], fn: () => { this.sub = null; this.gift(p, k); this.draw(); } }); L.push({ ml: 'തിരികെ', en: 'Back', c: 'dim', fn: () => { this.sub = null; this.draw(); } }); return L; }
    if (this.sub === 'chat') return this.topics(p);
    L.push({ ml: 'സംസാരിക്കാം', en: 'Talk', fn: () => { this.sub = 'chat'; this.draw(); } }); const n = p.id === 'kumaran' ? 50 : p.need ? 50 : 20; if (!p.shop || p.id) L.push({ ml: `₹${n} കൊടുക്കാം`, en: p.need ? 'Help out' : 'Give some money', x: '₹' + n, off: s.cash < n, c: p.need ? 'hot' : '', fn: () => this.donate(p, n) }); if (Object.keys(this.bag).some(k => GOODS[k]?.gift)) L.push({ ml: 'എന്തെങ്കിലും കൊടുക്കാം', en: 'Give something from the bag', fn: () => { this.sub = 'gift'; this.draw(); } });
    const h = G.hour, sp = (ml, en, x, fn, off) => L.push({ ml, en, x, fn, off, c: 'sp' }); if (p.id === 'kumaran' && (h > 17.5 || h < 1.5)) sp('വീട്ടിൽ കൊണ്ടാക്കാം', 'Walk him home', '', () => { this.close(); G.folk.takeHome(); }); if (p.id === 'sajeevan') for (const [id, ml, en] of [['old', 'കണ്ണൂർക്ക്', 'Auto to Kannur'], ['azhikkal', 'അഴീക്കലേക്ക്', 'Auto to Azhikkal']]) sp(ml, en, '₹100', () => this.ride(id), s.cash < 100 || G.jobs.cur || G.police.h); if (p.id === 'bijoy' && h > 7 && h < 17.4) sp('ഒര് കൈ സഹായം', 'Help mend the wall', '+₹120', () => this.mason(p), s.wall === G.day); if (p.id === 'shiju') sp('ക്യാമറ പിടിക്കാം', 'Hold the camera', '', () => { G.voice.say(p, 'shi'); G.player.act = { id: 'phoneText', left: 5 }; G.player.hold = 'phone'; this.praise(2, 'shiju', 1); }); if (p.id === 'amina') sp('തുന്നിയ ഷർട്ട്', 'Have a shirt stitched', '₹300', () => { G.pay(-300); this.wear('shirt'); G.voice.say(p, { id: 131 }); }, s.cash < 300); if (p.id === 'raghavan') { } if (p.id === 'shantha') sp('മത്തി മേടിക്കാം', 'Buy sardines', '₹120', () => { G.pay(-120); this.give('fish'); G.voice.say(p, { id: 129 }); this.draw(); }, s.cash < 120);
    if (!p.shop && p.o !== 'police') L.push({ ml: 'പോക്കറ്റടിക്കാം', en: 'Pick the pocket', c: 'bad', fn: () => this.steal(p) }); return L;
  }
  shopRows(S, p) {
    const G = this.G, s = G.save, L = [], due = s.ban[S.id], take = this.sub === 'take'; { const [big, small] = tr(S.ml, S.en), who = !p.nm ? '' : S.who ? (SET.lang === 'ml' ? p.nm[1] : one(p.nm[0], p.nm[1])) : ui('open'); this.title(big, [small, due ? ui(`You owe ₹${due}`) : who].filter(Boolean).join(' · ')); } if (this.sub === 'chat') return this.topics(p); if (due) { L.push({ ml: 'പണം കൊടുക്കാം', en: 'Pay for what you took', x: '₹' + due, off: s.cash < due, fn: () => { G.pay(-due); delete s.ban[S.id]; this.praise(6); G.voice.say(p, 'back'); this.draw(); } }); return L; }
    for (const k of TRADES[S.trade]) { const g = GOODS[k]; L.push({ ml: g.ml, en: g.en, x: take ? ['എടുക്ക്', 'Take'] : '₹' + g.p, c: take ? 'bad' : '', off: !take && s.cash < g.p, fn: () => take ? this.grab(S, p, k) : this.buy(S, p, k) }); } if (S.who === 'raghavan' && G.time > (this.tab || 0)) L.push({ ml: 'കുമാരേട്ടന്റെ പറ്റ് തീർക്കാം', en: "Settle Kumarettan's bill", x: '₹180', c: 'sp', off: s.cash < 180, fn: () => { G.pay(-180); this.tab = G.time + 1400; G.voice.say(p, { id: 112 }); this.praise(9, 'kumaran', 2); G.bus.emit('toast', 'പറ്റ് തീർന്നു!', "Kumarettan's bill is settled"); this.draw(); } }); L.push({ ml: 'സംസാരിക്കാം', en: 'Talk', fn: () => { this.sub = 'chat'; this.draw(); } }); L.push(take ? { ml: 'വേണ്ട', en: 'Never mind', c: 'dim', fn: () => { this.sub = null; this.draw(); } } : { ml: 'എടുത്ത് ഓടാം', en: 'Take something and run', c: 'bad', fn: () => { this.sub = 'take'; this.draw(); } }); return L;
  }
  bagRows() {
    const G = this.G, s = G.save, L = [], n = this.name(), P = G.player; { const [big, small] = tr('സഞ്ചി', 'Bag'); this.title(big, [small, ui(n[2])].filter(Boolean).join(' · ')); } for (const k in this.bag) { const g = GOODS[k]; if (!g) continue; const on = g.arm ? P.arm === g.arm : g.wear === 'umbrella' ? P.brolly : false; L.push({ ml: g.ml, en: g.en, x: k === 'gun' ? '×' + (s.ammo || 0) : g.hp ? '+' + g.hp : g.arm ? (on ? ['കൈയിലുണ്ട്', 'In hand'] : ['എടുക്ക്', 'Take']) : g.wear === 'umbrella' ? (on ? ['മടക്ക്', 'Close'] : ['നിവർത്ത്', 'Open']) : '×' + this.bag[k], fn: () => { this.useItem(k); this.draw(); } }); } if (!L.length) L.push({ ml: 'ഒന്നൂല്ല', en: 'Empty. Any open shop will help with that', off: true }); return L;
  }

  // ---------------------------------------------------------------- talk, help, reputation
  name() { const r = this.G.save.rep; return NAME.find(q => r < q[0]) || NAME[NAME.length - 1]; }
  // ---------------------------------------------------------------- talk: pick a subject and hear the exchange
  topics(p) {
    const L = TOPICS.map(q => ({ ml: q.ml, en: q.en, fn: () => { this.chat(p, q.id); if (q.id === 'bye') this.close(); } }));
    L.push({ ml: 'തിരികെ', en: 'Back', c: 'dim', fn: () => { this.sub = null; this.draw(); } }); return L;
  }
  // the hero asks, they answer, and somebody standing by may put in a word
  chat(p, topic) {
    const G = this.G, P = G.player, V = G.voice, c = this.conv = {};
    G.folk.meet(p); V.hush(P); V.hush(p); p.q = null; p.conv = c;
    if (!P.v) P.h = Math.atan2(p.x - P.x, p.z - P.z);
    if (!p.sit && !p.fix) p.act = null;
    const other = p.id === 'kumaran' || p.o === 'police' ? null : G.crowd.list.find(q => q !== p && !q.hidden && !q.gone && !q.fight && !q.conv && q.o !== 'police' && q.id !== 'kumaran' && q.st !== 'walk' && q.st !== 'fall' && q.st !== 'flee' && hyp(q.x - p.x, q.z - p.z) < 3.4);
    const ok = () => { if (this.conv !== c || P.v || p.gone || p.hidden || p.fight || p.st === 'fall' || p.st === 'flee' || hyp(p.x - P.x, p.z - P.z) > 5) return false; G.folk.attend(p); return true; };
    G.folk.jobs.push(converse(G, { me: P, them: p, other }, ask(G, p, topic, other), ok, () => { if (p.conv === c) p.conv = null; if (this.conv === c) this.conv = null; }, true));
    p.said = (p.said || 0) + 1; G.save.stats.talk = (G.save.stats.talk || 0) + 1; if (p.said === 1) this.praise(.4);
  }
  greet() { const G = this.G, P = G.player; if (P.v || P.act) return; P.act = { id: 'wave', left: 2.2, once: 1 }; let n = 0; const l = G.crowd.list.filter(p => !p.hidden && !p.speaking && !p.fight && p.st !== 'fall' && p.D < 11).sort((a, b) => a.D - b.D); for (const p of l.slice(0, 2)) { G.folk.meet(p); setTimeout(() => { if (p.gone || p.fight) return; if (p.A && !p.sit) p.A.over('wave', { mask: 'upper', fade: .25 }); if (!n++) G.voice.say(p, G.save.rep < -24 ? 'bad' : G.save.rep > 24 && Math.random() < .5 ? 'good' : 'hi'); }, 700 + Math.random() * 400); } }
  // your good name: helping raises it, thieving and hitting lower it
  praise(n, id, m) { const s = this.G.save, a = NAME.findIndex(q => s.rep < q[0]); s.rep = clamp(s.rep + n, -100, 100); if (id) s.folk[id] = (s.folk[id] || 0) + (m || 1); const b = NAME.findIndex(q => s.rep < q[0]); if (a !== b && this.G.state === 'play') { const q = NAME[b]; this.G.bus.emit('toast', `നാട്ടിലെ പേര്: ${q[1]}`, `Word gets round: ${q[2]}`); } }
  donate(p, n) { const G = this.G; if (G.save.cash < n) return; const proud = !p.need && !p.id && p.r > .62; G.player.act = { id: 'talkB', left: 1.4 }; if (proud) { G.voice.say(p, 'proud'); this.praise(1); return; } G.pay(-n); G.save.stats.gave = (G.save.stats.gave || 0) + n; this.praise(p.need ? 7 : 3, p.id); if (p.id === 'kumaran') { G.voice.say(p, 'dg'); if (!p.lying) p.beat = null; } else G.voice.say(p, 'thank'); if (p.need) { p.need = 0; p.do = ['വീട്ടിലേക്ക്', 'Going home, thanks to you']; } this.draw(); }
  gift(p, k) { const G = this.G, g = GOODS[k]; this.give(k, -1); G.player.act = { id: 'talkB', left: 1.4 }; if (p.id === 'kumaran' && (k === 'tea' || k === 'kattan')) { G.voice.say(p, 'dt'); p.hold = 'tea'; this.praise(8, 'kumaran', 2); setTimeout(() => { if (!p.gone && p.hold === 'tea') p.hold = null; }, 14000); } else { G.voice.say(p, p.id === 'kumaran' ? 'dg' : 'thank'); this.praise(g.p > 30 ? 5 : 3, p.id); if (g.hold && !p.hold) p.hold = g.hold; } }
  ride(id) { const G = this.G, q = RT[id]; if (!q) return; this.close(); G.pay(-100); const s = clamp(q.s, 14, RT.L - 14), p = at(s, {}), n = nearRoad(p.x, p.z, 40, 2, {}); G.jump(n.px + n.tz * (n.e.hw + 1.2), n.pz - n.tx * (n.e.hw + 1.2), Math.atan2(n.tx, n.tz)); }
  mason(p) { const G = this.G, P = G.player; this.close(); G.save.wall = G.day; P.act = { id: 'workMid', left: 9 }; const h = P.hold; P.hold = 'hammer'; G.voice.say(p, { id: 127 }); setTimeout(() => { if (P.hold === 'hammer' && !P.drawn) P.hold = h; G.pay(120); this.praise(2, 'bijoy', 1); G.voice.say(p, 'thank'); }, 9200); }

  // ---------------------------------------------------------------- buying, and not paying
  buy(S, p, k) { const G = this.G, g = GOODS[k]; if (G.save.cash < g.p) { G.voice.say(p, 'poor'); return; } G.pay(-g.p); if (g.wear === 'shirt' || g.wear === 'mundu') this.wear(k); else this.give(k); G.save.stats.buy = (G.save.stats.buy || 0) + 1; if (p.A) p.A.over('workMid', { mask: 'upper', fade: .3, end: 2.4 }); G.voice.say(p, 'sold'); if (g.hp && g.p <= 45 && G.player.hp < 100) this.useItem(k); G.bus.emit('toast', g.ml, g.arm ? `${g.en}: press X to take it in hand` : g.hp ? `${g.en}: it is in your bag` : `${g.en}: yours`); this.draw(); }
  grab(S, p, k) { const G = this.G, g = GOODS[k], P = G.player; this.close(); if (g.wear === 'shirt' || g.wear === 'mundu') this.wear(k); else this.give(k); G.save.ban[S.id] = (G.save.ban[S.id] || 0) + g.p; G.save.stats.stole = (G.save.stats.stole || 0) + 1; P.act = { id: 'pickup', rate: 2.6, left: .7 }; this.praise(-8); G.voice.say(p, 'grab'); G.bus.emit('toast', 'ഓടിക്കോ!', `${g.en} taken. Run!`); const w = this.eyes(P.x, P.z, 26, p); G.fight.rouse(p, { chase: FEMALE.has(p.o) ? 0 : 1 }); for (const q of w.slice(0, 2)) if (q.r < .5) G.fight.rouse(q, { chase: 1 }); if (w.length) G.police.later = { t: 9, n: 1, ml: 'കടക്കാരൻ പോലീസിനെ വിളിച്ചു', en: 'The shopkeeper has called the police' }; }
  // people who can see what happens here
  eyes(x, z, r, not) { const G = this.G; return G.crowd.list.filter(p => p !== not && !p.hidden && p.st !== 'fall' && hyp(p.x - x, p.z - z) < r && (hyp(p.x - x, p.z - z) < 4 || Math.cos(Math.atan2(x - p.x, z - p.z) - p.h) > .1) && G.world.sight(p.x, p.z, x, z, p.y + 1.5)); }

  // ---------------------------------------------------------------- picking a pocket: a slow hand, best from behind
  steal(p) { const G = this.G, P = G.player; this.close(); if (P.act || p.st === 'fall') return; const a = wrapPi(Math.atan2(P.x - p.x, P.z - p.z) - p.h); this.hand = { p, t: 0, T: 1.5, front: Math.cos(a) > .25 }; P.act = { id: 'pickup', rate: .5, left: 1.6, over: 1 }; $('#dip').hidden = false; }
  lift(dt) {
    const H = this.hand; if (!H) return; const G = this.G, P = G.player, p = H.p, el = $('#dip'); H.t += dt; el.style.setProperty('--k', Math.min(1, H.t / H.T)); const d = hyp(p.x - P.x, p.z - P.z), stop = () => { this.hand = null; el.hidden = true; if (P.act?.over) P.act = null; }; if (d > 2.3 || P.sp > 1.2 || p.st === 'fall' || P.v) { stop(); return; } if (H.t < H.T) return; stop();
    const w = this.eyes(P.x, P.z, 9, p), s = G.save; s.stats.pick = (s.stats.pick || 0) + 1; let risk = .14 + (H.front ? .5 : 0) + Math.min(.3, w.length * .07) + (s.rep < -24 ? .15 : 0) + (p.att > 0 ? .08 : 0); if (p.id === 'kumaran') { G.voice.say(p, 'ds'); this.praise(-6); G.bus.emit('toast', 'ഒര് പഴയ സ്റ്റാമ്പ്', 'Only an old stamp from London. You put it back'); return; } if (p.sit) risk += .1; if (Math.random() < risk) { this.praise(-5); G.voice.say(p, 'thief'); this.accuse(p, true); return; }
    const n = p.robbed ? 0 : Math.round(Math.random() < .12 ? 0 : 15 + Math.random() * Math.random() * 260); p.robbed = 1; this.praise(-3); if (!n) { G.bus.emit('toast', 'കീശ കാലി!', 'Nothing in that pocket'); return; } G.pay(n); G.bus.emit('toast', 'ആരും കണ്ടില്ല', `₹${n}, and nobody noticed`); if (Math.random() < .5) this.lost = { p, t: rnd(5, 13) };
  }
  accuse(p, seen) { const G = this.G, P = G.player; if (!seen) { if (p.D > 14) return; G.voice.say(p, 'thief'); this.praise(-2); } G.fight.rouse(p, { chase: 1 }); const w = this.eyes(P.x, P.z, 20, p); for (const q of w.slice(0, 3)) if (q.r < .42 && !FEMALE.has(q.o)) setTimeout(() => G.fight.rouse(q, { chase: 1 }), 600 + Math.random() * 900); if (w.length > 1 || G.police.watched()) G.police.later = { t: 8, n: 1, ml: 'ആരോ പോലീസിനെ വിളിച്ചു', en: 'Somebody has called the police' }; }

  // ---------------------------------------------------------------- using what you have
  useItem(k) { const G = this.G, g = GOODS[k], P = G.player; if (!this.has(k)) return; if (g.hp) { if (P.hp >= 100 && g.p > 45) { G.bus.emit('toast', 'വയറ് നിറഞ്ഞിന്', 'You are already feeling well'); return; } this.give(k, -1); P.hp = Math.min(100, P.hp + g.hp); if (!P.v && !P.act) { P.act = { id: 'drink', left: 2.6, rate: 1.5, t: 2.2 }; if (g.hold) P.snack = { k: g.hold, t: 2.6 }; } G.bus.emit('ate'); G.bus.emit('toast', g.ml, `${g.en} · health +${g.hp}`); return; } if (g.arm) { G.fight.arm(P.arm === g.arm && P.drawn ? 'fist' : g.arm); return; } if (g.wear === 'umbrella') { P.brolly = !P.brolly; return; } if (g.wear === 'helmet') G.bus.emit('toast', 'ഹെൽമറ്റ്', 'Worn whenever you ride: falls hurt much less'); else G.bus.emit('toast', g.ml, `${g.en}: somebody may be glad of it`); }
  wear(k) { const f = this.G.save.fit, i = k === 'shirt' ? 0 : 1, l = i ? MUNDUS : SHIRTS; f[i] = (f[i] + 1) % l.length; this.fit(); }
  fit() { const [a, b] = this.G.save.fit, P = this.G.player, base = { skin: '#96643f', sc: 1.02, ...SHIRTS[a % SHIRTS.length], ...MUNDUS[b % MUNDUS.length] }; P.wear.hero = dress({ ...base, parts: ['h_m06', 't_shirt', 'g_fold_u', 'l_bare'] }); P.wear.heroLong = dress({ ...base, parts: ['h_m06', 't_shirt', 'g_mundu_u', 'l_sandal'] }); }
}
const G_click = G => { if (G.snd.ok) G.snd.tone(880, .05, 'triangle', .06); };
