// Ground: laterite soil, undergrowth, sand and rock blended by the real coastline and town density.
import * as THREE from '../../vendor/three.module.js';
import M, { ground } from './map.js';
import { SIZE, tile } from './top.js';
import { T } from './textures.js';
import { U, Q, common, rep, base, DNRM } from './materials.js';

export function fieldTextures() {
  const mk = (d, nx, nz) => { const t = new THREE.DataTexture(d, nx, nz, THREE.RedFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  T.sd = mk(new Uint8Array(M.SDraw), M.sdm.nx, M.sdm.nz); T.sea = mk(new Uint8Array(M.SEA), M.sea.nx, M.sea.nz); T.den = mk(new Uint8Array(M.DEN), M.g.nx, M.g.nz); T.cl = mk(new Uint8Array(M.CL), M.g.nx, M.g.nz);
}
// GLSL lookups shared by ground and water
export const FIELD = () => `uniform sampler2D tSD,tSea,tDen; vec2 org(vec2 w){ return w-vec2(${M.X0.toFixed(1)},${M.Z0.toFixed(1)}); }
float shoreD(vec2 w){ float v=(texture2D(tSD,org(w)/vec2(${(M.sdm.nx * 16).toFixed(1)},${(M.sdm.nz * 16).toFixed(1)})).r*255.-128.)/127.; return sign(v)*v*v*254.; }
float seaD(vec2 w){ return texture2D(tSea,org(w)/vec2(${(M.sea.nx * 32).toFixed(1)},${(M.sea.nz * 32).toFixed(1)})).r*1020.; }
float dens(vec2 w){ return texture2D(tDen,org(w)/vec2(${(M.g.nx * 32).toFixed(1)},${(M.g.nz * 32).toFixed(1)})).r; }`;
export const fieldU = sh => { sh.uniforms.tSD = { value: T.sd }; sh.uniforms.tSea = { value: T.sea }; sh.uniforms.tDen = { value: T.den }; };

export function terrainMaterial(far = false) {
  const m = base({ envMapIntensity: .6 });
  m.onBeforeCompile = sh => {
    common(sh); fieldU(sh); sh.uniforms.tG = { value: T.gnd }; sh.uniforms.tGN = { value: T.gndN }; sh.uniforms.tN = { value: T.noise }; if (!far) { sh.uniforms.tArr = { value: T.arr }; sh.uniforms.tArrN = { value: T.arrN }; }
    sh.vertexShader = rep(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vNw;'); sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvW=position; vNw=normal;');
    let f = sh.fragmentShader;
    f = rep(f, '#include <common>', `#include <common>\nuniform mediump sampler2DArray tG,tGN;${far ? '' : ' uniform mediump sampler2DArray tArr,tArrN;'} uniform sampler2D tN; uniform float uWet,uTime; varying vec3 vW; varying vec3 vNw; ${FIELD()} ${DNRM} vec4 gG; vec3 gN; float gR;
      // sample with the tile-sized blotches divided out, so repeats do not show from a distance
      vec4 TG(vec2 u,float l){ vec4 t=texture(tG,vec3(u,l)); ${Q.std ? 'vec3 lo=textureLod(tG,vec3(u,l),'+(Math.log2(Q.tex||512)-3.2).toFixed(1)+').rgb, mn=textureLod(tG,vec3(u,l),12.).rgb; t.rgb*=mix(vec3(1.),mn/max(lo,vec3(.004)),.85);' : ''} return t; }`);
    f = rep(f, '#include <color_fragment>', `
      vec2 w=vW.xz, wv=w+(texture2D(tN,w/9.1).ra-.5)*1.7; float n1=texture2D(tN,wv/61.).r, n2=texture2D(tN,w/13.7).a, n3=texture2D(tN,w/260.).r; float sd=shoreD(w), se=seaD(w), dn=dens(w); float up=normalize(vNw).y;
      float coast=smoothstep(330.,250.,se); float sand=coast*smoothstep(104.,58.,sd+(n1-.5)*46.); float rock=smoothstep(.86,.70,up+(n2-.5)*.1); sand*=1.-rock;
      float soil=smoothstep(.46,.66,n1*.62+n2*.38+dn*.24-.05); soil=max(soil,smoothstep(.62,1.,dn)*.6);
      vec2 wq=mat2(.788,.616,-.616,.788)*w; float bq=smoothstep(.36,.64,texture2D(tN,w/23.3).r); vec4 a=mix(TG(w/4.6,2.),TG(wq/7.9+.37,2.),bq), b=mix(TG(w/3.7,1.),TG(wq/6.1+.21,1.),bq), c=mix(TG(w/5.3,3.),TG(wq/8.3+.5,3.),bq), r=texture(tG,vec3((abs(vNw.x)>abs(vNw.z)?vW.zy:vW.xy)/6.5,4.));
      ${far ? 'a.rgb=mix(a.rgb,vec3(.07,.115,.035),.55); soil*=.45;' : ''}
      a.rgb*=mix(.72,1.28,n3)*mix(vec3(1.),vec3(1.25,1.12,.8),smoothstep(.5,.8,texture2D(tN,w/91.).a)*.6);
      gG=mix(a,b,soil); float town=smoothstep(.2,.5,dn+(n1-.5)*.34+(n2-.5)*.16); vec3 yard=mix(b.rgb*vec3(.95,.98,1.),vec3(dot(c.rgb,vec3(.34)))*vec3(.50,.44,.365),.42); yard=mix(yard,a.rgb*1.05,smoothstep(.44,.62,texture2D(tN,wv/19.).b*.6+n2*.4)*.72); gG=mix(gG,vec4(yard,.93),town*.9); gG=mix(gG,c,sand); gG=mix(gG,r,rock);
      ${far ? '' : '// loose stones on bare ground, from the gravel photograph\n      float peb=smoothstep(.50,.72,texture2D(tN,wv/23.).g*.65+n2*.35)*max(town,soil*.8)*(1.-sand)*(1.-rock); gG.rgb*=mix(vec3(1.),.34+texture(tArr,vec3(w/4.3,27.)).rgb*3.0,peb);'}
      float wl=coast*smoothstep(26.+sin(uTime*.45+w.x*.02)*5.,5.,sd)*(1.-rock); gG.rgb*=mix(1.,.46,wl); gG.rgb*=.86+.28*n2; gG.rgb*=1.-uWet*.34*(1.-sand*.4);
      float uw=smoothstep(.04,-.22,vW.y)*step(sd,6.); gR=mix(gG.a,.2,wl*.92); gR=mix(gR,.3,uWet*smoothstep(.52,.7,n2)*(1.-sand)); gR=mix(gR,.94,uw);
      if(uw>0.){ float ca=texture2D(tN,w*.11+uTime*vec2(.019,.011)).r, cb=texture2D(tN,w*.093-uTime*vec2(.013,.021)).r; gG.rgb*=1.+uw*coast*pow(max(0.,1.-abs(ca-cb)*3.2),6.)*.55*exp(vW.y*.45); }
      diffuseColor.rgb*=gG.rgb;
      ${Q.nrm && !far ? (Q.nrm > 1 ? 'gN=mix(mix(mix(texture(tGN,vec3(w/4.6,2.)).xyz,texture(tGN,vec3(wq/7.9+.37,2.)).xyz,bq),texture(tGN,vec3(w/3.7,1.)).xyz,max(soil,town)),texture(tGN,vec3(w/5.3,3.)).xyz,sand)*2.-1.; gN.xy+=(texture(tArrN,vec3(w/4.3,27.)).xy*2.-1.)*peb*.9;'
        : 'gN=mix(texture(tGN,vec3(w/3.7,1.)).xyz,texture(tGN,vec3(w/5.3,3.)).xyz,sand)*2.-1.;') + ' gN.xy*=1.45; gN=normalize(mix(gN,vec3(0.,0.,1.),max(wl*.9,uw)));' : ''}`);
    if (Q.std) f = rep(f, '#include <roughnessmap_fragment>', 'float roughnessFactor=gR;');
    if (Q.nrm && !far) f = rep(f, '#include <normal_fragment_maps>', 'normal=dnrm(normal,-vViewPosition,vW.xz*vec2(1.,-1.),vec3(gN.x,-gN.y,gN.z));');
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'terr' + far + Q.std + Q.nrm; return m;
}

export class Terrain {
  constructor(scene, q) {
    this.scene = scene; this.r = q.terrain; this.map = new Map(); this.mat = terrainMaterial(); this.queue = []; this.group = new THREE.Group(); scene.add(this.group);
    // Coarse mesh of the whole district for the distance
    const n = 150, S = 17600, x0 = -9200, z0 = -9200, g = new THREE.BufferGeometry(), P = new Float32Array((n + 1) ** 2 * 3), N = new Float32Array(P.length), I = []; let k = 0;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = x0 + S * i / n, z = z0 + S * j / n, h = ground(x, z); P[k] = x; P[k + 1] = h > .5 ? h - 1.6 : h - 3; P[k + 2] = z; const a = ground(x - 40, z) - ground(x + 40, z), b = ground(x, z - 40) - ground(x, z + 40), l = Math.hypot(a, b, 80); N[k] = a / l; N[k + 1] = 80 / l; N[k + 2] = b / l; k += 3; }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(I); const far = new THREE.Mesh(g, terrainMaterial(true)); far.renderOrder = -31; far.frustumCulled = false; far.receiveShadow = false; scene.add(far);
  }
  build(ci, cj) {
    const { x0, z0, n, st, W, H } = tile(ci, cj);
    const V = (n + 1) ** 2, P = new Float32Array(V * 3), N = new Float32Array(V * 3), I = new Uint16Array(n * n * 6); let k = 0, q = 0;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++, k += 3) { const c = (j + 1) * W + i + 1, a = H[c - 1] - H[c + 1], b = H[c - W] - H[c + W], l = Math.hypot(a, b, 2 * st); P[k] = x0 + i * st; P[k + 1] = H[c]; P[k + 2] = z0 + j * st; N[k] = a / l; N[k + 1] = 2 * st / l; N[k + 2] = b / l; }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; I[q++] = a; I[q++] = a + n + 1; I[q++] = a + 1; I[q++] = a + 1; I[q++] = a + n + 1; I[q++] = a + n + 2; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, this.mat); m.renderOrder = -30; m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
  update(x, z, budget = 2) {
    const ci = Math.floor((x - M.X0) / SIZE), cj = Math.floor((z - M.Z0) / SIZE), R = Math.ceil(this.r / SIZE), want = [];
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = Math.hypot((ci + i + .5) * SIZE + M.X0 - x, (cj + j + .5) * SIZE + M.Z0 - z); if (d < this.r + 160) want.push([d, ci + i, cj + j]); }
    want.sort((a, b) => a[0] - b[0]); for (const [d, a, b] of want) { const k = a + ',' + b; if (this.map.has(k)) continue; if (budget-- <= 0) break; const m = this.build(a, b); this.map.set(k, m); this.group.add(m); }
    if (this.map.size > want.length + 24) for (const [k, m] of this.map) { const [a, b] = k.split(',').map(Number); if (Math.hypot((a + .5) * SIZE + M.X0 - x, (b + .5) * SIZE + M.Z0 - z) > this.r + 520) { this.group.remove(m); m.geometry.dispose(); this.map.delete(k); } }
    return budget > 0;
  }
}
