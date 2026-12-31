// Shared uniforms and shader patches: aerial haze, wetness, wind, night lights.
import * as THREE from '../../vendor/three.module.js';
import { T } from './textures.js';

export const U = {
  uTime: { value: 0 }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uFogSun: { value: new THREE.Color(1, .8, .5) },
  uNight: { value: 0 }, uWet: { value: 0 }, uWind: { value: .35 }, uLit: { value: 0 }, uSunCol: { value: new THREE.Color(1, 1, 1) },
  uZen: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uCloud: { value: .4 }, uCloudCol: { value: new THREE.Color(1, 1, 1) }, uCloudDark: { value: new THREE.Color(.5, .5, .6) },
  uFocus: { value: new THREE.Vector3() }, uFlash: { value: 0 }, uCloudRot: { value: -.483 },
  tProbe: { value: null }, uProbe: { value: 0 }, uProbeP: { value: new THREE.Vector3() }, uProbeLod: { value: 0 }, // the live street reflection (game/probe.js)
  uBounce: { value: null }, uBounceR: { value: new THREE.Vector4(0, 0, 0, 0) }, uBounceL: { value: new THREE.Color(0, 0, 0) }, // sunlight off the ground (world/bounce.js)
};
export const Q = { std: true, nrm: true };

// --- haze: warm towards the sun, thinner with height --------------------------
// --- the final grade, the render-becomes-film step: richer colour, a soft S-curve, warm highlights over cool shadows,
// and lifted warm blacks. Low and Medium run it as the tone curve; High and Ultra call it from game/post.js.
export const FILM = `vec3 film(vec3 c){ float l=dot(c,vec3(.299,.587,.114)); c=max(mix(vec3(l),c,1.08),0.); c=mix(c,c*c*(3.-2.*c),.17);
  c+=mix(vec3(-.008,.002,.014),vec3(.030,.010,-.026),smoothstep(.12,.78,l)); return clamp(c*.972+vec3(.018,.013,.011),0.,1.); }`;
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',
  `${FILM}
  vec3 CustomToneMapping( vec3 color ) { vec3 g=film(sqrt(ACESFilmicToneMapping(color))); return g*g; }`);
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogV;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogV = mvPosition.xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
uniform vec3 fogColor; uniform float fogDensity; uniform vec3 uSunDir; uniform vec3 uFogSun; varying vec3 vFogV;
vec3 haze(vec3 c){
  float fd=length(vFogV); vec3 d=(vec4(vFogV/fd,0.)*viewMatrix).xyz;
  float top=cameraPosition.y+d.y*fd; float f=1.-exp(-pow(fd*fogDensity,1.3)); f*=mix(1.,.55,smoothstep(12.,140.,top));
  float s=max(dot(d,uSunDir),0.); vec3 fc=mix(fogColor,uFogSun,.5*pow(s,6.)*step(-.2,uSunDir.y));
  return mix(c,fc,clamp(f,0.,1.));
}
#endif`;
THREE.ShaderChunk.fog_fragment = '#ifdef USE_FOG\ngl_FragColor.rgb=haze(gl_FragColor.rgb);\n#endif';

export function common(sh) { for (const k of ['uTime', 'uSunDir', 'uFogSun', 'uNight', 'uWet', 'uWind', 'uLit', 'uFlash']) sh.uniforms[k] = U[k]; if (Q.std) bounce(sh); }
// faked light bounce: whatever faces the ground, or stands beside it, picks up the colour of the sunlit ground there
function bounce(sh) {
  const at = '#include <lights_fragment_end>'; if (!sh.fragmentShader.includes(at)) return; for (const k of ['uBounce', 'uBounceR', 'uBounceL']) sh.uniforms[k] = U[k];
  sh.fragmentShader = 'uniform sampler2D uBounce; uniform vec4 uBounceR; uniform vec3 uBounceL;\n' + sh.fragmentShader.replace(at, `${at}
  #ifdef USE_FOG
  { vec3 bw=cameraPosition+(vec4(vFogV,0.)*viewMatrix).xyz; float bn=(vec4(normal,0.)*viewMatrix).y; vec2 bu=(bw.xz-uBounceR.xy)*uBounceR.z, be=abs(bu-.5); vec4 bs=texture2D(uBounce,bu);
    float bh=bw.y-(uBounceR.w+bs.a*32.); reflectedLight.indirectDiffuse+=diffuseColor.rgb*bs.rgb*uBounceL*(clamp(.6-.66*bn,0.,1.)*(1.-smoothstep(.4,6.5,bh))*(1.-smoothstep(.4,.5,max(be.x,be.y)))); }
  #endif`);
}
const rep = (s, a, b) => { if (!s.includes(a)) console.warn('shader hook missing', a); return s.replace(a, b); };

