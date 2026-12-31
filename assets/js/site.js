// SallusTech, shared by every page. Lists come from catalog.js, pictures from icons.js and demos.js.
import { TOOLS, GAMES, APPS, EXTRAS, PAGES, CONTACT, wa, openLabel } from './catalog.js';
import { icon } from './icons.js';
import { DEMOS } from './demos.js';

export const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement, store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } } };
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const out = h => /^https?:/.test(h) ? ' target="_blank" rel="noopener"' : '';
// links in the catalogue are written from the site root, so they work from any folder
const BASE = new URL('../../', import.meta.url).href;
export const to = h => /^(https?|mailto):/.test(h) ? h : BASE + h;

// ---------------------------------------------------------------- light and dark
const dark = () => root.dataset.theme === 'dark';
function paintTheme() { $$('[data-theme-key]').forEach(b => { b.innerHTML = icon(dark() ? 'sun' : 'moon', 22); b.setAttribute('aria-label', dark() ? 'Switch to light' : 'Switch to dark'); }); }
export function flipTheme() { root.dataset.theme = dark() ? 'light' : 'dark'; store.set('st-theme', root.dataset.theme); paintTheme(); }

// ---------------------------------------------------------------- the sound of a key, made here rather than downloaded
let ac = null; export const sound = { on: store.get('st-sound') === '1', set(v) { this.on = v; store.set('st-sound', v ? '1' : '0'); if (v) thock(); } };
export function thock(low = false) {
  if (!sound.on) return; try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const t = ac.currentTime + .002, g = ac.createGain(), o = ac.createOscillator(), n = ac.createBufferSource(), f = ac.createBiquadFilter(), len = ac.sampleRate * .05 | 0, b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 5; n.buffer = b; f.type = 'bandpass'; f.frequency.value = low ? 900 : 1700 + Math.random() * 500; f.Q.value = .9; o.frequency.setValueAtTime(low ? 130 : 190, t); o.frequency.exponentialRampToValueAtTime(62, t + .07); const og = ac.createGain(); og.gain.setValueAtTime(.34, t); og.gain.exponentialRampToValueAtTime(.001, t + .09); g.gain.value = .5; n.connect(f).connect(g); o.connect(og).connect(g); g.connect(ac.destination); n.start(t); o.start(t); o.stop(t + .1);
  } catch { /* no audio here */ }
}

// ---------------------------------------------------------------- search everything
const LIST = [...TOOLS, ...GAMES, ...APPS, ...EXTRAS.filter(e => e.id !== 'apps'), ...PAGES.map(p => ({ ...p, kind: 'page', line: '' }))].map(x => ({ ...x, hay: `${x.name} ${x.ml || ''} ${x.line} ${x.find || ''}`.toLowerCase() }));
const KIND = { tool: 'Free tool', game: 'Game', app: 'Made to order', talk: 'Reach Sallu', page: 'Page' };
const FIRST = ['pdf-studio', 'image-studio', 'vandi', 'number-parkour', 'name-caller', 'account-statement', 'signature-maker'];
function rank(q) {
  q = q.trim().toLowerCase(); if (!q) return FIRST.map(id => LIST.find(x => x.id === id)); const w = q.split(/\s+/);
  return LIST.map(x => { const n = x.name.toLowerCase(); let s = 0; for (const t of w) { if (n.startsWith(t)) s += 9; else if (n.includes(t)) s += 6; else if (new RegExp('(^|\\s)' + t.replace(/[^\p{L}\p{N}]/gu, '\\$&'), 'u').test(x.hay)) s += 4; else if (t.length > 2 && x.hay.includes(t)) s += 2; else return null; } return [s, x]; }).filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, 9).map(r => r[1]);
}
let finder, at = 0;
export function openFinder(text = '') {
  if (!finder) {
    finder = document.createElement('dialog'); finder.className = 'finder'; finder.setAttribute('aria-label', 'Search SallusTech');
    finder.innerHTML = `<form method="dialog">${icon('search', 24)}<input id="find" type="search" placeholder="What do you need?" aria-label="Search" autocomplete="off" spellcheck="false" enterkeyhint="go" aria-controls="hits"><button class="key sq ghost" type="button" aria-label="Close search">${icon('x', 22)}</button></form><div class="hits" id="hits"></div>`; document.body.append(finder);
    const inp = $('input', finder); inp.addEventListener('input', () => { at = 0; draw(inp.value); }); $('button', finder).onclick = () => finder.close(); finder.addEventListener('click', e => { if (e.target === finder) finder.close(); });
    finder.addEventListener('keydown', e => { const a = $$('a', finder); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + a.length) % Math.max(1, a.length); mark(); a[at]?.scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Enter') { e.preventDefault(); a[at]?.click(); } else if (e.key === 'Escape') { e.preventDefault(); finder.close(); } });
    finder.addEventListener('pointermove', e => { const a = e.target.closest('.hits a'); if (a) { at = $$('.hits a', finder).indexOf(a); mark(); } });
  }
  const inp = $('input', finder); inp.value = text; at = 0; draw(text); if (!finder.open) finder.showModal(); inp.focus();
}
const mark = () => $$('.hits a', finder).forEach((a, i) => a.classList.toggle('on', i === at));
function draw(q) {
  const r = rank(q); $('.hits', finder).innerHTML = r.length ? r.map(x => `<a href="${esc(to(x.href))}"${out(x.href)}><span class="cap ${x.kind}">${icon(x.icon, 22)}</span><span><b>${esc(x.name)}</b><small>${esc(x.line || KIND[x.kind])}</small></span></a>`).join('') : `<div class="none"><p>There is no tool for “${esc(q)}” yet. Ask for it and it might be the next key.</p><a class="key wa" href="${esc(wa(`Hi Sallu! Could you build a tool for: ${q}`))}" target="_blank" rel="noopener">${icon('whatsapp', 22)}Ask Sallu to build it</a></div>`; mark();
}

// ---------------------------------------------------------------- the bar, the menu, scrolling
function bar() {
  const b = $('.bar'); if (!b) return; let y = scrollY, on = false; const run = () => { on = false; const n = scrollY, max = root.scrollHeight - innerHeight; b.style.setProperty('--p', max > 0 ? Math.min(1, n / max).toFixed(4) : 0); if (Math.abs(n - y) > 6) { b.classList.toggle('away', n > y && n > 260); y = n; } }; addEventListener('scroll', () => { if (!on) { on = true; requestAnimationFrame(run); } }, { passive: true }); b.addEventListener('focusin', () => b.classList.remove('away')); run();
  const m = $('.sheet'); $('.menu', b)?.addEventListener('click', () => m.showModal()); $('.sheet .shut')?.addEventListener('click', () => m.close());
  document.addEventListener('click', e => { if (e.target.closest('[data-find]')) { e.preventDefault(); $('.sheet')?.close(); openFinder(); } if (e.target.closest('[data-theme-key]')) flipTheme(); if (e.target.closest('.key, .tile, .spell button')) thock(); });
  addEventListener('keydown', e => { const typing = e.target.closest?.('input, textarea, select, [contenteditable]'); if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing && !document.querySelector('dialog[open]'))) { e.preventDefault(); openFinder(); } });
}

