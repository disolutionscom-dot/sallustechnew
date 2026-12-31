// VANDI: boot, main loop and the glue between systems.
import * as THREE from '../vendor/three.module.js';
import M, { loadMap, surface, nearRoad, ground, shore, route } from './world/map.js';
import { buildTextures, loadSurfaces } from './world/textures.js';
import { U, Q } from './world/materials.js';
import { buildCorridor, RT, at, half } from './world/corridor.js';
import { Sky } from './world/sky.js';
import { Terrain, fieldTextures } from './world/terrain.js';
import { Water } from './world/water.js';
import { Roads } from './world/roads.js';
import { World } from './world/world.js';
import { Landmarks } from './world/landmarks.js';
import { RouteWorld } from './world/route.js';
import { BusLine } from './game/line.js';
import { Fleet, makeVehicle, coast } from './vehicles/fleet.js';
import { Traffic } from './vehicles/traffic.js';
import { Crowd } from './people/crowd.js';
import { loadPeople } from './people/body.js';
import { Player } from './game/player.js';
import { Harbour } from './game/harbour.js';
import { Spots } from './game/spots.js';
import { Homes } from './game/homes.js';
import { Jail } from './game/jail.js';
import { Tasks } from './game/tasks.js';
import { Garage } from './game/garage.js';
import { Gun } from './game/gun.js';
import { ChaseCam } from './game/camera.js';
import { Input } from './game/input.js';
import { Post } from './game/post.js';
import { Fx } from './game/fx.js';
import { Probe } from './game/probe.js';
import { Bounce } from './world/bounce.js';
import { initTop } from './world/top.js';
import { Hud } from './game/hud.js';
import { Atlas } from './game/atlas.js';
import { Gps, Jobs, RACES, len } from './game/jobs.js';
import { Ads } from './game/ads.js';
import { RaceHub } from './game/race.js';
import { MISSIONS } from './game/story.js';
import { Police } from './game/police.js';
import { Life } from './game/life.js';
import { Voice } from './game/voice.js';
import { Folk } from './game/folk.js';
import { Deal } from './game/deal.js';
import { Fight } from './game/fight.js';
import { Sound } from './game/audio.js';
import { Menu } from './game/menu.js';
import { SET, LANGS, setLang, one, tr, t as ui, pair, localise } from './i18n.js';
import { PLACES } from './data/places.js';
import { PRESETS, autoPreset, isTouch } from './config.js';
import { Bus, clamp, lerp, smooth, hyp } from './util.js';

