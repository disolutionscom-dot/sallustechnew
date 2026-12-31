// The paper map: drawn from the same road data the wheels touch. Minimap and full-screen map.
import M, { shore, seaDist, density, HALF } from '../world/map.js';
import { PLACES } from '../data/places.js';
import { RT } from '../world/corridor.js';
import { FONT } from '../world/textures.js';
import { tr } from '../i18n.js';
import { clamp, lerp, hyp, smooth, TAU } from '../util.js';

const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let base = null, tiles = null;
function prepare() {
  const n = 640; base = mkc(n, n); const g = base.getContext('2d'), d = g.createImageData(n, n), W = M.X1 - M.X0, H = M.Z1 - M.Z0, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t); let o = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = M.X0 + (i + .5) / n * W, z = M.Z0 + (j + .5) / n * H, s = shore(x, z), k = smooth(-7, 9, s); let c = mix([211, 221, 170], [240, 227, 196], clamp(density(x, z) * 1.9, 0, 1)); if (s < 75 && seaDist(x, z) < 130) c = mix([246, 226, 170], c, smooth(40, 75, s)); c = mix(mix([112, 176, 196], [146, 200, 212], smooth(-160, -8, s)), c, k); d.data[o++] = c[0]; d.data[o++] = c[1]; d.data[o++] = c[2]; d.data[o++] = 255; }
  g.putImageData(d, 0, 0); tiles = new Map();
  for (const e of M.edges) { if (e.off) continue; let a = 1e9, b = 1e9, c = -1e9, f = -1e9; for (let i = 0; i < e.n; i++) { a = Math.min(a, e.x[i]); c = Math.max(c, e.x[i]); b = Math.min(b, e.z[i]); f = Math.max(f, e.z[i]); } const k = Math.floor((a + c) / 1400) + ',' + Math.floor((b + f) / 1400); let t = tiles.get(k); if (!t) tiles.set(k, t = { b: [1e9, 1e9, -1e9, -1e9], p: [] }); t.b = [Math.min(t.b[0], a), Math.min(t.b[1], b), Math.max(t.b[2], c), Math.max(t.b[3], f)]; const P = t.p[e.c] || (t.p[e.c] = new Path2D()); P.moveTo(e.x[0], e.z[0]); for (let i = 1; i < e.n; i++) P.lineTo(e.x[i], e.z[i]); }
  M.railP = new Path2D(); const r = M.railE; r.x.forEach((x, i) => i ? M.railP.lineTo(x, r.z[i]) : M.railP.moveTo(x, r.z[i]));
}
const LINE = [['#d3301f', '#7d0d12', 4.2], ['#f6b93a', '#a8741a', 3], ['#ffffff', '#b3a179', 1.9], ['#ffffff', '#c8b88f', 1.1]];
// k = pixels per metre
export function paint(g, cx, cz, k, w, h, rot = 0) {
  if (!base) prepare(); const R = hyp(w, h) / 2 / k + 20, view = [...tiles.values()].filter(t => t.b[0] < cx + R && t.b[2] > cx - R && t.b[1] < cz + R && t.b[3] > cz - R);
  g.fillStyle = '#70b0c4'; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h / 2); if (rot) g.rotate(rot); g.scale(k, k); g.translate(-cx, -cz); g.fillStyle = '#dcdfb2'; g.fillRect(M.X1 - 4, M.Z0 - 2e4, 4e4, 5e4); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(base, M.X0, M.Z0, M.X1 - M.X0, M.Z1 - M.Z0);
  if (k > .38) { const B = M.B, seen = new Set(); g.fillStyle = '#d3bf95'; g.beginPath(); M.bg.near(cx, cz, Math.min(R, 900), i => { if (seen.has(i) || B.t[i] === 99) return; seen.add(i); const c = Math.cos(B.a[i]), s = Math.sin(B.a[i]), a = B.w[i] / 2, b = B.d[i] / 2, x = B.x[i], z = B.z[i], P = (u, v, m) => g[m](x + c * u + s * v, z - s * u + c * v); P(-a, -b, 'moveTo'); P(a, -b, 'lineTo'); P(a, b, 'lineTo'); P(-a, b, 'lineTo'); g.closePath(); }); g.fill(); }
  g.lineJoin = g.lineCap = 'round'; const wd = c => Math.max(HALF[c] * 2.1, LINE[c][2] * Math.max(.75, Math.min(1.35, k * 3 + .45)) / k); const from = k < .035 ? 1 : k < .085 ? 2 : 3;
  g.setLineDash([]); g.strokeStyle = '#5a4c42'; g.lineWidth = Math.max(5, 2.6 / k); g.stroke(M.railP); g.strokeStyle = '#f7efd8'; g.lineWidth = Math.max(2.4, 1.1 / k); g.setLineDash([14, 12].map(v => v * Math.max(1, .5 / k))); g.stroke(M.railP); g.setLineDash([]);
  for (let c = from; c >= 0; c--) { g.strokeStyle = LINE[c][1]; g.lineWidth = wd(c) + 1.7 / k; for (const t of view) if (t.p[c]) g.stroke(t.p[c]); } for (let c = from; c >= 0; c--) { g.strokeStyle = LINE[c][0]; g.lineWidth = wd(c); for (const t of view) if (t.p[c]) g.stroke(t.p[c]); }
  // the bus route with its stops
  if (RT.P.length) { if (!M.lineP) { M.lineP = new Path2D(); RT.P.forEach((p, i) => i ? M.lineP.lineTo(...p) : M.lineP.moveTo(...p)); } g.strokeStyle = '#0b8f8a'; g.lineWidth = Math.max(3.4, 2.6 / k); g.stroke(M.lineP); const r = Math.max(k > .3 ? 7 : 9, 3.4 / k); for (const s of RT.stops) { if (Math.abs(s.x - cx) > R || Math.abs(s.z - cz) > R) continue; g.beginPath(); g.arc(s.x, s.z, r, 0, TAU); g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = '#0b6f6b'; g.lineWidth = r * .55; g.stroke(); } }
  g.restore();
}
export function trace(g, path, k, i0 = 0) { if (!path || path.length - i0 < 2) return; g.beginPath(); for (let i = i0; i < path.length; i++) i > i0 ? g.lineTo(path[i][0], path[i][1]) : g.moveTo(path[i][0], path[i][1]); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#ffffff'; g.lineWidth = 9 / k; g.stroke(); g.strokeStyle = '#1262d4'; g.lineWidth = 5.6 / k; g.stroke(); }

// ---------------------------------------------------------------- marks
export function blip(g, m, x, y, s, t = 0) {
  g.save(); g.translate(x, y); g.lineWidth = 2; g.lineJoin = 'round'; const R = s * (m.big ? 1.2 : 1);
  if (m.k === 'goal') { g.beginPath(); g.arc(0, 0, R * (1.25 + .3 * Math.sin(t * 5)), 0, TAU); g.fillStyle = '#c3161c44'; g.fill(); g.beginPath(); g.moveTo(0, R * 1.05); g.bezierCurveTo(-R * 1.5, -R * .5, -R * .75, -R * 1.5, 0, -R * 1.5); g.bezierCurveTo(R * .75, -R * 1.5, R * 1.5, -R * .5, 0, R * 1.05); g.fillStyle = '#c3161c'; g.strokeStyle = '#fff'; g.fill(); g.stroke(); g.beginPath(); g.arc(0, -R * .55, R * .34, 0, TAU); g.fillStyle = '#fff'; g.fill(); }
  else if (m.k === 'cop') { g.beginPath(); g.arc(0, 0, R * .8, 0, TAU); g.fillStyle = Math.sin(t * 14 + (m.i || 0)) > 0 ? '#1f5fff' : '#f02a1c'; g.strokeStyle = '#fff'; g.fill(); g.stroke(); }
  else { g.beginPath(); const q = R * .92; g.roundRect ? g.roundRect(-q, -q, q * 2, q * 2, q * .55) : g.rect(-q, -q, q * 2, q * 2); g.fillStyle = m.c || '#1a1210'; g.strokeStyle = '#fff'; g.fill(); g.stroke(); if (m.t) { g.fillStyle = m.f || '#fff'; g.font = `800 ${q * 1.5}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m.t, 0, q * .16); } }
  g.restore();
}
export function arrow(g, x, y, a, s) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -s * 1.25); g.lineTo(s * .92, s); g.lineTo(0, s * .5); g.lineTo(-s * .92, s); g.closePath(); g.fillStyle = '#c3161c'; g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.lineJoin = 'round'; g.stroke(); g.fill(); g.restore(); }

export class Mini {
  constructor(cv) { this.cv = cv; this.g = cv.getContext('2d'); this.buf = mkc(16, 16); this.r = 170; this.t = 0; this.acc = 0; }
  draw(P, yaw, dt, marks, path) {
    this.t += dt; this.acc += dt; if (this.acc < 1 / 24) return; this.acc = 0; const dpr = Math.min(devicePixelRatio || 1, 2), S = Math.round(this.cv.clientWidth * dpr); if (!S) return; if (this.cv.width !== S) { this.cv.width = this.cv.height = S; this.bx = null; }
    const want = P.v ? lerp(165, 330, clamp(P.sp / 24, 0, 1)) : 135; this.r += (want - this.r) * .05; const k = S / 2 / this.r, N = this.buf, kb = .62 * dpr * (S / dpr / 200); if (this.bx == null || hyp(P.x - this.bx, P.z - this.bz) > 130) { const px = Math.round(1240 * kb); if (N.width !== px) N.width = N.height = px; this.bx = P.x; this.bz = P.z; paint(N.getContext('2d'), P.x, P.z, kb, px, px); }
    const g = this.g; g.save(); g.clearRect(0, 0, S, S); g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, TAU); g.clip(); g.translate(S / 2, S / 2); g.rotate(yaw); g.save(); g.scale(k / kb, k / kb); g.drawImage(N, (this.bx - P.x) * kb - N.width / 2, (this.bz - P.z) * kb - N.height / 2); g.restore(); g.save(); g.scale(k, k); g.translate(-P.x, -P.z); trace(g, path, k / dpr); g.restore(); g.restore();
    const c = Math.cos(yaw), s = Math.sin(yaw), R = S / 2; for (const m of marks) { const dx = (m.x - P.x) * k, dy = (m.z - P.z) * k; let x = dx * c - dy * s, y = dx * s + dy * c; const d = hyp(x, y), lim = R - 11 * dpr; if (d > lim) { if (!m.far) continue; x *= lim / d; y *= lim / d; } blip(g, m, R + x, R + y, 7.4 * dpr, this.t); }
    const nx = Math.sin(yaw) * (R - 9 * dpr), ny = -Math.cos(yaw) * (R - 9 * dpr); g.fillStyle = '#1a1210'; g.beginPath(); g.arc(R + nx, R + ny, 8 * dpr, 0, TAU); g.fill(); g.fillStyle = '#fbe7a8'; g.font = `800 ${11 * dpr}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', R + nx, R + ny + dpr); const H = P.v ? P.v.h : P.h; arrow(g, R, R, Math.PI - H + yaw, 7.6 * dpr);
  }
}

export class Atlas {
  constructor(el, G) {
    this.el = el; this.G = G; this.cv = el.querySelector('canvas'); this.g = this.cv.getContext('2d'); this.card = el.querySelector('.card'); this.k = .16; this.x = 0; this.z = 0; this.t = 0; const cv = this.cv, pt = new Map(); let mv = 0, pd = 0;
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); mv = 0; pd = 0; }); cv.addEventListener('pointermove', e => { const p = pt.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size === 1) { mv += Math.abs(dx) + Math.abs(dy); if (mv > 7) { this.x -= dx / this.k; this.z -= dy / this.k; this.dirty = true; } } else if (pt.size === 2) { const [a, b] = [...pt.values()], d = hyp(a[0] - b[0], a[1] - b[1]); if (pd) this.zoom(d / pd, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pd = d; mv = 99; } });
    const up = e => { if (pt.delete(e.pointerId) && mv <= 7 && e.type === 'pointerup' && !pt.size) this.tap(e.clientX, e.clientY); pd = 0; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY * .0014), e.clientX, e.clientY); }, { passive: false });
    el.querySelectorAll('[data-z]').forEach(b => b.addEventListener('click', () => { const z = +b.dataset.z; if (z) this.zoom(z > 0 ? 1.6 : 1 / 1.6); else { this.x = G.player.x; this.z = G.player.z; this.dirty = true; } }));
  }
  open() { this.el.hidden = false; this.x = this.G.player.x; this.z = this.G.player.z; this.k = innerWidth < 600 ? .15 : .2; this.card.hidden = true; this.dirty = true; }
  zoom(f, px = innerWidth / 2, py = innerHeight / 2) { const k = clamp(this.k * f, Math.min(innerWidth, innerHeight) / 14000, 2.2), dx = px - innerWidth / 2, dy = py - innerHeight / 2; this.x += dx / this.k - dx / k; this.z += dy / this.k - dy / k; this.k = k; this.dirty = true; }
  tap(px, py) { const x = this.x + (px - innerWidth / 2) / this.k, z = this.z + (py - innerHeight / 2) / this.k; let best = null, bd = 26 / this.k; for (const p of PLACES) { const d = hyp(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } } this.G.bus.emit('mappick', best || { x, z }); }
  draw(dt) {
    this.t += dt; const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr); if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; this.dirty = true; } this.x = clamp(this.x, M.X0, M.X1); this.z = clamp(this.z, M.Z0, M.Z1); const g = this.g, k = this.k * dpr, P = this.G.player, S = (x, z) => [W / 2 + (x - this.x) * k, H / 2 + (z - this.z) * k];
    if (this.dirty) { this.dirty = false; if (!this.buf) this.buf = mkc(W, H); if (this.buf.width !== W || this.buf.height !== H) { this.buf.width = W; this.buf.height = H; } const b = this.buf.getContext('2d'); paint(b, this.x, this.z, k, W, H); this.labels(b, S, dpr); }
    g.drawImage(this.buf, 0, 0); g.save(); g.translate(W / 2, H / 2); g.scale(k, k); g.translate(-this.x, -this.z); trace(g, this.G.gps && this.G.gps.path, k / dpr); g.restore(); for (const m of this.G.marks()) { const [x, y] = S(m.x, m.z); blip(g, m, x, y, 10 * dpr, this.t); } const [x, y] = S(P.x, P.z); arrow(g, x, y, Math.PI - (P.v ? P.v.h : P.h), 11 * dpr);
  }
  labels(g, S, dpr) {
    const box = [], hit = (x, y, w, h) => { if (box.some(b => x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + h > b[1])) return true; box.push([x, y, w, h]); return false; }; g.textBaseline = 'middle'; g.lineJoin = 'round'; const found = this.G.save ? this.G.save.found : {};
    for (const p of [...PLACES].sort((a, b) => (b.spot || 0) - (a.spot || 0))) { const [x, y] = S(p.x, p.z), fs = 15 * dpr; g.font = `800 ${fs}px ${FONT}`; const [big, small] = tr(p.ml, p.en), w = g.measureText(big).width; if (hit(x - w / 2 - 4, y + 5 * dpr, w + 8, fs * 1.95)) continue; if (p.spot) { g.beginPath(); g.arc(x, y, 6 * dpr, 0, TAU); g.fillStyle = found[p.id] ? '#17713f' : '#1a1210'; g.strokeStyle = '#fff'; g.lineWidth = 2.5 * dpr; g.fill(); g.stroke(); } g.textAlign = 'center'; g.strokeStyle = '#fff7e2'; g.fillStyle = '#1a1210'; g.lineWidth = 4.5 * dpr; g.strokeText(big, x, y + 15 * dpr); g.fillText(big, x, y + 15 * dpr); g.font = `600 ${fs * .74}px ${FONT}`; g.strokeText(small, x, y + 29 * dpr); g.fillText(small, x, y + 29 * dpr); }
    for (const s of this.k > .07 ? RT.stops : []) { const [x, y] = S(s.x, s.z), fs = 13 * dpr; if (x < 0 || y < 0 || x > g.canvas.width || y > g.canvas.height) continue; g.font = `800 ${fs}px ${FONT}`; const [big, small] = tr(s.ml, s.en), w = Math.max(g.measureText(big).width, g.measureText(small).width * .8), side = hit(x + 9 * dpr, y - fs * .9, w + 6, fs * 1.9) ? (hit(x - w - 15 * dpr, y - fs * .9, w + 6, fs * 1.9) ? 0 : -1) : 1; if (!side) continue; g.textAlign = side > 0 ? 'left' : 'right'; const X = x + side * 11 * dpr; g.strokeStyle = '#fff7e2'; g.fillStyle = '#06504d'; g.lineWidth = 4 * dpr; g.strokeText(big, X, y - 4 * dpr); g.fillText(big, X, y - 4 * dpr); g.font = `600 ${fs * .76}px ${FONT}`; g.strokeText(small, X, y + 8 * dpr); g.fillText(small, X, y + 8 * dpr); }
    if (this.k > .1) { const seen = {}; for (const e of M.edges) { if (!e.name || e.c > 2) continue; const m = e.n >> 1, i = Math.max(1, m), [x, y] = S((e.x[i] + e.x[i - 1]) / 2, (e.z[i] + e.z[i - 1]) / 2); if (x < 0 || y < 0 || x > g.canvas.width || y > g.canvas.height) continue; const nm = e.name.split('|')[0], q = seen[nm]; if (q && q.some(v => hyp(v[0] - x, v[1] - y) < 420 * dpr)) continue; const fs = 11.5 * dpr; g.font = `600 ${fs}px ${FONT}`; const w = g.measureText(nm).width; let a = Math.atan2(e.z[i] - e.z[i - 1], e.x[i] - e.x[i - 1]); if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI; const bw = Math.abs(w * Math.cos(a)) + fs * 1.5, bh = Math.abs(w * Math.sin(a)) + fs * 1.5; if (hit(x - bw / 2, y - bh / 2, bw, bh)) continue; (seen[nm] = q || []).push([x, y]); g.save(); g.translate(x, y); g.rotate(a); g.textAlign = 'center'; g.lineWidth = 3.4 * dpr; g.strokeStyle = '#fff7e2'; g.fillStyle = '#5a1a12'; g.strokeText(nm, 0, 1); g.fillText(nm, 0, 1); g.restore(); } }
  }
}
