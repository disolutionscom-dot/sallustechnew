// Who wears what: heads, shirts, mundus, lungis and sarees put together into believable people.
import * as THREE from '../../vendor/three.module.js';
import { rng } from '../util.js';
const C = new THREE.Color(), lin = h => (C.set(h), [C.r, C.g, C.b]), BASE = lin('#b67f5c');
export const SKIN = ['#b98a63', '#a87850', '#9a6a48', '#8f6141', '#835637', '#744a2e', '#653f28'];
const SHIRT = ['#e9e4d6', '#dfe6ea', '#c9d6e2', '#a9bfd0', '#7d9ab0', '#8a2430', '#6d1f2b', '#d8c9a4', '#b9a88a', '#6f7f62', '#4f6a7c', '#39506b', '#b45a2a', '#a3554a', '#b7b3aa', '#5a4a6a', '#9fb8b0', '#87a08d'],
  TEE = ['#b5352c', '#24517e', '#2f6d4f', '#d9a637', '#2b2d33', '#e4e2da', '#7a3a5a', '#4a7f92', '#c96a34'], CHECK = [['#d9d2bd', '#4a6a8a'], ['#c9d3da', '#7a2a30'], ['#8fa3b5', '#2f3f55'], ['#d8c8a0', '#6a4a30'], ['#a9b89a', '#3f5a44'], ['#c5a0a0', '#5a2030']],
  LUNGI = [['#2a5a7a', '#7a2a2a'], ['#7a2430', '#1f3a5a'], ['#2f6a4a', '#8a7a2a'], ['#5a3a6a', '#2a6a7a'], ['#1f4a6a', '#c9c2a8'], ['#8a3a24', '#2a4a3a'], ['#3a3f5a', '#8a5a2a']], BORDER = ['#b8892a', '#1a4a2a', '#7a1e2c', '#1f3f7a', '#2a2a2c', '#b8892a'], TROUSER = ['#2f3440', '#4a4438', '#6a5f4a', '#38414a', '#22252b', '#7a6e58'], JEANS = ['#3a4d6a', '#2a364a', '#52688a', '#2b2f36', '#4a5a70'],
  SAREE = [['#1f6a5a', '#d8a83a', '#8a2a4a'], ['#8a2430', '#e0b84a', '#2a4a3a'], ['#2a4a8a', '#d9c07a', '#8a3a5a'], ['#c96a24', '#7a1e2c', '#7a1e2c'], ['#7a3a7a', '#e0c060', '#2f5a4a'], ['#e8dcc0', '#b8892a', '#7a1e2c'], ['#3f7f92', '#e8d8b0', '#24405a'], ['#b8405a', '#f0d890', '#4a2a5a'], ['#5a7a34', '#e0b040', '#7a2a24'], ['#d8a83a', '#8a2430', '#2a5a4a']],
  KURTA = ['#2a6a9a', '#8a2a5a', '#2f7a5a', '#c0563a', '#6a3a8a', '#c99a2a', '#3a7f8a', '#a83a48', '#4a5a9a', '#7a8a3a'], SHAWL = ['#e8c84a', '#f0e4c8', '#c0392b', '#2a7a7a', '#e08a3a', '#7a3a7a', '#e8e8ec'], HIJAB = ['#e6ddc8', '#c9b08a', '#8a9aa8', '#7a3a4a', '#3a4a5a', '#d8c0c0', '#2a2c30', '#9ab0a0'];