const qs = new URLSearchParams(location.search + '&' + location.hash.slice(1)), TEST = qs.has('test'), $ = s => document.querySelector(s);
const G = window.G = { bus: new Bus(), time: 0, hour: 17.1, rate: 1 / 120, paused: false, state: 'boot', M, THREE, MISSIONS };
const wait = () => TEST ? Promise.resolve() : new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))), sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------------------------------------------------------------- progress is kept in this browser
const FRESH = () => ({ v: 1, cash: 500, done: {}, found: {}, best: {}, stats: {}, own: 0, pos: null, set: { sfx: .9, music: .7, sens: 1, wx: 'clear', st: 1, lang: 'ml', cap: 0 } });
G.save = FRESH(); try { const s = JSON.parse(localStorage.getItem('vandi.save')); if (s && s.v === 1) { const f = FRESH(); G.save = { ...f, ...s, set: { ...f.set, ...s.set } }; if (!s.wx2) G.save.set.wx = 'clear'; } } catch { } G.save.wx2 = 1;
setLang(G.save.set.lang); SET.cap = G.save.set.cap ? 1 : 0;
// settings chosen on the title screen are kept at once; progress is only written while playing
G.keep = () => { if (TEST) return; if (G.state === 'play') return G.store(); try { localStorage.setItem('vandi.save', JSON.stringify(G.save)); } catch { } };
G.language = v => { setLang(v); G.save.set.lang = SET.lang; G.voice?.clear(); G.voice?.load(); words(); if (G.atlas) G.atlas.dirty = true; G.keep(); };
G.captions = v => { SET.cap = v ? 1 : 0; G.save.set.cap = SET.cap; if (!SET.cap) { G.voice?.uncaption(); $('#say').classList.remove('on'); } G.keep(); };
// the words that are written in the page itself
function words() {
  for (const e of document.querySelectorAll('#title [data-en]')) { e.dataset.ml = e.dataset.ml || e.textContent; e.textContent = one(e.dataset.ml, e.dataset.en); }
  pair(...$('.tag').children); for (const b of document.querySelectorAll('#start .big, #start .alt, #start .bus')) pair(...b.querySelectorAll('span, small')); if (G.race?.invited) $('#b-race span').textContent += ' · ' + G.race.invited; for (const b of document.querySelectorAll('#ride button')) pair(b.querySelector('b'), b.querySelector('span'));
  for (const s of ['#start .row .txt:not([data-l])', '#dip', '#atlas footer']) for (const e of document.querySelectorAll(s)) localise(e);
  const h2 = $('#atlas h2'); h2.firstChild.nodeValue = one('കണ്ണൂർ', 'Kannur') + ' '; h2.querySelector('small').textContent = SET.lang === 'en' ? '' : 'Kannur';
  for (const b of document.querySelectorAll('.langs button')) { const on = b.dataset.l === SET.lang; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
}
G.day = G.save.day || 0; G.nap = ms => sleep(TEST ? 0 : ms); G.splash = (...a) => G.hud.splash(...a);
G.store = () => { if (G.state !== 'play' || TEST) return; const P = G.player, s = G.save; if (G.jail?.on) s.pos = [...G.jail.H.out.map(Math.round), 0]; else if (!G.jobs.cur) s.pos = [Math.round(P.x), Math.round(P.z), +P.h.toFixed(2)]; s.hour = +G.hour.toFixed(2); s.day = G.day || 0; s.stats.km = (s.stats.km || 0) + P.km; P.km = 0; try { localStorage.setItem('vandi.save', JSON.stringify(s)); } catch { } };
G.pay = n => { if (!n) return; G.save.cash = Math.max(0, G.save.cash + Math.round(n)); G.hud.money(n); if (n > 0) G.bus.emit('cash'); };
G.setRain = (r, now) => { G.sky.rain = r; if (now) { G.sky.over = r ? 1 : 0; U.uWet.value = r ? 1 : 0; } };
G.make = (k, x, z, h, o) => G.fleet.add(makeVehicle(k, x, z, h, o));

async function boot() {
  const bar = p => { $('.lane b').style.width = Math.round(p * 100) + '%'; $('#load').setAttribute('aria-valuenow', Math.round(p * 100)); document.querySelectorAll('#load li').forEach((l, i) => l.classList.toggle('on', p >= i / 4.05)); }; bar(0); await wait();
  await Promise.race([sleep(4000), Promise.allSettled(['600 32px "Baloo Chettan 2"', '800 32px "Baloo Chettan 2"'].flatMap(f => [document.fonts.load(f, 'കണ്ണൂർ'), document.fonts.load(f, 'KL 13')]))]);
  let pick = qs.get('q'); try { pick = pick || localStorage.getItem('vandi.q'); } catch { } const probe = document.createElement('canvas').getContext('webgl2'); if (!probe) { $('#nogl').hidden = false; $('#title').hidden = true; return; } const name = PRESETS[pick] ? pick : autoPreset(probe), q = G.q = { ...PRESETS[name] }; Q.std = q.std; Q.nrm = q.nrm; Q.tex = q.tex; probe.getExtension('WEBGL_lose_context')?.loseContext(); document.body.classList.toggle('post', !!q.post); bar(.06); await wait();
  const surf = loadSurfaces(window.VANDI_ASSET?.tex || './assets/tex.wasm', q.tex).catch(e => console.warn('surfaces', e)); const people = loadPeople(window.VANDI_ASSET?.people || './assets/people.wasm'); people.catch(() => { }); const cv = $('#gl'), R = G.R = new THREE.WebGLRenderer({ canvas: cv, antialias: !q.post, powerPreference: 'high-performance', preserveDrawingBuffer: TEST, stencil: false }); R.shadowMap.enabled = q.shadow > 0; R.toneMapping = THREE.CustomToneMapping; R.setClearColor(0x8aa0b0); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G.lost = true; }); cv.addEventListener('webglcontextrestored', () => location.reload());
  const S = G.S = new THREE.Scene(), cam = G.cam = new THREE.PerspectiveCamera(60, 1, .22, 9000); cam.layers.enable(2);
  loadMap(); buildCorridor(); G.RT = RT; for (const m of MISSIONS) if (m.id !== 'm1') { const n = nearRoad(...m.at, 220, 2, {}); if (n) { const k = hyp(m.at[0] - n.px, m.at[1] - n.pz) || 1, u = n.e.hw + 1.3; m.at = [n.px + (m.at[0] - n.px) / k * u, n.pz + (m.at[1] - n.pz) / k * u]; } } for (const r of RACES) { const n = nearRoad(...r.from, 260, 2, {}); if (n) r.from = [n.px, n.pz]; } bar(.18); await wait(); await surf; buildTextures(q); bar(.40); await wait(); fieldTextures(); G.sky = new Sky(S, R, q); G.ter = new Terrain(S, q); G.wat = new Water(S, q); bar(.48); await wait(); G.roads = new Roads(S, q); G.world = new World(S, R, q); bar(.58); await wait(); G.land = new Landmarks(S, G.world, q); G.way = new RouteWorld(S, G.world, q); initTop(); G.spots = new Spots(G); G.homes = new Homes(G); bar(.64); await wait(); G.fleet = new Fleet(S, q); bar(.70); await wait(); await people; bar(.73); await wait();
  G.crowd = new Crowd(S, q, G.world); G.traffic = new Traffic(G.world, G.fleet, q, G.bus); G.traffic.gates = G.land.gates; G.player = new Player(G.world, G.fleet, G.traffic, G.crowd, G.bus); G.player.wat = G.wat; G.harbour = new Harbour(G); G.cc = new ChaseCam(cam, G.world); G.input = new Input(cv, G.bus); G.input.sens = G.save.set.sens; if (q.post) G.post = new Post(R, q); G.dpr = q.dpr; G.fx = new Fx(G); G.probe = new Probe(G); if (q.std) G.bounce = new Bounce(G); G.snd = new Sound(G); G.gps = new Gps(G); G.hud = new Hud(G); G.jobs = new Jobs(G); G.ads = new Ads(G); G.raceTraffic = 1; G.race = new RaceHub(G); G.line = new BusLine(G); G.test = TEST; G.bus.on('alight', () => G.line.alight()); G.police = new Police(G); G.life = new Life(G); G.voice = new Voice(G); G.folk = new Folk(G); G.deal = new Deal(G); G.fight = new Fight(G); G.way.people(G); G.jail = new Jail(G); G.homes.ready(); G.garage = new Garage(G); G.garage.ready(); G.gun = new Gun(G); G.gun.ready(); G.tasks = new Tasks(G); G.atlas = new Atlas($('#atlas'), G); G.menu = new Menu(G);
  addEventListener('resize', resize); resize(); if (isTouch()) G.input.touchMode(true); bar(.76); await wait(); if (G.save.set.wx === 'rain') G.setRain(1, true); G.sky.set(G.hour, true); wire(); const T = title(); G.player.hide = true; await warm(T[0], T[1], p => bar(.76 + p * .22)); if (!TEST) { G.focus = { x: T[0], z: T[1], y: ground(T[0], T[1]) }; for (let i = 0; i < 90; i++) tick(1 / 30); await compile(); } bar(1); G.state = 'title'; $('#load').hidden = true; $('#start').hidden = false; document.body.classList.remove('boot'); G.bus.emit('ready'); if (!TEST) requestAnimationFrame(loop);
}
const compile = async () => { try { await Promise.race([G.R.compileAsync(G.S, G.cam).then(() => G.wat.prepare(G.R, G.S, G.cam, G.q)), sleep(9000)]); } catch { } };
// build everything around a point before showing it
async function warm(x, z, cb = () => { }) { const { ter, roads, world, q } = G; let n = 0; while (!ter.update(x, z, 8)) { cb(Math.min(.2, n++ * .02)); await wait(); } n = 0; while (!roads.update(x, z, 1)) { cb(.2 + Math.min(.3, n++ * .05)); await wait(); } n = 0; while (!world.load(x, z, q.view, 14)) { cb(.5 + Math.min(.48, n++ * .012)); await wait(); } G.way.warm(x, z); G.bounce?.update(x, z, 64); world.dirty = true; G.crowd.fresh = true; }
G.warm = warm;
export function resize() { const w = Math.max(2, innerWidth), h = Math.max(2, innerHeight), { R, cam } = G, d = Math.min(devicePixelRatio || 1, G.dpr); R.setPixelRatio(d); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (G.post) G.post.size(Math.max(2, Math.round(w * d)), Math.max(2, Math.round(h * d))); if (G.atlas) G.atlas.dirty = true; }
G.resize = resize;

