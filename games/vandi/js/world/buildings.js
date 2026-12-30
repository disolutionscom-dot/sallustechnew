// Kerala building types, modelled after the streets of Kannur and Azhikode.
// Front faces +z. Each prototype has a near version (det 1) and a light version (det 0).
import { Geo, L } from './geo.js';
import { rng, lerp } from '../util.js';

const CREAM = '#f6efdc', GREY = '#a9a59b', WHITE = '#fbfaf5', OXIDE = '#8c3524', TIMBER = '#7a4a2a', TILE = '#ffffff';

const wall = (b, tint = 1) => b.mat(L.PLASTER, '#ffffff', tint);
// window with sill and cement sunshade. side: 0 front(+z) 1 right(+x) 2 back 3 left
function win(b, det, side, x, y, z, w, h, r, modern = false, shade = true) {
  b.push().move(x, y, z).ry(side * Math.PI / 2);
  b.mat(modern ? L.WINM : L.WIN, '#ffffff', 0, 1, r()); b.quad([-w / 2, 0, .035], [w / 2, 0, .035], [w / 2, h, .035], [-w / 2, h, .035]);
  if (det) { b.mat(L.CONCRETE, '#d8d4c8'); b.box(0, -.09, .09, w + .24, .09, .18, 'z'); if (shade) b.box(0, h + .14, .26, w + .5, .08, .52, 'z'); }
  b.pop();
}
function door(b, side, x, y, z, w = 1, h = 2.1) { b.push().move(x, y, z).ry(side * Math.PI / 2); b.mat(L.DOOR, '#ffffff'); b.quad([-w / 2, 0, .04], [w / 2, 0, .04], [w / 2, h, .04], [-w / 2, h, .04]); b.pop(); }
function pillar(b, x, y, z, h, s = .3, col = WHITE) { b.mat(L.PLASTER, col); b.box(x, y, z, s, h, s, 'yY'); b.mat(L.FLAT, '#d9cfb8'); b.box(x, y, z, s + .1, .18, s + .1, 'y'); b.box(x, y + h - .16, z, s + .1, .16, s + .1); }
function rail(b, det, x0, x1, y, z, h = .9, col = '#5b5f63') { b.mat(L.FLAT, col); const w = x1 - x0, c = (x0 + x1) / 2; b.box(c, y + h, z, w, .05, .06); if (det) { const n = Math.max(2, Math.round(w / .85)); for (let i = 0; i <= n; i++) b.box(x0 + w * i / n, y, z, .035, h, .035, 'yY'); b.box(c, y + h * .5, z, w, .03, .03); } }
function tank(b, x, y, z, det) { b.mat(L.FLAT, '#1d1f22'); b.cyl(x, y + .35, z, .62, .58, 1.05, det ? 12 : 7); if (det) { b.cyl(x, y + 1.4, z, .22, .2, .14, 8); b.mat(L.CONCRETE, GREY); b.box(x, y, z, 1.4, .35, 1.4, 'y'); } }
function ac(b, x, y, z) { b.mat(L.FLAT, '#e9e9e4'); b.box(x, y, z + .18, .82, .56, .34); b.mat(L.FLAT, '#3b3d40'); b.quad([x - .3, y + .06, z + .36], [x + .14, y + .06, z + .36], [x + .14, y + .5, z + .36], [x - .3, y + .5, z + .36]); }
function sign(b, x, y, z, w, h, r, kind = L.SIGN) { b.mat(kind, '#ffffff', 0, 3, r()); b.quad([x - w / 2, y, z + .13], [x + w / 2, y, z + .13], [x + w / 2, y + h, z + .13], [x - w / 2, y + h, z + .13]); b.mat(L.FLAT, '#4a4a48'); b.box(x, y, z + .06, w + .04, h + .04, .12, 'Z'); }
const plinth = (b, w, d, h, col = OXIDE) => { b.mat(L.PLASTER, col); b.box(0, -1.4, 0, w, h + 1.4, d, 'y'); };

