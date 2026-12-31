// Road surfaces, junctions, footpaths and medians, built in 512 m tiles from the real network.
import * as THREE from '../../vendor/three.module.js';
import M, { density, edgeAt } from './map.js';
import { LIFT, SHO, KERB, PATH, MEDIAN, row, junction, paved, base as under } from './top.js';
import { T } from './textures.js';
import { Q, common, rep, base, DNRM, staticMaterial } from './materials.js';
import { Geo, L } from './geo.js';
import { RT, along, inYard } from './corridor.js';
import { h01, sat } from '../util.js';

const TILE = 512;

function roadMaterial() {
  const m = base({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6, envMapIntensity: .8 });
  m.onBeforeCompile = sh => {
    common(sh); sh.uniforms.tG = { value: T.gnd }; sh.uniforms.tGN = { value: T.gndN }; sh.uniforms.tN = { value: T.noise };
    sh.vertexShader = rep(sh.vertexShader, '#include <common>', '#include <common>\nattribute vec4 aR; attribute vec4 aK; attribute vec2 aS; varying vec4 vR; varying vec4 vK; varying vec2 vS; varying vec3 vW;');
    sh.vertexShader = rep(sh.vertexShader, '#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.); vR=aR; vK=aK; vS=aS; vW=position;');
    let f = sh.fragmentShader;
    f = rep(f, '#include <common>', `#include <common>\nuniform mediump sampler2DArray tG,tGN; uniform sampler2D tN; uniform float uWet,uTime; varying vec4 vR; varying vec4 vK; varying vec2 vS; varying vec3 vW; ${DNRM} float gA,gR,gPud; vec3 gN; float h1(float p){ return fract(sin(p*127.1)*43758.5453); }`);
    f = rep(f, '#include <color_fragment>', `
      vec2 w=vW.xz; float u=vR.x, s=vR.y, e=vR.z, hw=vR.w, au=abs(u), cls=vK.x, town=vK.y, sd=vK.z, side=vK.w;
      float n1=texture2D(tN,w/24.).r, n2=texture2D(tN,w/6.1).g, n3=texture2D(tN,w/2.3).r, n4=texture2D(tN,w/71.).a;
      float lane=step(2.5,cls); float kind=lane*(step(sd,.17)+2.*step(.17,sd)*step(sd,.29));
      float rt=step(1.1,cls)*step(cls,1.4), shw=vS.x;
      float edge=hw+(n2-.55)*mix(mix(.35,.6,rt),.85,step(1.5,cls))+(n3-.5)*mix(.35,.55,rt); float asp=smoothstep(edge+.12,edge-.12,au);
      float sh=1.-smoothstep(hw+shw*mix(.35,.62,rt),hw+shw,au+(n1-.5)*1.7+(n3-.5)*.5); sh*=mix(1.,smoothstep(-.8,.2,e),step(hw,30.)); // no soil across the mouth of a side road
      vec4 A=texture(tG,vec3(w/2.4,0.)), S=texture(tG,vec3(w/3.7,1.)); vec3 soil=S.rgb*(.80+.42*n1)*mix(vec3(1.),vec3(1.02,.96,.88),n4);
      // sun-bleached tar, lighter where wheels polish it, with cut-and-filled repairs
      vec3 col=A.rgb*mix(vec3(.74,.73,.71),vec3(.94,.90,.84),smoothstep(0.,2.6,cls)*.75+n4*.35)*(.86+.28*n1); col*=mix(.93,1.08,texture2D(tN,w/9.7).r)*mix(vec3(1.02,1.,.96),vec3(1.13,1.02,.90),step(.6,cls));
      float cs=s/13.+sd*17., ci=floor(cs), cr=h1(ci+3.1); vec2 pq=vec2((fract(cs)-.5)*13.+(n3-.5)*.5,u-(h1(ci+7.7)-.5)*hw*1.3+(n3-.5)*.3), ph=vec2(.8+2.6*h1(ci+1.7),.35+.8*h1(ci+5.3)); float fix=smoothstep(.12,-.05,max(abs(pq.x)-ph.x,abs(pq.y)-ph.y))*step(.66,cr)*step(hw,30.); col*=1.-.24*fix;
      float ck=texture2D(tN,w/8.3+sd*3.).g, crk=smoothstep(.70,.9,ck)*step(.4,cls); col*=1.-crk*.09; float cl=abs(texture2D(tN,w/5.3+.31).r-.5)+abs(n2-.5)*.10, cm=smoothstep(.52,.66,texture2D(tN,w/17.+.6).b*.6+n4*.4); col*=1.-.42*smoothstep(.016,.004,cl)*cm*step(.4,cls); col*=1.-.16*smoothstep(.055,.02,abs(u+(n2-.5)*.12))*step(.4,cls)*step(hw,30.);
      float tr=cls<.5?abs(abs(au-4.05)-1.55):abs(au-hw*.5); col*=1.+.07*smoothstep(1.,.2,tr)*(1.-lane);
      if(kind>.5&&kind<1.5) col=vec3(.42,.40,.36)*(.75+.5*n1)*(1.-.25*smoothstep(.02,.0,abs(fract(s/4.)-.5)*.5));
      if(kind>1.5){ col=soil*mix(1.,.8,smoothstep(.35,.1,abs(au-.75))); asp=smoothstep(hw+.2,hw-.4,au+(n3-.5)); col=mix(col,col*vec3(.55,.8,.38),smoothstep(.38,.1,au+(n3-.5)*.5)*.7); }
      col=mix(col,soil*.85,smoothstep(hw-1.35,hw+.05,au+(n2-.5)*.9)*mix(.62-.42*town,.72-.3*town,rt)*(1.-step(.5,kind)));
      // markings
      float mk=0., yl=0.; float wear=smoothstep(.12,.55,n3*.5+n2*.45-.02+(cls<.5?.12:0.)); float ds=step(fract(s/7.5),.42);
      if(cls<.5){ mk=ds*smoothstep(.09,.055,abs(au-4.05)); mk=max(mk,smoothstep(.085,.05,abs(au-hw+.42))); yl=smoothstep(.085,.05,abs(au-.72)); }
      else if(rt>.5){ float k1=texture2D(tN,vec2(s/310.+sd,.3)).r, k2=texture2D(tN,vec2(s/270.+sd+.5*step(0.,u),.7)).r; mk=.75*ds*smoothstep(.075,.045,au)*smoothstep(.46,.50,k1); mk=max(mk,.8*smoothstep(.07,.04,abs(au-hw+.34))*smoothstep(.57,.60,k2)); }
      else if(cls<1.5){ mk=ds*smoothstep(.085,.05,au); mk=max(mk,.8*smoothstep(.075,.045,abs(au-hw+.3))*(.35+.65*town)); }
      else if(cls<2.5) mk=.55*ds*smoothstep(.08,.045,au);
      mk*=step(.6,e); yl*=step(5.,e);
      if(rt>.5) mk=max(mk,step(abs(vS.y),1.55)*step(fract(u/1.02+.25),.5)*step(au,hw-.3));
      if(cls<1.1&&town>.34&&hw<30.){ float z=step(.7,e)*step(e,3.5)*step(fract(u/1.05+.25),.5)*step(au,hw-.35); mk=max(mk,z); mk=max(mk,step(4.2,e)*step(e,4.6)*step(0.,u*side)*step(au,hw-.4)); }
      col=mix(col,vec3(.78,.77,.73),mk*wear*.86); col=mix(col,vec3(.80,.52,.07),yl*wear*.9);
      col=mix(soil,col,asp); gA=max(asp,sh*smoothstep(.08,.5,sh+(n3-.5)*.5)*.96);
      gPud=uWet*smoothstep(.50,.66,n1*.55+n4*.45)*asp; col*=1.-uWet*.38; col=mix(col,col*.55,gPud);
      gR=mix(.9,.62,mk*wear); gR=mix(gR,.40,uWet*.8); gR=mix(gR,.03,gPud); diffuseColor.rgb*=col; diffuseColor.a=gA;
      ${Q.nrm ? (Q.nrm > 1 ? 'gN=mix(texture(tGN,vec3(w/3.7,1.)).xyz,texture(tGN,vec3(w/2.4,0.)).xyz,asp)*2.-1.;' : 'gN=texture(tGN,vec3(w/2.4,0.)).xyz*2.-1.;') + ' gN.xy*=1.5; gN=mix(normalize(gN),vec3(0.,0.,1.),max(gPud,.12)); if(gPud>.4){ vec2 rp=w*3.; vec2 c=floor(rp); float r=fract(sin(dot(c,vec2(12.9,78.2)))*43758.5+uTime*1.4); vec2 q=fract(rp)-.5; float d=length(q); gN.xy+=normalize(q+1e-3)*sin((d-r*.5)*50.)*smoothstep(.12,0.,abs(d-r*.5))*(1.-r)*.25; gN=normalize(gN);} ' : ''}`);
    if (Q.std) f = rep(f, '#include <roughnessmap_fragment>', 'float roughnessFactor=gR;');
    if (Q.nrm) f = rep(f, '#include <normal_fragment_maps>', 'normal=dnrm(normal,-vViewPosition,vW.xz*vec2(1.,-1.),vec3(gN.x,-gN.y,gN.z));');
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'road' + Q.std + Q.nrm; return m;
}

const _a = {}, _b = {};
export class Roads {
  constructor(scene, q) { this.scene = scene; this.r = q.roads; this.map = new Map(); this.mat = roadMaterial(); this.smat = staticMaterial({ inst: false }); this.group = new THREE.Group(); scene.add(this.group); this.seen = new Set(); }
  build(ci, cj) {
    const x0 = M.X0 + ci * TILE, z0 = M.Z0 + cj * TILE, byClass = [[], [], [], []], P = [], R = [], K = [], W2 = []; let n = 0; const S = new Geo();
    const inside = (x, z) => x >= x0 && x < x0 + TILE && z >= z0 && z < z0 + TILE;
    const vtx = (I, x, y, z, u, s, e, hw, c, t, sd, side) => { P.push(x, y, z); R.push(u, s, e, hw); K.push(c, t, sd, side); W2.push(vtx.w ?? SHO[Math.min(3, Math.round(c))], vtx.z ?? 99); return n++; };
    const segs = new Set(); M.rg.near(x0 + TILE / 2, z0 + TILE / 2, TILE / 2 + 2, v => { segs.add(v); }); const list = [...segs].sort((a, b) => a - b); const edges = new Set();
    for (const v of list) {
      const e = M.edges[(v / 4096) | 0], k = v & 4095; const mx = (e.x[k] + e.x[k + 1]) / 2, mz = (e.z[k] + e.z[k + 1]) / 2; if (!inside(mx, mz) || inYard(mx, mz, -1)) continue; edges.add(e);
      const I = byClass[e.c], sd = h01(e.id, 7), ids = [], rt = e.rt, cl = rt ? 1.2 : e.c; let zs = 1e9; if (rt) { const m = along(e, (e.s[k] + e.s[k + 1]) / 2); for (const z of RT.zebras) if (Math.abs(z - m) < Math.abs(zs - m)) zs = z; }
      for (const q of [k, k + 1]) {
        const w = row(e, q), s = e.s[q], ea = s - e.ra, eb = e.L - e.rb - s, en = Math.min(ea, eb), side = eb < ea ? 1 : -1, t = density(e.x[q], e.z[q]) * 1.6; vtx.z = rt && zs < 1e8 ? along(e, s) - zs : 99;
        for (let i = 0; i < 5; i++) { vtx.w = w.u[i] < 0 ? w.wa : w.wb; ids.push(vtx(I, w.x[i], w.y[i], w.z[i], w.u[i], s, en, e.hw, cl, sat(t), sd, side)); } vtx.w = vtx.z = undefined;
      }
      for (let i = 0; i < 4; i++) I.push(ids[i], ids[i + 5], ids[i + 1], ids[i + 1], ids[i + 5], ids[i + 6]);
    }
    // junction surfaces
    for (const N of M.nodes) if (N.arms.length > 1 && inside(N.x, N.z) && !inYard(N.x, N.z)) this.junction(N, vtx, byClass[Math.min(N.c, 3)], P);
    // tar yards of the bus stands, with the same worn edge as the road
    for (const Y of RT.yards) if (inside(Y.x, Y.z)) { const H = 50, g = 1.4, nx = Math.ceil((Y.hw + g) / 2), nz = Math.ceil((Y.hd + g) / 2), ids = [], t = density(Y.x, Y.z) * 1.6; for (let j = 0; j <= nz * 2; j++) for (let i = 0; i <= nx * 2; i++) { const lx = (i / nx - 1) * (Y.hw + g), lz = (j / nz - 1) * (Y.hd + g), x = Y.x + Y.c * lx + Y.s * lz, z = Y.z - Y.s * lx + Y.c * lz; ids.push(vtx(0, x, under(x, z) + LIFT[1] - .004, z, H - Math.min(Y.hw - Math.abs(lx), Y.hd - Math.abs(lz)), 0, -9, H, 1.2, t, .6, 1)); } const W = nx * 2 + 1, I = byClass[1]; for (let j = 0; j < nz * 2; j++) for (let i = 0; i < nx * 2; i++) { const a = ids[j * W + i], b = ids[j * W + i + 1], c = ids[(j + 1) * W + i], d = ids[(j + 1) * W + i + 1]; I.push(a, c, b, b, c, d); } }
    for (const e of edges) this.kerbs(S, e, inside);
    const out = new THREE.Group(), idx = [...byClass[3], ...byClass[2], ...byClass[1], ...byClass[0]];
    if (idx.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(R, 4)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4)); g.setAttribute('aS', new THREE.Float32BufferAttribute(W2, 2)); g.setIndex(n < 65536 ? new THREE.Uint16BufferAttribute(idx, 1) : new THREE.Uint32BufferAttribute(idx, 1)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, this.mat); m.renderOrder = -20; m.receiveShadow = true; m.matrixAutoUpdate = false; out.add(m); }
    if (S.count) { const m = new THREE.Mesh(S.build(), this.smat); m.receiveShadow = true; m.matrixAutoUpdate = false; out.add(m); }
    return out;
  }
  junction(N, vtx, I) {
    const J = junction(N), t = density(N.x, N.z) * 1.6, V = p => vtx(I, p[0], p[1], p[2], p[3], 0, -9, 50, J.jc, t, .6, 1), turn = (p, q) => (p[0] - N.x) * (q[2] - N.z) - (p[2] - N.z) * (q[0] - N.x);
    const c = V(J.c), m = J.ring.length, a = J.ring.map(V); for (let i = 0; i < m; i++) { const j = (i + 1) % m; turn(J.ring[i], J.ring[j]) < 0 ? I.push(c, a[i], a[j]) : I.push(c, a[j], a[i]); }
    for (const [A, B] of J.rims) { const ia = A.map(V), ib = B.map(V); for (let i = 0; i < A.length - 1; i++) turn(A[i], A[i + 1]) < 0 ? I.push(ia[i], ib[i], ia[i + 1], ia[i + 1], ib[i], ib[i + 1]) : I.push(ia[i + 1], ib[i], ia[i], ib[i + 1], ib[i], ia[i + 1]); }
  }
  kerbs(S, e, inside) {
    if (e.c > 1 || e.L < 18) return;
    const strip = (s0, s1, fn) => { for (let k = 0; k < e.n - 1; k++) { const a = Math.max(s0, e.s[k]), b = Math.min(s1, e.s[k + 1]); if (b - a < .05 || !inside((e.x[k] + e.x[k + 1]) / 2, (e.z[k] + e.z[k + 1]) / 2)) continue; const p = (e.x[k] + e.x[k + 1]) / 2, q = (e.z[k] + e.z[k + 1]) / 2; edgeAt(e, a, _a); edgeAt(e, b, _b); const na = nrm(e, k, a), nb = nrm(e, k + 1, b); fn({ ..._a, ...na }, { ..._b, ...nb }, a, b, k); } };
    const at = (p, u, h) => { const x = p.x + p.lx * u, z = p.z + p.lz * u; return [x, Math.max(under(x, z), e.br ? p.y : -99) + h, z]; };
    // footpaths in town
    for (const sd of [1, -1]) strip(e.ra + 1.2, e.L - e.rb - 1.2, (A, B, a, b, k) => {
      const fp = paved(e, k, sd); if (!fp) return; const i = sd * (e.hw + PATH[0]), o = sd * (e.hw + PATH[1]), h = KERB, q = (P, u, y) => at(P, u, y);
      const F = (p0, p1, p2, p3, uv) => sd > 0 ? S.quad(p1, p0, p3, p2, [uv[2], uv[3], uv[0], uv[1], uv[6], uv[7], uv[4], uv[5]]) : S.quad(p0, p1, p2, p3, uv);
      S.mat(L.KERB); F(q(B, i, -.2), q(A, i, -.2), q(A, i, h), q(B, i, h), [b / 2, 0, a / 2, 0, a / 2, 1, b / 2, 1]); F(q(B, i, h), q(A, i, h), q(A, i + sd * .16, h), q(B, i + sd * .16, h), [b / 2, 0, a / 2, 0, a / 2, .5, b / 2, .5]);
      S.mat(fp === 2 ? L.CONCRETE : L.PAVER, fp === 2 ? '#b8b0a0' : '#ffffff'); F(q(B, i + sd * .16, h - .01), q(A, i + sd * .16, h - .01), q(A, o, h - .01), q(B, o, h - .01), [b / 2.4, 0, a / 2.4, 0, a / 2.4, .72, b / 2.4, .72]); S.mat(L.CONCRETE, '#cfc9bb'); F(q(A, o, -.3), q(B, o, -.3), q(B, o, h), q(A, o, h), [a / 3, 0, b / 3, 0, b / 3, .16, a / 3, .16]);
    });
    if (e.c === 0) strip(e.ra + 8, e.L - e.rb - 8, (A, B, a, b) => { const h = MEDIAN[1], w = MEDIAN[0]; S.mat(L.KERB); S.quad(at(A, w, -.1), at(B, w, -.1), at(B, w, h), at(A, w, h), [a / 2, 0, b / 2, 0, b / 2, 1, a / 2, 1]); S.quad(at(B, -w, -.1), at(A, -w, -.1), at(A, -w, h), at(B, -w, h), [b / 2, 0, a / 2, 0, a / 2, 1, b / 2, 1]); S.mat(L.CONCRETE, '#b9a78c'); S.quad(at(A, w, h), at(B, w, h), at(B, -w, h), at(A, -w, h), [a / 3, 0, b / 3, 0, b / 3, .2, a / 3, .2]); });
  }
  update(x, z, budget = 1) {
    const ci = Math.floor((x - M.X0) / TILE), cj = Math.floor((z - M.Z0) / TILE), R = Math.ceil(this.r / TILE), want = [];
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const cx = (ci + i + .5) * TILE + M.X0, cz = (cj + j + .5) * TILE + M.Z0, d = Math.max(Math.abs(cx - x), Math.abs(cz - z)) - TILE / 2; if (d < this.r) want.push([d, ci + i, cj + j]); } want.sort((a, b) => a[0] - b[0]);
    for (const [, a, b] of want) { const k = a + ',' + b; if (this.map.has(k)) continue; if (budget-- <= 0) break; const g = this.build(a, b); this.map.set(k, g); this.group.add(g); }
    if (this.map.size > want.length + 5) for (const [k, g] of this.map) { const [a, b] = k.split(',').map(Number); if (Math.max(Math.abs((a + .5) * TILE + M.X0 - x), Math.abs((b + .5) * TILE + M.Z0 - z)) - TILE / 2 > this.r + 340) { this.group.remove(g); g.children.forEach(m => m.geometry.dispose()); this.map.delete(k); } }
    return budget > 0;
  }
}
// smooth left-hand normal at a polyline vertex
function nrm(e, k, s) { const p = Math.max(0, k - 1), r = Math.min(e.n - 1, k + 1), tx = e.x[r] - e.x[p], tz = e.z[r] - e.z[p], l = Math.hypot(tx, tz) || 1; return Math.abs(e.s[k] - s) < .01 ? { lx: tz / l, lz: -tx / l } : (edgeAt(e, s, _c), { lx: _c.tz, lz: -_c.tx }); }
const _c = {};