// ---------------------------------------------------------------- lists drawn from the catalogue
const tile = t => { const [bg, art] = DEMOS[t.id] || ['--mist', `<svg viewBox="0 0 24 24" fill="none" stroke="#0a1240">${icon(t.icon)}</svg>`]; return `<a class="tile up" id="${t.id}" href="${to(t.href)}"><div class="demo" style="--bg:var(${bg})" aria-hidden="true">${art}</div><div class="txt"><h3>${esc(t.name)}${t.isNew ? ' <span class="tag">New</span>' : ''}</h3><p>${esc(t.line)}</p><p class="more">${esc(t.more)}</p></div></a>`; };
const row = a => `<a class="row up" href="${to(a.href)}"><span class="cap app">${icon(a.icon, 26)}</span><div><h3>${esc(a.name)}${a.isNew ? ' <span class="tag">New</span>' : ''}</h3><p>${esc(a.line)}</p></div>${icon('arrow-up-right', 26)}</a>`;
const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
function lists() {
  $$('[data-tools]').forEach(el => { el.innerHTML = TOOLS.map(tile).join(''); }); $$('[data-apps]').forEach(el => { el.innerHTML = APPS.map(row).join(''); });
  $$('[data-count]').forEach(el => { const n = { tools: TOOLS, apps: APPS, games: GAMES }[el.dataset.count].length, w = words[n] || String(n); el.textContent = el.hasAttribute('data-cap') ? w[0].toUpperCase() + w.slice(1) : w; });
  $$('[data-i]').forEach(el => { el.insertAdjacentHTML('afterbegin', icon(el.dataset.i, +el.dataset.s || 22)); el.removeAttribute('data-i'); });
}

// one tile at a time plays its picture; the one under the pointer goes first
function spotlight() {
  // on the tools page each picture plays once as its row arrives, and again when pointed at
  if (!still) { const go = p => { clearTimeout(p.t); p.classList.remove('on'); void p.offsetWidth; p.classList.add('on'); p.t = setTimeout(() => p.classList.remove('on'), 3800); }, w = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) go(e.target); }), { threshold: .75 }); $$('[data-play] .pic').forEach(p => { w.observe(p); p.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') go(p); }); }); }
  const box = $('.tiles'); if (!box || still) return; const all = $$('.tile', box), seen = new Set(); let cur = null, timer = 0;
  const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)); if (!cur && seen.size) next(); }, { threshold: .7 }); all.forEach(t => io.observe(t));
  const stop = () => { clearTimeout(timer); cur?.classList.remove('on'); }; const play = t => { stop(); cur = t; void t.offsetWidth; t.classList.add('on'); timer = setTimeout(next, 3900); };
  function next() { const last = cur; stop(); cur = null; const v = all.filter(t => seen.has(t)); if (!v.length || document.hidden) return; play(v[(v.indexOf(last) + 1) % v.length]); }
  if (matchMedia('(hover: hover)').matches) all.forEach(t => t.addEventListener('pointerenter', () => { if (t !== cur) play(t); })); document.addEventListener('visibilitychange', () => { if (!document.hidden && !cur) next(); });
}

