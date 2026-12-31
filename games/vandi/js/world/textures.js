// Surfaces are photographs where assets/tex.pak has one (credits in assets/LICENSES.txt), otherwise painted here in code.
import * as THREE from '../../vendor/three.module.js';
import { rng, TAU, sat, lerp, fetchPack } from '../util.js';
import { SIGNS, BOARDS } from '../data/signs.js';
import { ROADSIDE } from '../data/roadside.js';

// --- tileable base noise ----------------------------------------------------
const NS = 256; let FB, RG, WH;
function baseNoise() {
  const r = rng(7), lat = p => { const a = new Float32Array(p * p); for (let i = 0; i < a.length; i++) a[i] = r(); return a; };
  const add = (out, p, amp, ridge) => {
    const L = lat(p);
    for (let y = 0; y < NS; y++) { const v = y / NS * p, j = v | 0, b = v - j, sb = b * b * (3 - 2 * b), j1 = (j + 1) % p;
      for (let x = 0; x < NS; x++) { const u = x / NS * p, i = u | 0, a = u - i, sa = a * a * (3 - 2 * a), i1 = (i + 1) % p;
        const n = lerp(lerp(L[j * p + i], L[j * p + i1], sa), lerp(L[j1 * p + i], L[j1 * p + i1], sa), sb);
        out[y * NS + x] += amp * (ridge ? 1 - Math.abs(n * 2 - 1) : n); } }
  };
  FB = new Float32Array(NS * NS); add(FB, 4, .5); add(FB, 8, .26); add(FB, 16, .13); add(FB, 32, .07); add(FB, 64, .04);
  RG = new Float32Array(NS * NS); add(RG, 6, .55, 1); add(RG, 12, .3, 1); add(RG, 24, .15, 1);
  WH = new Float32Array(NS * NS); for (let i = 0; i < WH.length; i++) WH[i] = r();
}
const sm = (A, x, y) => { x = x * NS; y = y * NS; const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, i0 = i & 255, j0 = (j & 255) * NS, i1 = (i + 1) & 255, j1 = ((j + 1) & 255) * NS; return (A[j0 + i0] * (1 - a) + A[j0 + i1] * a) * (1 - b) + (A[j1 + i0] * (1 - a) + A[j1 + i1] * a) * b; };
const fb = (x, y) => sm(FB, x, y), rd = (x, y) => sm(RG, x, y), wh = (x, y) => WH[((Math.floor(y * NS) & 255) * NS) + (Math.floor(x * NS) & 255)];
const st = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const fr = v => v - Math.floor(v);
const hs = (a, b) => fr(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);

let R = 0, G = 0, B = 0, A = 0, H = 0;
const set = (r, g, b, a, h) => { R = r; G = g; B = b; A = a; H = h; };
const mul = k => { R *= k; G *= k; B *= k; };
const mixc = (r, g, b, t) => { R = lerp(R, r, t); G = lerp(G, g, t); B = lerp(B, b, t); };

// Real grain for the surfaces drawn in code: the light and dark of photograph layer `l`, laid over the painted colour.
const GRAIN = {};
function grain(l, x, y, strength, bump = 0) {
  let g = GRAIN[l];
  if (!g) { const ph = PHOTO[l]; if (!ph) return; const c = ph[0], n = c.length / 4, a = new Float32Array(n); let m = 0; for (let i = 0; i < n; i++) m += a[i] = c[i * 4] * .3 + c[i * 4 + 1] * .59 + c[i * 4 + 2] * .11; m /= n; for (let i = 0; i < n; i++) a[i] = a[i] / m - 1; g = GRAIN[l] = [a, Math.round(Math.sqrt(n))]; }
  const W = g[1], v = g[0][(Math.floor(fr(y) * W) % W) * W + (Math.floor(fr(x) * W) % W)];
  mul(1 + v * strength); H += v * bump;
}

// Layer ids used by geometry builders.
export const L = { FLAT: 0, PLASTER: 1, TILE: 2, LATERITE: 3, CONCRETE: 4, SHUTTER: 5, SHEET: 6, WIN: 7, WINM: 8, DOOR: 9, PAVER: 10, WOOD: 11, CURTAIN: 12, WALL: 13, SHOP: 14, JALI: 15, KERB: 16, RAIL: 17, MOSS: 18, PLANK: 19, BUNK: 20, ZIG: 21, TARP: 22, PANEL: 23, SCALLOP: 24, CLAD: 25, TILES: 26, GRAVEL: 27, THATCH: 28, BRICK: 29, SIGN: 40, BOARD: 41, RSIGN: 42 };