// ---------------------------------------------------------------- title: a slow drift along the Azhikkal road past Colony Gate
function title() { const p = []; for (let d = -36; d <= 88; d += 4) { const q = at(RT.colony.s + d, {}); p.push([q.x + q.tz * .9, q.z - q.tx * .9]); } const L = len(p); G.camFn = dt => { G.tt = (G.tt || 0) + dt; const s = ((G.tt * 1.5) % Math.max(20, L - 60)), at = d => { let r = d; for (let i = 1; i < p.length; i++) { const l = hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (r <= l) return [lerp(p[i - 1][0], p[i][0], r / l), lerp(p[i - 1][1], p[i][1], r / l)]; r -= l; } return p[p.length - 1]; }; const A = at(s), B = at(s + 26), y = ground(...A) + 4.6 + Math.sin(G.tt * .2) * .5, c = G.cam; G.lk = G.lk || [B[0], B[1]]; const k = Math.min(1, dt * .8); G.lk[0] += (B[0] - G.lk[0]) * k; G.lk[1] += (B[1] - G.lk[1]) * k; c.position.set(A[0], y, A[1]); c.lookAt(G.lk[0], y - 1.1, G.lk[1]); const f = innerWidth < innerHeight ? 66 : 50; if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); } c.updateMatrixWorld(); G.focus = { x: A[0], z: A[1], y: y - 4 }; }; return p[0]; }

