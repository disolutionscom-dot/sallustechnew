// Real people: scanned avatars (Microsoft Rocketbox) in Kerala clothes, moved by motion capture.
// Every body shares one skeleton of 30 bones, so tops, legs, heads and clothes can be mixed freely.
// All matrices of a frame go into one texture; each piece of clothing is one instanced draw per level of detail.
import * as THREE from '../../vendor/three.module.js';
import { common, rep, base, U } from '../world/materials.js';
import { Q as SET } from '../world/materials.js';
import { clamp, lerp, sat, fetchPack } from '../util.js';

export const NB = 30, ROW = 96, B = { pelvis: 0, spine: 1, spine1: 2, chest: 3, neck: 4, head: 5, jaw: 6, lids: 7, lClav: 8, lArm: 9, lFore: 10, lHand: 11, lFing: 12, lTip: 13, lThumb: 14, rClav: 15, rArm: 16, rFore: 17, rHand: 18, rFing: 19, rTip: 20, rThumb: 21, lThigh: 22, lCalf: 23, lFoot: 24, lToe: 25, rThigh: 26, rCalf: 27, rFoot: 28, rToe: 29 };
export const Pack = { ok: false };
// ---------------------------------------------------------------- loading
export async function readPack(src) { let b = src instanceof ArrayBuffer ? src : await fetchPack(src); const u = new Uint8Array(b); if (u[0] === 0x1f && u[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); const d = new DataView(b), n = d.getUint32(4, true); return { H: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), b, o: 8 + n }; }
export async function loadPeople(src) {
  const { H, b, o } = await readPack(src); Pack.H = H; Pack.parent = H.parent; Pack.bp = { m: Float32Array.from(H.bp.m.flat()), f: Float32Array.from(H.bp.f.flat()) }; Pack.clips = {};
  for (const k in H.clips) { const c = H.clips[k]; Pack.clips[k] = { id: k, n: c.n, fps: c.fps, loop: c.loop, sp: c.sp, s: c.s, dur: (c.loop ? c.n : c.n - 1) / c.fps, q: new Int16Array(b, o + c.q, c.n * 120), p: new Float32Array(b, o + c.p, c.n * 3) }; }
  Pack.parts = {}; for (const k in H.parts) { const p = H.parts[k], A = (T, off, n) => new T(b, o + off, n); Pack.parts[k] = { ...p, pos: new THREE.BufferAttribute(A(Int16Array, p.p, p.n * 4), 4, true), nor: new THREE.BufferAttribute(A(Int8Array, p.nr, p.n * 4), 4, false), uv: new THREE.BufferAttribute(A(Uint16Array, p.u, p.n * 2), 2, true), bi: new THREE.BufferAttribute(A(Uint8Array, p.j, p.n * 4), 4, false), bw: new THREE.BufferAttribute(A(Uint8Array, p.w, p.n * 4), 4, true), idx: p.l.map(([i, n]) => new THREE.BufferAttribute(A(p.n < 65536 ? Uint16Array : Uint32Array, i, n), 1)) }; }
  const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.colorSpace = THREE.SRGBColorSpace; white.needsUpdate = true; Pack.tex = { '': white };
  await Promise.all(Object.keys(H.tex).map(async k => { const [i, n] = H.tex[k], im = new Image(), url = URL.createObjectURL(new Blob([new Uint8Array(b, o + i, n)], { type: 'image/webp' })); im.src = url; await im.decode().catch(() => new Promise((r, j) => { im.onload = r; im.onerror = j; })); let s = im; const t = new THREE.Texture(s); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.premultiplyAlpha = false; t.anisotropy = 4; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; Pack.tex[k] = t; }));
  Pack.ok = true; return Pack;
}

