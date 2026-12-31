// The Arabian Sea and the Valapattanam river: rolling swell, ripples, depth, surf and sun glitter.
import * as THREE from '../../vendor/three.module.js';
import { U } from './materials.js';
import { T } from './textures.js';
import { SKYFN, CLOUDFN } from './sky.js';
import { FIELD } from './terrain.js';
import { rng } from '../util.js';
import M, { shore, seaDist } from './map.js';

// A ripple map that tiles without a seam: many small wave trains with whole numbers of waves across the tile.
function rippleTexture(N = 256) {
  const R = rng(77), W = []; for (let i = 0; i < 56; i++) { const k = 3 + Math.pow(R(), 1.6) * 24, a = (R() - .5) * 2.6 + (i % 7 === 0 ? Math.PI / 2 : 0), kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k); if (kx || ky) W.push([kx, ky, R() * 6.283, Math.pow(Math.hypot(kx, ky), -1.55)]); }
  const sx = new Float32Array(N * N), sy = new Float32Array(N * N), s = 6.283185 / N; let m = 0;
  for (const [kx, ky, ph, A] of W) for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const d = -Math.sin((kx * x + ky * y) * s + ph) * A; sx[i] += d * kx; sy[i] += d * ky; }
  for (let i = 0; i < N * N; i++) m += sx[i] * sx[i] + sy[i] * sy[i]; const k = .42 / Math.sqrt(m / (N * N)), D = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { D[i * 4] = Math.max(0, Math.min(255, 127.5 + sx[i] * k * 127.5)); D[i * 4 + 1] = Math.max(0, Math.min(255, 127.5 + sy[i] * k * 127.5)); D[i * 4 + 2] = 255; D[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(D, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// four swells coming in from the west: direction, wave number, speed, height
const SWELL = [[.984, .177, .1848, 1.346, .19], [.952, -.305, .2992, 1.713, .10], [.800, .600, .5027, 2.221, .052], [.938, -.346, .8378, 2.867, .028]];
const each = f => SWELL.map(([x, z, k, w, a], i) => f(`vec2(${x},${z})`, k.toFixed(4), w.toFixed(3), a.toFixed(3), i)).join(' ');

export class Water {
  constructor(scene, q) {
    const seg = q.water ? 144 : 96, rings = q.water ? 80 : 56, P = [0, 0, 0], I = []; for (let j = 0; j < rings; j++) { const r = 1.6 * Math.pow(1.146, j * 62 / rings) * (1 + j * 62 / rings * .03); for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2; P.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
    for (let i = 0; i < seg; i++) I.push(0, 1 + (i + 1) % seg, 1 + i); for (let j = 0; j < rings - 1; j++) for (let i = 0; i < seg; i++) { const a = 1 + j * seg + i, b = 1 + j * seg + (i + 1) % seg; I.push(a, b, a + seg, b, b + seg, a + seg); }
    M.wave = (x, z) => this.height(x, z); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    const u = { uZen: U.uZen, uMid: U.uMid, uHor: U.uHor, uFogSun: U.uFogSun, uSunCol: U.uSunCol, uSunDir: U.uSunDir, uTime: U.uTime, uNight: U.uNight, uWet: U.uWet, uCloud: U.uCloud, uCloudCol: U.uCloudCol, uCloudDark: U.uCloudDark, uCloudRot: U.uCloudRot, tCl: { value: T.clouds }, uLit: { value: new THREE.Color() }, uLightDir: { value: new THREE.Vector3() }, uC: { value: new THREE.Vector3() }, tN: { value: T.noise }, tW: { value: rippleTexture() }, tSD: { value: T.sd }, tSea: { value: T.sea }, tDen: { value: T.den }, fogColor: { value: new THREE.Color() }, fogDensity: { value: .001 }, tRef: { value: null }, uRefM: { value: new THREE.Matrix4() }, uRef: { value: 0 } };
    const m = this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: true, fog: false, defines: { USE_FOG: 1 }, uniforms: u,
      vertexShader: `uniform vec3 uC; uniform float uTime,uWet; uniform mat4 uRefM; varying vec4 vRef; varying vec3 vP; varying vec3 vFogV; varying vec2 vQ; varying float vH; ${FIELD()}
        void main(){ vec3 p=position+uC; vec2 q=p.xz; float d=length(position.xz), t=uTime;
          float dep=clamp(-shoreD(q),0.,200.), sea=smoothstep(420.,200.,seaD(q));
          float amp=sea*smoothstep(1.5,32.,dep)*(1.+uWet*.9)*exp(-d*.0032);
          float h=0.; vec2 off=vec2(0.); float th;
          ${each((D, k, w, a) => `th=dot(${D},q)*${k}-${w}*t; h+=${a}*cos(th); off-=${D}*sin(th)*${a}*.75;`)}
          // the swell that rears up and runs in over the sandbank
          float ph=dep*.15+t*.62+sin(q.y*.063)*1.1+sin(q.y*.017+1.7)*1.6+q.y*.004; float surf=pow(max(sin(ph),0.),10.)*smoothstep(44.,16.,dep)*smoothstep(1.,7.,dep)*sea*exp(-d*.004);
          // still water moves a little even in the river
          float rip=(sin(q.x*.21+t*1.1)+sin(q.y*.17-t*.9+q.x*.05))*.012*(1.-sea)*exp(-d*.006);
          p.y=h*amp+surf*.34+rip; p.xz+=off*amp; vP=p; vQ=q; vH=h/.37*amp+surf*1.3; vRef=uRefM*vec4(p.x,0.,p.z,1.); vec4 v=viewMatrix*vec4(p,1.); vFogV=v.xyz; gl_Position=projectionMatrix*v; }`,
      fragmentShader: `uniform sampler2D tN,tW,tRef; uniform float uRef; varying vec4 vRef; uniform float uTime,uNight,uWet,uCloud; uniform vec3 uLit,uLightDir,uCloudCol,uCloudDark; uniform vec3 fogColor; uniform float fogDensity; varying vec3 vP; varying vec3 vFogV; varying vec2 vQ; varying float vH; ${SKYFN} ${CLOUDFN} ${FIELD()}
        vec3 haze2(vec3 c){ float fd=length(vFogV); vec3 d=normalize(vP-cameraPosition); float f=1.-exp(-pow(fd*fogDensity,1.3)); float s=max(dot(d,uSunDir),0.); return mix(c,mix(fogColor,uFogSun,.5*pow(s,6.)*step(-.2,uSunDir.y)),f); }
        vec2 rip(vec2 p){ return texture2D(tW,p).rg*2.-1.; }
        vec3 skyRefl(vec3 R){ vec3 c=skyGrad(R); vec2 m=cloudAt(R); float a=clamp((m.r-(.62-uCloud*.9))/.5,0.,1.)*smoothstep(0.,.09,R.y); vec3 cc=mix(uCloudDark,uCloudCol,clamp((m.g-.2)*1.35,0.,1.)); return mix(c,cc,a*.94); }
        void main(){ vec2 w=vP.xz; float dist=length(vFogV), t=uTime; float sd=shoreD(w), se=seaD(w); float sea=smoothstep(420.,200.,se); float dep=clamp(-sd,0.,200.);
          // swell slope, then two or three sizes of ripple sliding across each other
          float amp=sea*smoothstep(1.5,32.,dep)*(1.+uWet*.9)*exp(-dist*.0016); vec2 sl=vec2(0.); float th;
          ${each((D, k, wv, a) => `th=dot(${D},vQ)*${k}-${wv}*t; sl+=${D}*(-${a}*${k}*sin(th));`)}
          sl*=amp*1.25;
          float ca=.8, sa=.6; mat2 r1=mat2(ca,sa,-sa,ca), r2=mat2(.28,-.96,.96,.28);
          vec2 d1=rip(w/11.+vec2(t*.031,t*.011)), d2=rip(r1*w/4.3+vec2(-t*.052,t*.043)), d3=rip(r2*w/27.+vec2(t*.012,-t*.009));
          float calm=mix(.42,1.,sea)*(1.+uWet*.8);
          sl+=(d1*.17+transpose(r1)*d2*.11+transpose(r2)*d3*.15*sea)*calm*mix(1.,.6,smoothstep(60.,700.,dist));
          vec3 N=normalize(vec3(-sl.x,1.,-sl.y)); vec3 V=normalize(cameraPosition-vP);
          // a rough sea never turns into a mirror, so its colour and waves stay visible far out
          float fr=.02+.98*pow(1.-clamp(dot(N,V),0.,1.),5.); fr=min(fr,mix(.86,.52,sea));
          vec3 R=reflect(-V,N); R.y=abs(R.y)+.002; R=normalize(R); vec3 refl;
          if(uRef>.5){ // the mirrored picture of the shore, wobbled by the ripples
            vec2 ru=vRef.xy/vRef.w+vec2(-sl.x,sl.y*2.2)*.085/(1.+dist*.012), sm=vec2(0.,.004+.012*min(length(sl)*2.,1.)); // ripples stretch reflections downwards
            refl=texture2D(tRef,clamp(ru,.002,.998)).rgb*.5+texture2D(tRef,clamp(ru+sm,.002,.998)).rgb*.25+texture2D(tRef,clamp(ru-sm,.002,.998)).rgb*.25; refl=min(refl,vec3(5.))*.96; }
          else refl=skyRefl(R);
          // depth: clear and sandy at the edge, green over the sandbank, dark blue far out
          vec3 shal=mix(vec3(.085,.095,.045),vec3(.075,.27,.225),sea), deep=mix(vec3(.022,.058,.040),vec3(.006,.062,.105),sea); vec3 body=mix(shal,deep,smoothstep(3.,mix(24.,110.,sea),dep));
          float dl=max(uLightDir.y,.08); vec3 light=uLit*(.25+.75*dl)*.42+uMid*.35; body*=light;
          // light coming through the thin crest of a wave
          body+=vec3(.02,.16,.13)*uLit*.11*clamp(vH,0.,1.)*sea*pow(max(dot(-V.xz,normalize(uLightDir.xz+1e-4)),0.),2.);
          float Tr=exp(-dep/mix(4.5,11.,sea)); Tr*=1.-smoothstep(80.,400.,dist);
          // foam: the breaking line, the wash on the sand, and a few white tops out at sea
          float n=texture2D(tN,w*.045+t*.004).g; float ph=dep*.15+t*.62+sin(vQ.y*.063)*1.1+sin(vQ.y*.017+1.7)*1.6+vQ.y*.004+n*.9;
          float band=smoothstep(.80,.995,sin(ph))*smoothstep(46.,15.,dep)*smoothstep(1.,7.,dep);
          float sw=smoothstep(7.+sin(t*.6+n*5.)*3.,0.,dep);
          // bend the lookups so the foam never repeats as a grid of dots
          vec2 wb=w+(vec2(texture2D(tN,w*.023).r,texture2D(tN,w*.023+.41).a)-.5)*7.; vec2 wr=r1*wb;
          float fn=texture2D(tN,wb*.071+vec2(t*.011,0.)).a, fx=mix(texture2D(tN,wr*.19-t*.008).r,texture2D(tN,wb*.113+t*.006).a,.5); fx=mix(fx,texture2D(tN,wr*.029).r,smoothstep(26.,120.,dist));
          float lace=smoothstep(.42,.66,fn*.55+fx*.45+band*.2);
          float foam=(band*lace*1.1+sw*smoothstep(.40,.6,fx*.6+fn*.4)*.8)*sea;
          foam+=smoothstep(.74,1.05,vH*.55+fn*fx*1.5)*.5*sea*smoothstep(40.,120.,dep)*smoothstep(800.,150.,dist)*smoothstep(.4,.6,fx);
          foam+=(1.-sea)*smoothstep(1.6,0.,dep)*.2*fx;
          foam=clamp(foam,0.,1.);
          // put reflection, water body and foam together over the sea bed
          float a=1.-(1.-fr)*Tr; vec3 c=(refl*fr+body*(1.-fr)*(1.-Tr))/max(a,.001);
          vec3 H=normalize(uLightDir+V); float nh=max(dot(N,H),0.); float sp=pow(nh,520.)*9.+pow(nh,90.)*.22; vec3 sun=uLit*sp*mix(.55,1.,sea)*smoothstep(-.02,.08,uLightDir.y);
          c+=sun/max(a,.25);
          vec3 fc=uLit*(.26+.38*dl)+uMid*.42; c=mix(c,fc,foam*.9); a=max(a,foam*.92);
          a*=smoothstep(-.4,1.6,dep+foam*2.+(1.-sea)*.6);
          gl_FragColor=vec4(haze2(c),clamp(a,0.,1.));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const mesh = this.mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = -26; scene.add(mesh); this.scene = scene;
  }
  // Planar reflection: draw the world again from under the water, for the water to use as its mirror.
  // Skipped when no water is near. `every` draws it on alternate frames, which the ripples hide.
  reflect(R, scene, cam, q) {
    const u = this.mat.uniforms, near = q.reflect > 0 && cam.position.y > .2 && cam.position.y < 70 && shore(cam.position.x, cam.position.z) < 240;
    if (!near) { u.uRef.value = 0; this.stale = true; return; }
    const w = Math.max(64, Math.round(R.domElement.width * q.reflect)), h = Math.max(32, Math.round(R.domElement.height * q.reflect));
    if (!this.rt) { this.rt = this.target(w, h); this.vcam = new THREE.PerspectiveCamera(); this.n = 0; this.stale = true; } else if (this.rt.width !== w || this.rt.height !== h) { this.rt.setSize(w, h); this.stale = true; }
    if (q.reflect < .45 && (this.n++ & 1) && !this.stale) return;
    this.mirror(cam); const v = this.vcam, was = R.getRenderTarget(), auto = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; this.mesh.visible = false;
    R.setRenderTarget(this.rt); R.clear(); R.render(scene, v); R.setRenderTarget(was); this.mesh.visible = true; R.shadowMap.autoUpdate = auto;
    u.tRef.value = this.rt.texture; u.uRef.value = 1; this.stale = false;
  }
  target(w, h) { return new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true }); }
  mirror(cam) {
    const v = this.vcam, p = cam.position; _f.set(0, 0, -1).applyQuaternion(cam.quaternion); _f.y = -_f.y; _u.set(0, 1, 0).applyQuaternion(cam.quaternion); _u.y = -_u.y;
    v.position.set(p.x, -p.y, p.z); v.up.copy(_u); v.lookAt(_f.add(v.position)); v.near = cam.near; v.far = cam.far; v.updateMatrixWorld(); v.projectionMatrix.copy(cam.projectionMatrix);
    this.mat.uniforms.uRefM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    // tilt the near plane onto the water, so nothing below the surface gets into the mirror
    _pl.setFromNormalAndCoplanarPoint(_n.set(0, 1, 0), _o.set(0, -.06, 0)).applyMatrix4(v.matrixWorldInverse); _c4.set(_pl.normal.x, _pl.normal.y, _pl.normal.z, _pl.constant);
    const e = v.projectionMatrix.elements; _q.set((Math.sign(_c4.x) + e[8]) / e[0], (Math.sign(_c4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); _c4.multiplyScalar(2 / _c4.dot(_q)); e[2] = _c4.x; e[6] = _c4.y; e[10] = _c4.z + 1 - .003; e[14] = _c4.w;
    v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
  }
  // build the shader variants the mirror needs while the loading bar is still showing
  async prepare(R, scene, cam, q) { if (!q.reflect) return; if (!this.rt) { this.rt = this.target(64, 32); this.vcam = new THREE.PerspectiveCamera(); this.n = 0; this.stale = true; } this.mirror(cam); const was = R.getRenderTarget(); R.setRenderTarget(this.rt); try { await R.compileAsync(scene, this.vcam); } finally { R.setRenderTarget(was); } }
  // Height of the drawn water at a place: the same sums as in the vertex shader above, so that boats and swimmers ride the waves one sees
  height(x, z) {
    const st = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, c = this.mat.uniforms.uC.value, d = Math.hypot(x - c.x, z - c.z), t = U.uTime.value, dep = Math.min(200, Math.max(0, -shore(x, z))), sea = st(420, 200, seaDist(x, z)), amp = sea * st(1.5, 32, dep) * (1 + U.uWet.value * .9) * Math.exp(-d * .0032); let h = 0; for (const [a, b, k, w, A] of SWELL) h += A * Math.cos((a * x + b * z) * k - w * t);
    const ph = dep * .15 + t * .62 + Math.sin(z * .063) * 1.1 + Math.sin(z * .017 + 1.7) * 1.6 + z * .004, surf = Math.pow(Math.max(Math.sin(ph), 0), 10) * st(44, 16, dep) * st(1, 7, dep) * sea * Math.exp(-d * .004); return h * amp + surf * .34 + (Math.sin(x * .21 + t * 1.1) + Math.sin(z * .17 - t * .9 + x * .05)) * .012 * (1 - sea) * Math.exp(-d * .006);
  }
  // Far inland no water can be seen past the ground and houses, so it is not drawn there at all.
  update(cam, sky) { this.mesh.visible = shore(cam.position.x, cam.position.z) < 450 || cam.position.y > 40; const u = this.mat.uniforms, s = 2; u.uC.value.set(Math.round(cam.position.x / s) * s, 0, Math.round(cam.position.z / s) * s); u.uLit.value.copy(sky.sun.color).multiplyScalar(sky.sun.intensity); u.uLightDir.value.copy(sky.sun.position).normalize(); u.fogColor.value.copy(this.scene.fog.color); u.fogDensity.value = this.scene.fog.density; }
}
const _f = new THREE.Vector3(), _u = new THREE.Vector3(), _n = new THREE.Vector3(), _o = new THREE.Vector3(), _pl = new THREE.Plane(), _c4 = new THREE.Vector4(), _q = new THREE.Vector4();
