// What drifts in the air on a Kerala afternoon: pollen that catches the low sun, and leaves coming down.
// Both are animated wholly on the graphics chip inside a box that travels with the camera.
import * as THREE from '../../vendor/three.module.js';
import { ground } from '../world/map.js';
import { U } from '../world/materials.js';
import { rng, sat } from '../util.js';

const R = rng(9107);
const uniforms = () => ({ uTime: U.uTime, uSunDir: U.uSunDir, uSunCol: U.uSunCol, uCam: { value: new THREE.Vector3() }, uGround: { value: 0 }, uK: { value: 1 }, uH: { value: 500 } });

// a pointed leaf with its midrib, drawn once
function leafTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 32; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(2, 16); g.quadraticCurveTo(24, -3, 62, 16); g.quadraticCurveTo(24, 35, 2, 16); g.fill();
  g.strokeStyle = '#b9b9b9'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(2, 16); g.lineTo(58, 16); for (const x of [18, 30, 42]) { g.moveTo(x, 16); g.lineTo(x + 9, 7); g.moveTo(x, 16); g.lineTo(x + 9, 25); } g.stroke();
  return new THREE.CanvasTexture(c);
}

export class Ambient {
  constructor(G) {
    this.G = G; const q = G.q; this.u = uniforms(); this.km = { value: 1 };
    const motes = q.post ? 320 : q.std ? 220 : 0, leaves = q.post ? 80 : q.std ? 56 : 22;
    if (motes) {
      const g = new THREE.BufferGeometry(), s = new Float32Array(motes * 3); for (let i = 0; i < s.length; i++) s[i] = R();
      g.setAttribute('position', new THREE.BufferAttribute(s, 3));
      const m = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...this.u, uK: this.km },
        vertexShader: `uniform float uTime,uGround,uH; uniform vec3 uCam,uSunDir; varying float vA;
          void main(){ vec3 s=position, p=s*vec3(26.,4.5,26.);
            p.x+=uTime*(.22+s.y*.2)+sin(uTime*.45+s.z*17.)*.55; p.z+=uTime*(.08+s.x*.14)+cos(uTime*.37+s.x*13.)*.55; p.y+=sin(uTime*.5+s.x*31.)*.3;
            p.xz=mod(p.xz-uCam.xz,vec2(26.))-13.+uCam.xz; p.y=uGround+.25+mod(p.y,4.5);
            vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float d=-mv.z; gl_PointSize=clamp(.03*uH/max(d,.1),0.,7.);
            float sun=max(dot(normalize(p-cameraPosition),uSunDir),0.);
            vA=smoothstep(.8,2.5,d)*(1.-smoothstep(8.,13.,d))*(.5+.5*sin(uTime*2.1+s.y*40.))*(.34+1.1*sun*sun*sun); }`,
        fragmentShader: `uniform float uK; uniform vec3 uSunCol; varying float vA;
          void main(){ vec2 q=gl_PointCoord-.5; float a=max(0.,1.-dot(q,q)*4.); gl_FragColor=vec4(mix(vec3(1.,.86,.55),uSunCol,.35),a*a*vA*uK); }`,
      });
      this.motes = new THREE.Points(g, m); this.motes.frustumCulled = false; this.motes.renderOrder = 8; this.motes.layers.set(2); G.S.add(this.motes);
    }
    {
      const g = new THREE.InstancedBufferGeometry(), base = new THREE.PlaneGeometry(1, 1); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
      const s = new Float32Array(leaves * 4), c = new Float32Array(leaves * 3), PAL = ['#7f9a2e', '#a8a032', '#c49a34', '#a96a2a', '#6f8a2a', '#8c5a2c'], col = new THREE.Color();
      for (let i = 0; i < s.length; i++) s[i] = R(); for (let i = 0; i < leaves; i++) { col.set(R.pick(PAL)); c.set([col.r, col.g, col.b], i * 3); }
      g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.setAttribute('tint', new THREE.InstancedBufferAttribute(c, 3)); g.instanceCount = leaves;
      const m = new THREE.ShaderMaterial({
        side: THREE.DoubleSide, uniforms: { ...this.u, tLeaf: { value: leafTexture() }, uNight: U.uNight },
        vertexShader: `attribute vec4 seed; attribute vec3 tint; uniform float uTime,uGround,uK; uniform vec3 uCam,uSunDir; varying vec2 vUv; varying vec3 vC; varying float vL;
          void main(){ float fall=mod(seed.y*6.5-uTime*(.34+seed.w*.3),6.5);
            vec3 p=vec3(seed.x*30.+uTime*.5+sin(uTime*.9+seed.w*19.)*.9, 0., seed.z*30.+uTime*.18+cos(uTime*.7+seed.w*23.)*.9);
            p.xz=mod(p.xz-uCam.xz,vec2(30.))-15.+uCam.xz; p.y=uGround+.04+fall;
            float a=uTime*(1.3+seed.w)+seed.x*40., b=uTime*(.7+seed.z)+seed.y*30.;
            vec3 v=position*vec3(.19,.1,0.)*step(.5,uK+seed.w*.5)*step(1.4,-(viewMatrix*vec4(p,1.)).z); float ca=cos(a), sa=sin(a), cb=cos(b), sb=sin(b);
            v=vec3(v.x, v.y*ca, v.y*sa); v=vec3(cb*v.x+sb*v.z, v.y, -sb*v.x+cb*v.z); vec3 n=vec3(sb*ca, -sa, cb*ca);
            vec4 mv=viewMatrix*vec4(p+v,1.); gl_Position=projectionMatrix*mv; vUv=uv; vC=tint; vL=abs(dot(n,uSunDir)); }`,
        fragmentShader: `uniform sampler2D tLeaf; uniform vec3 uSunCol; uniform float uNight; varying vec2 vUv; varying vec3 vC; varying float vL;
          void main(){ vec4 t=texture2D(tLeaf,vUv); if(t.a<.5) discard; vec3 c=vC*t.rgb*(vec3(.55,.6,.68)+uSunCol*vL*1.5)*mix(1.,.12,uNight);
            gl_FragColor=vec4(c,1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      });
      this.leaves = new THREE.Mesh(g, m); this.leaves.frustumCulled = false; this.leaves.layers.set(2); G.S.add(this.leaves);
    }
  }
  update() {
    const G = this.G, c = G.cam.position, day = 1 - U.uNight.value, rain = G.sky.rain, u = this.u;
    u.uCam.value.copy(c); u.uGround.value = ground(c.x, c.z); u.uK.value = sat(1 - rain * 1.6); u.uH.value = G.R.domElement.height / (2 * Math.tan(G.cam.fov * Math.PI / 360));
    if (this.motes) { this.motes.visible = day > .25 && rain < .25 && c.y - u.uGround.value < 30; this.km.value = u.uK.value * sat((day - .25) * 2) * .85; }
  }
}