// ---------------------------------------------------------------- starting, pausing, moving about
async function begin(mode) {
  if (G.state !== 'title') return; G.state = 'load'; G.snd.start(); G.voice.load(); if (isTouch()) G.full(true); $('#title').classList.add('off'); G.hud.fade(true); await sleep(TEST ? 0 : 480); const s = G.save, m1 = MISSIONS[0], gate = mode === 'gate', race = mode === 'race', roam = mode === 'free' || gate, bus = mode === 'bus'; let x, z, h; if (race) { ({ x, z, h } = G.race.start()); } else if (gate) { [x, z, h] = gatePos(); if (G.hour < 7.5 || G.hour > 18) G.hour = 9; } else if (bus) { const p = at(13, {}); x = p.x + p.tz * 4; z = p.z - p.tx * 4; h = 0; if (G.hour < 6.6 || G.hour > 16.2) G.hour = 14.9; if (G.save.set.wx !== 'rain') G.setRain(0, true); } else if (roam && !s.done.m1 && !s.pos) { const n = nearRoad(-60, 2560, 200, 2, {}); x = n.px + n.tz * (n.e.hw + 1.4); z = n.pz - n.tx * (n.e.hw + 1.4); h = Math.atan2(n.tx, n.tz); G.make('bullet', n.px + n.tz * (n.e.hw - .9) + n.tx * 3, n.pz - n.tx * (n.e.hw - .9) + n.tz * 3, h, { mode: 'left', mine: 1, keep: 1 }); } else if ((roam || s.done.m1) && s.pos) { [x, z, h] = s.pos; if (s.hour != null) G.hour = s.hour; } else { G.hour = 16.5; const t = G.land.stn; h = t.h + .35; x = t.x + Math.sin(t.h) * 13; z = t.z + Math.cos(t.h) * 13; }
  G.camFn = null; G.focus = null; G.player.hide = false; G.sky.set(G.hour, true); await land(x, z, h); G.input.enabled = true; G.state = 'play'; $('#hud').hidden = false; $('#pads').hidden = false; G.hud.shown = s.cash; $('#title').hidden = true; if (race) { G.race.open(G.race.invited ? 'friend' : 'garage', true); G.hud.fade(false); return; } if (bus) { await G.line.ride(1, 0, true); return; } G.hud.fade(false); if (!roam && !s.done.m1) G.jobs.play(m1); else if (gate) G.bus.emit('toast', 'ആരോടെങ്കിലും മിണ്ടി നോക്ക്', isTouch() ? 'Walk up to anybody and tap the speech bubble' : 'Walk up to anybody and press E'); else if (roam) G.bus.emit('toast', 'ഇഷ്ടമുള്ള വണ്ടി എടുത്തോ!', 'Take any vehicle you like');
}
// a few steps from the waiting seat at Colony Gate, with the tea stall and the shops in view
const gatePos = () => { const p = at(G.RT.colony.s + 7.4, {}), u = half(G.RT.colony.s) + .9; return [p.x + p.tz * u, p.z - p.tx * u, Math.atan2(-p.tx, -p.tz)]; };
G.toGate = async () => { G.jobs.stop(); G.police.clear(); await G.jump(...gatePos()); };
G.begin = begin;
G.full = on => { const d = document, e = d.documentElement; try { const p = on ? (e.requestFullscreen || e.webkitRequestFullscreen)?.call(e, { navigationUI: 'hide' }) : (d.exitFullscreen || d.webkitExitFullscreen)?.call(d); if (p && p.catch) p.catch(() => { }); } catch { } };
async function land(x, z, h) { const P = G.player; G.traffic.warm = false; G.traffic.pt = 19; P.place(x, z, h); let p = P; for (let r = 0; r < 6 && P.blocked(P.x, P.z, .35); r++) { const n = nearRoad(P.x, P.z, 200, 3, {}); if (!n) break; P.place(n.px, n.pz, h); } G.cc.snap(p); for (const v of [...G.fleet.list]) if (hyp(v.x - x, v.z - z) > 330 && !v.keep) G.fleet.remove(v); await warm(P.x, P.z); G.traffic.warm = false; G.traffic.pt = 19; for (let i = 0; i < 40; i++) tick(1 / 30, true); G.cc.snap(P); }
G.jump = async (x, z, h, seize) => { G.freeze = true; G.hud.fade(true); await sleep(TEST ? 0 : 520); if (G.player.v) { const v = G.player.v; G.player.v = null; v.mode = 'left'; G.bus.emit('leave', v); } if (seize) G.fleet.remove(seize); await land(x, z, h); G.freeze = false; G.hud.fade(false); };
G.unstick = () => { const P = G.player, v = P.v, n = nearRoad(P.x, P.z, 900, 3, {}); if (!n) return; if (v && !v.d.boat) { v.x = n.px; v.z = n.pz; v.y = surface(n.px, n.pz) + .2; v.h = Math.atan2(n.tx, n.tz); v.vx = v.vz = v.w = 0; v.pitch = v.roll = 0; G.cc.snap(P); } else { P.place(n.px, n.pz, P.h); if (v) G.bus.emit('leave', v); G.cc.snap(P); } };
G.callAuto = (k = 'auto') => { const P = G.player, n = nearRoad(P.x, P.z, 160, 3, {}); if (!n) return; if (P.v?.own && P.v.k === k) return; const s = clamp(n.s + 7, 2, n.e.L - 2), t = s - n.s; const at = [n.px + n.tx * t + n.tz * n.e.hw * .4, n.pz + n.tz * t - n.tx * n.e.hw * .4, Math.atan2(n.tx, n.tz)]; for (const v of [...G.fleet.list]) if (v !== P.v && hyp(v.x - at[0], v.z - at[1]) < 4) G.fleet.remove(v); G.garage.bring(k, ...at); G.bus.emit('toast', ...(k === 'auto' ? ['ഓട്ടോ എത്തി!', 'Your auto is here'] : ['വണ്ടി എത്തി!', 'Your vehicle is here'])); };
G.replay = async m => { G.jobs.stop(); G.police.clear(); await G.jump(m.at[0], m.at[1], 0); G.save.cash += m.need || 0; G.jobs.play(m); };
G.hold = () => { const p = G.menu.on || !G.atlas.el.hidden; G.paused = p && G.state === 'play'; G.input.enabled = !p && G.state === 'play'; if (p && document.pointerLockElement) document.exitPointerLock(); };
G.openMap = () => { G.atlas.open(); G.hold(); }; const shutMap = () => { G.atlas.el.hidden = true; G.hold(); };
G.marks = () => { const o = [], J = G.jobs, s = G.save, P = G.player; if (G.race?.other) { const v = G.race.other.v; o.push({ x: v.x, z: v.z, t: 'F', c: '#e0218a', far: 1, big: 1 }); } if (!J.cur) { const m = J.next; if (m) o.push({ x: m.at[0], z: m.at[1], t: String(MISSIONS.indexOf(m) + 1), c: '#c3161c', far: 1, big: 1 }); for (const r of RACES) o.push({ x: r.from[0], z: r.from[1], t: 'R', c: '#1674b3' }); } for (const p of PLACES) if (p.spot && !s.found[p.id]) o.push({ x: p.x, z: p.z, t: '?', c: '#17713f' }); for (const w of G.life.shops) o.push({ x: w.x, z: w.z, t: 'W', c: '#5b6167' }); for (const S of G.deal.shops) if (KIT.has(S.trade) && hyp(S.x - P.x, S.z - P.z) < 190) o.push({ x: S.x, z: S.z, t: '₹', c: '#0b7f7b' }); { const c = G.folk.pc.cgSeat; o.push({ x: c.x, z: c.z, t: 'C', c: '#1c3f8a' }); } for (const h of G.homes.list) { const own = h.id === 'mine', d = hyp(h.x - P.x, h.z - P.z); if (h.police ? d < 700 : own || d < 500) o.push({ x: h.x, z: h.z, t: h.police ? 'P' : 'H', c: h.police ? '#1c3f7a' : own ? (s.house ? '#17713f' : '#c3161c') : '#a8692a', far: own && !!s.house, big: own }); } if (!J.cur) for (const r of G.gun.ranges) if (hyp(r.x - P.x, r.z - P.z) < 500) o.push({ x: r.x, z: r.z, t: 'T', c: '#e2571c' }); if (!J.cur) for (const b of G.harbour.boats) if (b !== P.v) o.push({ x: b.x, z: b.z, t: 'B', c: '#0e6d92' }); if (G.myAuto && !G.myAuto.gone && G.myAuto !== P.v) o.push({ x: G.myAuto.x, z: G.myAuto.z, t: 'A', c: '#f5c518', f: '#141414', far: 1 }); for (const c of G.police.jeeps) o.push({ x: c.x, z: c.z, k: 'cop', i: c.id }); const T = J.tgt || G.gps.to; if (T) o.push({ x: T.x, z: T.z, k: 'goal', far: 1 }); return o; };
function wire() {
  const B = G.bus; $('#b-play').addEventListener('click', () => begin('story')); $('#b-free').addEventListener('click', () => begin('free')); $('#b-bus').addEventListener('click', () => begin('bus')); $('#b-gate').addEventListener('click', () => begin('gate')); $('#b-race').addEventListener('click', () => begin('race')); for (const [b, t] of [['#b-help', 'help'], ['#b-set', 'set'], ['#b-about', 'about']]) $(b).addEventListener('click', () => G.menu.open(t)); if (G.save.done.m1) { $('#b-play span').textContent = 'തുടരാം'; $('#b-play small').textContent = 'Continue'; }
  for (const [v, name] of LANGS) { const b = document.createElement('button'); b.className = 'txt'; b.dataset.l = v; b.lang = v; b.textContent = name; b.addEventListener('click', () => G.language(v)); $('.langs').append(b); } words();
  $('#atlas [data-close]').addEventListener('click', shutMap); const card = G.atlas.card; B.on('mappick', p => { const nm = p.id, d = route(G.player.x, G.player.z, p.x, p.z), km = d ? (len(d) / 1000).toFixed(1) + ' km by road' : ''; card.hidden = false; const [big, small] = nm ? tr(p.ml, p.en) : tr('അടയാളം', 'Marked place'); card.children[0].textContent = big; card.children[1].textContent = [small, km && ui(km)].filter(Boolean).join(' · '); card.children[2].textContent = p.note ? ui(p.note) : ''; const [a, f] = card.querySelectorAll('button'); a.textContent = ui('Show the way'); a.onclick = () => { G.gps.user = { x: p.x, z: p.z }; shutMap(); }; const can = nm && !G.jobs.cur && !G.police.h && (!p.spot || G.save.found[p.id]); f.hidden = !can; f.textContent = ui('Take a cab · ₹50'); f.onclick = async () => { if (G.save.cash < 50) { B.emit('toast', '₹50 വേണം', 'A cab costs ₹50'); return; } shutMap(); G.pay(-50); const n = nearRoad(p.x, p.z, 300, 3, {}); await G.jump(n.px + n.tz * (n.e.hw + .8), n.pz - n.tx * (n.e.hw + .8), Math.atan2(n.tx, n.tz)); }; G.gps.user = { x: p.x, z: p.z }; });
  B.on('act', a => { if (G.state !== 'play' || G.ads?.on) return; if (G.race.on) { if (a === 'pause' || a === 'back') G.race.back(); return; } if (G.garage.on) { if (a === 'pause' || a === 'back') G.garage.back(); return; } if (a === 'pause' || a === 'back') { if (G.deal.cur) return G.deal.close(); if (!G.atlas.el.hidden) return shutMap(); if (G.menu.on) return G.menu.close(); if (a === 'pause') G.menu.open(); return; } if (a === 'tasks') { G.menu.on ? G.menu.close() : G.menu.open('jobs'); return; } if (a === 'map') { if (G.menu.on || G.jail.on || G.race.live?.net) return; G.atlas.el.hidden ? G.openMap() : shutMap(); return; } if (G.paused || G.freeze) return; const P = G.player; if (G.deal.cur && /^n\d$/.test(a)) return G.deal.pick(+a[1] - 1); if (a === 'use') { if (!G.deal.cur && G.spots.use()) return; if (P.v || !G.deal.use()) a = 'enter'; } if (a === 'enter') { G.deal.close(); P.toggle(); } if (!P.v && !G.line.me) { if (a === 'hit') G.fight.hit(); if (a === 'arm') G.fight.next(); if (a === 'bag') G.deal.openBag(); if (a === 'greet') G.deal.greet(); if (a === 'sit') sit(); } if (G.line.me) { if (a === 'cam') { G.line.view = 1 - G.line.view; G.cc.snap(P); } if (a === 'next') G.line.skip(); if (a === 'duty') G.line.wheel(); if (a !== 'horn' && a !== 'radio') return; } if (a === 'cam') { G.cc.mode = (G.cc.mode + 1) % (P.v ? 3 : 2); if (G.cc.mode === 2) { G.cc.yaw = P.v.h + Math.PI; G.cc.pitch = .17; } } if (a === 'mundu' && !P.v) { P.outfit = P.outfit === 'hero' ? 'heroLong' : 'hero'; B.emit('toast', ...(P.outfit === 'hero' ? ['മുണ്ട് മടക്കിക്കുത്തി!', 'Mundu folded up'] : ['മുണ്ട് അഴിച്ചിട്ടു', 'Mundu let down'])); } if (a === 'lights') { P.lights = P.lights ? 0 : 1; } if (a === 'horn' && P.v && P.v.k === 'amb') { } });
  B.on('bump', (p, v) => { if (p.fight || p.fix) return; if (!p.speaking && Math.random() < .7) G.voice.say(p, 'bump'); if (p.A) p.A.flinch(0, .5); if (v > 5 && Math.random() < .3 && !p.brain) { G.crowd.knock(p, Math.sin(P().h) * 1.6, Math.cos(P().h) * 1.6, .8, .6); G.deal.praise(-1); } }); B.on('dodge', p => { if (Math.random() < .5) G.voice.say(p, 'car'); }); B.on('knock', (p, v) => { G.voice.say(p, 'hurt'); G.deal.praise(-4); p.byMe = v && v.mode === 'player' ? 1 : 0; });
  // whoever you ran into gets up and tells you what they think of it
  B.on('angry', p => { if (p.hidden || p.gone) return; G.voice.hush(p); G.voice.say(p, 'abu'); if (!P().v && p.D < 9) G.fight.rouse(p, { hit: 1 }); });
  B.on('leave', () => { if (G.cc.mode === 2) G.cc.mode = 0; }); B.on('crash', q => { G.cc.shake = Math.min(.5, q * .03); }); B.on('unlock', () => { if (G.state === 'play' && !G.paused && !G.race.on) G.menu.open(); }); B.on('retry', m => { G.retry = m; setTimeout(() => { if (!G.jobs.cur && G.retry === m) B.emit('toast', 'വീണ്ടും നോക്കാം: മാപ്പിലെ ചുവന്ന അക്കം', 'Try again from the red number on the map'); }, 3400); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { G.store(); if (G.state === 'play' && !G.paused && !G.race.on && !TEST) G.menu.open(); if (G.snd.c) G.snd.c.suspend(); } else if (G.snd.c) G.snd.c.resume(); });
}