// GLSL for yaw + scale instancing: iPos = xyz + heading, iScl = scale xyz + seed, iCol = tint rgb + index
const INST_ATTR = 'attribute vec4 iPos; attribute vec4 iScl; attribute vec4 iCol;';
const INST_POS = `transformed*=iScl.xyz; { float c_=cos(iPos.w), s_=sin(iPos.w); transformed=vec3(c_*transformed.x+s_*transformed.z, transformed.y, -s_*transformed.x+c_*transformed.z)+iPos.xyz; }`;
const INST_NRM = `{ vec3 n_=objectNormal/iScl.xyz; float c_=cos(iPos.w), s_=sin(iPos.w); objectNormal=normalize(vec3(c_*n_.x+s_*n_.z, n_.y, -s_*n_.x+c_*n_.z)); }`;

const base = p => { if (Q.std) return new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, ...p }); const { roughness, metalness, envMapIntensity, ...q } = p; return new THREE.MeshLambertMaterial(q); };
// Tangent-space detail normal without vertex tangents
const DNRM = `vec3 dnrm(vec3 N, vec3 P, vec2 uv, vec3 m){ vec3 a=dFdx(P), b=dFdy(P); vec2 s=dFdx(uv), t=dFdy(uv); vec3 q=cross(b,N), r=cross(N,a); vec3 X=q*s.x+r*t.x, Y=q*s.y+r*t.y; float l=max(dot(X,X),dot(Y,Y)); float k=l==0.?0.:inversesqrt(l); return normalize(X*k*m.x+Y*k*m.y+N*m.z); }`;

