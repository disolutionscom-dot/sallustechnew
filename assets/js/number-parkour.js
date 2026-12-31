// Number Parkour page: a taste of the game (jump to the tile that holds) and one moment of it in four languages.
import { $, $$, still } from './site.js';

// ---------------------------------------------------------------- the questions: [sign, three tiles, the one that holds, what the sign says afterwards]
const AGES = {
  junior: { learns: 'At 5 to 7 the tiles carry counting, what comes next, adding and taking away up to 20, and doubles.', ask: [
    ['3 + 4', [6, 7, 8], 7, '3 + 4 = 7'], ['What comes after 9?', [11, 8, 10], 10, 'After 9 comes 10'], ['A cow and a chick. How many legs?', [6, 4, 8], 6, '4 + 2 = 6 legs'], ['10 − 2', [7, 9, 8], 8, '10 − 2 = 8'], ['Double 5', [15, 10, 12], 10, '5 + 5 = 10'], ['6, 7, ?, 9', [8, 5, 10], 8, '6, 7, 8, 9'] ] },
  middle: { learns: 'At 8 to 10 the tiles carry times tables up to 12, adding and taking away up to 1,000, sharing, halves, quarters and market prices.', ask: [
    ['6 × 7', [36, 42, 48], 42, '6 × 7 = 42'], ['Half of 90', [45, 40, 50], 45, 'Half of 90 is 45'], ['3 mangoes, 12 dirhams each', [24, 48, 36], 36, '3 × 12 = 36 dirhams'], ['2 cats and 3 chicks. How many legs?', [10, 14, 20], 14, '8 + 6 = 14 legs'], ['63 ÷ 9', [7, 6, 8], 7, '63 ÷ 9 = 7'], ['250 + 75', [315, 335, 325], 325, '250 + 75 = 325'] ] },
  senior: { learns: 'At 11 to 13 the tiles carry percentages, squares up to 15², square roots, fractions, brackets, discounts and fast rounds.', ask: [
    ['25% of 80', [15, 20, 25], 20, '25% of 80 = 20'], ['12²', [124, 148, 144], 144, '12 × 12 = 144'], ['5 + 3 × 4', [17, 32, 23], 17, '3 × 4 first, then + 5 = 17'], ['A 200 dirham bag, 30% off', [170, 140, 160], 140, '200 − 60 = 140 dirhams'], ['√81', [8, 7, 9], 9, '9 × 9 = 81'], ['¾ of 60', [45, 40, 50], 45, '¾ of 60 = 45'] ] },
};
const [STAND, RUN, AIR, CHEER, CHEER2, OH, FLAIL, SHRUG] = [0, 1, 2, 3, 4, 5, 6, 7]; // pictures in runner.webp, left to right
const COLOURS = ['#ff5a5f', '#ffb520', '#2ecb70', '#37a0ff', '#8f5cff', '#ff6fa8'];

const stage = $('.stage'), say = $('#say'), ask = $('#ask'), tiles = $$('.answers .step', stage), start = $('.start', stage), who = $('.runner', stage), learns = $('#learns');
let age = 'middle', n = 0, streak = 0, busy = false, turn = 0; // turn goes up when the age changes, so an old jump cannot finish in a new game
let here = false, wish = null; // has the runner arrived yet, and the tile somebody tapped while he was still on his way