const P = () => G.player, KIT = new Set(['hardware', 'medical', 'textile']);
// a bench if there is one within reach, otherwise the ground
function sit() { const p = G.player; if (p.sit) return p.getUp(); if (p.stun > 0 || p.air || p.swim || G.fight.on) return; let b = null, d = 2.4; for (const s of G.folk.seats) { const q = hyp(s.x - p.x, s.z - p.z); if (q < d && !G.crowd.list.some(k => k.sit && hyp(k.x - s.x, k.z - s.z) < .5)) { d = q; b = s; } } if (!b) { G.bus.emit('toast', 'ഇരിക്കാൻ സ്ഥലമില്ല', 'No free seat here. Bus stops have benches'); return; } p.sitOn(b); G.bus.emit('toast', 'ഇരുന്നു', 'Resting: time passes quickly and you feel better'); }

// ---------------------------------------------------------------- the loop
let last = 0, ema = 16, low = 0, high = 0;
function loop(t) { requestAnimationFrame(loop); const ms = Math.min(120, t - last || 16); last = t; if (document.hidden || G.lost) return; if (!G.atlas.el.hidden) { G.atlas.draw(ms / 1000); G.snd.update(ms / 1000); return; } if (G.paused && G.state === 'play' && !G.race?.live?.net) { G.snd.update(ms / 1000); return; } // against a friend the car must keep real time even on a slow phone, so a long frame is cut into steps
  const n = G.race?.live?.net && ms > 60 ? Math.ceil(ms / 50) : 1; for (let k = 1; k < n; k++) tick(ms / 1000 / n, true); tick(ms / 1000 / n); render(); ema += (ms - ema) * .06; adapt(); }
