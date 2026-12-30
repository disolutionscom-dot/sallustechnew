// Games page: the bus on the map keeps up with the stop you are reading.
import { $, $$, still } from './site.js';

const way = $('#way'), lit = $('#lit'), bus = $('#bus'), box = $('.busline'), stops = $$('.stops li'), ml = $('#ml'), en = $('#en'), km = $('#km'), L = way.getTotalLength(), at = stops.map(s => +s.dataset.at);
let i = -1, cur = 0, goal = 0, raf = 0, v = 0;

function place() { const p = way.getPointAtLength(cur * L); bus.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`); lit.style.strokeDashoffset = 1 - cur; }
function run() { raf = 0; v = (v + (goal - cur) * .035) * .74; cur += v; if (Math.abs(goal - cur) < .0004 && Math.abs(v) < .0004) { cur = goal; v = 0; } else raf = requestAnimationFrame(run); place(); }
// arrival times, worked out from the departure time you choose
const leave = $('#leave'), clock = t => new Date(2000, 0, 1, 0, t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();
let from = 0;
const due = s => clock(from + +s.dataset.min);
function label() { const s = stops[i]; if (s) km.textContent = i ? `About ${due(s)}, ${s.dataset.km} from Kannur` : `Leaves at ${due(s)}`; }
function times() { if (!leave.value) return; const [h, m] = leave.value.split(':'); from = h * 60 + +m; stops.forEach(s => { $('em strong', s).textContent = due(s); }); $('#reach').textContent = due(stops.at(-1)); label(); }
{ const d = new Date(), t = Math.ceil((d.getHours() * 60 + d.getMinutes()) / 5) * 5 % 1440; leave.value = `${String(t / 60 | 0).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; }
leave.addEventListener('input', times); $('.when').hidden = false; times();
function pick(n) {
  if (n === i) return; i = n; stops.forEach((s, k) => { s.classList.toggle('on', k === n); s.classList.toggle('been', k <= n); }); const s = stops[n]; ml.textContent = $('b', s).textContent; en.textContent = $('small', s).textContent; label();
  goal = at[n]; if (still) { cur = goal; place(); } else if (!raf) raf = requestAnimationFrame(run);
}
// the stop closest to the reading line is the one the bus drives to
function read() { const r = box.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const y = innerWidth < 900 ? innerHeight * .74 : innerHeight * .5; let b = 0, d = 1e9; stops.forEach((s, k) => { const q = s.getBoundingClientRect(), e = Math.abs(q.top + q.height / 2 - y); if (e < d) { d = e; b = k; } }); pick(b); }
let on = false; addEventListener('scroll', () => { if (!on) { on = true; requestAnimationFrame(() => { on = false; read(); }); } }, { passive: true }); addEventListener('resize', read);
stops.forEach(s => $('button', s).addEventListener('click', () => { const q = s.getBoundingClientRect(), y = scrollY + q.top + q.height / 2 - (innerWidth < 900 ? innerHeight * .74 : innerHeight * .5); window.lenis ? window.lenis.scrollTo(y) : scrollTo({ top: y, behavior: still ? 'auto' : 'smooth' }); }));
pick(0); read();
