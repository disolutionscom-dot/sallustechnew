// A small live picture of the street all around you, for car paint and glass to reflect.
// One face of the cube is redrawn every few frames, so a full refresh costs very little per frame.
import * as THREE from '../../vendor/three.module.js';
import { U } from '../world/materials.js';
import { hyp } from '../util.js';
import { ground, shore } from '../world/map.js';

export class Probe {
  constructor(G) {
    this.G = G; U.uProbe.value = 0; if (!G.q.std || !G.q.env) return;
    const size = G.q.water ? 128 : 64; this.every = G.q.water ? 3 : 8;
    this.rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    this.cube = new THREE.CubeCamera(.3, 130, this.rt); this.face = 0; this.n = 0; this.at = new THREE.Vector3(); U.uProbeLod.value = Math.log2(size / 64);
  }
  // where the reflections are seen from: your vehicle, or just above your head when on foot
  spot(out) { const { player } = this.G, v = player.v; if (v) return out.set(v.x, v.y + 1.3, v.z); const y = player.y ?? ground(player.x, player.z); return out.set(player.x, y + 2.3, player.z); }
  update() {
    const { R, S, fleet, cam, world, wat } = this.G; if (!this.rt) return;
    if (++this.n % (this.G.dpr < this.G.q.dpr * .85 ? this.every * 2 : this.every)) return; // half as often on a phone that is already struggling
    if (this.face === 0) {
      this.spot(_p); if (!fleet.list.some(v => hyp(v.x - _p.x, v.z - _p.z) < 26) || hyp(cam.position.x - _p.x, cam.position.z - _p.z) > 60) return;
      if (hyp(_p.x - this.at.x, _p.z - this.at.z) > 40) U.uProbe.value = 0; // moved far since the last picture: wait for a new one
      this.at.copy(_p);
    }
    const c = this.cube; if (c.coordinateSystem !== R.coordinateSystem) { c.coordinateSystem = R.coordinateSystem; c.updateCoordinateSystem(); }
    c.position.copy(this.at); c.updateMatrixWorld(true);
    const was = R.getRenderTarget(), auto = R.shadowMap.autoUpdate, seen = [], use = U.uProbe.value;
    R.shadowMap.autoUpdate = false; U.uProbe.value = 0; U.tProbe.value = null; // vehicles are hidden and nothing may read the cube while it is drawn
    const hide = m => { if (m?.visible) { seen.push(m); m.visible = false; } };
    for (const set of [fleet.B, fleet.W]) for (const k in set) hide(set[k].m);
    // far buildings and trees are a speck in a picture this small, and so is the sea when you are well inland
    for (const k in world.pools) { const P = world.pools[k]; if (P.length > 1) hide(P[P.length - 1].mesh); } if (shore(this.at.x, this.at.z) > 150) hide(wat.mesh);
    this.rt.texture.mipmapsAutoUpdate = this.face === 5; R.setRenderTarget(this.rt, this.face); R.clear(); R.render(S, c.children[this.face]); R.setRenderTarget(was);
    for (const m of seen) m.visible = true; R.shadowMap.autoUpdate = auto; U.tProbe.value = this.rt.texture;
    if (++this.face === 6) { this.face = 0; U.uProbe.value = 1; U.uProbeP.value.copy(this.at); } else U.uProbe.value = use;
  }
}
const _p = new THREE.Vector3();
