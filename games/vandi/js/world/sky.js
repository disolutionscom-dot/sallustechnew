// Sky, sun, moon, clouds, haze colours, weather and the reflections other surfaces pick up.
import * as THREE from '../../vendor/three.module.js';
import { SunLight } from '../../vendor/SunLight.js';
import { U, Q } from './materials.js';
import { T } from './textures.js';
import { clamp, lerp, sat, smooth } from '../util.js';

const K = [
  { a: -18, zen: '#050917', mid: '#0b1430', hor: '#1c2947', fog: '#141d35', fs: '#1a2440', sun: '#93abdf', si: .55, hs: '#33487c', hg: '#17160f', hi: .75, cc: '#222c47', cd: '#0a0f1d' },
  { a: -8, zen: '#122044', mid: '#414670', hor: '#bd6a62', fog: '#505064', fs: '#cc6f58', sun: '#8a93bf', si: .35, hs: '#646d95', hg: '#2c231e', hi: .85, cc: '#7d5474', cd: '#251f3d' },
  { a: -1.5, zen: '#3d5b97', mid: '#b78d9c', hor: '#ff9f5e', fog: '#c0907f', fs: '#ffa85e', sun: '#ff7f3e', si: 1.2, hs: '#979eb9', hg: '#4d392d', hi: 1, cc: '#ffb48e', cd: '#6f587c' },
  { a: 6, zen: '#5583c4', mid: '#cdb4bb', hor: '#ffd09a', fog: '#e4bf9f', fs: '#ffd092', sun: '#ffb272', si: 3.4, hs: '#b9c1da', hg: '#7d5a42', hi: 1.25, cc: '#ffe2c0', cd: '#a38ca2' },
  { a: 18, zen: '#4880bf', mid: '#aec3d8', hor: '#f4d9b6', fog: '#ddc8b0', fs: '#ffdaa0', sun: '#ffc888', si: 4.3, hs: '#c4cfe4', hg: '#a07650', hi: 1.4, cc: '#ffedd2', cd: '#988ca6' },
  { a: 32, zen: '#4584c8', mid: '#9cc1e3', hor: '#e9e0ce', fog: '#d4d3ca', fs: '#fff0d0', sun: '#ffdeb0', si: 4.45, hs: '#cbd8ea', hg: '#9c7858', hi: 1.45, cc: '#fff6e8', cd: '#a5adc2' },
  { a: 60, zen: '#4384cc', mid: '#8cbce3', hor: '#d9e7ef', fog: '#c8d8e1', fs: '#f6f7f0', sun: '#fff3e2', si: 4.5, hs: '#d2deeb', hg: '#a07e60', hi: 1.55, cc: '#ffffff', cd: '#aab8c8' },
].map(k => { const o = { ...k }; for (const c of ['zen', 'mid', 'hor', 'fog', 'fs', 'sun', 'hs', 'hg', 'cc', 'cd']) o[c] = new THREE.Color(k[c]); return o; });
const GREY = { zen: new THREE.Color('#5d6974'), mid: new THREE.Color('#7f8c95'), hor: new THREE.Color('#9fabb0'), fog: new THREE.Color('#8e9aa0'), fs: new THREE.Color('#a0a9ab'), cc: new THREE.Color('#a4aeb4'), cd: new THREE.Color('#5c6670') };

// the photographed clouds: red = how much cloud lies that way, green = how bright it is
export const CLOUDFN = `uniform sampler2D tCl; uniform float uCloudRot; vec2 cloudAt(vec3 d){ float zen=acos(clamp(d.y,0.,1.))*.63662; vec2 h=normalize(d.xz+vec2(1e-6)); float c=cos(uCloudRot), s=sin(uCloudRot); return texture2D(tCl,vec2(c*h.x-s*h.y,s*h.x+c*h.y)*zen*.5+.5).rg; }`;
export const SKYFN = `uniform vec3 uZen,uMid,uHor,uFogSun,uSunCol,uSunDir; vec3 skyGrad(vec3 d){ float h=max(d.y,0.); vec3 c=mix(uHor,uMid,smoothstep(0.,.24,h)); c=mix(c,uZen,smoothstep(.1,.78,h)); float s=max(dot(d,uSunDir),0.); return c+uFogSun*(pow(s,6.)*.12+pow(s,48.)*.22)*smoothstep(-.16,.05,uSunDir.y); }`;