const layers = [
  // 0 painted surface: pillars, poles, roofs, benches, boats. Plaster grain and a little concrete mottling under the paint
  (x, y) => { const n = fb(x, y); set(243, 243, 242, 175 + n * 30, n * .2); mul(.97 + n * .05); grain(1, x, y, 1.5, 1.6); grain(4, x * 2 + .37, y * 2 + .11, .2); },
  // 1 painted plaster with rain streaks
  (x, y) => { const n = fb(x, y), s = fb(x * 7, y * .0 + x) * .5 + fb(x * 13, y + .3) * .5; const m = fb(x * 4 + .3, y * 4); set(247, 246, 243, 225, n * .6 + m * .5 + wh(x * 2, y * 2) * .25); mul(.86 + n * .12 + m * .08); mixc(120, 112, 98, st(.6, .95, s) * .2); mixc(150, 140, 124, st(.62, .8, m) * .16);},
  // 2 Mangalore roof tiles
  (x, y) => {
    const c = 8, r = 5, v = y * r, row = Math.floor(v), f = v - row, u = x * c + (row % 2) * .5, col = Math.floor(u), g = u - col;
    const t = hs(col % c, row % r), wave = Math.pow(Math.abs(Math.sin(g * Math.PI * 2)), .7), lip = st(.84, 1, f), gap = Math.min(g, 1 - g);
    H = 0; const n = fb(x * 2, y * 2); set(160 + t * 40 - n * 26, 88 + t * 26 - n * 16, 64 + t * 16 - n * 10, 214, (f * .9 + wave * .5) * 5);
    mul(.62 + .28 * wave + f * .2); if (gap < .04) mul(.55); if (f < .07) mul(.42); mixc(58, 52, 42, st(.42, .72, n) * .62); mixc(74, 74, 50, st(.6, .8, fb(x + .3, y * 2)) * .3); if (t > .93) mixc(196, 128, 96, .4);
  },
  // 3 laterite blocks
  (x, y) => {
    const c = 4, r = 6, v = y * r, row = Math.floor(v), f = v - row, u = x * c + (row % 2) * .5, col = Math.floor(u), g = u - col;
    const t = hs((col % c) + 3, row + 9), m = Math.min(g, 1 - g) * 1.9, k = Math.min(f, 1 - f), e = Math.min(m, k), n = fb(x * 3, y * 3), hole = st(.60, .70, fb(x * 9 + t, y * 9 + t)) * .8 + st(.92, 1, wh(x * 1.3, y * 1.3)) * .3;
    set(156 + t * 34, 108 + t * 26, 82 + t * 20, 240, st(.02, .1, e) * 2.4 - hole * 2.6 + n); mul(.80 + n * .30); mixc(106, 66, 48, hole * .5); mixc(150, 134, 116, (1 - st(.02, .07, e)) * .6); mixc(164, 148, 128, st(.52, .72, fb(x * 1 + .2, y * 2 + .1)) * .5); mixc(92, 82, 70, st(.42, .78, fb(x, y + .37)) * .42);
  },
  // 4 weathered concrete
  (x, y) => { const n = fb(x * 2, y * 2), s = fb(x * 9, y * .5 + .2), f = wh(x * 2, y * 2); set(158, 155, 147, 232, n * .8 + f * .3); mul(.86 + n * .22 + f * .04); mixc(56, 56, 50, st(.55, .85, s) * .5); mixc(48, 58, 40, st(.62, .85, fb(x, y)) * .35); },
  // 5 rolling shutter (fits the opening)
  (x, y) => { const v = y * 30, f = fr(v), rib = Math.sin(f * Math.PI), n = fb(x, y); set(232, 232, 234, 120, rib * 3); mul(.62 + rib * .38); mul(.9 + n * .14); mixc(120, 72, 44, st(.55, .85, fb(x * 3, y)) * st(.75, 1, 1 - y) * .6); if (x < .025 || x > .975) mul(.45); if (y < .035) mul(.5); },
  // 6 corrugated sheet
  (x, y) => { const w = Math.sin(x * TAU * 14) * .5 + .5, n = fb(x, y), s = fb(x * 6, y * .5); set(204, 208, 212, 110, w * 4); mul(.7 + w * .3); mixc(134, 78, 46, st(.52, .8, s) * .55); mixc(90, 90, 84, st(.5, .9, n) * .3); if (Math.abs(fr(y * 2) - .5) < .006) mul(.5); },
  // 7 wooden window with bars (fits)
  (x, y) => {
    const e = Math.min(x, 1 - x, y, 1 - y), pane = fr(x * 3), pd = Math.min(pane, 1 - pane) / 3, bar = Math.min(...[0, 1, 2, 3, 4, 5, 6].map(i => Math.abs(y - (.12 + i * .127)))), n = fb(x * 2, y * .4);
    if (e < .07 || pd < .025 || Math.abs(y - .74) < .02) { set(112, 70, 42, 175, 3); mul(.8 + n * .4); } else { const g = .35 + .65 * y; set(44 * g + 14, 56 * g + 18, 66 * g + 22, 40, 0); mixc(150, 170, 184, st(.55, .8, fb(x * .7 + y * .5, y)) * .3); if (bar < .012 && y < .74) { set(48, 46, 44, 120, 1.5); } }
  },
  // 8 aluminium window (fits)
  (x, y) => {
    const e = Math.min(x, 1 - x, y, 1 - y), m = Math.abs(x - .5);
    if (e < .035 || m < .02) { set(214, 216, 218, 95, 2); if (e < .01) mul(.6); } else { const g = .3 + .7 * y; set(34 * g + 16, 58 * g + 22, 72 * g + 28, 22, 0); mixc(190, 214, 228, st(.5, .75, fb(x * .5 + y * .6, y * .3)) * .4); }
  },
  // 9 panelled door (fits)
  (x, y) => { const px = fr(x * 2), py = fr(y * 3), e = Math.min(px, 1 - px, py * 1.2, (1 - py) * 1.2), n = fb(x * 1, y * .15 + x), f = Math.min(x, 1 - x, 1 - y); set(122, 74, 42, 150, st(.08, .16, e) * 3); mul(.7 + n * .5); if (e < .12) mul(.72); if (f < .045) mul(.6); if (Math.abs(x - .5) < .008) mul(.35); if (Math.abs(x - .57) < .02 && Math.abs(y - .47) < .02) set(212, 176, 92, 60, 4); },
  // 10 footpath pavers, red with yellow diagonals
  (x, y) => { const c = 12, u = x * c, v = y * c, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, e = Math.min(f, 1 - f, g, 1 - g), t = hs(i, j), yel = ((i + j) % 6) < 2, n = fb(x * 2, y * 2); if (yel) set(206 + t * 20, 168 + t * 18, 70, 215, 1); else set(158 + t * 24, 66 + t * 14, 50, 215, 1); mul(.78 + n * .3); if (e < .07) { mul(.55); H = 0; } mixc(116, 88, 66, st(.5, .85, fb(x, y)) * .45); },
  // 11 dark timber
  (x, y) => { const p = x * 6, i = Math.floor(p), f = p - i, t = hs(i, 4), n = fb(x * 6, y * .5 + t); set(104 + t * 22, 64 + t * 14, 40, 190, st(0, .06, Math.min(f, 1 - f)) * 2 + n); mul(.62 + n * .6); if (Math.min(f, 1 - f) < .03) mul(.45); },
  // 12 curtain wall glass
  (x, y) => { const u = x * 4, v = y * 4, f = fr(u), g = fr(v), e = Math.min(f, 1 - f, g, 1 - g), t = hs(Math.floor(u), Math.floor(v)); if (e < .035) set(170, 176, 180, 90, 2); else { set(42 + t * 26, 84 + t * 30, 108 + t * 30, 18, 0); mixc(196, 222, 236, st(.45, .8, fb(x * .5 + y * .4, y * .5)) * .45); } },
  // 13 compound wall: soil splash below, black mould above (fits vertically)
  (x, y) => { const n = fb(x * 2, y), s = fb(x * 8, y * .4); set(240, 236, 226, 232, n + wh(x * 2, y * 2) * .3); mul(.88 + n * .16); mixc(162, 92, 52, st(.34, 0, y) * (.45 + n * .4)); mixc(44, 46, 38, st(.45, .8, s) * st(.35, 1, y) * .75); if (y > .95) mul(.8); },
  // 14 open shop interior (fits): shelves with rows of like goods, a counter in front
  (x, y) => {
    const sy = y * 5.4 - .2, r = Math.floor(sy), f = sy - r, PAL = [[172, 58, 46], [201, 154, 66], [74, 108, 74], [62, 90, 130], [205, 197, 176], [184, 106, 58], [118, 66, 92], [104, 142, 146], [120, 86, 58], [226, 216, 192], [150, 160, 84], [60, 58, 62]];
    set(52, 43, 36, 205, 0); mul(.7 + fb(x * 2, y) * .3);
    if (r > 0) {
      if (f < .06) { set(146, 112, 76, 170, 2); mul(.75 + fb(x * 6, y * 2) * .4); }
      else { const u = x * 6.4 + r * .37, gi = Math.floor(u), g = u - gi, a = hs(gi + 7, r * 11 + 3), c = hs(gi + 3, r * 7 + 5), kd = hs(gi + 1, r * 5 + 2), n = 3 + Math.floor(a * 4), it = g * n, e = it - Math.floor(it), h = .36 + c * .46, v = (f - .06) / h, q = PAL[(hs(gi, r + 21) * 12) | 0], q2 = PAL[(hs(gi + 5, r + 33) * 12) | 0], o = Math.abs(e - .5);
        if (v < 1 && g > .02 && g < .98) {
          let on = false, lab = false; if (kd < .36) { on = o < .455; lab = v > .3 && v < .68; } else if (kd < .62) { on = v < .66 ? o < .36 : v < .84 ? o < .36 - (v - .66) * 1.2 : o < .14; lab = v > .2 && v < .5; } else if (kd < .82) { on = o < .42; lab = v > .28 && v < .6; if (v > .86) { set(196, 60, 48, 120, 2); on = false; if (o < .4) mul(.6 + .5 * (1 - o * 2)); } } else { on = true; }
          if (on) { set(q[0], q[1], q[2], kd > .36 && kd < .82 ? 70 : 165, 2); if (lab) { set(q2[0] * .5 + 116, q2[1] * .5 + 112, q2[2] * .5 + 100, 150, 2); if (Math.abs(v - .47) < .035) mul(.55); } if (kd >= .82) { const l = fr(v * 7 + c); set(q[0] * (.8 + .4 * hs(Math.floor(v * 7 + c), gi)), q[1] * (.8 + .3 * a), q[2], 215, 1); if (l < .14) mul(.55); } else mul(.5 + .56 * Math.sqrt(Math.max(0, 1 - o * o * 3.6))); }
        } mul(1 - .55 * st(.62, 1, f)); }
    } else if (y < .22) { set(122, 84, 54, 165, 1); mul(.7 + fb(x * 5, y * 3) * .4); if (y > .175) set(188, 182, 168, 70, 2); else if (fr(x * 4) < .02) mul(.55); }
    const v = Math.min(x, 1 - x) * 5; mul(.42 + .5 * sat(v) * (.6 + .4 * (1 - Math.abs(y - .55)))); if (y > .95) set(236, 230, 206, 120, 0);
  },
  // 15 cement jali blocks
  (x, y) => { const u = x * 5, v = y * 5, f = fr(u) - .5, g = fr(v) - .5, d = Math.abs(f) + Math.abs(g), q = Math.max(Math.abs(f), Math.abs(g)); const hole = d < .36 && Math.min(Math.abs(f), Math.abs(g)) > .035; if (hole) set(26, 24, 22, 220, 0); else { set(236, 232, 222, 220, 3); mul(.86 + fb(x * 2, y * 2) * .2); grain(4, x * 2, y * 2, .6, 1.5); if (q > .46) mul(.7); } },
  // 16 painted kerb, black and white
  (x, y) => { const n = fb(x * 2, y * 2), k = fr(x * 2) < .5; if (k) set(236, 234, 226, 190, n); else set(34, 34, 36, 190, n); mul(.8 + n * .3); grain(4, x * 2, y * 2, .9, 2); mixc(132, 88, 58, st(.5, .85, fb(x, y + .3)) * .55 + st(.3, 0, y) * .3); },
  // 17 railway bed: ballast with concrete sleepers every 60 cm (y runs along the track)
  (x, y) => { const w = wh(x * 2, y * 2), n = fb(x * 4, y * 4), f = fr(y * 4), slp = f > .3 && f < .66 && x > .12 && x < .88; if (slp) { set(172, 166, 154, 225, 3); mul(.72 + n * .4); grain(4, x * 2, y * 2, .8, 1.5); } else { set(134, 116, 102, 240, w); mul(.7 + w * .25 + n * .1); grain(27, x * 2, y * 2, .8, 3); } mixc(92, 52, 34, st(.18, .02, Math.min(Math.abs(x - .22), Math.abs(x - .78))) * .4); },
  // 18 old compound wall: cement gone black with mould, laterite where it has fallen off (fits vertically)
  (x, y) => { const n = fb(x * 2, y), m = fb(x * 5 + .2, y * 2.4), s = fb(x * 4 + .2, y * .9) * .62 + fb(x * 11, y * .5) * .38, bare = st(.60, .64, fb(x * 1 + .55, y * .8 + .2) + (m - .5) * .16 + (y < .2 ? .05 : 0)); set(196, 188, 170, 240, n * 1.2 + m); mul(.72 + n * .3 + m * .12); mixc(78, 77, 68, st(.42, .68, s) * (.30 + .5 * y)); mixc(42, 44, 38, st(.46, .72, n + (y - .6) * .22) * .72); mixc(86, 98, 58, st(.55, .72, fb(x * 3 + .7, y)) * st(.55, 0, y) * .6);
    if (bare > 0) { const v = y * 7, r = Math.floor(v), f = v - r, u = x * 10 + (r % 2) * .5, c = Math.floor(u), g = u - c, e = Math.min(Math.min(g, 1 - g) * 1.8, Math.min(f, 1 - f)), t = hs(c, r + 3); H = lerp(H, st(.02, .1, e) * 2 - 2.2, bare); const k = .7 + n * .4; mixc((146 + t * 34) * k, (92 + t * 22) * k, (68 + t * 14) * k, bare); if (e < .05) mixc(84, 68, 56, bare * .8); } mixc(136, 84, 54, st(.16, 0, y) * .6); if (y > .96) mul(.7); },
  // 19 weathered planks
  (x, y) => { const p = x * 9, i = Math.floor(p), f = p - i, t = hs(i, 7), n = fb(x * 8, y * .6 + t), e = Math.min(f, 1 - f); set(214, 212, 204, 225, st(0, .08, e) * 3 + n); mul(.56 + t * .16 + n * .42); mixc(116, 96, 74, st(.5, .78, n) * .65); mixc(92, 78, 62, st(.25, 0, y) * .5); if (e < .05) mul(.3); if (Math.abs(fr(y * 2) - .1) < .025) mul(.8); },
  // 20 petty shop shelves: jars, packets, strings of pouches (fits)
  (x, y) => { set(58, 46, 38, 200, 0); const pal = [[214, 60, 44], [238, 184, 52], [48, 124, 76], [44, 98, 176], [240, 236, 222], [232, 122, 40], [168, 60, 128], [96, 184, 196], [250, 214, 40], [120, 70, 36]];
    if (y > .52) { const c = 15, u = x * c, i = Math.floor(u), f = u - i, v = (y - .52) * 17 + (i % 2) * .4, j = Math.floor(v), g = v - j, q = pal[(hs(i, 3) * 10) | 0], a = Math.min(f, 1 - f); if (a > .13 && v < 7.6 && hs(i, 11) > .12) { set(q[0], q[1], q[2], 90, 2); mul(.62 + .42 * Math.abs(Math.sin(f * 3.1)) + (g > .5 ? .1 : 0)); if (g < .08) mul(.45); if (g > .42 && g < .62) mixc(250, 248, 236, .6); } }
    else { const sy = (y - .06) * 5.2, r = Math.floor(sy), f = sy - r, u = x * 12, i = Math.floor(u), g = u - i, t = hs(i, r * 5 + 2), q = pal[(hs(i, r + 21) * 10) | 0]; if (y < .06) set(120, 84, 54, 180, 1); else if (f < .09) set(142, 108, 74, 190, 1); else if (f < .5 + t * .36 && g > .08 && g < .92) { const jar = t > .45; set(q[0], q[1], q[2], jar ? 50 : 140, 2); mul(.55 + .45 * Math.sin(g * 3.1)); if (jar && f > .4 + t * .36) set(196, 50, 40, 120, 2); } }
    const v = Math.min(x, 1 - x) * 7; mul(.5 + .5 * sat(v)); if (y > .95) mul(.4); },
  // 21 grey and white zig-zag pavers
  (x, y) => { const c = 10, u = x * c, v = y * c, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, e = Math.min(f, 1 - f, g, 1 - g), k = ((i + (j % 4 < 2 ? j % 2 : 1 - j % 2)) % 2 + 2) % 2, n = fb(x * 2, y * 2), t = hs(i, j); k ? set(206, 202, 192, 215, 1) : set(98, 98, 98, 215, 1); mul(.74 + n * .3 + t * .1); if (e < .06) { mul(.55); H = 0; } mixc(120, 88, 64, st(.5, .85, fb(x + .3, y)) * .4); },
  // 22 tarpaulin with folds
  (x, y) => { const n = fb(x * 2, y * 2), a = rd(x * 1.0, y * 1.0 + n * .1), b = fb(x * 6, y * 1.5), eye = Math.min(Math.abs(fr(x * 24) - .5), Math.abs(fr(y * 24) - .5)); set(238, 240, 244, 120, a * 9 + b * 5); mul(.62 + a * .3 + b * .22); if (eye < .06) mul(.94); mixc(150, 140, 124, st(.55, .8, fb(x, y + .4)) * .35); },
  // 23 precast panel wall: posts and stacked slabs (fits vertically)
  (x, y) => { const f = fr(x), post = f < .055 || f > .945, r = y * 5, g = fr(r), e = Math.min(g, 1 - g), n = fb(x * 2, y), s = fb(x * 3 + .1, y * .9) * .6 + fb(x * 9, y * .5) * .4, t = hs(Math.floor(x), Math.floor(r)); set(176, 172, 160, 235, post ? 4 : st(0, .09, e) * 2.4 + n); mul(.76 + n * .26 + (post ? .1 : t * .1)); if (!post && e < .05) mul(.5); if (Math.abs(f - .06) < .012 || Math.abs(f - .94) < .012) mul(.5); mixc(66, 66, 58, st(.4, .72, s) * (.25 + .5 * y)); mixc(140, 92, 62, st(.2, 0, y) * .55); },
  // 24 grey wall with white scalloped outlines (fits vertically)
  (x, y) => { const u = fr(x) - .5, w = .36, top = .74, r = y > top - .22 ? Math.hypot(u / w, (y - top + .22) / .24) : Math.abs(u) / w, n = fb(x * 2, y), ln = Math.abs(r - 1) < .06 && y < top + .06; set(150, 156, 164, 225, n); if (r < 1 && y < top + .04) set(118, 124, 136, 225, n); if (ln) set(236, 238, 238, 225, n + .6); if (y > .9) set(236, 236, 232, 225, 1.4); mul(.84 + n * .2); grain(1, x, y, 1.6, 2); mixc(80, 82, 74, st(.5, .8, fb(x * 7, y * .4)) * .4); mixc(140, 96, 66, st(.14, 0, y) * .5); },
];