// ---------------------------------------------------------------- motion
// q: 30 local quaternions, p: hips
export class Pose { constructor() { this.q = new Float32Array(120); this.p = new Float32Array(3); for (let i = 3; i < 120; i += 4) this.q[i] = 1; } copy(o) { this.q.set(o.q); this.p.set(o.p); return this; } }
export function sample(c, t, out) { let f = t * c.fps, n = c.n; if (c.loop) { f = ((f % n) + n) % n; } else f = clamp(f, 0, n - 1.001); const i = Math.floor(f), j = c.loop ? (i + 1) % n : Math.min(n - 1, i + 1), k = f - i, a = i * 120, b = j * 120, Q = c.q, o = out.q, m = 1 - k; for (let e = 0; e < 120; e += 4) { const x = Q[a + e] * m + Q[b + e] * k, y = Q[a + e + 1] * m + Q[b + e + 1] * k, z = Q[a + e + 2] * m + Q[b + e + 2] * k, w = Q[a + e + 3] * m + Q[b + e + 3] * k, l = 1 / Math.sqrt(x * x + y * y + z * z + w * w || 1); o[e] = x * l; o[e + 1] = y * l; o[e + 2] = z * l; o[e + 3] = w * l; } const P = c.p; for (let e = 0; e < 3; e++) out.p[e] = P[i * 3 + e] * m + P[j * 3 + e] * k; return out; }
// blend b into a by w, for the bones the mask allows
export function blend(a, b, w, mask = null, hips = true) { if (w <= 0) return a; const A = a.q, B_ = b.q; for (let e = 0, i = 0; e < 120; e += 4, i++) { let k = mask ? w * mask[i] : w; if (k <= 0) continue; const s = A[e] * B_[e] + A[e + 1] * B_[e + 1] + A[e + 2] * B_[e + 2] + A[e + 3] * B_[e + 3] < 0 ? -k : k, m = 1 - k, x = A[e] * m + B_[e] * s, y = A[e + 1] * m + B_[e + 1] * s, z = A[e + 2] * m + B_[e + 2] * s, q = A[e + 3] * m + B_[e + 3] * s, l = 1 / Math.sqrt(x * x + y * y + z * z + q * q || 1); A[e] = x * l; A[e + 1] = y * l; A[e + 2] = z * l; A[e + 3] = q * l; } if (hips) for (let e = 0; e < 3; e++) a.p[e] += (b.p[e] - a.p[e]) * w; return a; }
const maskOf = o => { const m = new Float32Array(NB); for (const k in o) for (const i of k.split(',')) m[B[i]] = o[k]; return m; }, ARMS = 'lClav,lArm,lFore,lHand,lFing,lTip,lThumb,rClav,rArm,rFore,rHand,rFing,rTip,rThumb';
export const MASK = { upper: maskOf({ spine: .25, spine1: .55, chest: .85, neck: 1, head: 1, [ARMS]: 1 }), arms: maskOf({ chest: .4, [ARMS]: 1 }), right: maskOf({ rClav: .7, 'rArm,rFore,rHand,rFing,rTip,rThumb': 1 }), left: maskOf({ lClav: .7, 'lArm,lFore,lHand,lFing,lTip,lThumb': 1 }), head: maskOf({ neck: .5, head: 1 }), gripR: maskOf({ 'rFing,rTip,rThumb': 1 }) };
// turn one bone by small angles, in the body's own axes: x nods, y looks left, z tilts
export function turn(p, i, rx, ry, rz) { const cx = Math.cos(rx / 2), sx = Math.sin(rx / 2), cy = Math.cos(ry / 2), sy = Math.sin(ry / 2), cz = Math.cos(rz / 2), sz = Math.sin(rz / 2), x = sx * cy * cz + cx * sy * sz, y = cx * sy * cz - sx * cy * sz, z = cx * cy * sz + sx * sy * cz, w = cx * cy * cz - sx * sy * sz, q = p.q, e = i * 4, X = q[e], Y = q[e + 1], Z = q[e + 2], W = q[e + 3]; q[e] = w * X + x * W + y * Z - z * Y; q[e + 1] = w * Y - x * Z + y * W + z * X; q[e + 2] = w * Z + x * Y - y * X + z * W; q[e + 3] = w * W - x * X - y * Y - z * Z; }
const WQ = new Float32Array(120), WP = new Float32Array(90);
// place a body in the world and write its 30 matrices (three rows each) into arr at o. root: 4x4 column-major or null, h: heading
export function solve(pose, sk, x, y, z, h, s, arr, o, root = null, joints = null) {
  const bp = Pack.bp[sk], par = Pack.parent, q = pose.q; for (let i = 0; i < NB; i++) { const e = i * 4, p = par[i]; if (p < 0) { WQ[0] = q[0]; WQ[1] = q[1]; WQ[2] = q[2]; WQ[3] = q[3]; WP[0] = pose.p[0]; WP[1] = pose.p[1]; WP[2] = pose.p[2]; continue; } const f = p * 4, ax = WQ[f], ay = WQ[f + 1], az = WQ[f + 2], aw = WQ[f + 3], bx = q[e], by = q[e + 1], bz = q[e + 2], bw = q[e + 3]; WQ[e] = aw * bx + ax * bw + ay * bz - az * by; WQ[e + 1] = aw * by - ax * bz + ay * bw + az * bx; WQ[e + 2] = aw * bz + ax * by - ay * bx + az * bw; WQ[e + 3] = aw * bw - ax * bx - ay * by - az * bz; const vx = bp[i * 3] - bp[p * 3], vy = bp[i * 3 + 1] - bp[p * 3 + 1], vz = bp[i * 3 + 2] - bp[p * 3 + 2], tx = 2 * (ay * vz - az * vy), ty = 2 * (az * vx - ax * vz), tz = 2 * (ax * vy - ay * vx); WP[i * 3] = WP[p * 3] + vx + aw * tx + ay * tz - az * ty; WP[i * 3 + 1] = WP[p * 3 + 1] + vy + aw * ty + az * tx - ax * tz; WP[i * 3 + 2] = WP[p * 3 + 2] + vz + aw * tz + ax * ty - ay * tx; }
  let a, b, c, d, e2, f2, g, h2, i2; if (root) { a = root[0]; b = root[4]; c = root[8]; d = root[1]; e2 = root[5]; f2 = root[9]; g = root[2]; h2 = root[6]; i2 = root[10]; x = root[12]; y = root[13]; z = root[14]; } else { const C = Math.cos(h) * s, S = Math.sin(h) * s; a = C; b = 0; c = S; d = 0; e2 = s; f2 = 0; g = -S; h2 = 0; i2 = C; }
  for (let i = 0; i < NB; i++) { const k = i * 4, X = WQ[k], Y = WQ[k + 1], Z = WQ[k + 2], W = WQ[k + 3], r0 = 1 - 2 * (Y * Y + Z * Z), r1 = 2 * (X * Y - W * Z), r2 = 2 * (X * Z + W * Y), r3 = 2 * (X * Y + W * Z), r4 = 1 - 2 * (X * X + Z * Z), r5 = 2 * (Y * Z - W * X), r6 = 2 * (X * Z - W * Y), r7 = 2 * (Y * Z + W * X), r8 = 1 - 2 * (X * X + Y * Y), bx = bp[i * 3], by = bp[i * 3 + 1], bz = bp[i * 3 + 2], px = WP[i * 3] - (r0 * bx + r1 * by + r2 * bz), py = WP[i * 3 + 1] - (r3 * bx + r4 * by + r5 * bz), pz = WP[i * 3 + 2] - (r6 * bx + r7 * by + r8 * bz), O = o + i * 12;
    arr[O] = a * r0 + b * r3 + c * r6; arr[O + 1] = a * r1 + b * r4 + c * r7; arr[O + 2] = a * r2 + b * r5 + c * r8; arr[O + 3] = a * px + b * py + c * pz + x; arr[O + 4] = d * r0 + e2 * r3 + f2 * r6; arr[O + 5] = d * r1 + e2 * r4 + f2 * r7; arr[O + 6] = d * r2 + e2 * r5 + f2 * r8; arr[O + 7] = d * px + e2 * py + f2 * pz + y; arr[O + 8] = g * r0 + h2 * r3 + i2 * r6; arr[O + 9] = g * r1 + h2 * r4 + i2 * r7; arr[O + 10] = g * r2 + h2 * r5 + i2 * r8; arr[O + 11] = g * px + h2 * py + i2 * pz + z; }
  if (joints) for (const j of joints) { const O = o + j.b * 12, v = j.at, m = j.m.elements; const [vx, vy, vz] = v; for (let r = 0; r < 3; r++) { m[r] = arr[O + r * 4]; m[r + 4] = arr[O + r * 4 + 1]; m[r + 8] = arr[O + r * 4 + 2]; m[r + 12] = arr[O + r * 4] * vx + arr[O + r * 4 + 1] * vy + arr[O + r * 4 + 2] * vz + arr[O + r * 4 + 3]; } m[3] = m[7] = m[11] = 0; m[15] = 1; }
}

