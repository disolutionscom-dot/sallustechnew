// The Arabian Sea and the Valapattanam river.
import * as THREE from '../../vendor/three.module.js';
import { U } from './materials.js';
import { T } from './textures.js';
import { SKYFN } from './sky.js';
import { FIELD } from './terrain.js';

export class Water {
  constructor(scene, q) {
    const seg = q.water ? 112 : 64, rings = q.water ? 62 : 34, P = [0, 0, 0], I = []; for (let j = 0; j < rings; j++) { const r = 1.6 * Math.pow(1.146, j * 62 / rings) * (1 + j * .03); for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2; P.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
    for (let i = 0; i < seg; i++) I.push(0, 1 + (i + 1) % seg, 1 + i); for (let j = 0; j < rings - 1; j++) for (let i = 0; i < seg; i++) { const a = 1 + j * seg + i, b = 1 + j * seg + (i + 1) % seg; I.push(a, b, a + seg, b, b + seg, a + seg); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    const u = { uZen: U.uZen, uMid: U.uMid, uHor: U.uHor, uFogSun: U.uFogSun, uSunCol: U.uSunCol, uSunDir: U.uSunDir, uTime: U.uTime, uNight: U.uNight, uWet: U.uWet, uLit: { value: new THREE.Color() }, uLightDir: { value: new THREE.Vector3() }, uC: { value: new THREE.Vector3() }, tN: { value: T.noise }, tSD: { value: T.sd }, tSea: { value: T.sea }, tDen: { value: T.den }, fogColor: { value: new THREE.Color() }, fogDensity: { value: .001 } };
    const m = this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: true, fog: false, defines: { USE_FOG: 1 }, uniforms: u,
      vertexShader: `uniform vec3 uC; uniform float uTime; uniform sampler2D tSD,tSea; varying vec3 vP; varying vec3 vFogV; varying float vA;
        void main(){ vec3 p=position+uC; float d=length(position.xz); float a=exp(-d*.004); float t=uTime; float w=sin(p.x*.071+t*.9)*.5+sin(p.z*.053-t*.7+p.x*.021)*.5+sin((p.x+p.z)*.16+t*1.6)*.22; vA=w; p.y=w*.16*a; vP=p; vec4 v=viewMatrix*vec4(p,1.); vFogV=v.xyz; gl_Position=projectionMatrix*v; }`,
      fragmentShader: `uniform sampler2D tN; uniform float uTime,uNight,uWet; uniform vec3 uLit,uLightDir; uniform vec3 fogColor; uniform float fogDensity; varying vec3 vP; varying vec3 vFogV; varying float vA; ${SKYFN} ${FIELD()}
        vec3 haze2(vec3 c){ float fd=length(vFogV); vec3 d=normalize(vP-cameraPosition); float f=1.-exp(-pow(fd*fogDensity,1.3)); float s=max(dot(d,uSunDir),0.); return mix(c,mix(fogColor,uFogSun,.75*pow(s,5.)*step(-.2,uSunDir.y)),f); }
        float hgt(vec2 p){ float t=uTime; return texture2D(tN,p*.031+vec2(t*.011,t*.007)).r*.9+texture2D(tN,p*.083+vec2(-t*.021,t*.016)).a*.55+texture2D(tN,p*.27+vec2(t*.04,-t*.03)).r*.22; }
        void main(){ vec2 w=vP.xz; float dist=length(vFogV); float sd=shoreD(w), se=seaD(w); float sea=smoothstep(420.,200.,se);
          float e=.35+dist*.011; float h0=hgt(w), hx=hgt(w+vec2(e,0.)), hz=hgt(w+vec2(0.,e)); float amp=mix(.35,1.,sea)*(1.+uWet*.6); vec3 N=normalize(vec3((h0-hx)/e*amp*.9,1.,(h0-hz)/e*amp*.9)); N=normalize(mix(N,vec3(0.,1.,0.),smoothstep(45.,620.,dist)*.82));
          vec3 V=normalize(cameraPosition-vP); float fr=.025+.975*pow(1.-max(dot(N,V),0.),5.); vec3 R=reflect(-V,N); R.y=abs(R.y); vec3 sk=skyGrad(R);
          float dep=clamp(-sd,0.,200.); vec3 deep=mix(vec3(.035,.085,.07),vec3(.012,.085,.115),sea), shal=mix(vec3(.12,.13,.075),vec3(.20,.27,.21),sea); vec3 body=mix(shal,deep,smoothstep(2.,mix(26.,95.,sea),dep)); float dl=max(uLightDir.y,.08); body*=uLit*(.25+.75*dl)*.42+uMid*.35;
          vec3 c=mix(body,sk,fr*.92); vec3 Hh=normalize(uLightDir+V); float sp=pow(max(dot(N,Hh),0.),420.)*6.+pow(max(dot(N,Hh),0.),70.)*.18; c+=uLit*sp*mix(.4,1.,sea);
          float n=texture2D(tN,w*.045+uTime*.004).g, n2=texture2D(tN,w*.21-uTime*.01).r; float ph=dep*.15+uTime*.62+n*1.7+w.y*.004; float band=smoothstep(.86,.995,sin(ph))*smoothstep(62.,16.,dep)*smoothstep(1.,7.,dep); float sw=smoothstep(7.+sin(uTime*.6+n*5.)*3.,0.,dep); float fn=texture2D(tN,w*.11+vec2(uTime*.02,0.)).a, fx=texture2D(tN,w*.47-uTime*.015).r; { vec2 wr=mat2(.8,.6,-.6,.8)*w; fx=mix(fx,texture2D(tN,wr*.171+uTime*.006).a,.5); fx=mix(fx,texture2D(tN,wr*.037).r,smoothstep(26.,120.,dist)); } float lace=smoothstep(.44,.66,fn*.55+fx*.45+band*.16); float foam=(band*lace+sw*smoothstep(.40,.6,fx*.6+fn*.4)*.75)*sea; foam+=smoothstep(.70,.86,fn*fx+vA*.10+.33)*.35*sea*smoothstep(50.,140.,dep)*smoothstep(900.,200.,dist); foam+=(1.-sea)*smoothstep(1.6,0.,dep)*.25*n2;
          vec3 fc=uLit*(.28+.4*dl)+uMid*.45; c=mix(c,fc,clamp(foam,0.,1.)*.85);
          float a=clamp(mix(.45,.93,smoothstep(0.,mix(4.,14.,sea),dep))+foam,0.,1.); a=mix(a,1.,smoothstep(150.,400.,dist)); gl_FragColor=vec4(haze2(c),a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const mesh = this.mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = -26; scene.add(mesh); this.scene = scene;
  }
  update(cam, sky) { const u = this.mat.uniforms, s = 4; u.uC.value.set(Math.round(cam.position.x / s) * s, 0, Math.round(cam.position.z / s) * s); u.uLit.value.copy(sky.sun.color).multiplyScalar(sky.sun.intensity); u.uLightDir.value.copy(sky.sun.position).normalize(); u.fogColor.value.copy(this.scene.fog.color); u.fogDensity.value = this.scene.fog.density; }
}
