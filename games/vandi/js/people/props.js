// Things people hold, wear on the head or carry: one small mesh each, drawn as many times as needed.
import * as THREE from '../../vendor/three.module.js';
import { Geo, L } from '../world/geo.js';
import { staticMaterial } from '../world/materials.js';
import { Pack, B } from './body.js';
import { gripFrame } from './actor.js';
import { gunGeo } from '../game/gun.js';
// hand frame: y runs along a stick towards the thumb, z points out of the fist, x out of the palm
const HAND = {
  gun: b => gunGeo(b, 1.25),
  stick: b => { b.mat(L.WOOD, '#9a6a40'); b.cyl(0, -.16, 0, .017, .021, 1.05, 7); },
  hammer: b => { b.mat(L.WOOD, '#b98a55'); b.cyl(0, -.11, 0, .015, .013, .37, 7); b.mat(L.FLAT, '#4a4d52'); b.box(0, .235, .012, .034, .036, .075); b.cyl(0, .235, .048, .019, .019, .036, 8); b.mat(L.FLAT, '#6a6e74'); b.box(0, .238, -.05, .026, .022, .06); },
  knife: b => { b.mat(L.WOOD, '#3a2618'); b.box(0, -.055, 0, .018, .115, .026); b.mat(L.FLAT, '#c9ced2'); b.quad([.0015, .06, -.012], [.0015, .06, .016], [.0015, .235, -.008], [.0015, .06, -.012]); b.box(0, .06, .001, .003, .13, .027); b.box(0, .19, -.004, .003, .035, .016); },
  tea: b => { b.mat(L.WINM, '#e8f0f0', 0, 0, .3); b.mat(L.FLAT, '#cfd8d8'); b.lathe([[.0, -.045], [.022, -.045], [.031, .045], [.029, .045], [.022, -.04]], 10); b.mat(L.FLAT, '#a8693a'); b.cyl(0, -.04, 0, .021, .027, .065, 10); },
  phone: b => { b.mat(L.FLAT, '#15161a'); b.box(.012, -.045, .02, .009, .15, .072); b.mat(L.FLAT, '#6f9ad0', 0, 2); b.box(.018, -.036, .02, .002, .132, .064); },
  bag: b => { b.mat(L.FLAT, '#c9b48a'); b.box(0, -.15, .09, .10, .30, .001); b.mat(L.FLAT, '#c0392b'); b.push().rx(Math.PI / 2); b.box(0, .10, 0, .09, .34, .28); b.mat(L.FLAT, '#e8dfc8'); b.box(0, .2, 0, .092, .05, .282); b.mat(L.FLAT, '#8a2430'); for (const x of [-.08, .08]) b.box(0, 0, x, .012, .11, .012); b.pop(); },
  cloth: b => { b.mat(L.FLAT, '#7a5a9a'); b.push().rx(Math.PI / 2); b.box(0, .02, 0, .02, .26, .12); b.pop(); },
  bottle: b => { b.mat(L.FLAT, '#3f5a34'); b.lathe([[0, -.13], [.035, -.13], [.037, .05], [.014, .11], [.014, .16], [0, .16]], 9); b.mat(L.FLAT, '#e4d8b0'); b.cyl(0, -.07, 0, .0375, .0375, .07, 9); },
  paper: b => { b.mat(L.FLAT, '#ddd8ca'); b.push().move(.02, .06, .12).ry(.2); b.box(0, -.18, 0, .004, .38, .29); b.mat(L.FLAT, '#8f8b80'); for (let i = 0; i < 6; i++) b.box(.003, -.13 + i * .045, 0, .002, .012, .24); b.mat(L.FLAT, '#b5352c'); b.box(.003, .15, 0, .002, .03, .26); b.pop(); },
  fish: b => { b.mat(L.FLAT, '#8a969c'); b.push().rx(Math.PI / 2); for (const x of [-.03, .02]) { b.sphere(x, .12, 0, .035, 7, 4); b.box(x, .13, 0, .02, .16, .05); b.box(x, .28, 0, .006, .05, .07); } b.pop(); },
  umbrella: b => { b.mat(L.FLAT, '#2a2a2c'); b.cyl(0, -.12, 0, .009, .008, 1.10, 6); b.lathe([[.0, 1.01], [.2, .975], [.38, .90], [.53, .78]], 12); b.lathe([[.53, .779], [.38, .895], [.2, .97], [.0, 1.0]], 12); b.mat(L.WOOD, '#6a4a30'); b.cyl(0, -.16, 0, .014, .014, .12, 7); },
  broom: b => { b.mat(L.WOOD, '#a8834a'); b.cyl(0, -.5, 0, .012, .012, .9, 6); b.mat(L.PLANK, '#b99a5a'); b.cyl(0, -.98, 0, .09, .03, .5, 8); },
  coconut: b => { b.mat(L.FLAT, '#6f8a34'); b.sphere(.02, 0, .06, .10, 9, 6); },
};
// worn on the head, in the frame of the standing body
const HEAD = {
  helmet: b => { b.mat(L.FLAT, '#ffffff'); b.lathe([[.128, 1.655], [.143, 1.70], [.143, 1.755], [.125, 1.81], [.085, 1.85], [.0, 1.868]], 14); b.mat(L.FLAT, '#23262b'); b.box(0, 1.665, .118, .20, .085, .05); b.box(0, 1.59, .105, .17, .055, .05); for (const s of [-1, 1]) b.box(s * .122, 1.62, .03, .03, .10, .15); b.mat(L.FLAT, '#3a3f46'); b.lathe([[.138, 1.64], [.146, 1.668]], 14); },
  basket: b => { b.mat(L.PLANK, '#b08a52'); b.cyl(0, 1.815, 0, .20, .30, .17, 14); b.mat(L.FLAT, '#d9cbb0'); b.lathe([[.06, 1.80], [.10, 1.815], [.06, 1.83]], 10); b.mat(L.FLAT, '#8a969c'); for (let i = 0; i < 9; i++) { const a = i * .7, r = .06 + (i % 3) * .08; b.push().move(Math.sin(a) * r, 1.985, Math.cos(a) * r).ry(a * 2.3); b.box(0, 0, 0, .05, .035, .2); b.pop(); } },
  tie: b => { b.mat(L.PLASTER, '#efe6d0'); b.lathe([[.098, 1.715], [.112, 1.735], [.112, 1.765], [.098, 1.79]], 14); b.box(.02, 1.735, -.118, .06, .05, .05); },
  jasmine: b => { b.mat(L.PLASTER, '#fbf7ea'); for (let i = 0; i < 13; i++) { const a = (i / 12 - .5) * 2.4; b.sphere(Math.sin(a) * .062, 1.60 + Math.cos(a) * .04, -.115 - Math.cos(a) * .035, .013, 5, 3); } },
};
export class Props {
  constructor(scene, q) { this.scene = scene; this.q = q; this.m = {}; this.mat = null; this.G = null; this.cap = q.post ? 48 : 26; }
  mesh(k) { let d = this.m[k]; if (d) return d; this.mat ||= staticMaterial({ inst: false }); const b = new Geo(); (HAND[k] || HEAD[k])(b); const m = new THREE.InstancedMesh(b.build(), this.mat, this.cap); m.frustumCulled = false; m.castShadow = this.q.shadow > 0; m.receiveShadow = true; m.count = 0; m.setColorAt(0, new THREE.Color(1, 1, 1)); m.instanceColor.array.fill(1); if (!(this.q.reflect >= .45)) m.layers.set(2); this.scene.add(m); return this.m[k] = { m, n: 0 }; }
  begin() { for (const k in this.m) this.m[k].n = 0; }
  // arr, o: matrices of the body; left: in the left hand
  hold(k, sk, arr, o, left = k === 'umbrella', tint = null) { this.G ||= { m: gripFrame('m'), f: gripFrame('f'), ml: gripFrame('m', false), fl: gripFrame('f', false) }; const head = !!HEAD[k], b = head ? B.head : left ? B.lHand : B.rHand, O = o + b * 12, e = _m.elements; for (let r = 0; r < 3; r++) { e[r] = arr[O + r * 4]; e[4 + r] = arr[O + r * 4 + 1]; e[8 + r] = arr[O + r * 4 + 2]; e[12 + r] = arr[O + r * 4 + 3]; } e[3] = e[7] = e[11] = 0; e[15] = 1; if (!head) { _m.multiply(this.G[sk + (left ? 'l' : '')]); if (k === 'umbrella') { const Q = o + B.head * 12, h = sk === 'f' ? 1.62 : 1.70; _p.set(e[12], e[13], e[14]); _y.set(arr[Q + 1] * h + arr[Q + 3], arr[Q + 5] * h + arr[Q + 7] + .30, arr[Q + 9] * h + arr[Q + 11]).sub(_p).normalize(); _x.set(_y.y, -_y.x, .01).normalize(); _z.crossVectors(_x, _y).normalize(); _x.crossVectors(_y, _z); _m.makeBasis(_x, _y, _z).setPosition(_p); } } else if (sk === 'f') { _t.makeTranslation(0, -.066, -.066); _m.multiply(_t); } this.put(k, _m, tint); }
  put(k, m, tint = null) { const d = this.mesh(k); if (d.n >= this.cap) return; d.m.setMatrixAt(d.n, m); if (tint) d.m.instanceColor.setXYZ(d.n, tint[0], tint[1], tint[2]); else d.m.instanceColor.setXYZ(d.n, 1, 1, 1); d.n++; }
  end() { for (const k in this.m) { const d = this.m[k]; d.m.count = d.n; d.m.visible = d.n > 0; if (d.n) { d.m.instanceMatrix.needsUpdate = true; d.m.instanceColor.needsUpdate = true; } } }
}
const _m = new THREE.Matrix4(), _t = new THREE.Matrix4(), _p = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
