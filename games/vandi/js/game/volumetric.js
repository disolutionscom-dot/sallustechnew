// Light you can see in the air: soft sun shafts slanting down through the palms and trees,
// and a cone of light ahead of every headlamp that is switched on. Both are a few additive sheets, no screen passes.
import * as THREE from '../../vendor/three.module.js';
import { U } from '../world/materials.js';
import { TREE_KEYS } from '../world/flora.js';
import { ground } from '../world/map.js';
import { hyp, clamp } from '../util.js';

const F = 12, PALM = { palmA: 1, palmB: 1, areca: 1 };
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };

export class Volumetric {
  constructor(G) { this.G = G; this.shaftMax = !G.q.std ? 0 : G.q.water ? 40 : 24; if (this.shaftMax) this.shafts(); this.cones(); this.last = { x: 1e9, z: 1e9, n: 0 }; }
  shafts() {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 1); q.translate(0, .5, 0); g.index = q.index; g.setAttribute('position', q.attributes.position);
    this.top = new THREE.InstancedBufferAttribute(new Float32Array(this.shaftMax * 3), 3); this.dim = new THREE.InstancedBufferAttribute(new Float32Array(this.shaftMax * 3), 3); this.top.setUsage(THREE.DynamicDrawUsage); this.dim.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iTop', this.top); g.setAttribute('iDim', this.dim); g.instanceCount = 0;
    this.sm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uSun: U.uSunDir, uTime: U.uTime, col: { value: new THREE.Color() } },
      vertexShader: `attribute vec3 iTop, iDim; uniform vec3 uSun; varying vec2 v; varying float vF, vS;
        void main(){ vec3 sd=normalize(vec3(uSun.x,max(uSun.y,.62),uSun.z)), ax=-sd; vec3 p=iTop+ax*(position.y*iDim.y); vec3 tc=cameraPosition-p; float dist=length(tc); tc/=dist;
          vec3 side=normalize(cross(ax,tc)); p+=side*position.x*iDim.x*(.55+.75*position.y); v=vec2(position.x,position.y); vS=iDim.z;
          float fwd=max(dot(-tc,sd),0.), end=1.-abs(dot(tc,ax)); vF=(.55+.45*fwd*fwd*fwd)*smoothstep(0.,.1,end)*smoothstep(2.5,8.,dist)*(1.-smoothstep(34.,52.,dist));
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `uniform vec3 col; uniform float uTime; varying vec2 v; varying float vF, vS;
        void main(){ float across=exp(-v.x*v.x*3.6)*(1.-v.x*v.x), along=smoothstep(0.,.16,v.y)*(1.-smoothstep(.45,1.,v.y));
          float w=sin(v.x*8.+vS*40.+sin(v.y*3.-uTime*.3+vS*9.)*.7)*sin(v.x*3.4-vS*17.+uTime*.17), ray=.22+1.5*w*w;
          gl_FragColor=vec4(col*(across*along*ray*vF),1.); }` });
    const m = this.sh = new THREE.Mesh(g, this.sm); m.frustumCulled = false; m.renderOrder = 9; m.layers.set(2); m.visible = false; this.G.S.add(m);
  }
  // one shaft beside each tree around the camera (the same trees always get the same shafts)
  place(cx, cz) {
    const found = [];
    for (const c of this.G.world.cells.values()) {
      if (Math.abs(c.cx - cx) > 118 || Math.abs(c.cz - cz) > 118) continue;
      for (const k of TREE_KEYS) {
        const a = c.L[k]; if (!a || k === 'banana') continue;
        for (let i = 0; i < a.length; i += F) { const x = a[i], z = a[i + 2], d = hyp(x - cx, z - cz); if (d > 52) continue; const h = hash(x, z); if (h > (PALM[k] ? .62 : .4)) continue; found.push([d, x, a[i + 1], z, a[i + 5] || 1, k, h]); }
      }
    }
    found.sort((a, b) => a[0] - b[0]); const n = Math.min(found.length, this.shaftMax), T = this.top.array, D = this.dim.array, s = U.uSunDir.value, L = hyp(s.x, s.z) || 1, px = -s.z / L, pz = s.x / L;
    for (let i = 0; i < n; i++) {
      const [, x, y, z, sy, k, h] = found[i], h2 = hash(z, x), off = (h2 < .5 ? -1 : 1) * (1 + 2.2 * hash(x + 7, z - 3)), top = y + (PALM[k] ? 9.5 : 6.8) * sy, fall = top - ground(x, z);
      T[i * 3] = x + px * off; T[i * 3 + 1] = top; T[i * 3 + 2] = z + pz * off; D[i * 3] = .9 + 1.4 * h2; D[i * 3 + 1] = Math.min(24, fall / Math.max(s.y, .62)); D[i * 3 + 2] = h;
    }
    this.sh.geometry.instanceCount = n; this.top.needsUpdate = this.dim.needsUpdate = true;
  }
  // headlamps: a sheet of light along each beam that always turns to face you, plus a soft glare when a lamp points your way
  cones() {
    this.nc = this.G.q.std ? 60 : 24; const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 1); q.translate(0, .5, 0); g.index = q.index; g.setAttribute('position', q.attributes.position);
    const at = () => { const a = new THREE.InstancedBufferAttribute(new Float32Array(this.nc * 3), 3); a.setUsage(THREE.DynamicDrawUsage); return a; }; this.bp = at(); this.ba = at(); this.bd = at(); g.setAttribute('iPos', this.bp); g.setAttribute('iAxis', this.ba); g.setAttribute('iDim', this.bd); g.instanceCount = 0;
    this.cm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 0 } },
      vertexShader: `attribute vec3 iPos, iAxis, iDim; varying vec2 v; varying float vF, vHalo;
        void main(){ vHalo=iDim.z; vec3 tc=cameraPosition-iPos; float d0=length(tc);
          if(iDim.z>.5){ vec3 n=tc/d0; float face=max(dot(n,iAxis),0.); vF=pow(face,6.)*(1.-smoothstep(70.,110.,d0))*smoothstep(1.5,4.,d0); v=vec2(position.x,position.y*2.-1.);
            vec4 mv=viewMatrix*vec4(iPos+n*.25,1.); mv.xy+=v*iDim.x*(1.+d0*.012); gl_Position=projectionMatrix*mv; return; }
          vec3 p=iPos+iAxis*(position.y*iDim.x); tc=cameraPosition-p; float d=length(tc); tc/=d; vec3 side=normalize(cross(iAxis,tc)); p+=side*position.x*mix(.09,iDim.y,position.y);
          v=position.xy; float end=1.-abs(dot(tc,iAxis)); vF=smoothstep(0.,.06,end)*smoothstep(1.,4.,d)*(1.-smoothstep(60.,95.,d)); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `uniform float k; varying vec2 v; varying float vF, vHalo;
        void main(){ float a; if(vHalo>.5){ float r=dot(v,v); a=max(0.,1.-r); a=a*a*a*2.6; } else { float x=1.-v.x*v.x; a=x*x*pow(1.-v.y,1.5)*smoothstep(0.,.05,v.y); }
          gl_FragColor=vec4(vec3(1.,.9,.68)*(a*vF*k),1.); }` });
    const m = this.cn = new THREE.Mesh(g, this.cm); m.frustumCulled = false; m.renderOrder = 9; m.layers.set(2); m.visible = false; this.G.S.add(m); this.lamp = {};
  }
  // where the headlamps are on each kind of vehicle, read from the model itself
  lamps(k) {
    let l = this.lamp[k]; if (l) return l; const g = this.G.fleet.B[k].m.geometry, p = g.attributes.position, m = g.attributes.aM, side = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
    for (let i = 0; i < p.count; i++) if (Math.abs(m.getW(i) - 1) < .1 && p.getZ(i) > 0) { const x = p.getX(i), s = side[x < -.2 ? 0 : x > .2 ? 2 : 1]; s[0] += x; s[1] += p.getY(i); s[2] += p.getZ(i); s[3]++; }
    l = side.filter(s => s[3]).map(s => [s[0] / s[3], s[1] / s[3], s[2] / s[3]]); if (l.length === 3) l.splice(1, 1); if (!l.length) l = [[0, .8, this.G.fleet.B[k] ? 1.2 : 1]]; return this.lamp[k] = l;
  }
  update() {
    const G = this.G, c = G.cam.position, N = U.uNight.value, post = !!G.post;
    if (this.sh) {
      // strongest with the sun low and the sky clear; none at night, in rain or with a grey sky
      const alt = G.sky.sunAlt, k = smooth(1.5, 9, alt) * (1 - smooth(24, 52, alt) * .8) * (1 - Math.min(1, G.sky.over * 1.3)) * (1 - G.sky.rain) * clamp(1.25 - U.uCloud.value, 0, 1);
      this.sh.visible = k > .02;
      if (this.sh.visible) {
        const f = G.focus || G.player, L = this.last, cells = G.world.cells.size;
        if (hyp(c.x - L.x, c.z - L.z) > 6 || cells !== L.n || Math.abs(alt - L.alt) > 2) { L.x = c.x; L.z = c.z; L.n = cells; L.alt = alt; this.place(c.x, c.z); }
        const s = U.uSunCol.value, m = Math.max(s.r, s.g, s.b) || 1; this.sm.uniforms.col.value.setRGB(s.r / m, s.g / m * .93, s.b / m * .8).multiplyScalar(k * (post ? .26 : .38));
      }
    }
    const on = smooth(.06, .55, Math.max(N, U.uWet.value * .5)), mesh = this.cn; let n = 0;
    if (on > 0) {
      const own = G.player.v, P = this.bp.array, A = this.ba.array, D = this.bd.array, put = (x, y, z, ax, ay, az, len, w, halo) => { if (n >= this.nc) return; const i = n++ * 3; P[i] = x; P[i + 1] = y; P[i + 2] = z; A[i] = ax; A[i + 1] = ay; A[i + 2] = az; D[i] = len; D[i + 1] = w; D[i + 2] = halo; };
      let used = 0;
      for (const o of own ? [own, ...G.fleet.list] : G.fleet.list) {
        if (n >= this.nc) break; if (!o.lit[0] || (o === own && used > 0) || (o.x - c.x) ** 2 + (o.z - c.z) ** 2 > 8100) continue; used++;
        const s = Math.sin(o.h), h = Math.cos(o.h), len = o.d.two ? 8 : o.d.big ? 14 : 11, w = o.d.two ? .9 : o.d.big ? 1.5 : 1.15, dip = .06 + o.pitch, ax = s * Math.cos(dip), ay = -Math.sin(dip), az = h * Math.cos(dip);
        for (const [x, y, z] of this.lamps(o.k)) { const wx = o.x + h * x + s * z, wy = o.y + y, wz = o.z - s * x + h * z; put(wx, wy, wz, ax, ay, az, len, w, 0); put(wx, wy, wz, s, 0, h, o.d.big ? .55 : .42, 0, 1); }
      }
      this.cm.uniforms.k.value = on * (1 + G.sky.rain * .8) * (post ? .07 : .4); this.bp.needsUpdate = this.ba.needsUpdate = this.bd.needsUpdate = true;
    }
    mesh.geometry.instanceCount = n; mesh.visible = n > 0;
  }
}
