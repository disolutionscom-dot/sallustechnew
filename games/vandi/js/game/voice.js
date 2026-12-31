// Voices. A line comes from where the speaker stands: walk away and it fades, turn round and it changes side.
// The mouth follows the sound. There are recordings in Malayalam, Hindi and English; captions above the
// head can be switched on in Settings.
import * as THREE from '../../vendor/three.module.js';
import { TALK, LINES } from '../data/talk.js';
import { FEMALE } from '../people/looks.js';
import { B } from '../people/body.js';
import { SET, bi, hi } from '../i18n.js';
import { clamp, hyp, lerp, fetchPack } from '../util.js';
const $ = s => document.querySelector(s), v3 = new THREE.Vector3();
// how far talk and shouting carry, and how far the words can be read
const HEAR = 22, SHOUT = 38, SEE = 18, LOUD = new Set(['thief', 'hot', 'abu', 'run', 'con', 'film', 'grab', 'stop', 'part', 'car', 'cop', 'took']), REACT = new Set(['hurt', 'give', 'bump', 'df', 'ban', 'back', 'poor', 'sorry']);
const PACK = { ml: ['voice', './assets/voice.wasm'], hi: ['voice-hi', './assets/voice-hi.wasm'], en: ['voice-en', './assets/voice-en.wasm'] };
// scripted lines that carry a place name: the nearest recorded line is spoken in their place
const STAND = [[/^To .+, please\.$/, 'Take me there, please, friend.'], [/Azhikkal.*! Get in, quick!$/, 147], [/! Get in, quick!$/, 148], [/! Anyone for .+\?$/, 'Anyone getting down here?'], [/^Someone has collapsed near /, 'Someone has collapsed. Hurry!']];
// what a caption says in the chosen language: [big line, small line]
export const words = q => q.both ? [q.ml, SET.lang === 'hi' ? q.hi : q.en] : SET.lang === 'hi' ? [q.hi, q.en] : SET.lang === 'en' ? [q.en, ''] : [q.ml, q.en];
export class Voice {
  constructor(G) { this.G = G; this.on = new Map(); this.last = {}; this.cache = new Map(); this.packs = {}; this.busy = {}; this.nar = null; this.story = new Map(TALK.story.map(q => [q.en, q.id])); this.box = $('#bubs'); this.pool = []; this.foes = []; for (let i = 0; i < 4; i++) { const d = document.createElement('div'); d.className = 'bub'; d.append(...['b', 'p', 'span'].map(t => document.createElement(t))); this.box.append(d); this.pool.push({ d, p: null }); } }
  get pack() { return this.packs[SET.lang]; }
  async load(lang = SET.lang) { if (this.packs[lang] || this.busy[lang]) return; this.busy[lang] = 1; const [key, url] = PACK[lang]; try { const b = window.VANDI_ASSET?.[key] || await fetchPack(url), n = new DataView(b).getUint32(4, true); this.packs[lang] = { H: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), b, o: 8 + n }; } catch (e) { console.warn('voices', e); } this.busy[lang] = 0; }
  // the decoded sound of one line, with its loudness every 40 ms for the mouth
  async clip(P, lang, id) { const k = lang + id; let e = this.cache.get(k); if (e) return e; const L = P.H.l[id]; if (!L) return null; const [o, n] = L, c = this.G.snd.c; try { const b = await c.decodeAudioData(P.b.slice(P.o + o, P.o + o + n)); const x = b.getChannelData(0), w = Math.round(b.sampleRate * .04), env = new Float32Array(Math.ceil(x.length / w)); for (let i = 0; i < env.length; i++) { let s = 0; for (let j = i * w; j < Math.min(x.length, (i + 1) * w); j++) s += x[j] * x[j]; env[i] = Math.min(1, Math.sqrt(s / w) * 5.5); } e = { b, env }; } catch { return null; } this.cache.set(k, e); if (this.cache.size > 48) this.cache.delete(this.cache.keys().next().value); return e; }
  kind(p) { if (p.vo) return p.vo; if (FEMALE.has(p.o) || p.look?.sk === 'f') return 'f'; return this.G.crowd.lookOf(p).old ? 'o' : 'm'; }
  // a line that suits the speaker and was not the last one heard
  pick(p, key) { const l = TALK[key]; if (!l) return null; const v = this.kind(p); let c = l.filter(q => q.v === v); if (!c.length && (v === 'o' || v === 'd')) c = l.filter(q => q.v === 'm'); if (!c.length) c = l; const L = this.last[key] || (this.last[key] = []); const f = c.filter(q => !L.includes(q.id)), q = (f.length ? f : c)[Math.random() * (f.length || c.length) | 0]; L.push(q.id); while (L.length > Math.max(1, Math.min(4, c.length - 1))) L.shift(); return q; }
  // say a line (key, or {id}). Returns how long it takes, in seconds
  say(p, key, o = {}) {
    const q = typeof key === 'string' ? this.pick(p, key) : LINES[key.id ?? key]; if (!q || p.hidden) return 0; const G = this.G, d = this.far(p), loud = LOUD.has(q.k), P = this.pack, t = P ? P.H.l[q.id]?.[2] || 3 : clamp(1.2 + q.en.length * .05, 1.8, 6); if (d > (loud ? SHOUT : HEAR) || G.state !== 'play') return t;
    // while the hero is in a conversation, other people's small talk stays out of it
    if (G.deal?.conv && !o.conv && p !== G.player && !p.conv && !loud && !REACT.has(q.k)) return t; this.hush(p); const S = { p, q, t: 0, T: t, d, loud, name: o.name ?? p.nm }; this.on.set(p, S); p.speaking = q; if (SET.cap && d < SEE + (loud ? 8 : 0)) this.show(S); if (!P) this.load(); else if (G.snd.ok && G.save.set.sfx > 0) this.play(S); return t;
  }
  // a bubble that is always shown, for the scenes that depend on it
  bubble(p, who, ml, en, T, both) { this.hush(p); const S = { p, q: { ml, en, hi: hi(en) || en, both }, t: 0, T: T + .2, d: this.far(p), loud: 1, name: null, must: 1 }; this.on.set(p, S); p.speaking = S.q; this.show(S); }
  hush(p) { const S = this.on.get(p); if (!S) return; this.on.delete(p); p.speaking = null; if (p.A) p.A.jt = 0; if (S.src) try { const t = this.G.snd.c.currentTime; S.g.cancelScheduledValues(t); S.g.setTargetAtTime(0, t, .06); S.src.stop(t + .4); } catch { } if (S.b) { S.b.d.classList.remove('on'); S.b.p = null; } }
  // how far off the speaker is: from the hero, or from the camera when that is nearer
  far(p) { const P = this.G.player, q = P.v || P, c = this.G.cam.position; return Math.min(hyp(p.x - q.x, p.z - q.z), hyp(p.x - c.x, p.z - c.z)); }
  // loudness, side and dullness for the distance right now. Full beside the speaker, faint across the road, then gone
  tune(S, now) {
    const G = this.G, c = G.snd.c, d = S.d = this.far(S.p), R = S.loud ? SHOUT : HEAR, k = clamp(1 - (d - 2) / (R - 2), 0, 1), V = G.player.v, shut = V && !G.line.me && !(V.d.two || V.d.open || V.d.big), e = G.cam.matrixWorld.elements, dx = S.p.x - G.cam.position.x, dz = S.p.z - G.cam.position.z, g = 1.3 * k ** 1.6 / (1 + Math.max(0, d - 2) / (S.loud ? 11 : 6.5)) * (shut ? .45 : 1), pan = clamp((dx * e[0] + dz * e[2]) / (hyp(dx, dz) + 3), -.85, .85), f = lerp(9500, 900, clamp((d - 3) / (R - 5), 0, 1)) * (shut ? .4 : 1);
    if (now) { S.g.value = g; if (S.pan) S.pan.value = pan; S.f.value = f; return; } const t = c.currentTime; S.g.setTargetAtTime(g, t, .09); S.pan?.setTargetAtTime(pan, t, .09); S.f.setTargetAtTime(f, t, .09);
  }
  async play(S) {
    const snd = this.G.snd, c = snd.c, e = await this.clip(this.pack, SET.lang, S.q.id);
    if (!e || this.on.get(S.p) !== S) return; const r = S.p.r ?? .5, v = S.q.v, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), pn = c.createStereoPanner ? c.createStereoPanner() : null; s.buffer = e.b; s.playbackRate.value = S.p.vo === 'd' ? 1 : v === 'f' ? .95 + r * .13 : v === 'o' ? .96 + r * .08 : .92 + r * .15; f.type = 'lowpass'; s.connect(f).connect(g); (pn ? g.connect(pn) : g).connect(snd.m); S.g = g.gain; S.pan = pn && pn.pan; S.f = f.frequency; this.tune(S, true); s.start(); S.src = s; S.env = e.env; S.rate = s.playbackRate.value; S.t0 = c.currentTime; S.T = e.b.duration / S.rate;
  }
  show(S) { const P = this.pool.slice(0, innerWidth < 620 ? 2 : 4); let b = P.find(q => !q.p) || P.reduce((a, q) => q.p.d > a.p.d || q.ord < a.ord ? q : a); if (b.p) b.p.b = null; b.p = S; b.x = null; b.ord = this.ord = (this.ord || 0) + 1; S.b = b; const [n, m, e] = b.d.children, [x, y] = words(S.q); n.textContent = S.name ? bi(`${S.name[0]} · ${S.name[1]}`) : ''; m.textContent = x; e.textContent = y; b.d.classList.add('on'); this.place(b); }
  head(p, out) { const a = this.G.crowd.bodies.arr, o = p.bo; if (o != null && o >= 0 && a && p.D < 60) { const O = o + B.head * 12, h = p.sk === 'f' ? 1.72 : 1.86; out.set(a[O + 1] * h + a[O + 3], a[O + 5] * h + a[O + 7], a[O + 9] * h + a[O + 11]); if (Math.abs(out.x - p.x) + Math.abs(out.z - p.z) < 3) return out; } return out.set(p.x, p.y + (p.dy || 0) + 1.95, p.z); }
  place(b) { const S = b.p, c = this.G.cam, w = innerWidth, h = innerHeight; this.head(S.p, v3).project(c); const d = this.far(S.p), o = v3.z < 1 && S.must ? 1 : v3.z < 1 && !this.G.hud.talking ? clamp((SEE + (S.loud ? 8 : 0) - d) / 7, 0, 1) : 0, W = Math.min(270, w * .62) / 2 + 8, touch = this.G.input.touch, J = this.G.jail?.on ? this.G.jail.el.getBoundingClientRect() : this.G.deal?.cur ? this.G.deal.el.getBoundingClientRect() : null, side = J && J.left > w * .4, x = clamp((v3.x * .5 + .5) * w, W, Math.max(W, (side ? J.left - 6 : w) - W)), y0 = clamp((-v3.y * .5 + .5) * h, J && !side && J.top < h * .5 ? J.bottom + 74 : touch ? 118 : 96, J && !side && J.top >= h * .5 ? J.top - 8 : h * .82); b.w = b.w && S.wd ? b.w : (S.wd = 1, b.d.offsetWidth || 200); b.hh = b.d.offsetHeight || 60; let y = y0; for (const q of this.pool) if (q !== b && q.p && q.x != null && q.ord < b.ord && Math.abs(q.x - x) < (q.w + b.w) * .48 && Math.abs(q.y - y) < Math.max(q.hh, b.hh) + 4) y = Math.min(y, q.y - q.hh - 7); b.x = x; b.y = y = Math.max(y, 70); b.d.style.opacity = o > .98 ? '' : o.toFixed(2); b.d.style.transform = `translate(${x | 0}px,${y | 0}px) translate(-50%,-100%) scale(${clamp(1.12 - d * .018, .82, 1).toFixed(2)})`; }
  // ---------------------------------------------------------------- scripted lines (story, passengers, conductor)
  // the recorded line for a sentence of the script, if there is one
  hindi(id) { return LINES[id].hi; }
  find(en) { const id = this.story.get(en); if (id !== undefined) return { id, exact: true }; const s = STAND.find(q => q[0].test(en)); return s ? { id: typeof s[1] === 'string' ? this.story.get(s[1]) : s[1], exact: false } : null; }
  // these are heard close by. Returns the seconds the line takes, or 0 when there is no recording
  narrate(en, who) {
    this.hushStory(); const f = this.find(en), P = this.pack, G = this.G, snd = G.snd; if (!f) return 0; if (!P) { this.load(); return 0; } const k = who?.pitch || 1, T = (P.H.l[f.id]?.[2] || 0) / k; if (!T || !snd.ok || G.save.set.sfx <= 0) return T;
    const N = this.nar = { t: 0, T, p: who || this.actor(LINES[f.id]) }; this.clip(P, SET.lang, f.id).then(e => { if (!e || this.nar !== N) return; const c = snd.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = e.b; s.playbackRate.value = N.k = k; g.gain.value = 1.2; s.connect(g).connect(snd.m); s.start(); N.src = s; N.env = e.env; N.t0 = c.currentTime; }); return T;
  }
  // whose mouth should move: the hero, or the nearest person the job brought along
  actor(q) { const P = this.G.player; if (q.v === 'h') return P; let best = null, bd = 9; for (const p of this.G.jobs.peds) { const d = hyp(p.x - P.x, p.z - P.z); if (d < bd && !p.hidden) { bd = d; best = p; } } return best; }
  hushStory() { const N = this.nar; if (!N) return; this.nar = null; if (N.p?.A) N.p.A.jt = 0; if (N.src) try { N.src.stop(); } catch { } }
  uncaption() { for (const b of this.pool) if (b.p) { b.d.classList.remove('on'); b.p.b = null; b.p = null; } }
  update(dt) {
    const N = this.nar; if (N) { N.t += dt; if (N.p?.A && !(this.on.get(N.p)?.src)) N.p.A.jt = N.src ? clamp(N.env[Math.max(0, (this.G.snd.c.currentTime - N.t0) * N.k / .04 | 0)] || 0, 0, 1) : 0; if (N.t > N.T + .5) { if (N.p?.A) N.p.A.jt = 0; this.nar = null; } }
    for (const [p, S] of this.on) { S.t += dt; let k = 0; if (S.src) { const t = (this.G.snd.c.currentTime - S.t0) * S.rate; k = S.env[Math.max(0, t / .04 | 0)] || 0; } else if (S.t < S.T) k = .35 + .4 * Math.sin(S.t * 17) * Math.sin(S.t * 5.3); if (p.A && !(N?.src && N.p === p)) p.A.jt = clamp(k, 0, 1); if (S.src && (S.tt = (S.tt || 0) - dt) <= 0) { S.tt = .07; this.tune(S); } else if (!S.src) S.d = this.far(p); if (S.t > S.T + .55 || p.gone || p.hidden || p.st === 'fall' || !S.must && S.d > (S.loud ? SHOUT : HEAR) + 3) this.hush(p); }
    for (const b of this.pool) if (b.p) this.place(b);
  }
  clear() { for (const p of [...this.on.keys()]) this.hush(p); this.hushStory(); }
}