// Ground layers: asphalt, laterite soil, undergrowth, sand, rock
const gLayers = [
  (x, y) => { const w = wh(x * 2, y * 2), w2 = wh(x + .5, y + .2), n = fb(x * 3, y * 3), v = w * .6 + w2 * .4; const sp = st(.78, .92, w); set(122, 116, 108, 236, v * 1.5); mul(.80 + v * .26 + n * .12); mixc(172, 164, 150, sp * .45); if (w2 < .06) mixc(62, 58, 54, .45); },
  (x, y) => { const n = fb(x * 3, y * 3), w = wh(x * 2, y * 2), p = st(.75, .9, sm(FB, x * 14, y * 14)); const gv = st(.86, .97, wh(x * 1.1 + .3, y * 1.1)); set(158, 110, 78, 240, n * 1.6 + p * 1 + gv * .6); mul(.74 + n * .4 + w * .12); mixc(106, 72, 50, p * .5); mixc(184, 152, 120, st(.48, .8, fb(x, y)) * .5); mixc(120, 92, 74, gv * .6); },
  (x, y) => { const n = fb(x * 3, y * 3), b = fb(x * 16, y * 11), c = fb(x * 11 + .3, y * 16), k = Math.max(b, c), w = wh(x * 2, y * 2); set(76 + n * 44, 90 + n * 34, 42 + n * 18, 238, k * 3.6); mul(.30 + k * 1.05 + w * .18); mixc(132, 106, 74, st(.48, .72, fb(x * 2 + .4, y * 2)) * .72); mixc(34, 42, 22, st(.52, .3, k) * .6); if (w > .955) mixc(156, 118, 76, .65); if (w < .03) mixc(92, 70, 46, .6); },
  (x, y) => { const n = fb(x * 2, y * 2), w = wh(x * 2, y * 2), r = Math.sin((y * 14 + fb(x, y) * 3) * TAU) * .5 + .5; set(222, 194, 150, 235, r * .8 + n); mul(.84 + n * .16 + w * .08 + r * .03); if (w > .985) mixc(250, 244, 230, .7); },
  (x, y) => { const n = rd(x * 2, y * 2), m = fb(x * 5, y * 5), p = st(.7, .92, rd(x * 6, y * 6)); set(140, 78, 50, 240, n * 5 - p * 3); mul(.55 + n * .55 + m * .15); mixc(50, 32, 26, p * .7); mixc(60, 70, 40, st(.55, .8, fb(x, y)) * .5); },
];