// ---------------------------------------------------------------- arrivals
function arrive() {
  root.classList.add('js'); const io = new IntersectionObserver(es => { es.filter(e => e.isIntersecting).forEach((e, i) => { e.target.style.setProperty('--w', `${Math.min(i, 8) * .05}s`); e.target.classList.add('in'); io.unobserve(e.target); if (e.target.classList.contains('tile')) setTimeout(() => e.target.classList.add('done'), 1100 + i * 50); }); }, { rootMargin: '0px 0px -8% 0px' }); $$('.up').forEach(el => io.observe(el));
  // headings widen into place; their lines are fixed first so that no word jumps to another line meanwhile
  const wide = $$('h2.wide'), said = new Map(wide.map(h => [h, h.textContent.trim()])), fit = () => wide.forEach(h => { const t = said.get(h); if (still || h.classList.contains('in')) { h.textContent = t; return; } h.classList.add('flat'); h.innerHTML = t.split(/\s+/).map(w => `<span>${esc(w)}</span>`).join(' '); const rows = []; let y = null; for (const w of h.children) { if (y === null || w.offsetTop > y + 8) { rows.push([]); y = w.offsetTop; } rows.at(-1).push(w.textContent); } h.innerHTML = rows.map(r => `<span class="ln">${esc(r.join(' '))}</span>`).join(' '); void h.offsetWidth; h.classList.remove('flat'); });
  document.fonts.ready.then(() => { fit(); wide.forEach(h => io.observe(h)); let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; fit(); } }); });
  // a sentence that lights up word by word as it is read past
  $$('.say').forEach(p => { p.innerHTML = p.textContent.trim().split(/\s+/).map(w => `<span>${esc(w)}</span>`).join(' '); const s = $$('span', p); if (still) return s.forEach(x => x.classList.add('lit')); const run = () => { const r = p.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) return; const q = (innerHeight * .82 - r.top) / (r.height + innerHeight * .3); s.forEach((x, i) => x.classList.toggle('lit', q > i / s.length)); }; addEventListener('scroll', run, { passive: true }); run(); });
}

// ---------------------------------------------------------------- the trailer: a slow set of stills first, the film as soon as the phone allows it
function film() {
  $$('.film').forEach(f => {
    const v = $('video', f), shots = $('.shots', f); if (!v) return; const tall = matchMedia('(max-width: 700px) and (orientation: portrait)').matches; if (still) return; let tried = false;
    new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (!tried) { tried = true; v.src = tall ? v.dataset.tall : v.dataset.wide; v.addEventListener('playing', () => { v.classList.add('on'); shots.replaceChildren(shots.firstElementChild); }, { once: true }); } v.play().catch(() => fallback()); } else if (tried) v.pause(); }, { rootMargin: '200px' }).observe(f);
    let fell = false; const fallback = () => { if (fell || v.classList.contains('on')) return; fell = true; JSON.parse(shots.dataset.more).forEach((s, i) => { const im = new Image(); im.src = s; im.alt = ''; im.style.setProperty('--n', i + 1); shots.append(im); }); $('img', shots).style.setProperty('--n', 0); shots.classList.add('go'); const again = () => v.play().then(() => removeEventListener('pointerdown', again)).catch(() => { }); addEventListener('pointerdown', again); };
  });
}

function foot() {
  const s = $('.spell'); if (!s) return; s.innerHTML = [...'SALLUSTECH'].map(c => `<button class="key" type="button" tabindex="-1">${c}</button>`).join(''); $$('[data-year]').forEach(e => { e.textContent = new Date().getFullYear(); });
  if (!still) new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); $$('button', s).forEach((b, i) => setTimeout(() => { b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 120); }, 250 + i * 110)); }, { threshold: .6 }).observe(s);
}

async function glide() { if (still || !matchMedia('(hover: hover) and (pointer: fine)').matches) return; const { default: Lenis } = await import('../vendor/lenis.min.js'); const l = new Lenis({ autoRaf: true, lerp: .13, anchors: true, prevent: n => n.closest?.('dialog') }); window.lenis = l; }

lists(); paintTheme(); bar(); arrive(); spotlight(); film(); foot(); glide();
if ($('.board')) import('./home.js');