export class Sky {
  constructor(scene, renderer, q) {
    this.q = q; this.r = renderer; this.scene = scene; this.hour = 16.6; this.cloud = .42; this.rain = 0; this.over = 0; this.lastEnv = -99; this.sunAlt = 0;
    const m = this.mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { uZen: U.uZen, uMid: U.uMid, uHor: U.uHor, uFogSun: U.uFogSun, uSunCol: U.uSunCol, uSunDir: U.uSunDir, uCloud: U.uCloud, uCloudCol: U.uCloudCol, uCloudDark: U.uCloudDark, uTime: U.uTime, uNight: U.uNight, uFlash: U.uFlash, tCl: { value: T.clouds }, uCloudRot: U.uCloudRot, tN: { value: T.noise }, uEnv: { value: 0 }, uMoon: { value: new THREE.Vector3(.35, .62, -.7).normalize() }, uFogC: { value: new THREE.Color() } },
      vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*(position*50.),1.); gl_Position=p.xyww; }',
      fragmentShader: `varying vec3 vD; uniform sampler2D tN; uniform float uCloud,uTime,uNight,uEnv,uFlash; uniform vec3 uCloudCol,uCloudDark,uMoon,uFogC; ${SKYFN} ${CLOUDFN}
        void main(){ vec3 d=normalize(vD); vec3 c=skyGrad(d); float s=max(dot(d,uSunDir),0.); float cov=0.;
          if(d.y>.004){ vec2 m=cloudAt(d); float a=clamp((m.r-(.62-uCloud*.9))/.5,0.,1.); float l=clamp((m.g-.2)*1.35,0.,1.);
            vec3 cc=mix(uCloudDark,uCloudCol,l)*(.93+.1*l)+uFogSun*pow(s,9.)*.22*(1.-uNight)*(1.-uCloud*.7)+uSunCol*pow(s,26.)*(1.-a)*.3*(1.-uNight)*(1.-uCloud); cc+=uFlash*vec3(.8,.85,1.)*(.4+m.g);
            cov=a*smoothstep(0.,.09,d.y); c=mix(c,cc,cov*.96); }
          if(uEnv<.5){
            c+=uSunCol*(smoothstep(.99955,.99985,s)*26.+pow(s,1600.)*1.8+pow(s,160.)*.10)*(1.-cov*.88)*(1.-uNight)*smoothstep(-.03,.02,d.y)*(1.-uCloud*uCloud*.98);
            if(uNight>.02&&d.y>0.){ vec2 g=floor(d.xz/(d.y+.35)*150.); float r=fract(sin(dot(g,vec2(12.9,78.2)))*43758.5); c+=vec3(.8,.88,1.)*step(.9965,r)*(.4+.6*sin(uTime*2.+r*900.))*uNight*smoothstep(.02,.3,d.y)*(1.-cov)*1.2; float mo=dot(d,uMoon); c+=vec3(.95,.97,1.)*(smoothstep(.99945,.9996,mo)*2.2+pow(max(mo,0.),260.)*.22)*uNight*(1.-cov*.8); }
          }
          c=mix(uFogC,c,smoothstep(-.05,.055,d.y)); gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const dome = this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), m); dome.frustumCulled = false; dome.renderOrder = -100; scene.add(dome);
    this.sun = new SunLight(0xffffff, 3); this.sun.castShadow = q.shadow > 0; if (q.shadow) { const s = this.sun.shadow; s.mapSize.set(q.shadow, q.shadow); s.camera.far = q.shadowFar; s.camera.near = .5; s.bias = -.0002; s.normalBias = .035; s.radius = q.shadow > 1024 ? 3.2 : 2.4; } scene.add(this.sun);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x886644, 1); scene.add(this.hemi); scene.fog = new THREE.FogExp2(0xcccccc, 1 / q.haze);
    if (q.env) { this.pm = new THREE.PMREMGenerator(renderer); this.es = new THREE.Scene(); const m2 = m.clone(); for (const k in m.uniforms) m2.uniforms[k] = m.uniforms[k]; m2.uniforms.uEnv = { value: 1 }; m2.depthTest = false; this.em = new THREE.Mesh(dome.geometry, m2); this.em.frustumCulled = false; this.es.add(this.em); this.gm = new THREE.Mesh(new THREE.CircleGeometry(60, 24), new THREE.MeshBasicMaterial({ color: 0x665544, fog: false })); this.gm.rotation.x = -Math.PI / 2; this.gm.position.y = -6; this.es.add(this.gm); }
    this.set(this.hour, true);
  }
  // hour 0..24
  set(hour, force) {
    this.hour = hour; const phi = 11.9 * Math.PI / 180, del = -12 * Math.PI / 180, H = (hour - 12.45) / 24 * Math.PI * 2, d = U.uSunDir.value;
    d.set(-Math.cos(del) * Math.sin(H), Math.sin(phi) * Math.sin(del) + Math.cos(phi) * Math.cos(del) * Math.cos(H), -(Math.cos(phi) * Math.sin(del) - Math.sin(phi) * Math.cos(del) * Math.cos(H))).normalize();
    const alt = this.sunAlt = Math.asin(d.y) * 180 / Math.PI; let i = 0; while (i < K.length - 2 && alt > K[i + 1].a) i++; const A = K[i], B = K[i + 1], t = sat((alt - A.a) / (B.a - A.a)), w = this.over, day = smooth(-10, 4, alt), g = (o, k) => { o.copy(A[k]).lerp(B[k], t); if (GREY[k]) o.lerp(_c.copy(GREY[k]).multiplyScalar(lerp(.07, 1, day)), w * .88); return o; };
    g(U.uZen.value, 'zen'); g(U.uMid.value, 'mid'); g(U.uHor.value, 'hor'); g(U.uFogSun.value, 'fs'); g(U.uCloudCol.value, 'cc'); g(U.uCloudDark.value, 'cd'); g(this.scene.fog.color, 'fog'); this.mat.uniforms.uFogC.value.copy(this.scene.fog.color);
    U.uSunCol.value.copy(A.sun).lerp(B.sun, t); this.sun.color.copy(U.uSunCol.value); this.sun.intensity = lerp(A.si, B.si, t) * lerp(1, .22, w); const moonlit = alt < -4; this.sun.position.copy(moonlit ? _v.set(.35, .75, -.5) : _v.set(d.x, Math.max(d.y, .06), d.z)).normalize();
    this.hemi.color.copy(A.hs).lerp(B.hs, t); this.hemi.groundColor.copy(A.hg).lerp(B.hg, t); this.hemi.intensity = lerp(A.hi, B.hi, t) * (this.q.env ? .44 : 1.5) * lerp(1, .95, w) * lerp(1, 2.6, 1 - smooth(-7, 1, alt));
    U.uNight.value = 1 - smooth(-7, 1, alt); U.uLit.value = clamp(1 - smooth(-3, 7, alt) + w * .35, 0, 1) * (hour > .8 && hour < 4.6 ? .4 : 1); U.uCloud.value = lerp(this.cloud, .97, w); U.uSunCol.value.multiplyScalar(this.sun.intensity * .3);
    this.scene.fog.density = 1 / this.q.haze * lerp(1, 2.1, w * .6 + this.rain * .4) * lerp(1.15, 1, day);
    if (this.pm && (force || Math.abs(alt - this.lastEnv) > (alt < 12 ? 1.5 : 5) || Math.abs(w - (this.lw || 0)) > .15)) { this.lastEnv = alt; this.lw = w; this.gm.material.color.copy(this.hemi.groundColor).multiplyScalar(lerp(.12, .75, day)); const o = this.rt; this.rt = this.pm.fromScene(this.es, 0, .1, 200); this.scene.environment = this.rt.texture; this.scene.environmentIntensity = lerp(1.05, .8, day); // less fill light by day, so the sun's shadows read
    this.sun.intensity *= lerp(1, 1.18, day); if (o) o.dispose(); }
  }
  update(dt, cam) {
    U.uCloudRot.value = -.483 + U.uTime.value * .0011; // clouds drift slowly round the sky
    const s = clamp(this.rain > .05 ? 1 : 0, 0, 1); this.over += (s - this.over) * (1 - Math.exp(-dt * .35)); U.uWet.value += ((this.rain > .05 ? 1 : 0) - U.uWet.value) * (1 - Math.exp(-dt * (this.rain > .05 ? .25 : .05))); U.uWind.value = lerp(.35, 1.25, this.over); U.uFlash.value *= Math.exp(-dt * 7);
  }
}
const _c = new THREE.Color(), _v = new THREE.Vector3();