// ---------------------------------------------------------------- drawing
const SKIN = `mat4 bone(int i){ int r=int(iRow+.5); vec4 a=texelFetch(tBn,ivec2(i*3,r),0), b=texelFetch(tBn,ivec2(i*3+1,r),0), c=texelFetch(tBn,ivec2(i*3+2,r),0); return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.); }`;
const VPARS = `attribute vec4 aN; attribute vec4 bI; attribute vec4 bW; attribute float iRow; uniform highp sampler2D tBn; ${SKIN}`;
const VSKIN = `mat4 sk=bone(int(bI.x))*bW.x; if(bW.y>0.) sk+=bone(int(bI.y))*bW.y; if(bW.z>0.) sk+=bone(int(bI.z))*bW.z; if(bW.w>0.) sk+=bone(int(bI.w))*bW.w;`;
// stout people carry it round the middle
const FAT = `{ float ft=texelFetch(tBn,ivec2(90,int(iRow+.5)),0).a; vec3 q=position.xyz*2.2; float bl=exp(-pow((q.y-1.13)/.17,2.))*step(abs(q.x),.24)+.35*exp(-pow((q.y-.92)/.16,2.))*step(abs(q.x),.24); transformed+=vec3(aN.x/127.*.55,0.,max(aN.z/127.,-.25))*bl*ft*.11; }`;
export function peopleMat(map, tBn) {
  const m = base({ map, roughness: .8, envMapIntensity: .55, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
  m.onBeforeCompile = sh => {
    common(sh); sh.uniforms.tBn = { value: tBn };
    sh.vertexShader = rep(sh.vertexShader, '#include <common>', `#include <common>\n${VPARS} flat varying vec4 vSk, vTa, vTb, vBa, vBb, vHc; varying float vKd, vAo; varying vec2 vG;`);
    sh.vertexShader = rep(sh.vertexShader, '#include <beginnormal_vertex>', `${VSKIN} vec3 objectNormal=normalize(mat3(sk)*(aN.xyz/127.)); vKd=aN.w; vAo=position4.w; vG=uv; { int r=int(iRow+.5); vSk=texelFetch(tBn,ivec2(90,r),0); vTa=texelFetch(tBn,ivec2(91,r),0); vTb=texelFetch(tBn,ivec2(92,r),0); vBa=texelFetch(tBn,ivec2(93,r),0); vBb=texelFetch(tBn,ivec2(94,r),0); vHc=texelFetch(tBn,ivec2(95,r),0); }`);
    sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', `vec3 transformed=position.xyz*2.2; ${FAT} transformed=(sk*vec4(transformed,1.)).xyz;`).replace('void main() {', 'attribute vec4 position4;\nvoid main() {');
    let f = sh.fragmentShader; f = rep(f, '#include <common>', `#include <common>\nflat varying vec4 vSk, vTa, vTb, vBa, vBb, vHc; varying float vKd, vAo; varying vec2 vG; uniform float uWet,uNight;
      float bnd(float x,float a,float b){ float w=fwidth(x)*.75+1e-5; return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x)); }
      float per(float x,float p,float w){ float q=x/p, f=fwidth(q); return f>.6?w/p:clamp((w/p*.5-abs(fract(q)-.5))/max(f,1e-4)+.5,0.,1.); }
      // 1 lungi checks, 2 kasavu, 3 thin coloured border, 4 saree with border and buds, 5 stripes, 6 fine checks, 7 broad checks
      vec3 weave(vec3 a,vec3 b,float k,vec2 u){ k=floor(k+.5); vec3 c=a; if(k<.5) return c;
        if(k<1.5){ float x=per(u.x,.16,.055), y=per(u.y,.16,.055), p=per(u.x+.04,.16,.008), q=per(u.y+.04,.16,.008); c=mix(c,b,.5*x+.5*y); c=mix(c,vec3(.9,.88,.8),.55*max(p,q)); }
        else if(k<2.5){ float h=max(bnd(u.y,.012,.05),bnd(u.y,.058,.063)); h=max(h,bnd(u.x,.0,.028)*step(.02,u.y)); c=mix(c,b,h); }
        else if(k<3.5){ float h=bnd(u.y,.016,.034); h=max(h,bnd(u.x,.008,.018)); c=mix(c,b,h); }
        else if(k<4.5){ float h=max(bnd(u.y,.0,.075),bnd(u.y,.085,.092)); vec2 g=u/.11; g.x+=.5*mod(floor(g.y),2.); vec2 z=fract(g)-.5; float d=smoothstep(.13,.09,length(z*vec2(1.,.8)))*(1.-smoothstep(.3,.8,fwidth(g.x)+fwidth(g.y))); c=mix(c,b,max(h,d*.85)); }
        else if(k<5.5) c=mix(c,b,per(u.x,.045,.012)); else if(k<6.5) c=mix(c,b,.5*per(u.x,.035,.010)+.5*per(u.y,.035,.010)); else c=mix(c,b,.5*per(u.x,.085,.036)+.5*per(u.y,.085,.036)); return c; }
      vec4 gM;`);
    f = rep(f, '#include <map_fragment>', `gM=texture2D(map,vG); float kd=floor(vKd+.5); vec3 tx=gM.rgb; float wC=clamp((gM.a-.75)*4.,0.,1.), wS=clamp((.75-gM.a)*4.,0.,1.);
      if(kd>4.5&&kd<5.5){ if(gM.a<.42) discard; tx=mix(tx,tx*vHc.rgb*4.,step(vHc.a,.5)); }
      else if(kd>2.5){ vec2 u=vG*4.; tx=kd<3.5?weave(vBa.rgb,vBb.rgb,vBa.a,u):kd<4.5?weave(vTa.rgb,vTb.rgb,vTa.a>4.5?vTa.a:0.,u):weave(vTb.rgb,vBb.rgb,vTb.a,u); tx*=mix(.42,1.,vAo)*(.94+.06*sin(u.x*900.)*(1.-smoothstep(.2,.9,fwidth(u.x*900.)))); if(!gl_FrontFacing) tx*=.62; }
      else if(kd>1.5){ tx=mix(tx,tx*vSk.rgb,wS); tx=mix(tx,tx*vHc.rgb*(vHc.a>.5?1.:1.),wC); }
      else if(kd>.5) tx=mix(mix(tx,tx*vSk.rgb,wS),tx*weave(vBa.rgb,vBb.rgb,vBa.a>4.5?vBa.a:0.,vG*vec2(1.7,1.7)),wC);
      else tx=mix(mix(tx,tx*vSk.rgb,wS),tx*weave(vTa.rgb,vTb.rgb,vTa.a>4.5?vTa.a:0.,vG*vec2(1.7,1.7)),wC);
      diffuseColor.rgb*=tx*(1.-uWet*.18);`);
    if (SET.std) f = rep(f, '#include <roughnessmap_fragment>', 'float roughnessFactor=mix(kd>2.5?.92:.86,.60,clamp((.75-gM.a)*4.,0.,1.)*step(kd,2.5)); roughnessFactor=mix(roughnessFactor,.4,uWet*.6);');
    // a little light through ears and fingers, and lamplight at night
    f = rep(f, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.62,.45)*(.035*clamp((.75-gM.a)*4.,0.,1.)+uNight*.10);');
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'folk' + SET.std; return m;
}
const depthMat = tBn => { const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = sh => { sh.uniforms.tBn = { value: tBn }; sh.vertexShader = rep(sh.vertexShader, '#include <common>', `#include <common>\n${VPARS}`); sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', `${VSKIN} vec3 transformed=position.xyz*2.2; ${FAT} transformed=(sk*vec4(transformed,1.)).xyz;`); }; m.customProgramCacheKey = () => 'folkd'; return m; };

export class Bodies {
  constructor(scene, q) {
    this.scene = scene; this.q = q; this.max = q.post ? 160 : q.shadow ? 112 : 80; this.arr = new Float32Array(ROW * 4 * this.max); this.tex = new THREE.DataTexture(this.arr, ROW, this.max, THREE.RGBAFormat, THREE.FloatType); this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter; this.tex.generateMipmaps = false; this.tex.needsUpdate = true; this.mats = {}; this.dep = depthMat(this.tex); this.draws = {}; this.n = 0; this.far = q.post ? [11, 34] : q.std ? [7, 22] : [4.5, 15];
  }
  mesh(k, l) { const id = k + l; let d = this.draws[id]; if (d) return d; const p = Pack.parts[k], g = new THREE.InstancedBufferGeometry(), cap = this.max, row = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1); row.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', p.pos); g.setAttribute('position4', p.pos); g.setAttribute('normal', p.nor); g.setAttribute('aN', p.nor); g.setAttribute('uv', p.uv); g.setAttribute('bI', p.bi); g.setAttribute('bW', p.bw); g.setAttribute('iRow', row); g.setIndex(p.idx[l]); g.instanceCount = 0; const mat = this.mats[p.tex] || (this.mats[p.tex] = peopleMat(Pack.tex[p.tex], this.tex)), m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.customDepthMaterial = this.dep; m.castShadow = l < 2 && this.q.shadow > 0; m.receiveShadow = l < 2; if (!(this.q.reflect >= .45)) m.layers.set(2); this.scene.add(m); return this.draws[id] = { m, g, row, n: 0 }; }
  begin() { this.n = 0; for (const k in this.draws) this.draws[k].n = 0; }
  // returns the float offset of a fresh row, or -1 when full
  row() { return this.n < this.max ? this.n++ * ROW * 4 : -1; }
  // the look of a person: colours after the matrices, then one entry per garment
  put(o, L, lod) { const a = this.arr, r = o / (ROW * 4); a.set(L.col, o + 360); for (const k of L.parts) { const d = this.mesh(k, lod); d.row.array[d.n++] = r; } }
  end() { for (const k in this.draws) { const d = this.draws[k]; d.g.instanceCount = d.n; d.m.visible = d.n > 0; if (d.n) { d.row.clearUpdateRanges(); d.row.addUpdateRange(0, d.n); d.row.needsUpdate = true; } } if (this.n) this.tex.needsUpdate = true; }
}