// ---------------------------------------------------------------------------
// Buildings, walls and props. aM = layer, tint amount, emissive kind, random
// emissive: 1 window, 2 lamp, 3 sign, 4 shop interior
export function staticMaterial({ inst = true } = {}) {
  const m = base({ vertexColors: true, envMapIntensity: .9 });
  m.onBeforeCompile = sh => {
    common(sh); sh.uniforms.tArr = { value: T.arr }; sh.uniforms.tArrN = { value: T.arrN }; sh.uniforms.tSign = { value: T.sign }; sh.uniforms.tBoard = { value: T.board }; sh.uniforms.tRoute = { value: T.route }; sh.uniforms.tNo = { value: T.noise };
    sh.vertexShader = rep(sh.vertexShader, '#include <common>', `#include <common>\n#define IS_INST ${inst ? 1 : 0}\nattribute vec4 aM; attribute vec2 aUv; ${inst ? INST_ATTR : 'attribute float aH;'} varying vec4 vM; varying vec2 vT; varying vec4 vI; varying vec3 vL; varying float vH;`);
    sh.vertexShader = rep(sh.vertexShader, '#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nvM=aM; vT=aUv; ${inst ? 'vI=vec4(iCol.rgb,iScl.w); vL=vec3(position.y*iScl.y,iCol.w,objectNormal.y); vH=100.+position.y*iScl.y;' + INST_NRM : 'vI=vec4(1.,1.,1.,.5); vL=vec3(position.y,aM.w,objectNormal.y); vH=aH;'}`);
    if (inst) sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>\n${INST_POS}`);
    let f = sh.fragmentShader;
    f = rep(f, '#include <common>', `#include <common>\nuniform mediump sampler2DArray tArr; uniform mediump sampler2DArray tArrN; uniform sampler2D tSign; uniform sampler2D tBoard; uniform sampler2D tRoute; uniform sampler2D tNo; uniform float uNight,uWet,uLit,uTime; varying vec4 vM; varying vec2 vT; varying vec4 vI; varying vec3 vL; varying float vH; vec4 gT; float gLay; ${DNRM}
      float hsh(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }`);
    f = rep(f, '#include <color_fragment>', `
      gLay=floor(vM.x+.5);
      if(gLay<39.5) gT=texture(tArr,vec3(vT,gLay));
      else if(gLay<40.5){ float id=mod(floor(vL.y*255.+.5)+floor(vM.w*64.),64.); vec2 c=vec2(mod(id,4.),floor(id/4.)); gT=vec4(texture2D(tSign,vec2((c.x+clamp(vT.x,.01,.99))/4.,1.-(c.y+1.-clamp(vT.y,.02,.98))/16.)).rgb,.55); }
      else if(gLay>41.5) gT=vec4(texture2D(tRoute,vT).rgb,.62);
      else { float id=mod(floor(vL.y*255.+.5)+floor(vM.w*8.),8.); vec2 c=vec2(mod(id,2.),floor(id/2.)); gT=vec4(texture2D(tBoard,vec2((c.x+clamp(vT.x,.004,.996))/2.,1.-(c.y+1.-clamp(vT.y,.006,.994))/4.)).rgb,.6); }
      vec3 tint=mix(vec3(1.),vI.rgb,vM.y);
      diffuseColor.rgb*=vColor.rgb*gT.rgb*tint;
      // years of monsoon: black streaks from the top, blotches, red mud splashed up from the ground
      float wk=(step(.5,gLay)*step(gLay,1.5)+step(2.5,gLay)*step(gLay,4.5))*(1.-smoothstep(.3,.8,abs(vL.z)));
      if(wk>.01){ vec2 gp=vT+vI.w*7.3+vM.w*3.7; vec4 g1=texture2D(tNo,gp*vec2(.62,.06)); float gb=${Q.std ? 'texture2D(tNo,gp*vec2(.21,.17)+.37).a' : 'g1.a'}, gc=${Q.std ? 'texture2D(tNo,gp*vec2(1.9,.11)).g' : 'g1.g'}; vec3 q=diffuseColor.rgb;
        q=mix(q,q*vec3(.40,.39,.35),smoothstep(.47,.76,g1.r*.62+gc*.38)*.62*wk); q=mix(q,q*vec3(.70,.67,.60),smoothstep(.46,.70,gb)*.5*wk); q=mix(q,vec3(.30,.175,.105),smoothstep(.85,.05,vL.x+gb*.9-.35)*step(-.5,vL.x)*.55*wk); diffuseColor.rgb=q; }
      // ambient occlusion: the foot of a wall sees less sky, and so does the underside of anything
      if(vH>.5) diffuseColor.rgb*=1.-.34*(1.-smoothstep(.35,.85,abs(vL.z)))*(1.-smoothstep(0.,1.,vH-100.))-.2*smoothstep(.45,.9,-vL.z);
      diffuseColor.rgb*=1.-uWet*.32*(1.-step(6.5,gLay)*step(gLay,8.5));`);
    if (Q.std) {
      f = rep(f, '#include <roughnessmap_fragment>', 'float roughnessFactor=mix(gT.a,min(gT.a,.42),uWet*.75);');
      if (Q.nrm) f = rep(f, '#include <normal_fragment_maps>', 'if(gLay<39.5){ vec3 mn=texture(tArrN,vec3(vT,gLay)).xyz*2.-1.; mn.xy*=1.5; normal=dnrm(normal,-vViewPosition,vT,normalize(mn)); }');
    }
    f = rep(f, '#include <emissivemap_fragment>', `
      float ek=floor(vM.z+.5); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.7,.42)*uNight*.13*exp(-max(vL.x,0.)*.16);
      if(ek>.5){
        vec2 rq=floor(vec2(vM.w,vI.w)*997.+.5); float r=hsh(rq*vec2(.137,.291)+3.1);
        if(ek<1.5){ float on=step(r,.58*uLit)*uLit; vec3 lc=mix(vec3(1.,.62,.28),vec3(.78,.92,1.),step(.62,fract(r*17.3))); totalEmissiveRadiance+=lc*on*(.35+.65*vT.y)*1.25*smoothstep(.42,.24,gT.a); }
        else if(ek<2.5) totalEmissiveRadiance+=vec3(1.,.8,.5)*uNight*3.2;
        else if(ek<3.5) totalEmissiveRadiance+=diffuseColor.rgb*uLit*step(r,.8)*1.5;
        else if(ek>4.5) totalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(.26,.25,.235),vec3(.40,.31,.20),uLit); // indoors: daylight from the windows, a lamp at night
        else totalEmissiveRadiance+=diffuseColor.rgb*(.16+uLit*2.4)*vec3(1.,.9,.72);
      }`);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'static' + inst + Q.std + Q.nrm;
  return m;
}
export function instDepth(leaf = false) {
  const m = new THREE.MeshDepthMaterial(leaf ? { alphaTest: .5, map: T.leaf, side: THREE.DoubleSide } : {});
  m.onBeforeCompile = sh => {
    common(sh); sh.vertexShader = rep(sh.vertexShader, '#include <common>', `#include <common>\n${INST_ATTR}${leaf ? 'attribute vec4 aW; uniform float uTime,uWind;' : ''}`);
    sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>\n${INST_POS}${leaf ? SWAY : ''}`);
  };
  m.customProgramCacheKey = () => 'instd' + leaf; return m;
}

// ---------------------------------------------------------------------------
// Foliage: aW = sway weight, flutter weight, phase, back-light. iCol tints per plant.
const SWAY = `{ float ph=iPos.x*.13+iPos.z*.17; float g=sin(uTime*1.1+ph)*.6+sin(uTime*2.3+ph*1.7)*.4; float w=uWind*(1.+.6*sin(uTime*.31+iPos.x*.01)); transformed.x+=aW.x*w*(g+.7)*.55; transformed.z+=aW.x*w*sin(uTime*.9+ph)*.3; transformed.y+=aW.y*w*sin(uTime*5.+aW.z*40.+ph)*.10; }`;
export function leafMaterial({ map = null, inst = true, alphaTest = .42, side = THREE.DoubleSide } = {}) {
  const m = base({ map: map || T.leaf, vertexColors: true, alphaTest, side, roughness: .72, envMapIntensity: .55 });
  m.onBeforeCompile = sh => {
    common(sh);
    sh.vertexShader = rep(sh.vertexShader, '#include <common>', `#include <common>\nattribute vec4 aW; ${INST_ATTR} uniform float uTime,uWind; varying vec4 vI; varying float vBk;`);
    sh.vertexShader = rep(sh.vertexShader, '#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nvI=vec4(iCol.rgb,1.); vBk=aW.w; ${INST_NRM}`);
    sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>\n${INST_POS}${SWAY}`);
    let f = sh.fragmentShader;
    f = rep(f, '#include <common>', '#include <common>\nvarying vec4 vI; varying float vBk; uniform float uWet; uniform vec3 uSunCol;');
    // keep crowns full at a distance: alpha is lifted with the mip level, then sharpened to a clean edge
    f = rep(f, '#include <color_fragment>', `{ vec2 ts=vec2(textureSize(map,0)), qx=dFdx(vMapUv*ts), qy=dFdy(vMapUv*ts); float ml=max(0.,.5*log2(max(max(dot(qx,qx),dot(qy,qy)),1e-6))); diffuseColor.a*=1.+ml*.13; } diffuseColor.rgb*=vColor.rgb*vI.rgb; diffuseColor.rgb*=1.-uWet*.22;`);
    // leaves glow a little when the sun is behind them; normals stay soft on both faces
    f = rep(f, '#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal*=faceDirection;\n#endif');
    f = rep(f, '#include <emissivemap_fragment>', `{ vec3 vd=(vec4(normalize(vFogV),0.)*viewMatrix).xyz; float bk=pow(max(dot(vd,uSunDir),0.),3.)*vBk; totalEmissiveRadiance+=diffuseColor.rgb*uSunCol*(.04+bk*.34)*vBk; }`);
    if (Q.std) f = rep(f, '#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.35,uWet*.7);');
    sh.fragmentShader = f; sh.uniforms.uSunCol = U.uSunCol;
  };
  m.customProgramCacheKey = () => 'leaf' + inst + Q.std; return m;
}

// ---------------------------------------------------------------------------
// Vehicles: aM = metalness, roughness, paint mask, light kind. Real matrices per instance.
// light kinds: 1 head, 2 tail, 3 indicator L, 4 indicator R, 5 brake+tail, 6 beacon, 7 cabin, 9 atlas, 10 glowing atlas
export function vehicleMaterial(atlas) {
  const m = Q.std ? new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 1.15 }) : new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = sh => {
    common(sh); sh.uniforms.tAt = { value: atlas }; for (const k of ['tProbe', 'uProbe', 'uProbeP', 'uProbeLod']) sh.uniforms[k] = U[k];
    sh.vertexShader = rep(sh.vertexShader, '#include <common>', '#include <common>\nattribute vec4 aM; attribute vec2 aUv; attribute vec4 iLit; attribute vec3 iPaint; varying vec4 vM; varying vec2 vT; varying vec4 vLt; varying vec3 vPn; varying float vHy;');
    sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvM=aM; vT=aUv; vLt=iLit; float pk=floor(iPaint.x*.5+.001); vPn=vec3(iPaint.x-pk*2.,iPaint.yz); if(aM.w>8.5&&aUv.y>.8906) vT.x=fract(vT.x+pk*.25); vHy=position.y;'); // the whole part of the paint picks one of four number plates
    let f = sh.fragmentShader;
    f = rep(f, '#include <common>', '#include <common>\nuniform sampler2D tAt; uniform vec3 uHor,uMid; uniform float uTime,uNight,uWet; varying vec4 vM; varying vec2 vT; varying vec4 vLt; varying vec3 vPn; varying float vHy;' + (Q.std ? '\nuniform samplerCube tProbe; uniform vec3 uProbeP; uniform float uProbe,uProbeLod;' : ''));
    f = rep(f, '#include <color_fragment>', `diffuseColor.rgb*=vColor.rgb*mix(vec3(1.),vPn,step(.5,vM.z)); float lk=floor(vM.w+.5); if(lk>8.5) diffuseColor.rgb*=texture2D(tAt,vT).rgb; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.2,.12),(1.-smoothstep(.12,.62,vHy))*.34*step(.5,vM.z));`);
    if (Q.std) { f = rep(f, '#include <roughnessmap_fragment>', 'float roughnessFactor=mix(vM.y,vM.y*.6,uWet);'); f = rep(f, '#include <metalnessmap_fragment>', 'float metalnessFactor=vM.x;'); }
    f = rep(f, '#include <emissivemap_fragment>', `
      { vec3 V=normalize(vViewPosition), R=(vec4(reflect(-V,normal),0.)*viewMatrix).xyz; float gl=step(vM.y,.1)*(1.-step(.5,vM.z)), pt=step(.5,vM.z), k=pow(1.-clamp(dot(normal,V),0.,1.),4.); vec3 sk=mix(uHor,uMid,smoothstep(.12,.6,R.y)); vec3 en=mix(vec3(.10,.085,.06)*(uHor.r+uHor.g)*.6,mix(uHor*vec3(.20,.27,.13),sk,smoothstep(.10,.26,R.y+.05*sin(R.x*17.+R.z*13.))),smoothstep(-.04,.03,R.y)); en*=1.-uNight*.9;${Q.std ? ' if(uProbe>0.){ vec3 wp=cameraPosition+(vec4(-vViewPosition,0.)*viewMatrix).xyz; float nw=uProbe*(1.-smoothstep(12.,30.,distance(wp,uProbeP))); vec3 st=textureLod(tProbe,R,clamp(vM.y*7.+uProbeLod-.4,0.,6.)).rgb; en=mix(en,min(st,vec3(3.)),nw); }' : ''} totalEmissiveRadiance+=en*(gl*(.14+.66*k)+pt*(.06+.46*k)); }
      if(lk>.5){ float bl=step(.5,fract(uTime*1.5));
        if(lk<1.5) totalEmissiveRadiance+=vec3(1.,.93,.76)*vLt.x*5.;
        else if(lk<2.5) totalEmissiveRadiance+=vec3(1.,.04,.02)*vLt.x*1.6;
        else if(lk<3.5) totalEmissiveRadiance+=vec3(1.,.42,.02)*step(.5,vLt.z)*bl*4.;
        else if(lk<4.5) totalEmissiveRadiance+=vec3(1.,.42,.02)*step(.5,vLt.w)*bl*4.;
        else if(lk<5.5) totalEmissiveRadiance+=vec3(1.,.01,.03)*(vLt.x*.3+vLt.y*.62);
        else if(lk<6.5){ float s=fract(uTime*2.2); totalEmissiveRadiance+=(vT.x<.5?vec3(1.,.02,.02)*step(s,.5):vec3(.05,.15,1.)*step(.5,s))*step(1.5,vLt.z+vLt.w)*7.; }
        else if(lk<7.5) totalEmissiveRadiance+=vec3(1.,.82,.55)*uNight*.5;
        else if(lk>9.5) totalEmissiveRadiance+=diffuseColor.rgb*(.12+uNight*1.7);
      }`);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'veh' + Q.std; return m;
}
export { rep, base, DNRM, INST_ATTR, INST_POS, INST_NRM };