// ---------------------------------------------------------------- houses
function cottage(det, r) { // 7 x 6.4
  const b = new Geo(), w = 7, d = 6.4, y = .45; plinth(b, w + .5, d + .5, y);
  const zf = d / 2 - 1.5; wall(b); b.box(0, y, -(1.5) / 2, w, 2.7, d - 1.5, 'yY', .82, 1);
  door(b, 0, .3, y, zf); win(b, det, 0, -2, y + .85, zf, 1.1, 1.15, r, false, false); win(b, det, 0, 2.3, y + .85, zf, 1.1, 1.15, r, false, false);
  win(b, det, 1, w / 2, y + .9, -1, 1.1, 1.1, r); win(b, det, 3, -w / 2, y + .9, -1, 1.1, 1.1, r); win(b, det, 2, -1.6, y + .9, -d / 2, 1.1, 1.1, r); win(b, det, 2, 1.8, y + .9, -d / 2, 1.1, 1.1, r);
  for (const x of [-3.2, -1.1, 1.1, 3.2]) pillar(b, x, y, d / 2 - .1, 2.25, .24);
  b.mat(L.TILE, TILE); b.gable(w, d - 1.4, y + 2.7, 1.9, .7, 0, -.75, 'x', [L.PLASTER, '#ffffff', 1]);
  b.mat(L.TILE, TILE); const y0 = y + 2.2, y1 = y + 2.95; b.quad([-w / 2 - .6, y0, d / 2 + .55], [w / 2 + .6, y0, d / 2 + .55], [w / 2 + .6, y1, zf + .1], [-w / 2 - .6, y1, zf + .1]); b.mat(L.WOOD, '#6b4c33'); b.quad([w / 2 + .6, y0 - .03, d / 2 + .55], [-w / 2 - .6, y0 - .03, d / 2 + .55], [-w / 2 - .6, y1 - .03, zf + .1], [w / 2 + .6, y1 - .03, zf + .1], null, .5);
  if (det) { b.mat(L.PLASTER, OXIDE); b.box(.3, 0, d / 2 + .55, 1.6, .2, .6, 'y'); b.box(-2.15, y, d / 2 - .1, 1.8, .42, .26); b.box(2.15, y, d / 2 - .1, 1.8, .42, .26); }
  return b;
}
function tiled(det, r, v = 0) { // 10 x 9.4
  const b = new Geo(), w = 10, d = 9.4, y = .5; plinth(b, w + .5, d + .5, y, v ? '#6b6a66' : OXIDE);
  wall(b); b.box(0, y, -1, w, 3, d - 2, 'yY', .82, 1); const zf = d / 2 - 2; b.box(-2.6, y, d / 2 - 1.3, 4.6, 3, 1.4, 'yY', .85, 1);
  win(b, det, 0, -2.6, y + .8, d / 2 - .6, 1.9, 1.35, r); door(b, 0, 1.2, y, zf, 1.15, 2.2); win(b, det, 0, 3.6, y + .85, zf, 1.3, 1.25, r);
  for (const s of [1, 3]) for (const z of [-3.2, 0]) win(b, det, s, s === 1 ? w / 2 : -w / 2, y + .9, z, 1.2, 1.2, r); win(b, det, 2, -2.8, y + .9, -d / 2, 1.2, 1.2, r); win(b, det, 2, 2.6, y + .9, -d / 2, 1.2, 1.2, r);
  pillar(b, 4.7, y, d / 2 - .25, 2.8, .32); pillar(b, 2.2, y, d / 2 - .25, 2.8, .32); pillar(b, -.1, y, d / 2 - .25, 2.8, .32);
  b.mat(L.TILE, TILE); b.hip(w, d, y + 3, 2.5, .75);
  b.mat(L.TILE, TILE); b.gable(4.8, 4.2, y + 3, 1.75, .55, -2.6, d / 2 - 1.6, 'z', [L.PLASTER, '#ffffff', 1]);
  if (det) { b.mat(L.WOOD, TIMBER); b.quad([-3.2, y + 3.25, d / 2 + .56], [-2, y + 3.25, d / 2 + .56], [-2, y + 3.95, d / 2 + .56], [-3.2, y + 3.95, d / 2 + .56]); b.mat(L.PLASTER, OXIDE); b.box(1.2, 0, d / 2 + .5, 1.9, .25, .7, 'y'); b.mat(L.JALI, '#ffffff', .6); b.box(3.45, y, d / 2 - .25, 2.2, .5, .18); }
  return b;
}
function twoStorey(det, r, v = 0) { // 11 x 10
  const b = new Geo(), w = 11, d = 10, y = .5, f = 3.15; plinth(b, w + .4, d + .4, y, '#7b7770');
  wall(b); b.box(0, y, -.9, w, f, d - 1.8, 'yY', .82, 1); b.box(-1.4, y + f, -1.1, w - 2.8, f, d - 2.6, 'yY'); const zf = d / 2 - 1.8, zu = d / 2 - 2.4;
  b.mat(L.PLASTER, WHITE); b.box(0, y + f - .06, -.6, w + .9, .2, d - .3);
  // car porch
  b.box(2.9, y + f - .3, d / 2 + .3, 5, .24, 4.4); pillar(b, .8, y - .3, d / 2 + 2, f, .34); pillar(b, 5.1, y - .3, d / 2 + 2, f, .34);
  if (det) rail(b, det, .5, 5.3, y + f - .05, d / 2 + 2.4, .85, v ? '#caa24a' : '#666a6e');
  door(b, 0, 1.2, y, zf, 1.2, 2.25); win(b, det, 0, -3, y + .8, zf, 2.1, 1.45, r, v); win(b, det, 0, 4, y + .85, zf, 1.2, 1.3, r, v);
  win(b, det, 0, -4, y + f + .85, zu, 1.7, 1.4, r, v); door(b, 0, 1, y + f, zu, .95, 2.1); win(b, det, 0, -1.1, y + f + .85, zu, 1.3, 1.4, r, v);
  for (const s of [1, 3]) { const X = s === 1 ? w / 2 : -w / 2; win(b, det, s, X, y + .9, -3, 1.3, 1.25, r, v); win(b, det, s, X, y + .9, .6, 1.3, 1.25, r, v); win(b, det, s, s === 1 ? w / 2 - 2.8 : X, y + f + .9, -2, 1.3, 1.25, r, v); }
  for (const x of [-3.4, 0, 3.2]) win(b, det, 2, x, y + .9, -d / 2, 1.2, 1.2, r, v); win(b, det, 2, -2.6, y + f + .9, -d / 2 + .2, 1.2, 1.2, r, v);
  b.mat(L.TILE, v ? '#b9c4cf' : TILE); b.hip(w - 2.8, d - 2.6, y + 2 * f, 2.05, .8, -1.4, -1.1);
  b.mat(L.TILE, v ? '#b9c4cf' : TILE); b.gable(4.4, 2.4, y + 2 * f, 1.55, .5, -4, zu - .5, 'z', [L.PLASTER, '#ffffff', 1]);
  b.mat(L.TILE, v ? '#b9c4cf' : TILE); const q = y + f + .15; b.quad([-w / 2 - .4, q, zf + 1.1], [.4, q, zf + 1.1], [.4, q + .62, zf], [-w / 2 - .4, q + .62, zf]);
  if (det) { b.mat(L.PLASTER, '#6d6a66'); b.box(1.2, 0, d / 2 - .6, 2.2, .28, 1.1, 'y'); ac(b, -5, y + f + .1, zu); tank(b, 4.4, y + f + .15, -3.4, det); }
  return b;
}
function modern(det, r, v = 0) { // 13 x 11
  const b = new Geo(), w = 13, d = 11, y = .45, f = 3.2, acc = v ? '#5a5f66' : '#8a5a34'; plinth(b, w + .3, d + .3, y, '#5d5b58');
  wall(b); b.box(-1.5, y, -1, w - 3, f, d - 2, 'yY', .85, 1); b.box(1.2, y + f, -1.2, w - 3.6, f, d - 3, 'yY'); const zf = d / 2 - 2, zu = d / 2 - 2.7;
  b.mat(v ? L.CONCRETE : L.WOOD, acc); b.box(-4.8, y, zf + .2, 3, 2 * f + .7, .9, 'y'); b.mat(L.WINM, '#ffffff', 0, 1, r()); b.quad([-5.9, y + .6, zf + .7], [-3.7, y + .6, zf + .7], [-3.7, y + 2 * f, zf + .7], [-5.9, y + 2 * f, zf + .7]);
  b.mat(L.PLASTER, WHITE); b.box(3.6, y + f - .1, d / 2 - .3, 6, .34, 5); b.box(1.2, y + 2 * f, -1, w - 2.4, .3, d - 1.6); b.box(5.9, y - .3, d / 2 + 1.6, .5, f + .25, .5, 'yY'); b.box(-2, y + f - .05, -1, w - 2, .22, d - 1.4);
  if (det) { b.mat(L.FLAT, '#9fc3cf'); b.quad([.7, y + f + .25, d / 2 + 2.15], [6.5, y + f + .25, d / 2 + 2.15], [6.5, y + f + 1.15, d / 2 + 2.15], [.7, y + f + 1.15, d / 2 + 2.15]); b.mat(L.FLAT, '#d9dadb'); b.box(3.6, y + f + 1.15, d / 2 + 2.15, 6, .06, .08); }
  door(b, 0, .2, y, zf, 1.3, 2.35); win(b, det, 0, -1.6, y + .55, zf, 1.5, 2, r, true, false); win(b, det, 0, 2.9, y + .5, zf, 2.4, 2.1, r, true, false);
  win(b, det, 0, 4.4, y + f + .4, zu, 3, 2.3, r, true, false); win(b, det, 0, -.6, y + f + .5, zu, 2.2, 2.1, r, true, false);
  win(b, det, 1, w / 2 - 3, y + .8, -2, 2, 1.6, r, true); win(b, det, 1, w / 2 - .6, y + f + .8, -2, 2.2, 1.6, r, true); win(b, det, 3, -w / 2, y + .8, -2, 2, 1.6, r, true); win(b, det, 3, -3.5, y + f + .8, -2.5, 1.6, 1.4, r, true);
  for (const x of [-4.5, -1, 2.4]) win(b, det, 2, x, y + .9, -d / 2 + .01, 1.5, 1.3, r, true); win(b, det, 2, 2, y + f + .9, -d / 2 + .31, 1.8, 1.3, r, true);
  tank(b, 3.6, y + 2 * f + .3, -4, det); if (det) { ac(b, 6.3, y + f + .3, zu); b.mat(L.FLAT, '#1c2a44'); b.push().move(-.6, y + 2 * f + .55, -2.6).rx(.32); b.box(0, 0, 0, 3.2, .06, 2); b.pop(); }
  return b;
}
function mansion(det, r) { // 17 x 14
  const b = new Geo(), w = 17, d = 14, y = .7, f = 3.4; plinth(b, w + .5, d + .5, y, '#8b8379');
  wall(b); b.box(0, y, -1, w, f, d - 2, 'yY', .85, 1); b.box(0, y + f, -1, w - 1, f, d - 2.6, 'yY'); const zf = d / 2 - 2; b.mat(L.PLASTER, WHITE); b.box(0, y + f - .08, -.9, w + .8, .26, d - 1.2);
  wall(b); b.box(0, y, d / 2 - 1.4, 6, 2 * f, 1.6, 'yY'); for (const x of [-2.9, -1.9, 1.9, 2.9]) { b.mat(L.FLAT, WHITE); b.cyl(x, y, d / 2 + 1.8, .22, .19, 2 * f - .1, det ? 12 : 6); if (det) { b.box(x, y, d / 2 + 1.8, .6, .25, .6, 'y'); b.box(x, y + 2 * f - .3, d / 2 + 1.8, .6, .3, .6); } }
  b.mat(L.PLASTER, WHITE); b.box(0, y + 2 * f, d / 2 + .5, 7, .35, 3.6); b.box(0, y + f - .1, d / 2 + .5, 6.4, .25, 3.2); if (det) rail(b, det, -3.1, 3.1, y + f + .15, d / 2 + 2, .95, '#e8e2d2');
  door(b, 0, 0, y, d / 2 - .6, 1.7, 2.6); win(b, det, 0, 0, y + f + .4, d / 2 - .6, 2.4, 2.2, r, false, false); for (const x of [-6.4, -4.4, 4.4, 6.4]) { win(b, det, 0, x, y + .8, zf, 1.4, 1.7, r); win(b, det, 0, x, y + f + .8, zf - .3, 1.4, 1.6, r); }
  for (const s of [1, 3]) for (const z of [-5, -1.6, 1.8]) { win(b, det, s, s === 1 ? w / 2 : -w / 2, y + .9, z, 1.4, 1.5, r); win(b, det, s, s === 1 ? w / 2 - .5 : -w / 2 + .5, y + f + .9, z, 1.4, 1.5, r); }
  for (const x of [-6, -2, 2, 6]) { win(b, det, 2, x, y + .9, -d / 2, 1.4, 1.5, r); win(b, det, 2, x, y + f + .9, -d / 2 + .3, 1.4, 1.5, r); }
  b.mat(L.TILE, '#d8b8a8'); b.hip(w - 1, d - 2.6, y + 2 * f, 2.7, .9, 0, -1); b.mat(L.TILE, '#d8b8a8'); b.gable(7, 4.4, y + 2 * f + .35, 1.9, .5, 0, d / 2 + .3, 'z', [L.PLASTER, '#ffffff', 1]);
  if (det) { b.mat(L.PLASTER, '#a59b8d'); for (let i = 0; i < 4; i++) b.box(0, i * .17, d / 2 + 2.7 + (3 - i) * .32, 5, .18, .4, 'y'); }
  return b;
}
function flat(det, r, v = 0) { // 9 x 8.4 concrete terrace house
  const b = new Geo(), w = 9, d = 8.4, y = .45, f = 3.05; plinth(b, w + .3, d + .3, y, '#6f6c67');
  wall(b); b.box(0, y, -.7, w, f, d - 1.4, 'yY', .8, 1); const zf = d / 2 - 1.4; b.mat(L.CONCRETE, '#cfcabd'); b.box(0, y + f, 0, w + 1, .16, d + .9); wall(b); b.box(0, y + f + .16, d / 2 - .2, w, .75, .14); b.box(0, y + f + .16, -d / 2 + .1, w, .75, .14); b.box(w / 2 - .07, y + f + .16, 0, .14, .75, d - .4); b.box(-w / 2 + .07, y + f + .16, 0, .14, .75, d - .4);
  door(b, 0, .4, y, zf); win(b, det, 0, -2.6, y + .85, zf, 1.6, 1.25, r); win(b, det, 0, 3, y + .85, zf, 1.4, 1.25, r); pillar(b, 4.2, y, d / 2 - .2, f, .3); pillar(b, 1.6, y, d / 2 - .2, f, .3); pillar(b, -1, y, d / 2 - .2, f, .3);
  for (const s of [1, 3]) for (const z of [-2.8, .2]) win(b, det, s, s === 1 ? w / 2 : -w / 2, y + .9, z, 1.2, 1.2, r); win(b, det, 2, -2.4, y + .9, -d / 2, 1.2, 1.2, r); win(b, det, 2, 2.4, y + .9, -d / 2, 1.2, 1.2, r);
  wall(b); b.box(-2.8, y + f + .16, -2.4, 2.8, 2.2, 3, 'y'); b.mat(L.CONCRETE, '#bdb8ac'); b.box(-2.8, y + f + 2.36, -2.4, 3.3, .14, 3.5); tank(b, 2.6, y + f + .16, -2.6, det);
  if (v) { b.mat(L.SHEET, '#8fb1c8'); b.gable(w, d - 1, y + f + 2.9, 1.1, .5, 0, 0, 'x', null, false); b.mat(L.FLAT, '#6d7378'); for (const x of [-4.2, 0, 4.2]) for (const z of [-3.6, 3.4]) b.box(x, y + f + .16, z, .09, 2.8, .09, 'yY'); }
  return b;
}
function shed(det, r) { // 5 x 4
  const b = new Geo(); b.mat(L.LATERITE, '#ffffff'); b.box(0, -1, 0, 5, 3.3, 4, 'yY', .85, 1); b.mat(L.SHEET, '#c9cdd0'); const o = .4; b.quad([-2.9, 2.2, 2 + o], [2.9, 2.2, 2 + o], [2.9, 2.95, -2 - o], [-2.9, 2.95, -2 - o]); b.quad([2.9, 2.17, 2 + o], [-2.9, 2.17, 2 + o], [-2.9, 2.92, -2 - o], [2.9, 2.92, -2 - o], null, .4); b.mat(L.LATERITE); b.quad([2.5, 2.3, -2], [-2.5, 2.3, -2], [-2.5, 2.9, -2], [2.5, 2.9, -2]); door(b, 0, .8, 0, 2, 1, 1.95); win(b, det, 0, -1.3, .9, 2, .9, .8, r, false, false); return b;
}