// keep things smooth by trading resolution; if a cut does not help (a 30 Hz screen, a busy processor) it is undone
let trial = null, rest = 0;
function adapt() {
  if (G.state !== 'play') return; if (trial) { if (--trial.n <= 0) { if (ema > trial.e * .92) { G.dpr = trial.d; rest = 2400; resize(); } trial = null; low = 0; } return; } if (rest > 0) { rest--; return; }
  if (ema > 23.5) low++; else low = Math.max(0, low - 2); if (ema < 17.8) high++; else high = 0;
  if (low > 80 && G.dpr > .61) { trial = { d: G.dpr, e: ema, n: 100 }; G.dpr = Math.max(.6, G.dpr * .82); low = 0; high = -900; resize(); } else if (high > 600 && G.dpr < G.q.dpr - .01) { G.dpr = Math.min(G.q.dpr, G.dpr * 1.12); high = 0; resize(); }
}
G.fps = () => 1000 / ema;
const NONE = { mx: 0, my: 0, thr: 0, steer: 0, hand: false, sprint: false, jump: false, walk: false, horn: false };
export function tick(dt, quiet) {
  const { player: P, cc, input, sky, traffic, crowd, world, ter, roads, wat, cam } = G; if (!P) return; dt = Math.min(dt, .06); G.time += dt; U.uTime.value += dt; const raw = input.poll(dt), live = G.state === 'play' && !G.freeze, i = live ? raw : NONE; if (G.freeze && P.v) { P.v.vx *= .9; P.v.vz *= .9; }
  const h0 = G.hour; G.hour = (G.hour + (G.state === 'play' ? dt * G.rate * (G.line.me ? .1 : P.sit && !G.fight.on ? 6 : 1) : 0)) % 24; if (G.hour < h0) G.day = (G.day || 0) + 1; G.skyT = (G.skyT || 0) - dt; if (G.skyT <= 0) { G.skyT = .25; sky.set(G.hour); } sky.update(dt, cam); const n = Math.max(1, Math.ceil(dt / .0125)); for (let k = 0; k < n; k++) P.update(dt / n, i, cc.yaw);
  const f = G.focus || P; U.uFocus.value.set(f.x, f.y, f.z); const hs = G.hour, dens = lerp(.32, 1, smooth(4.8, 7.5, hs) * (1 - smooth(21, 23.6, hs))) * (sky.rain > .1 ? .75 : 1); traffic.scale = dens * G.raceTraffic; G.line.update(dt); const near = P.v || P.hide ? crowd.list : crowd.list.concat(P); traffic.update(dt, f, cam, near); crowd.update(dt, f, cam, G.fleet.list, G.time, dens * (sky.rain > .1 ? .5 : 1), G.bus); for (const v of G.fleet.list) if (v.mode === 'left') settleLeft(v, dt);
  G.land.update(dt, f, cam, G.time); G.life.update(dt); G.harbour.update(dt, f); G.homes.update(dt); if (G.state === 'play') { G.spots.update(dt); G.gun.update(dt); G.jail.update(dt); G.garage.update(dt); G.tasks.update(dt); G.folk.update(dt); G.fight.update(dt); G.deal.update(dt); G.police.update(dt); G.jobs.update(dt); G.race.update(dt); G.gps.update(dt); }
  if (G.state === 'play') G.ads?.update(dt);
  if (G.camFn) G.camFn(dt, cam, input.look()); else cc.update(dt, P, input, input.look()); const g = G.focus || P; ter.update(g.x, g.z, 1); roads.update(g.x, g.z, 1); G.way.update(g.x, g.z, 1); world.update(cam, g, TEST ? 40 : 3.2); wat.update(cam, sky); if (G.bounce) { G.bounce.update(g.x, g.z); G.bounce.light(sky); } G.fx.update(dt); G.voice.update(dt); if (!quiet) { G.hud.update(dt, i); G.snd.update(dt); }
}
const settleLeft = (v, dt) => { if (v.d.boat) return; if (hyp(v.vx, v.vz) > .02 || Math.abs(v.w) > .02 || v.air || (v.setl = (v.setl || 0) + dt) < 1) coast(v, dt); else v.vx = v.vz = v.w = 0; };
export function render() { const { R, S, cam, post, fleet, crowd, player } = G; fleet.render(cam, U.uNight.value); crowd.render(cam, fleet, G.time, player.hide ? null : player); G.fx.draw(cam); G.probe.update(); G.wat.reflect(R, S, cam, G.q); const ex = lerp(1.06, 2.1, U.uNight.value) * lerp(1, 1.18, G.sky.over); if (post) { post.exp = ex; post.render(S, cam, G.time); } else { R.toneMappingExposure = ex * lerp(1.02, 1.5, U.uNight.value); R.render(S, cam); } }
G.tick = tick; G.render = render;
boot().catch(e => { console.error(e); $('#load').replaceChildren(Object.assign(document.createElement('p'), { textContent: 'The game could not start: ' + e.message })); });