const MEN = ['h_m06', 'h_m08', 'h_m20', 'h_md3', 'h_m05', 'h_m03', 'h_m17', 'h_md1', 'h_mb7', 'h_m14'], YOUNG = ['h_m06', 'h_m08', 'h_m20', 'h_m17', 'h_md1', 'h_m10'], OLD = ['h_md3', 'h_m05', 'h_m03', 'h_mb7', 'h_m14'], WOMEN = ['h_fm1', 'h_fb1', 'h_f02', 'h_f03', 'h_f08'];
// colours of one person as they go into the matrix texture
export function dress(o) {
  const col = new Float32Array(24), set = (i, h, a = 0) => { const c = lin(h); col[i] = c[0]; col[i + 1] = c[1]; col[i + 2] = c[2]; col[i + 3] = a; }, s = lin(o.skin || SKIN[2]); col[0] = s[0] / BASE[0]; col[1] = s[1] / BASE[1]; col[2] = s[2] / BASE[2]; col[3] = o.fat || 0;
  set(4, o.top || '#e9e4d6', o.pa || 0); set(8, o.top2 || '#f0e6cc', o.ps || 0); set(12, o.bot || '#f1ebda', o.pb || 0); set(16, o.bot2 || '#b8892a'); set(20, o.hc || '#ffffff', 1); return { sk: o.sk || 'm', parts: o.parts, col, sc: o.sc || 1, fat: o.fat || 0, old: !!o.old, o };
}
export function outfit(kind, seed) {
  const r = rng((seed * 1e6 | 0) + 17), sc = .955 + r() * .085, skin = SKIN[Math.min(6, (r() * r() * 3 + r() * 5) | 0)], q = { skin, sc }, shirt = () => { if (r() < .4) { const c = r.pick(CHECK); q.top = c[0]; q.top2 = c[1]; q.pa = r() < .55 ? 7 : 6; } else q.top = r.pick(SHIRT); }, man = l => { const h = r.pick(l); q.old = OLD.includes(h); q.fat = Math.max(0, (q.old ? .35 : .05) + r() * .7 - .15); return h; };
  switch (kind) {
    case 'long': { const h = man(r() < .6 ? OLD : MEN), tuck = r() < .45; shirt(); if (r() < .4) { q.top = '#ece7da'; q.pa = 0; } q.bot = r() < .8 ? '#f3eedf' : '#e6dcc2'; q.pb = r() < .35 ? 2 : 3; q.bot2 = r.pick(BORDER); q.parts = [h, tuck ? 't_tuck' : r() < .5 ? 't_shirt' : 't_half', tuck ? 'g_mundu' : 'g_mundu_u', 'l_sandal']; if (q.old && r() < .35) { q.parts.push('g_thorthu'); q.ps = 3; q.top2 = '#efe6d0'; } break; }
    case 'mundu': { const h = man(MEN); shirt(); q.bot = '#f1ebda'; q.pb = 3; q.bot2 = r.pick(BORDER); q.parts = [h, r() < .6 ? 't_half' : 't_shirt', 'g_fold_u', 'l_bare']; break; }
    case 'lungi': { const h = man(MEN), L = r.pick(LUNGI), bare = r() < .22; if (r() < .5) q.top = r.pick(TEE); else shirt(); q.bot = L[0]; q.bot2 = L[1]; q.pb = 1; q.parts = [bare ? 'h_msp' : h, bare ? 't_bare' : r() < .4 ? 't_tee' : 't_half', bare ? 'g_fold' : 'g_fold_u', 'l_bare']; if (bare || r() < .2) { q.parts.push('g_thorthu'); q.ps = r() < .5 ? 1 : 3; q.top2 = bare ? '#d9cfb4' : '#efe6d0'; } break; }
    case 'pants': { const h = man(r() < .6 ? YOUNG : MEN); shirt(); const tuck = r() < .6; q.bot = r.pick(TROUSER); q.parts = [h, tuck ? 't_tuck' : 't_shirt', tuck ? 'l_formal' : 'l_jeans']; break; }
    case 'casual': { const h = man(YOUNG); q.fat *= .4; q.top = r.pick(TEE); if (r() < .4) shirt(); q.bot = r.pick(JEANS); q.parts = [h, r() < .6 ? 't_tee' : 't_half', 'l_jeans']; break; }
    case 'guest': { q.top = r.pick(TEE); q.bot = r.pick(JEANS); q.skin = SKIN[1 + (r() * 3 | 0)]; q.parts = ['h_m10', r() < .5 ? 't_tee' : 't_half', 'l_jeans']; break; }
    case 'kurta': q.top = r() < .6 ? '#efe9da' : r.pick(['#c9d3da', '#b9a88a', '#5a6a7a', '#d8cfae']); q.bot = q.top; q.hc = '#ffffff'; q.parts = ['h_m15', 't_kurta', 'l_kurta']; break;
    case 'saree': { const S = r.pick(SAREE); q.sk = 'f'; q.top = S[2]; q.bot = S[0]; q.bot2 = S[1]; q.pb = 4; q.fat = r() * .6; q.parts = [r.pick(WOMEN.slice(0, 3)), 'f_blouse', 'g_saree', 'g_pallu', 'fl_foot']; break; }
    case 'churi': { q.sk = 'f'; q.top = r.pick(KURTA); q.top2 = r.pick(SHAWL); q.ps = r() < .4 ? 3 : 0; q.bot2 = '#d8a83a'; q.bot = r() < .5 ? '#ece6da' : r.pick(['#2a2c30', '#c9b99a', '#3a4a6a']); q.parts = [r.pick(WOMEN), 'f_half', 'g_skirt', 'g_dupatta', 'fl_pants']; break; }
    case 'abaya': q.sk = 'f'; q.top = q.bot = r() < .8 ? '#121214' : '#1f2430'; q.parts = ['h_f10', 'f_abaya', 'fl_abaya']; break;
    case 'shawl': q.sk = 'f'; q.top = r.pick(KURTA); q.bot = r.pick(['#2a2c30', '#3a3040', '#d8cfba']); q.hc = r.pick(HIJAB); q.parts = ['h_f06', 'f_kurta', 'fl_kurta']; break;
    case 'police': q.top = q.bot = '#a98a58'; q.hc = '#7a6238'; q.sc = 1.02; q.fat = r() * .5; q.parts = ['h_mpo', 't_police', 'l_police']; break;
    case 'hero': Object.assign(q, { skin: '#96643f', sc: 1.02, top: '#7a1e2c', bot: '#f4efe0', bot2: '#b8892a', pb: 2, parts: ['h_m06', 't_shirt', 'g_fold_u', 'l_bare'] }); break;
    case 'heroLong': Object.assign(q, { skin: '#96643f', sc: 1.02, top: '#7a1e2c', bot: '#f4efe0', bot2: '#b8892a', pb: 2, parts: ['h_m06', 't_shirt', 'g_mundu_u', 'l_sandal'] }); break;
    default: return outfit('pants', seed);
  }
  return dress(q);
}
export const FEMALE = new Set(['saree', 'churi', 'abaya', 'shawl']);