// ---------------------------------------------------------------- the runner: x and y are where the feet are
const me = { x: 0, y: 0, r: 0, sx: 1, sy: 1, face: 1 };
const draw = () => { who.style.transform = `translate(${me.x.toFixed(1)}px,${me.y.toFixed(1)}px) rotate(${me.r.toFixed(1)}deg) scale(${(me.face * me.sx).toFixed(3)},${me.sy.toFixed(3)})`; };
const pose = i => { who.style.backgroundPositionX = `${i / 7 * 100}%`; };
// a movement, frame by frame. It answers false when a new game began meanwhile: then nothing more may move
const tween = (ms, f) => new Promise(ok => { if (still) { f(1); ok(true); return; } const now = turn; let t0 = 0; const go = t => { if (now !== turn) { ok(false); return; } t0 ||= t; const k = Math.min(1, (t - t0) / ms); f(k); if (k < 1) requestAnimationFrame(go); else ok(true); }; requestAnimationFrame(go); });
const wait = ms => new Promise(ok => setTimeout(ok, ms));
const top = el => { const a = el.getBoundingClientRect(), b = stage.getBoundingClientRect(); return { x: a.left - b.left + a.width / 2, y: a.top - b.top + 3 }; };
const show = t => { ask.textContent = t; ask.classList.toggle('long', t.length > 11); }; // a long question gets smaller letters, so the sign keeps its height
const stand = el => { const p = top(el); Object.assign(me, { x: p.x, y: p.y, r: 0, sx: 1, sy: 1 }); pose(STAND); draw(); };

/** A key gives when somebody lands on it, and takes the runner along. */
async function dip(el, deep = 9) { el.classList.add('down'); const y = me.y, down = await tween(90, k => { me.y = y + deep * k; me.sy = 1 - .14 * k; me.sx = 1 + .1 * k; draw(); }); el.classList.remove('down'); if (down && await tween(260, k => { const q = Math.cos(k * 7) * (1 - k); me.y = y + deep * q; me.sy = 1 - .14 * q; me.sx = 1 + .1 * q; draw(); })) { Object.assign(me, { y, sx: 1, sy: 1 }); draw(); } }

/** Up, over and down, at the same pull of gravity however far the tile is. */
async function leap(el) {
  const from = { x: me.x, y: me.y }, to = top(el), g = 3300, high = Math.min(from.y, to.y) - 66, up = Math.sqrt(2 * (from.y - high) / g), down = Math.sqrt(2 * (to.y - high) / g), all = up + down;
  me.face = to.x < from.x - 4 ? -1 : 1; pose(RUN); if (!await tween(120, k => { const q = Math.sin(k * Math.PI); me.sy = 1 - .16 * q; me.sx = 1 + .1 * q; draw(); })) return;
  pose(AIR); if (!await tween(all * 1000, k => { const t = k * all - up; me.x = from.x + (to.x - from.x) * k; me.y = high + g * t * t / 2; me.r = me.face * -9 * Math.sin(k * Math.PI); draw(); })) return;
  Object.assign(me, { x: to.x, y: to.y, r: 0 }); pose(STAND); draw();
}