// ---------------------------------------------------------------- shops
function shops(o, det, r) {
  const b = new Geo(), { w, d, fl, bays, top = 'flat', glass = false } = o, G = 3.75, f = 3.15, rc = 1.15, bw = w / bays, H = G + (fl - 1) * f, zf = d / 2;
  b.mat(L.CONCRETE, '#b4afa3'); b.box(0, -1.4, .3, w + .3, 1.65, d + .8, 'y'); wall(b); b.box(0, .25, -rc / 2, w, G - .25, d - rc, 'yY', .8, 1);
  for (let i = 0; i <= bays; i++) { b.mat(L.PLASTER, i % 2 ? '#e9e2d0' : '#ffffff', .7); b.box(-w / 2 + .18 + (w - .36) * i / bays, .25, zf - .2, .36, G - .25, .36, 'yY', .75, 1); }
  for (let i = 0; i < bays; i++) {
    const x = -w / 2 + bw * (i + .5), open = r() < .62; b.mat(open ? L.SHOP : L.SHUTTER, open ? '#ffffff' : r.pick(['#8fa9c4', '#a9b7a2', '#c9c4b4', '#7f97ad', '#b98f7a']), 0, open ? 4 : 0, r()); const z = zf - rc + .05, q = bw * .43; b.quad([x - q, .25, z], [x + q, .25, z], [x + q, 2.72, z], [x - q, 2.72, z]);
    if (top === 'tile' && fl === 1) sign(b, x, 2.42, zf + .02, bw * (.8 + r() * .1), .78, r); else sign(b, x, G - 1.14, zf - .1, bw * (.86 + r() * .1), .94, r);
    if (det && r() < .5) { b.mat(L.SHEET, r.pick(['#4d86b8', '#c9cdd0', '#4f8f63', '#b8543f'])); b.quad([x - q - .1, 2.15, zf + 1], [x + q + .1, 2.15, zf + 1], [x + q + .1, 2.5, zf - .05], [x - q - .1, 2.5, zf - .05]); b.quad([x + q + .1, 2.13, zf + 1], [x - q - .1, 2.13, zf + 1], [x - q - .1, 2.48, zf - .05], [x + q + .1, 2.48, zf - .05], null, .45); }
    if (det && open && r() < .6) { const cs = ['#c0392b', '#e0a030', '#3f7f4f', '#2f6ea5', '#e8e0cc', '#9a5a2c']; for (let k = 0; k < 4; k++) { b.mat(L.FLAT, r.pick(cs)); const s = .32 + r() * .22; b.box(x - q + .4 + r() * (2 * q - .8), .25, zf - .55 + r() * .3, s, s * (.6 + r() * .9), s); } }
  }
  for (let k = 1; k < fl; k++) {
    const y = G + (k - 1) * f; if (glass && k < fl) { b.mat(L.CURTAIN, '#ffffff', 0, 1, r()); b.quad([-w / 2 + .5, y + .5, zf + .06], [w / 2 - .5, y + .5, zf + .06], [w / 2 - .5, y + f - .2, zf + .06], [-w / 2 + .5, y + f - .2, zf + .06]); }
    wall(b); b.box(0, y, 0, w, f, d, 'yY'); b.mat(L.PLASTER, '#ece6d6', .5); b.box(0, y - .14, .1, w + .24, .26, d + .3);
    if (!glass) { const bal = r() < .55; if (bal) { b.mat(L.CONCRETE, '#c7c2b5'); b.box(0, y - .12, zf + .6, w, .16, 1.2); if (det && r() < .5) rail(b, det, -w / 2, w / 2, y + .04, zf + 1.15, .95, r.pick(['#5d6266', '#6f3f2c', '#3e6a8a'])); else { b.mat(L.JALI, '#ffffff', .5); b.box(0, y + .04, zf + 1.15, w, .9, .1); } }
      for (let i = 0; i < bays; i++) { const x = -w / 2 + bw * (i + .5); if (bal && i === (bays >> 1)) door(b, 0, x, y + .05, zf, .95, 2.1); else win(b, det, 0, x, y + .8, zf, Math.min(1.9, bw * .55), 1.5, r, r() < .5); if (det && r() < .35) ac(b, x + bw * .36, y + .45, zf); } }
    if (k === 1 || r() < .3) if (r() < .55) sign(b, (r() - .5) * w * .3, y + f - 1.02, zf + (glass ? .1 : .05), w * (.4 + r() * .3), .95, r);
    const nz = Math.max(1, Math.round(d / 4)); for (let i = 0; i < nz; i++) { const z = -d / 2 + d * (i + .5) / nz; if (r() < .75) win(b, det, 1, w / 2, y + .85, z, 1.3, 1.3, r, true); if (r() < .75) win(b, det, 3, -w / 2, y + .85, z, 1.3, 1.3, r, true); } for (let i = 0; i < bays; i++) if (r() < .7) win(b, det, 2, -w / 2 + bw * (i + .5), y + .85, -d / 2, 1.2, 1.2, r, true);
  }
  if (det) { b.mat(L.FLAT, '#4c4a46'); b.cyl(w / 2 - .25, .2, zf + .06, .055, .055, H, 5, false); b.cyl(-w / 2 + .3, .2, -d / 2 - .06, .055, .055, H, 5, false); }
  if (top === 'tile') { b.mat(L.TILE, TILE); b.gable(w, d, H, 2.2, .7, 0, 0, 'x', [L.PLASTER, '#ffffff', 1]); return b; }
  b.mat(L.CONCRETE, '#b9b4a8'); b.box(0, H, 0, w + .4, .18, d + .4); wall(b); const p = .85; b.box(0, H + .18, zf - .1, w, p, .16); b.box(0, H + .18, -zf + .1, w, p, .16); b.box(w / 2 - .08, H + .18, 0, .16, p, d - .3); b.box(-w / 2 + .08, H + .18, 0, .16, p, d - .3);
  if (top === 'truss') { b.mat(L.SHEET, o.sheet || '#7fa6c4'); b.gable(w + .4, d + .4, H + 3.1, 1.35, .7, 0, 0, 'x', null, false); b.mat(L.SHEET, '#6d7d88'); b.quad([w / 2 + .8, H + 2.98, d / 2 + .8], [-w / 2 - .8, H + 2.98, d / 2 + .8], [-w / 2 - .8, H + 2.98, -d / 2 - .8], [w / 2 + .8, H + 2.98, -d / 2 - .8], null, .35); b.mat(L.FLAT, '#7b8084'); for (let i = 0; i <= 3; i++) for (const z of [-1, 0, 1]) b.box(-w / 2 + .2 + (w - .4) * i / 3, H + .18, z * (d / 2 - .2), .1, 2.9, .1, 'yY'); }
  else { wall(b); b.box(-w * .22, H + .18, -d * .2, 3, 2.3, 3.2, 'y'); b.mat(L.CONCRETE, '#c2bdb0'); b.box(-w * .22, H + 2.48, -d * .2, 3.5, .14, 3.7); }
  tank(b, w * .28, H + .18, -d * .25, det); if (fl > 2 && top !== 'truss') tank(b, w * .28 + 1.6, H + .18, -d * .25, det);
  if (o.board) { const bw2 = Math.min(w * .8, 9), bh = bw2 * .5, z = zf - .5; b.mat(L.BOARD, '#ffffff', 0, 3, r()); b.quad([-bw2 / 2, H + 1.6, z + .12], [bw2 / 2, H + 1.6, z + .12], [bw2 / 2, H + 1.6 + bh, z + .12], [-bw2 / 2, H + 1.6 + bh, z + .12]); b.mat(L.FLAT, '#565b5f'); b.box(0, H + 1.56, z, bw2 + .16, bh + .1, .14, 'Z'); for (const x of [-.4, 0, .4]) { b.box(x * bw2, H, z, .12, 1.7, .12, 'yY'); if (det) b.tube([[x * bw2, H + 1.6 + bh * .7, z], [x * bw2, H + .2, z - 2]], .05, 4); } }
  return b;
}
function tower(det, r) { // 22 x 16, eight floors
  const b = new Geo(), w = 22, d = 16, G = 4, f = 3.1, n = 7, H = G + n * f; b.mat(L.CONCRETE, '#aaa69c'); b.box(0, -1.4, 0, w + 1, 1.7, d + 1, 'y'); wall(b); b.box(0, .3, 0, w, H, d, 'yY', .85, 1);
  b.mat(L.CURTAIN, '#ffffff', 0, 1, .3); b.quad([-w / 2 + .6, .5, d / 2 + .06], [w / 2 - .6, .5, d / 2 + .06], [w / 2 - .6, G - .2, d / 2 + .06], [-w / 2 + .6, G - .2, d / 2 + .06]); sign(b, 0, G - .1, d / 2 + .1, 12, 1.5, r); b.mat(L.PLASTER, '#6d7f8f'); b.box(0, .3, d / 2 + .1, 4.4, H + 1.4, .7, 'y'); b.mat(L.CURTAIN, '#ffffff', 0, 1, .7); b.quad([-1.6, G + 1.4, d / 2 + .5], [1.6, G + 1.4, d / 2 + .5], [1.6, H, d / 2 + .5], [-1.6, H, d / 2 + .5]);
  for (let k = 0; k < n; k++) { const y = G + k * f; b.mat(L.PLASTER, '#ddd6c6'); b.box(0, y - .12, 0, w + .3, .22, d + .3, 'yY'); for (const x of [-8.6, -5.2, 5.2, 8.6]) { if (Math.abs(x) > 7) { b.mat(L.CONCRETE, '#d5d0c4'); b.box(x, y, d / 2 + .7, 3.2, .16, 1.4); if (det) rail(b, 0, x - 1.55, x + 1.55, y + .16, d / 2 + 1.35, .95, '#7d8488'); b.mat(L.FLAT, '#bcd'); b.quad([x - 1.55, y + .2, d / 2 + 1.34], [x + 1.55, y + .2, d / 2 + 1.34], [x + 1.55, y + 1, d / 2 + 1.34], [x - 1.55, y + 1, d / 2 + 1.34]); } win(b, 0, 0, x, y + .4, d / 2, 2, 2.1, r, true); win(b, 0, 2, x, y + .8, -d / 2, 1.8, 1.5, r, true); } win(b, 0, 2, 0, y + .8, -d / 2, 1.8, 1.5, r, true); for (const s of [1, 3]) for (const z of [-5, -1.6, 1.8, 5.2]) win(b, 0, s, s === 1 ? w / 2 : -w / 2, y + .8, z, 1.5, 1.5, r, true); }
  b.mat(L.CONCRETE, '#b9b4a8'); b.box(0, H + .3, 0, w + .4, .2, d + .4); wall(b); b.box(0, H + .5, d / 2 - .1, w, 1, .2); b.box(0, H + .5, -d / 2 + .1, w, 1, .2); b.box(w / 2 - .1, H + .5, 0, .2, 1, d); b.box(-w / 2 + .1, H + .5, 0, .2, 1, d); b.box(-4, H + .5, -2, 6, 3, 5, 'y'); for (const x of [3, 5, 7]) tank(b, x, H + .5, -4, det); return b;
}
function godown(det, r) { // 24 x 14
  const b = new Geo(), w = 24, d = 14, h = 5; b.mat(L.LATERITE, '#f1e4d8'); b.box(0, -1.2, 0, w, h + 1.2, d, 'yY', .85, 1); b.mat(L.SHEET, '#aeb9c0'); b.gable(w, d, h, 2.8, .7, 0, 0, 'x', [L.LATERITE, '#f1e4d8']); for (const x of [-7.5, 0, 7.5]) { b.mat(L.SHUTTER, r.pick(['#5e87a8', '#7a8f7a', '#a8745a'])); b.quad([x - 2, .1, d / 2 + .05], [x + 2, .1, d / 2 + .05], [x + 2, 3.7, d / 2 + .05], [x - 2, 3.7, d / 2 + .05]); } for (const x of [-10.8, -3.8, 3.8, 10.8]) win(b, 0, 0, x, 3.2, d / 2, 1.2, .9, r, false, false); for (const x of [-9, -4.5, 0, 4.5, 9]) win(b, 0, 2, x, 3.2, -d / 2, 1.2, .9, r, false, false); sign(b, 0, 4, d / 2 + .02, 6, .9, r); return b;
}
function institution(det, r) { // 30 x 11 school or hospital block
  const b = new Geo(), w = 30, d = 11, f = 3.5, n = 2, y = .5; plinth(b, w + .4, d + .4, y, '#79756d'); wall(b); b.box(0, y, -1.2, w, n * f, d - 2.4, 'yY', .85, 1); const z = d / 2;
  for (let k = 0; k < n; k++) { const q = y + k * f; b.mat(L.CONCRETE, '#cdc8bb'); b.box(0, q + f - .16, z - 1.1, w + .4, .2, 2.5); for (let i = 0; i <= 10; i++) { b.mat(L.PLASTER, '#f3ecd9', .4); b.box(-w / 2 + .2 + (w - .4) * i / 10, q, z - .15, .34, f - .16, .34, 'yY'); } if (k) { b.mat(L.JALI, '#ffffff', .4); b.box(0, q, z - .12, w, .95, .12); } for (let i = 0; i < 10; i++) { const x = -w / 2 + 1.7 + (w - .4) * i / 10; i % 3 === 1 ? door(b, 0, x, q, z - 2.4, 1.1, 2.2) : win(b, 0, 0, x, q + .9, z - 2.4, 1.5, 1.4, r); win(b, 0, 2, x, q + .9, -d / 2, 1.5, 1.4, r); } }
  sign(b, 0, y + 2 * f - .1, z + .1, 9, 1, r); b.mat(L.TILE, TILE); b.hip(w, d, y + n * f + .1, 2.6, .8); return b;
}
// ---------------------------------------------------------------- places of worship
export function temple(det) { // 18 x 18 kavu with sanctum, tiled walls and lamp post
  const b = new Geo(), r = rng(3); b.mat(L.LATERITE); for (const [x, z, w, d] of [[-5.6, 9, 6.8, .5], [5.6, 9, 6.8, .5], [0, -9, 18, .5], [9, 0, .5, 18], [-9, 0, .5, 18]]) { b.mat(L.LATERITE); b.box(x, -1, z, w, 2.7, d, 'y'); b.mat(L.TILE); b.gable(Math.max(w, .6), Math.max(d, .6), 1.7, .28, .22, x, z, w > d ? 'x' : 'x', null, false); }
  b.mat(L.PLASTER, '#f4ead4'); b.box(-2.1, 0, 9, .6, 3.3, 2.2); b.box(2.1, 0, 9, .6, 3.3, 2.2); b.mat(L.TILE); b.gable(5.6, 3, 3.3, 1.5, .5, 0, 9, 'x', [L.WOOD, '#7a4424']); b.mat(L.WOOD, '#a5712f'); b.box(0, 2.9, 10.1, 4, .5, .1);
  b.mat(L.LATERITE); b.box(0, -1, -2, 8.6, 1.9, 8.6); b.mat(L.PLASTER, '#f8f0dc'); b.box(0, .9, -2, 6.2, 2.8, 6.2, 'yY'); door(b, 0, 0, .9, 1.1, 1.3, 2.1); b.mat(L.WOOD, '#8a5a2a'); for (const x of [-3.6, -1.6, 1.6, 3.6]) b.cyl(x, .9, 1.9, .13, .12, 2.5, 8); for (const x of [-3.6, 3.6]) for (const z of [-5.9, -2]) b.cyl(x, .9, z, .13, .12, 2.5, 8);
  b.mat(L.TILE); b.hip(8, 8.4, 3.4, 1.7, .7, 0, -2); b.mat(L.PLASTER, '#efe2c4'); b.box(0, 4.4, -2, 4.2, 1.4, 4.2, 'yY'); b.mat(L.TILE, '#c98f5e'); b.hip(4.2, 4.4, 5.8, 2.6, .8, 0, -2); b.mat(L.FLAT, '#d8a53a'); b.lathe([[.0, 0], [.22, .05], [.28, .25], [.12, .5], [.18, .62], [.05, .8], [0, 1.15]], 10, 0, 8.3, -2);
  b.mat(L.CONCRETE, '#7d7a72'); b.lathe([[1.1, 0], [1.1, .35], [.7, .45], [.4, .7], [.32, 1], [.6, 1.1], [.3, 1.25], [.25, 1.7], [.52, 1.8], [.25, 1.95], [.2, 2.4], [.42, 2.5], [.2, 2.6], [.12, 3.1], [0, 3.2]], 12, 0, 0, 5.4); b.mat(L.FLAT, '#ffb347', 0, 2); for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, q = [.58, .5, .4][k]; b.box(Math.cos(a) * q, [1.12, 1.82, 2.52][k], 5.4 + Math.sin(a) * q, .06, .09, .06); }
  return b;
}
export function mosque(det) { // 18 x 20
  const b = new Geo(), r = rng(4), G = '#1f8a5b'; plinth(b, 18, 20, .6, '#8d897f'); b.mat(L.PLASTER, '#fbfcf8'); b.box(0, .6, -1.6, 16, 7.6, 15, 'yY'); b.box(0, .6, 7.6, 13, 4.2, 3.4, 'yY'); b.mat(L.PLASTER, G); b.box(0, 8.2, -1.6, 16.5, .4, 15.5); b.box(0, 4.8, 7.6, 13.5, .35, 3.9); b.box(0, 4.1, -1.6, 16.12, .25, 15.12, 'yY');
  const arch = (x, y, z, w, h, side = 0, em = 1) => { b.push().move(x, y, z).ry(side * Math.PI / 2); b.mat(L.FLAT, G); const n = 10, p = [[-w / 2, 0], [w / 2, 0]]; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; p.push([Math.cos(a) * w / 2, h - w * .5 + Math.pow(Math.sin(a), .8) * w * .62]); } const fan = (k, dz) => { for (let i = 1; i < p.length - 1; i++) b.tri([p[0][0] * k, p[0][1], dz], [p[i][0] * k, p[i][1] * (k < 1 ? .97 : 1), dz], [p[i + 1][0] * k, p[i + 1][1] * (k < 1 ? .97 : 1), dz], [0, 0, 1, 0, .5, 1]); }; fan(1, .04); b.mat(L.WINM, '#9fc4b4', 0, em, r()); fan(.8, .07); b.pop(); };
  for (const x of [-4.6, 0, 4.6]) arch(x, .6, 9.3, 2.4, 3.4); for (const x of [-6, -2, 2, 6]) arch(x, 5.1, 5.9, 1.5, 2.4); for (const s of [1, 3]) for (const z of [-7, -3.4, .2, 3.8]) { arch(s === 1 ? 8 : -8, 1.2, z, 1.5, 2.4, s); arch(s === 1 ? 8 : -8, 5.1, z, 1.5, 2.4, s); }
  b.mat(L.FLAT, '#f4f6f0'); b.cyl(0, 8.6, -1.6, 3.2, 3.2, 1.2, 20); b.mat(L.FLAT, G); b.lathe([[3.3, 0], [3.6, .9], [3.4, 2], [2.6, 3.2], [1.3, 4.1], [.3, 4.7], [.1, 5.4], [0, 5.6]], 22, 0, 9.8, -1.6); b.mat(L.FLAT, '#e0b64a'); b.lathe([[0, 0], [.16, .1], [.05, .35], [.12, .5], [0, 1]], 8, 0, 15.2, -1.6);
  for (const x of [-7, 7]) { b.mat(L.PLASTER, '#fbfcf8'); b.cyl(x, .6, 8.2, .95, .85, 12, 12, false); b.mat(L.FLAT, G); b.cyl(x, 9.2, 8.2, 1.35, 1.35, .3, 12, 2); b.cyl(x, 12.4, 8.2, 1.35, 1.35, .3, 12, 2); b.mat(L.PLASTER, '#fbfcf8'); b.cyl(x, 12.7, 8.2, .62, .6, 2.1, 10, false); b.mat(L.FLAT, G); b.lathe([[.85, 0], [.95, .4], [.7, 1.1], [.2, 1.8], [0, 2.4]], 12, x, 14.8, 8.2); }
  return b;
}
export function church(det) { // 14 x 24
  const b = new Geo(), r = rng(6); plinth(b, 14.4, 24.4, .5, '#8d897f'); b.mat(L.PLASTER, '#fbf8ee'); b.box(0, .5, -1, 13, 7, 21, 'yY'); b.mat(L.TILE); b.gable(13, 21, 7.5, 4.2, .6, 0, -1, 'z', [L.PLASTER, '#fbf8ee']);
  b.mat(L.PLASTER, '#ffffff'); b.box(0, .5, 10.2, 14, 9, 1.4, 'y'); b.box(0, 9.5, 10.2, 8, 3.4, 1.4, 'y'); b.box(0, 12.9, 10.2, 4, 2.4, 1.4, 'y'); b.mat(L.FLAT, '#c9a24a'); b.box(0, 9.4, 10.95, 14.3, .22, .2); b.box(0, 12.8, 10.95, 8.3, .2, .2); b.mat(L.PLASTER, '#ffffff'); for (const x of [-6.4, 6.4]) { b.box(x, .5, 10.4, 2.2, 12, 2.2, 'y'); b.mat(L.FLAT, '#a8c3d6'); b.cyl(x, 12.5, 10.4, 1.3, 0, 3, 8, false); b.mat(L.PLASTER, '#ffffff'); }
  b.mat(L.FLAT, '#c9a24a'); b.box(0, 15.3, 10.2, .22, 2.4, .22); b.box(0, 16.6, 10.2, 1.3, .22, .22); door(b, 0, 0, .5, 10.95, 2.4, 3.4); for (const x of [-4, 4]) win(b, 0, 0, x, 2, 10.95, 1.2, 3, r, false, false); b.mat(L.FLAT, '#27506e', 0, 1, .4); b.push().move(0, 8, 10.93).rx(Math.PI / 2); b.cyl(0, 0, 0, 1.1, 1.1, .06, 16); b.pop(); for (const s of [1, 3]) for (let i = 0; i < 5; i++) win(b, 0, s, s === 1 ? 6.5 : -6.5, 2, -9 + i * 4, 1.2, 3.2, r, false, false); return b;
}