// photographed surfaces that take the place of the drawn ones: layer number -> pixels
const PHOTO = {}, PHOTO_N = 30;
export async function loadSurfaces(src, size) {
  let b = src instanceof ArrayBuffer ? src : await fetchPack(src); const n = new DataView(b).getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), o = 8 + n;
  const px = async (k, W = size, Ht = size) => { const [i, l] = H.tex[k], im = new Image(); im.src = URL.createObjectURL(new Blob([new Uint8Array(b, o + i, l)], { type: 'image/webp' })); await im.decode().catch(() => new Promise((r, j) => { im.onload = r; im.onerror = j; })); const c = document.createElement('canvas'); c.width = W; c.height = Ht; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.translate(0, Ht); g.scale(1, -1); g.drawImage(im, 0, 0, W, Ht); URL.revokeObjectURL(im.src); return g.getImageData(0, 0, W, Ht).data; };
  const leaf = async () => { const W = size >= 512 ? 2048 : 1024, [c, a] = await Promise.all([px('f_c', W, W / 2), px('f_a', W, W / 2)]); for (let i = 0; i < c.length; i += 4) c[i + 3] = a[i]; PHOTO.leaf = [new Uint8Array(c.buffer), W, W / 2]; };
  const clouds = async () => { if (!H.tex.sky) return; const [i, l] = H.tex.sky, im = new Image(); im.src = URL.createObjectURL(new Blob([new Uint8Array(b, o + i, l)], { type: 'image/webp' })); await im.decode().catch(() => new Promise((r, j) => { im.onload = r; im.onerror = j; })); const n = size >= 512 ? 768 : 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, n, n); URL.revokeObjectURL(im.src); PHOTO.sky = c; };
  await Promise.all([leaf(), clouds()].concat(Object.keys(H.tex).filter(k => k[0] === 'c').map(async k => { const l = +k.slice(2), [c, m] = await Promise.all([px(k), px('n_' + l)]); for (let i = 0; i < c.length; i += 4) { c[i + 3] = m[i + 2]; const x = m[i] / 127.5 - 1, y = m[i + 1] / 127.5 - 1; m[i + 2] = 127.5 + 127.5 * Math.sqrt(Math.max(0, 1 - x * x - y * y)); m[i + 3] = 255; } PHOTO[l] = [c, m]; })));
}
function buildArray(defs, size, nrmAmp, base = 0, count = defs.length) {
  const n = count, col = new Uint8Array(size * size * 4 * n), nrm = new Uint8Array(size * size * 4 * n), ht = new Float32Array(size * size);
  for (let l = 0; l < n; l++) {
    let o = l * size * size * 4; const ph = PHOTO[base + l]; if (ph) { col.set(ph[0], o); nrm.set(ph[1], o); continue; } const f = defs[l] || defs[0];
    for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++, o += 4) { f((x + .5) / size, (y + .5) / size); col[o] = R < 0 ? 0 : R > 255 ? 255 : R; col[o + 1] = G < 0 ? 0 : G > 255 ? 255 : G; col[o + 2] = B < 0 ? 0 : B > 255 ? 255 : B; col[o + 3] = A; ht[i] = H; }
    o = l * size * size * 4; const k = nrmAmp * size / 512;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++, o += 4) {
      const i = y * size, a = ht[i + ((x + 1) % size)] - ht[i + ((x + size - 1) % size)], b = ht[((y + 1) % size) * size + x] - ht[((y + size - 1) % size) * size + x];
      const nx = -a * k, ny = -b * k, q = 127.5 / Math.sqrt(nx * nx + ny * ny + 1); nrm[o] = nx * q + 127.5; nrm[o + 1] = ny * q + 127.5; nrm[o + 2] = q + 127.5; nrm[o + 3] = 255;
    }
  }
  const mk = (d, srgb) => { const t = new THREE.DataArrayTexture(d, size, size, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };
  return [mk(col, true), mk(nrm, false)];
}