function confetti(x, y, many) {
  if (still) return; for (let i = 0; i < many; i++) { const b = document.createElement('i'), a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 110; b.className = 'bit'; b.style.background = COLOURS[i % 6]; stage.append(b); const dx = Math.cos(a) * d, dy = Math.sin(a) * d - 60, r = Math.random() * 540; b.animate([{ transform: `translate(${x}px,${y}px)`, opacity: 1 }, { transform: `translate(${x + dx}px,${y + dy}px) rotate(${r}deg)`, opacity: 1, offset: .45, easing: 'ease-in' }, { transform: `translate(${x + dx * 1.25}px,${y + dy + 190}px) rotate(${r * 2}deg)`, opacity: 0 }], { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.1,.7,.4,1)' }).finished.then(() => b.remove(), () => b.remove()); }
}

// ---------------------------------------------------------------- the tiles
const LINES = 'M50 0 41 22 55 38 38 58 52 78 45 100M41 22 18 34 6 30M55 38 80 30 96 44M38 58 16 70M52 78 74 88';
const PARTS = ['polygon(0 0,50% 0,41% 22%,55% 38%,38% 58%,0 76%)', 'polygon(50% 0,100% 0,100% 46%,80% 30%,55% 38%,41% 22%)', 'polygon(55% 38%,80% 30%,100% 46%,100% 130%,74% 130%,52% 78%,38% 58%)', 'polygon(0 76%,38% 58%,52% 78%,74% 130%,0 130%)'];
const gone = (el, yes) => { el.style.opacity = yes ? 0 : ''; el.style.pointerEvents = yes ? 'none' : ''; if (yes) el.setAttribute('aria-disabled', 'true'); else el.removeAttribute('aria-disabled'); };
const copy = el => { const c = el.cloneNode(true), a = el.getBoundingClientRect(), b = stage.getBoundingClientRect(); c.className = 'key step'; c.removeAttribute('type'); c.tabIndex = -1; c.setAttribute('aria-hidden', 'true'); const s = getComputedStyle(el); Object.assign(c.style, { position: 'absolute', left: `${a.left - b.left}px`, top: `${a.top - b.top}px`, width: `${a.width}px`, height: `${a.height}px`, margin: 0, opacity: 1, transition: 'none', pointerEvents: 'none' }); for (const v of ['--c', '--s', '--t']) c.style.setProperty(v, s.getPropertyValue(v)); stage.append(c); return c; };

function deal() {
  const [q, list] = AGES[age].ask[n]; show(q); tiles.forEach((t, i) => { t.textContent = list[i]; t.classList.remove('good', 'bad'); t.getAnimations().forEach(a => a.cancel()); gone(t, false); if (!still) t.animate([{ transform: 'translateY(90px) scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 460, delay: i * 80, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'backwards' }); });
}

async function right(t, now) {
  const [, , good, solved] = AGES[age].ask[n]; streak++; t.classList.add('good'); say.textContent = streak % 3 ? `${good} holds!` : 'Three in a row! In the game that wins a mystery box.'; show(solved); const p = { x: me.x, y: me.y }; confetti(p.x, p.y - who.offsetHeight * .5, streak % 3 ? 16 : 40); await dip(t); if (now !== turn) return;
  for (let i = 0; i < 4; i++) { pose(i % 2 ? CHEER2 : CHEER); if (!await tween(230, k => { me.y = p.y - 20 * Math.sin(k * Math.PI); draw(); })) return; if (still) break; }
  me.y = p.y; pose(STAND); draw(); await wait(still ? 1600 : streak % 3 ? 500 : 1100); if (now !== turn) return;
  // the course moves on: this tile becomes the one you start from
  const c = copy(t), a = t.getBoundingClientRect(), b = start.getBoundingClientRect(), dx = b.left - a.left, dy = b.top - a.top; gone(t, true); for (const o of [start, ...tiles]) if (!still && !o.hasAttribute('aria-disabled')) o.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(120px)', opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
  const f = { x: me.x, y: me.y }, e = top(start); me.face = 1; await tween(560, k => { const q = 1 - (1 - k) ** 3; c.style.transform = `translate(${dx * q}px,${dy * q}px)`; c.style.width = `${a.width + (b.width - a.width) * q}px`; me.x = f.x + (e.x - f.x) * q; me.y = f.y + (e.y - f.y) * q; draw(); }); if (now !== turn) { c.remove(); return; }
  start.textContent = good; start.classList.add('good'); start.getAnimations().forEach(x => x.cancel()); c.remove(); stand(start); n = (n + 1) % AGES[age].ask.length; say.textContent = 'Which tile will hold you?'; deal(); busy = false;
}

async function wrong(t, now) {
  const no = t.textContent; streak = 0; t.classList.add('bad'); pose(OH); say.textContent = `Crack! ${no} did not hold. Try another.`; t.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" stroke="#fff" stroke-width="2.500" vector-effect="non-scaling-stroke"><path pathLength="1" d="${LINES}" vector-effect="non-scaling-stroke"/></svg>`);
  if (!still) $('path', t).animate([{ strokeDasharray: '0 1' }, { strokeDasharray: '1 0' }], { duration: 260, fill: 'backwards' }); const p = { x: me.x, y: me.y }; await tween(420, k => { me.x = p.x + Math.sin(k * 40) * 2.5; draw(); }); if (now !== turn) return;
  if (still) { await wait(700); gone(t, true); stand(start); busy = false; return; }
  const bits = PARTS.map((cut, i) => { const c = copy(t); c.style.clipPath = cut; c.animate([{ transform: 'none' }, { transform: `translate(${[-34, 30, 44, -26][i]}px,${360 + i * 40}px) rotate(${[-38, 46, 30, -24][i]}deg)`, opacity: 0 }], { duration: 760 + i * 60, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' }).finished.then(() => c.remove(), () => c.remove()); return c; }); gone(t, true);
  // a cartoon fall: a moment in the air first, then down
  if (!await tween(170, () => { pose(OH); draw(); })) return; pose(FLAIL); const s = me.face; await tween(560, k => { me.y = p.y + 620 * k * k; me.r = s * 50 * k; who.style.opacity = k > .7 ? (1 - k) / .3 : 1; draw(); }); bits.forEach(c => c.remove()); if (now !== turn) return;
  who.style.opacity = 1; const e = top(start); Object.assign(me, { x: e.x, r: 0, face: 1 }); pose(AIR); await tween(420, k => { me.y = e.y - 420 * (1 - k * k); draw(); }); if (now !== turn) return; pose(STAND); await dip(start); if (now !== turn) return; pose(SHRUG); await wait(420); if (now !== turn) return; pose(STAND); busy = false;
}

tiles.forEach(t => t.addEventListener('click', async () => {
  if (!here) { wish = t; return; } if (busy || t.getAttribute('aria-disabled')) return; busy = true; const now = turn, ok = +t.textContent === AGES[age].ask[n][2]; await leap(t); if (now !== turn) return; if (ok) right(t, now); else { dip(t, 5); wrong(t, now); }
}));

function begin() {
  turn++; n = 0; streak = 0; busy = false; $$('.step[aria-hidden]:not(.start), .bit', stage).forEach(x => x.remove()); start.getAnimations().forEach(x => x.cancel()); start.textContent = 'Go!'; start.classList.remove('good'); say.textContent = 'Which tile will hold you?'; learns.textContent = AGES[age].learns; who.style.opacity = 1; me.face = 1; deal(); stand(start);
}
$$('input[name="age"]').forEach(r => r.addEventListener('change', () => { age = r.value; begin(); }));
{ const on = $('input[name="age"]:checked'); if (on && on.value !== age) { age = on.value; begin(); } }
let w = innerWidth; addEventListener('resize', () => { if (innerWidth === w) return; w = innerWidth; if (!here || !busy) stand(start); else begin(); }); new ResizeObserver(() => { if (!busy) stand(start); }).observe(stage);

// the runner drops in when the course comes into view; a tile tapped meanwhile is jumped to as soon as he lands
function landed() { here = true; busy = false; const t = wish; wish = null; if (t) t.click(); }
document.fonts.ready.then(() => { stand(start); if (still) { who.style.visibility = 'visible'; landed(); return; } new IntersectionObserver(async ([e], o) => { if (!e.isIntersecting) return; o.disconnect(); busy = true; const now = turn; pose(AIR); await tween(470, k => { const p = top(start); me.x = p.x; me.y = p.y - 520 * (1 - k * k); draw(); who.style.visibility = 'visible'; }); who.style.visibility = 'visible'; if (now === turn) { stand(start); await dip(start); } if (now !== turn) stand(start); landed(); }, { threshold: .45 }).observe(stage); });

// ---------------------------------------------------------------- the same moment in four languages
const pic = $('.speaks'), wide = $('img', pic), tall = $('source', pic), IN = { en: 'Who runs the fastest?', hi: 'सबसे तेज़ कौन दौड़ता है?', ar: 'منو الأسرع؟', ml: 'ഏറ്റവും വേഗം ആർക്ക്?' };
$$('input[name="tongue"]').forEach(r => { const file = `assets/img/number-parkour/speaks-${r.value}`; r.addEventListener('change', async () => { const im = new Image(); im.src = tall.media && matchMedia(tall.media).matches ? `${file}-tall.webp` : `${file}.webp`; await im.decode().catch(() => { }); if (!r.checked) return; tall.srcset = `${file}-tall.webp`; wide.src = `${file}.webp`; wide.alt = `The parrot asks: ${IN[r.value]} Three presents wait below an elephant, a fox and a lion.`; }); if (r.checked && r.value !== 'en') r.dispatchEvent(new Event('change')); });
