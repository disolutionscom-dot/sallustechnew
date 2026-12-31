// Home page: connects the 3D keyboard to its small screen, to the real keyboard and to the page.
import { KEYS, TOOLS, wa, openLabel } from './catalog.js';
import { icon } from './icons.js';
import { $, still, thock, sound, flipTheme, openFinder } from './site.js';
import { animate, stagger, splitText, scrambleText } from '../vendor/anime-lite.min.js';

const box = $('.board'), canvas = $('canvas', box), plain = $('.plain', box), scr = $('.screen'), compact = matchMedia('(max-width: 899px)').matches, esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let kb = null, cur = null, touched = false, timer = 0;

// ---------------------------------------------------------------- the small screen
function show(item, ch) {
  const it = item || { kind: 'blank', icon: 'plus', name: `${ch} is free`, line: 'Nothing here yet. What should this key do?', href: wa(`Hi Sallu! I have an idea for the ${ch} key: `), open: 'Suggest it' }, same = cur === it.name; cur = it.name; if (same) return;
  $('.cap', scr).outerHTML = `<span class="cap ${it.kind}">${icon(it.icon, 28)}</span>`; const b = $('b', scr), p = $('p', scr), a = $('a', scr), web = /^https?:/.test(it.href);
  if (still) b.textContent = it.name; else animate(b, { innerHTML: scrambleText({ text: it.name, revealRate: 70, chars: 'A-Z' }), duration: 420, ease: 'linear', onComplete: () => { b.textContent = cur; } });
  p.textContent = it.line; a.href = it.href; a.className = 'key ' + (it.kind === 'game' ? '' : it.kind === 'app' ? 'aqua' : it.kind === 'talk' ? 'coral' : 'white'); a.innerHTML = `<span>${esc(openLabel(it))}</span>${icon(it.kind === 'game' ? 'play' : 'arrow-up-right', 22)}`; a.setAttribute('aria-label', `${openLabel(it)}: ${it.name}`); if (web) { a.target = '_blank'; a.rel = 'noopener'; } else { a.removeAttribute('target'); a.removeAttribute('rel'); }
}

const order = () => KEYS.map(k => k.key), step = d => { const o = order(), i = KEYS.findIndex(k => k.name === cur); kb.press(o[(i + d + o.length) % o.length], 'step'); };
function pick(k, from) {
  if (from !== 'demo') { touched = true; clearTimeout(timer); thock(k.w > 2); }
  if (k.ch === ' ') { if (from !== 'demo') setTimeout(openFinder, 160); return; }
  ({ theme: flipTheme, sound: () => sound.set(!sound.on), enter: () => $('a', scr).click(), next: () => step(1), prev: () => step(-1), shuffle: () => { const o = KEYS.filter(x => x.name !== cur); kb.press(o[Math.random() * o.length | 0].key, 'step'); } })[k.ch]?.(); if (k.ch.length === 1) show(k.item, k.ch);
}

// until someone touches it, the board shows itself off, one key at a time
const DEMO = ['V', 'I', 'N', 'J', 'O', 'M', 'F', 'A', 'G', 'S', 'T', 'P']; let d = 0;
const demo = () => { timer = setTimeout(() => { if (touched) return; if (!document.hidden && scrollY < innerHeight * .7) kb.press(DEMO[d++ % DEMO.length], 'demo'); demo(); }, 2600); };

// ---------------------------------------------------------------- the headline: each letter gives a little when the page loads and when keys go down
const title = $('.hero h1'); let chars = [];
if (!still) document.fonts.ready.then(() => { ({ chars } = splitText(title, { chars: { class: 'c' }, words: { class: 'w' }, accessible: true })); animate(chars, { '--g': [70, 125], y: ['.32em', '0em'], duration: 900, delay: stagger(34), ease: 'out(4)' }); title.classList.add('cut'); if (matchMedia('(hover: hover)').matches) $('.hero').addEventListener('pointermove', near, { passive: true }); });
const near = e => { for (const c of chars) { const r = c.getBoundingClientRect(), q = Math.max(0, 1 - Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) / 260); c.style.setProperty('--g', 125 - q * 44); } };

async function start() {
  const { createKeyboard } = await import('./keyboard.js'); await Promise.all(['600', '700', '800'].map(w => document.fonts.load(`${w} 40px "Anek Latin"`, 'SA')));
  kb = await createKeyboard(canvas, { items: KEYS, compact, still, onPick: pick }); box.classList.remove('wait'); box.classList.add('live'); window.kb = kb;
  if (!still) { demo(); if (!compact) $('.hero').addEventListener('pointermove', e => kb.tilt(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1), { passive: true }); else addEventListener('scroll', () => kb.scroll(Math.min(1, scrollY / innerHeight)), { passive: true }); }
  // the keys under your own fingers
  const free = e => !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest('input, textarea, select, a, button, summary, [contenteditable]') && !$('dialog[open]') && scrollY < innerHeight * .6, name = e => e.key === 'Enter' ? 'enter' : e.key === 'ArrowLeft' ? 'prev' : e.key === 'ArrowRight' ? 'next' : e.key.toUpperCase();
  addEventListener('keydown', e => { if (!free(e) || e.repeat) return; const k = kb.find(name(e)); if (!k || (e.key === ' ' && scrollY > 4)) return; e.preventDefault(); kb.down(k.ch); pick(k, 'key'); }); addEventListener('keyup', e => { const k = kb.find(name(e)); if (k) kb.up(k.ch); });
  plain.addEventListener('focusin', e => { const ch = e.target.dataset.key; if (ch) { touched = true; const k = kb.find(ch); if (k) { kb.down(ch); setTimeout(() => kb.up(ch), 140); show(k.item, ch); } } }); canvas.addEventListener('gone', () => { box.classList.remove('live'); box.classList.add('flat'); });
}

plain.innerHTML = [...KEYS].sort((a, b) => TOOLS.includes(b) - TOOLS.includes(a)).map(k => `<a class="key k-${k.kind}" data-key="${k.key}" href="${esc(k.href)}">${icon(k.icon, 22)}<span>${esc(k.name)}</span></a>`).join('');
show(KEYS.find(k => k.key === 'V')); start().catch(e => { console.warn('3D keyboard unavailable, showing the plain one', e); box.classList.remove('wait', 'live'); box.classList.add('flat'); });