// --- painted atlases --------------------------------------------------------
export const FONT = '"Baloo Chettan 2","Noto Sans Malayalam","Manjari",sans-serif';
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function fitText(g, t, w, size, weight = 800) { do { g.font = `${weight} ${size}px ${FONT}`; if (g.measureText(t).width <= w) break; size -= 2; } while (size > 10); return size; }

// 4 x 16 shop signs
function signAtlas(S) {
  const c = canvas(S, S), g = c.getContext('2d'), w = S / 4, h = S / 16; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < 64; i++) {
    const [ml, en, bg, fg, ac] = SIGNS[i % SIGNS.length], x = (i % 4) * w, y = ((i / 4) | 0) * h; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    const q = g.createLinearGradient(x, y, x, y + h); q.addColorStop(0, bg); q.addColorStop(1, ac || bg); g.fillStyle = q; g.fillRect(x, y, w, h);
    if (i % 3 === 0) { g.fillStyle = fg; g.globalAlpha = .16; g.beginPath(); g.arc(x + w * .06, y + h * .5, h * .8, 0, TAU); g.fill(); g.globalAlpha = 1; }
    if (i % 5 === 1) { g.fillStyle = fg; g.globalAlpha = .9; g.fillRect(x, y + h * .9, w, h * .1); g.globalAlpha = 1; }
    g.strokeStyle = fg; g.globalAlpha = .55; g.lineWidth = S / 700; g.strokeRect(x + 3, y + 3, w - 6, h - 6); g.globalAlpha = 1; g.fillStyle = fg;
    if (ml) { fitText(g, ml, w * .9, h * .5); g.fillText(ml, x + w / 2, y + h * .36); fitText(g, en, w * .82, h * .3, 700); g.fillText(en, x + w / 2, y + h * .76); } else { fitText(g, en, w * .9, h * .62); g.fillText(en, x + w / 2, y + h * .54); }
    g.restore();
  }
  return tex(c);
}
// 2 x 4 hoardings
function boardAtlas(S) {
  const c = canvas(S, S), g = c.getContext('2d'), w = S / 2, h = S / 4;
  for (let i = 0; i < 8; i++) { g.save(); g.translate((i % 2) * w, ((i / 2) | 0) * h); g.beginPath(); g.rect(0, 0, w, h); g.clip(); BOARDS[i](g, w, h, FONT, fitText); g.restore(); }
  return tex(c);
}
// Boards of the bus road, packed on one sheet. UV[id] = [u0, v0, u1, v1]
export const UV = {};
// boards that do not all fit are painted a little smaller
function roadsideAtlas(S) { for (let f = 1; ; f *= .95) { const t = paintBoards(S, f); if (t || f < .6) return t || paintBoards(S, f, true); } }
function paintBoards(S, fit, force) {
  const c = canvas(S, S), g = c.getContext('2d'), k = S / 2048 * fit, list = Object.entries(ROADSIDE).map(([id, [w, h, bg, fg, ln, o = {}]]) => { const px = (o.px || 68) * k; return { id, W: Math.min(S - 4, Math.round(w * px)), H: Math.max(12, Math.round(h * px)), bg, fg, ln, o }; }).sort((a, b) => b.H - a.H || b.W - a.W); g.fillStyle = '#777'; g.fillRect(0, 0, S, S); let x = 2, y = 2, row = 0;
  for (const q of list) {
    if (x + q.W + 2 > S) { x = 2; y += row + 4; row = 0; } if (y + q.H + 2 > S) { if (!force) return null; console.warn('roadside sheet full at', q.id); UV[q.id] = [0, 0, .01, .01]; continue; } const { W, H, o, ln } = q; row = Math.max(row, H); g.save(); g.translate(x, y); g.beginPath(); g.rect(-2, -2, W + 4, H + 4); g.clip(); if (o.g) { const l = g.createLinearGradient(0, 0, W * .25, H); l.addColorStop(0, q.bg); l.addColorStop(1, o.g); g.fillStyle = l; } else g.fillStyle = q.bg; g.fillRect(-2, -2, W + 4, H + 4);
    if (o.paint) { const r = rng(W); for (let i = 0; i < W / 3; i++) { g.fillStyle = `rgba(${r() < .5 ? '90,86,74' : '255,253,244'},${.05 + r() * .12})`; g.fillRect(r() * W, r() * H * .6, 1 + r() * 9 * k, H * (.2 + r() * .8)); } }
    if (o.b) { g.strokeStyle = o.b; g.lineWidth = Math.max(1.5, H * .035); g.strokeRect(g.lineWidth, g.lineWidth, W - 2 * g.lineWidth, H - 2 * g.lineWidth); }
    let lx = 0, rw = W; if (o.e && o.e[0] !== 'T') { g.fillStyle = q.fg; if (o.e === 'F') { const cx = W - H * .55, cy = H * .5; for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#ffd9e6' : '#ffffff'; g.beginPath(); g.ellipse(cx + Math.cos(i * 1.047) * H * .17, cy + Math.sin(i * 1.047) * H * .17, H * .17, H * .1, i * 1.047, 0, TAU); g.fill(); } g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(cx, cy, H * .08, 0, TAU); g.fill(); rw = W - H * 1.05; } else if (o.e === 'U') { g.globalAlpha = .16; g.beginPath(); g.arc(W * .84, H * .5, H * .4, 0, TAU); g.fill(); g.globalAlpha = 1; } else { const s2 = H * .62; g.fillRect(H * .2, H * .19, s2, s2); g.fillStyle = q.bg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${s2 * .8}px ${FONT}`; g.fillText(o.e, H * .2 + s2 / 2, H * .53); lx = H * .85; rw = W - lx; } }
    if (o.e === 'T' || o.e === 'TT') { const cat = (cx, dir) => { const R0 = H * .40, cy = H * .52; g.save(); g.translate(cx, cy); g.scale(dir, 1); for (const s of [-1, 1]) { g.fillStyle = '#d9781c'; g.beginPath(); g.arc(s * R0 * .62, -R0 * .62, R0 * .30, 0, TAU); g.fill(); g.fillStyle = '#2a1a10'; g.beginPath(); g.arc(s * R0 * .62, -R0 * .62, R0 * .15, 0, TAU); g.fill(); } g.fillStyle = '#e88a24'; g.beginPath(); g.ellipse(0, 0, R0 * .94, R0 * .88, 0, 0, TAU); g.fill(); g.fillStyle = '#f7ead2'; g.beginPath(); g.ellipse(0, R0 * .42, R0 * .52, R0 * .40, 0, 0, TAU); g.fill(); g.strokeStyle = '#1c120c'; g.lineWidth = R0 * .10; g.lineCap = 'round'; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(s * R0 * .88, (-.28 + i * .30) * R0); g.lineTo(s * R0 * .50, (-.16 + i * .24) * R0); g.stroke(); } for (const x of [-.18, 0, .18]) { g.beginPath(); g.moveTo(x * R0 * 1.3, -R0 * .80); g.lineTo(x * R0, -R0 * .48); g.stroke(); } g.fillStyle = '#f2d23c'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * R0 * .32, -R0 * .12, R0 * .15, R0 * .11, s * .3, 0, TAU); g.fill(); } g.fillStyle = '#120c08'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * R0 * .32, -R0 * .12, R0 * .06, 0, TAU); g.fill(); } g.beginPath(); g.moveTo(-R0 * .13, R0 * .20); g.lineTo(R0 * .13, R0 * .20); g.lineTo(0, R0 * .36); g.fill(); g.lineWidth = R0 * .05; g.beginPath(); g.moveTo(0, R0 * .36); g.lineTo(0, R0 * .52); g.stroke(); g.restore(); }; cat(H * .56, 1); lx = H * 1.05; rw = W - lx; if (o.e === 'TT') { cat(W - H * .56, -1); rw -= H * 1.05; } }
    g.textAlign = 'center'; g.textBaseline = 'middle'; const n = ln.length, ws = n === 1 ? [1] : n === 2 ? [o.s ?? .62, 1 - (o.s ?? .62)] : n === 3 ? [.42, .34, .24] : [.2, .2, .4, .2]; let yy = H * .06; const HH = H * .88; ln.forEach((t, i) => { const hh = HH * ws[i], cx = lx + rw / 2; g.fillStyle = q.fg; fitText(g, t, rw * .92, hh * (n === 1 ? .74 : .82), i ? 700 : 800); g.fillText(t, cx, yy + hh * .56); yy += hh; });
    if (o.paint) { g.globalCompositeOperation = 'source-atop'; const r = rng(W + 5); for (let i = 0; i < W / 5; i++) { g.fillStyle = `rgba(216,210,192,${r() * .35})`; g.fillRect(r() * W, r() * H, 1 + r() * 5 * k, 1 + r() * 9 * k); } g.globalCompositeOperation = 'source-over'; }
    g.restore(); UV[q.id] = [x / S, 1 - (y + H) / S, (x + W) / S, 1 - y / S]; x += W + 4;
  }
  UV.used = (y + row) / S; return tex(c);
}
export function tex(c, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }

// --- foliage ------------------------------------------------------------------
// One 4x2 atlas: palm frond, broad leaf clump, banana leaf, fern/grass, bush, hibiscus, casuarina, palm crown (card)
function foliageAtlas(S) {
  if (PHOTO.leaf) { const t = new THREE.DataTexture(PHOTO.leaf[0], PHOTO.leaf[1], PHOTO.leaf[2], THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
  const c = canvas(S, S / 2), g = c.getContext('2d'), q = S / 4, r = rng(5);
  const cell = (i, f) => { g.save(); g.translate((i % 4) * q, ((i / 4) | 0) * q); g.beginPath(); g.rect(1, 1, q - 2, q - 2); g.clip(); f(q); g.restore(); };
  const col = (h, s, l) => `hsl(${h},${s}%,${l}%)`;
  // coconut frond: stem along x from left, leaflets hanging both ways
  cell(0, q => { const N = 92; for (let i = 0; i < N; i++) { const t = i / N, x = q * (.015 + t * .94), len = q * .48 * Math.pow(Math.sin(Math.PI * (t * .80 + .15)), .6) * (.80 + r() * .26), lean = q * (.07 + t * .11); for (const s of [-1, 1]) { if (r() < .05) continue; const dry = r() < .07, L0 = 20 + r() * 15 + t * 7, ex = x + lean + (r() - .4) * q * .045, ey = q * .5 + s * len, w = q * (.0032 + r() * .0012), gr = g.createLinearGradient(0, q * .5, 0, ey); gr.addColorStop(0, col(74 + r() * 16, 38, L0 * .82)); gr.addColorStop(.7, dry ? col(44, 42, 40) : col(72 + r() * 22, 42 + r() * 14, L0 + 5)); gr.addColorStop(1, dry ? col(36, 38, 34) : col(62 + r() * 14, 44, L0 + 11)); g.fillStyle = gr; g.beginPath(); g.moveTo(x - w * .8, q * .5); g.quadraticCurveTo(x + lean * .42 - w * 1.5, q * .5 + s * len * .55, ex, ey); g.quadraticCurveTo(x + lean * .42 + w * 1.7, q * .5 + s * len * .5, x + w * .9, q * .5); g.fill(); } } const st2 = g.createLinearGradient(0, 0, q, 0); st2.addColorStop(0, '#8f7f45'); st2.addColorStop(.3, '#a3a052'); st2.addColorStop(1, '#8f9a48'); g.strokeStyle = st2; g.lineWidth = q * .015; g.beginPath(); g.moveTo(0, q * .5); g.lineTo(q * .97, q * .5); g.stroke(); });
  const clump = (n, len, wid, hue, sat2, lit) => q => { for (let i = 0; i < n; i++) { const a = r() * TAU, lob = .5 + .5 * Math.sin(a * 4 + 1) * Math.sin(a * 7 + 2), d = Math.pow(r(), .62) * q * (.20 + .27 * lob), x = q / 2 + Math.cos(a) * d, y = q / 2 + Math.sin(a) * d, b = r() * TAU, l = q * len * (.7 + r() * .6), k = lit + (1 - y / q) * 14 + r() * 10 - 4; g.fillStyle = col(hue + r() * 22 - 8, sat2 + r() * 14, k); g.beginPath(); g.ellipse(x, y, l, l * wid, b, 0, TAU); g.fill(); g.strokeStyle = col(hue, sat2, k + 9); g.lineWidth = q * .003; g.beginPath(); g.moveTo(x - Math.cos(b) * l, y - Math.sin(b) * l); g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); g.stroke(); } };
  cell(1, clump(760, .033, .34, 82, 34, 17));
  // banana leaf
  cell(2, q => { { const bg = g.createLinearGradient(0, 0, q, 0); bg.addColorStop(0, '#567f34'); bg.addColorStop(.75, '#6c8f3e'); bg.addColorStop(1, '#a08a4a'); g.fillStyle = bg; } g.beginPath(); g.moveTo(q * .02, q * .5); g.bezierCurveTo(q * .2, q * .16, q * .75, q * .16, q * .98, q * .5); g.bezierCurveTo(q * .75, q * .84, q * .2, q * .84, q * .02, q * .5); g.fill(); g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 46; i++) { const x = q * (.06 + i / 46 * .88); g.strokeStyle = i % 3 ? 'rgba(130,180,80,.55)' : 'rgba(50,90,24,.55)'; g.lineWidth = q * .006; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x, q * .5); g.lineTo(x + q * .05, q * .5 + s * q * .34); g.stroke(); } } g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 26; i++) { const x = q * (.12 + r() * .8), s = r.sign(); g.beginPath(); g.moveTo(x, q * .5 + s * q * .4); g.lineTo(x - q * .012, q * .5 + s * q * (.08 + r() * .14)); g.lineTo(x + q * .025, q * .5 + s * q * .4); g.fill(); } g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#c2cf7a'; g.lineWidth = q * .02; g.beginPath(); g.moveTo(0, q * .5); g.lineTo(q * .96, q * .5); g.stroke(); });
  // grass / fern tuft, rooted at the bottom
  cell(3, q => { for (let i = 0; i < 90; i++) { const x = q * (.5 + (r() - .5) * .5), h = q * (.4 + r() * .52), b = (r() - .5) * q * .55; g.strokeStyle = r() < .24 ? col(44 + r() * 10, 34 + r() * 14, 38 + r() * 16) : col(68 + r() * 26, 34 + r() * 18, 22 + r() * 20); g.lineWidth = q * (.008 + r() * .012); g.beginPath(); g.moveTo(x, q); g.quadraticCurveTo(x + b * .3, q - h * .7, x + b, q - h); g.stroke(); } });
  cell(4, clump(620, .029, .48, 86, 34, 18));
  cell(5, q => { clump(430, .034, .5, 92, 36, 18)(q); for (let i = 0; i < 17; i++) { const a = r() * TAU, d = Math.sqrt(r()) * q * .33, x = q / 2 + Math.cos(a) * d, y = q / 2 + Math.sin(a) * d; for (let k = 0; k < 5; k++) { g.fillStyle = col(352 + r() * 12, 82, 46 + r() * 10); g.beginPath(); g.ellipse(x + Math.cos(k * 1.257) * q * .016, y + Math.sin(k * 1.257) * q * .016, q * .017, q * .012, k * 1.257, 0, TAU); g.fill(); } g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(x, y, q * .006, 0, TAU); g.fill(); } });
  cell(6, q => { for (let i = 0; i < 240; i++) { const x = q * (.1 + r() * .8), y = q * (.08 + r() * .6), l = q * (.12 + r() * .2); g.strokeStyle = col(90 + r() * 20, 22 + r() * 12, 22 + r() * 16); g.lineWidth = q * .0055; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - .5) * q * .05, y + l * .6, x + (r() - .5) * q * .12, y + l); g.stroke(); } });
  // bark: ringed coconut trunk on the left half, rough bark on the right
  g.save(); g.translate(3 * q, q); for (let y = 0; y < q; y += 2) { const k = 46 + Math.sin(y / q * TAU * 9) * 9 + r() * 7; g.fillStyle = `hsl(30,${12 + r() * 6}%,${k}%)`; g.fillRect(0, y, q / 2, 2); } for (let i = 0; i < 900; i++) { const x = q / 2 + r() * q / 2, y = r() * q; g.fillStyle = `hsl(${24 + r() * 14},${18 + r() * 10}%,${20 + r() * 22}%)`; g.fillRect(x, y, q * .01 + r() * q * .012, q * (.02 + r() * .08)); } g.restore();
  // carry the leaf colour on under the transparent texels, or the smaller mip levels get black outlines
  const W = S, H = S / 2, d = g.getImageData(0, 0, W, H).data, B = 16, nx = W / B, ny = H / B, av = new Float32Array(nx * ny * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, k = (((y / B) | 0) * nx + ((x / B) | 0)) * 4, a = d[i + 3]; av[k] += d[i] * a; av[k + 1] += d[i + 1] * a; av[k + 2] += d[i + 2] * a; av[k + 3] += a; }
  for (let p = 0; p < 6; p++) { const o = av.slice(); for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const k = (y * nx + x) * 4; if (o[k + 3] > 900) continue; for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= nx || Y >= ny || ((X * 4 / nx) | 0) !== ((x * 4 / nx) | 0) || ((Y * 2 / ny) | 0) !== ((y * 2 / ny) | 0)) continue; const q = (Y * nx + X) * 4; for (let m = 0; m < 4; m++) av[k + m] += o[q + m] * .25; } } }
  const out = new Uint8Array(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, o = ((H - 1 - y) * W + x) * 4, k = (((y / B) | 0) * nx + ((x / B) | 0)) * 4, a = d[i + 3], n = av[k + 3]; for (let m = 0; m < 3; m++) out[o + m] = a > 24 ? d[i + m] : n > 0 ? av[k + m] / n : [58, 82, 30][m]; out[o + 3] = a; }
  const t = new THREE.DataTexture(out, W, H, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

export const T = {};
export function buildTextures(q) {
  baseNoise();
  [T.arr, T.arrN] = buildArray(layers, q.tex, 1.0, 0, PHOTO_N);
  [T.gnd, T.gndN] = buildArray(gLayers, q.tex, 1.1, 40);
  // the photographed cloud layer (sky disc seen from below); without it the sky is simply clear
  { const t = PHOTO.sky ? new THREE.CanvasTexture(PHOTO.sky) : new THREE.DataTexture(new Uint8Array(4), 1, 1); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; T.clouds = t; }
  T.sign = signAtlas(q.tex >= 512 ? 2048 : 1024); T.board = boardAtlas(q.tex >= 512 ? 2048 : 1024); T.route = roadsideAtlas(q.tex >= 512 ? 2048 : 1024); T.leaf = foliageAtlas(q.tex >= 512 ? 2048 : 1024);
  // shared tileable noise: r fbm, g ridged, b white, a fbm2
  const n = new Uint8Array(NS * NS * 4); for (let i = 0; i < NS * NS; i++) { n[i * 4] = sat(FB[i]) * 255; n[i * 4 + 1] = sat(RG[i]) * 255; n[i * 4 + 2] = WH[i] * 255; n[i * 4 + 3] = sat(FB[(i * 7 + 4099) % (NS * NS)]) * 255; }
  const t = new THREE.DataTexture(n, NS, NS); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; T.noise = t;
  return T;
}