// Prototype table: id -> nominal size and builder. TYPES maps the footprint class to candidates.
export const PROTO = {
  cottage: [7, 6.4, cottage], tiledA: [10, 9.4, (d, r) => tiled(d, r, 0)], tiledB: [10, 9.4, (d, r) => tiled(d, r, 1)], twoA: [11, 10, (d, r) => twoStorey(d, r, 0)], twoB: [11, 10, (d, r) => twoStorey(d, r, 1)],
  modA: [13, 11, (d, r) => modern(d, r, 0)], modB: [13, 11, (d, r) => modern(d, r, 1)], mansion: [17, 14, mansion], flatA: [9, 8.4, (d, r) => flat(d, r, 0)], flatB: [9, 8.4, (d, r) => flat(d, r, 1)], shed: [5, 4, shed],
  shop1: [10, 6.5, (d, r) => shops({ w: 10, d: 6.5, fl: 1, bays: 3, top: 'tile' }, d, r)], shop1b: [7.5, 6, (d, r) => shops({ w: 7.5, d: 6, fl: 1, bays: 2 }, d, r)],
  shop2a: [10, 9, (d, r) => shops({ w: 10, d: 9, fl: 2, bays: 3 }, d, r)], shop2b: [12, 9, (d, r) => shops({ w: 12, d: 9, fl: 2, bays: 3, top: 'truss' }, d, r)], shop2c: [9, 8, (d, r) => shops({ w: 9, d: 8, fl: 2, bays: 2, top: 'tile' }, d, r)],
  shop3a: [13, 11, (d, r) => shops({ w: 13, d: 11, fl: 3, bays: 4, top: 'truss', sheet: '#b8624a' }, d, r)], shop3b: [14, 11, (d, r) => shops({ w: 14, d: 11, fl: 3, bays: 4 }, d, r)],
  com4a: [20, 15, (d, r) => shops({ w: 20, d: 15, fl: 4, bays: 5, glass: true, board: true }, d, r)], com4b: [19, 14, (d, r) => shops({ w: 19, d: 14, fl: 5, bays: 5, top: 'truss', sheet: '#7f9a86' }, d, r)], com4c: [16, 13, (d, r) => shops({ w: 16, d: 13, fl: 4, bays: 4, board: true }, d, r)],
  tower: [22, 16, tower], godown: [24, 14, godown], inst: [30, 11, institution], temple: [18, 18, temple], mosque: [18, 20, mosque], church: [14, 24, church],
};
export const TYPES = [['cottage'], ['tiledA', 'tiledB'], ['twoA', 'twoB'], ['modA', 'modB'], ['mansion', 'twoA'], ['flatA', 'flatB'], ['shed'], ['shop1', 'shop1b'], ['shop2a', 'shop2b', 'shop2c'], ['shop3a', 'shop3b'], ['com4a', 'com4b', 'com4c'], ['tower'], ['godown'], ['inst']];
// Wall paint: whites and creams most, then the pastels Kerala loves.
export const PAINT = ['#fbf7ea', '#f7f1dc', '#fffdf6', '#f3e8c8', '#f2dfb4', '#fbf7ea', '#f6d9b0', '#f4c98f', '#efe3d6', '#e9ddc9', '#cfe3d2', '#b8d8c0', '#c4dcea', '#a9cbe2', '#f1c8c0', '#e9b0a4', '#dcd0e6', '#f6e58d', '#d7e3a8', '#e7e4dc', '#d8d4cb', '#e2a06a', '#8fc3b0'];
export function buildProtos(det) { const o = {}; let i = 0; for (const k in PROTO) { const g = PROTO[k][2](det, rng(100 + i++ * 7)).build(); o[k] = g; } return o; }
