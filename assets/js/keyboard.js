// The keyboard on the home page: a real 3D model you can press, drawn with three.js (MIT).
// Every coloured key comes from catalog.js. Nothing here needs editing to add a tool.
import * as T from '../vendor/three-lite.min.js';
import { ICONS } from './icons.js';

const PITCH = 1.06, TRAVEL = .27, H = .5;
const COLOURS = {
  tool: { cap: '#ffffff', ink: '#0a1240' },
  game: { cap: '#ffc916', ink: '#0a1240' },
  app: { cap: '#46e3e6', ink: '#0a1240' },
  talk: { cap: '#ff7152', ink: '#0a1240' },
  find: { cap: '#dfe5ff', ink: '#0a1240' },
  extra: { cap: '#8fa1ff', ink: '#0a1240' },
  blank: { cap: '#2a3cb4', ink: '#a9b6ff' },
};
// the full board: ten columns, four rows. Names in brackets are the working extras
const FULL = ['QWERTYUIOP', [...'ASDFGHJKL', 'enter'], [...'ZXCVBNM', 'prev', 'next', 'shuffle']];
const EXTRA = { enter: 'corner-down-left', prev: 'chevron-left', next: 'chevron-right', shuffle: 'dices', theme: 'sun-moon', sound: 'volume-2' };
// the compact board for phones: [key, column, row, width]
const PAD = [['P', 0, 0], ['O', 1, 0], ['I', 2, 0], ['E', 3, 0], ['F', 0, 1], ['G', 1, 1], ['N', 2, 1], ['S', 3, 1], ['A', 0, 2], ['V', 1, 2, 2], ['M', 3, 2], ['C', 0, 3], ['W', 1, 3], ['R', 2, 3], ['T', 3, 3], [' ', 0, 4, 2], ['J', 2, 4], ['H', 3, 4]];

const lerp = (a, b, t) => a + (b - a) * t;

// one keycap: rounded rectangles stacked and joined, with a shallow dish on top
function capGeometry(w) {
  const seg = 7, W = w * PITCH - (PITCH - 1), rings = [], pos = [], uv = [], idx = [], col = [];
  const ring = (inset, r, y, dish) => {
    const hw = W / 2 - inset, hd = .5 - inset, row = [];
    [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], c) => {
      for (let i = 0; i <= seg; i++) {
        const a = c * Math.PI / 2 + i / seg * Math.PI / 2, x = sx * (hw - r) + Math.cos(a) * r, z = sz * (hd - r) + Math.sin(a) * r;
        row.push([x, y - dish * (1 - Math.min(1, (z / .42) ** 2)), z]);
      }
    });
    rings.push(row);
  };
  ring(.012, .1, 0, 0); ring(.03, .11, H * .3, 0); ring(.07, .13, H * .78, 0); ring(.085, .14, H * .9, .01);
  ring(.105, .14, H * .97, .028); ring(.135, .13, H, .038); ring(.2, .1, H, .042); ring(.32, .06, H, .044);
  const n = rings[0].length;
  rings.forEach(r => r.forEach(([x, y, z]) => { pos.push(x, y, z); uv.push(x / W + .5, .5 - z); const c = lerp(.42, 1, Math.min(1, (y / H) * 1.25)); col.push(c, c, lerp(c, 1, .12)); }));
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n, c = a + n, d = b + n; idx.push(a, c, b, b, c, d); }
  const mid = pos.length / 3; pos.push(0, H - .044, 0); uv.push(.5, .5); col.push(1, 1, 1);
  for (let i = 0, a = (rings.length - 1) * n; i < n; i++) idx.push(a + i, mid, a + (i + 1) % n);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

function slab(w, d, h, r, bevel) {
  const s = new T.Shape(), x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d); s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 10 }); g.rotateX(-Math.PI / 2); return g;
}

const picture = (name, colour) => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 24 24" fill="none" stroke="${colour}" color="${colour}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`); });

async function capTexture(k, max) {
  const S = 256, w = Math.round(S * k.w), c = document.createElement('canvas'), x = c.getContext('2d'), col = COLOURS[k.kind]; c.width = w; c.height = S;
  x.fillStyle = col.cap; x.fillRect(0, 0, w, S); x.fillStyle = col.ink; x.textBaseline = 'middle';
  if (k.kind === 'find') {
    const im = await picture('search', col.ink); x.font = '700 60px "Anek Latin", sans-serif'; const t = k.w > 2 ? 'Search everything' : 'Search', tw = x.measureText(t).width, ox = (w - tw - 78) / 2; if (im) x.drawImage(im, ox, S / 2 - 32, 60, 60); x.fillText(t, ox + 78, S / 2 + 6);
  } else if (EXTRA[k.ch]) { const im = await picture(EXTRA[k.ch], col.ink); if (im) x.drawImage(im, (w - 104) / 2, (S - 104) / 2 + 4, 104, 104);
  } else if (k.item) {
    const im = await picture(k.item.icon, col.ink), big = k.kind === 'game' ? 150 : 104;
    x.font = '800 46px "Anek Latin", sans-serif'; x.fillText(k.ch, 52, 72);
    if (k.w > 1.5) { x.font = '800 78px "Anek Latin", sans-serif'; const tw = x.measureText('VANDI').width; if (im) x.drawImage(im, w / 2 - (tw + 176) / 2, S / 2 - 66, 150, 150); x.fillText('VANDI', w / 2 - (tw + 176) / 2 + 172, S / 2 + 16); }
    else if (im) x.drawImage(im, (w - big) / 2 + 12, (S - big) / 2 + 18, big, big);
  } else { x.font = '600 64px "Anek Latin", sans-serif'; x.fillText(k.ch, 60, 80); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, max); return t;
}

export async function createKeyboard(canvas, { items, compact, still, onPick, onHover }) {
  const R = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.shadowMap.autoUpdate = false;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(compact ? 24 : 26, 1, .1, 100), board = new T.Group(); scene.add(board);
  const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; scene.environmentIntensity = .5; pm.dispose();
  const sun = new T.DirectionalLight('#fff8ee', 2.35); sun.position.set(-5.5, 9.5, -4.2); sun.castShadow = true; sun.shadow.mapSize.set(compact ? 1024 : 2048, compact ? 1024 : 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
  const sc = sun.shadow.camera; sc.left = -8; sc.right = 8; sc.top = 6; sc.bottom = -6; sc.near = 1; sc.far = 28; scene.add(sun, sun.target);

  const by = Object.fromEntries(items.map(i => [i.key, i])), keys = [];
  const put = (ch, x, z, w = 1) => { const item = by[ch], kind = ch === ' ' ? 'find' : EXTRA[ch] ? 'extra' : item ? item.kind : 'blank'; keys.push({ ch, x, z, w, item, kind, y: 0, v: 0, to: 0, lift: 0 }); };
  if (compact) PAD.forEach(([ch, c, r, w = 1]) => put(ch, (c + (w - 1) / 2 - 1.5) * PITCH, (r - 2) * PITCH, w));
  else { FULL.forEach((s, r) => [...s].forEach((ch, c) => put(ch, (c - 4.5) * PITCH, (r - 1.5) * PITCH))); put('theme', -4.5 * PITCH, 1.5 * PITCH); put(' ', 0, 1.5 * PITCH, 8); put('sound', 4.5 * PITCH, 1.5 * PITCH); }

  const bw = (compact ? 4 : 10) * PITCH + .5, bd = (compact ? 5 : 4) * PITCH + .5;
  const shell = new T.Mesh(slab(bw, bd, .42, .34, .07), new T.MeshStandardMaterial({ color: '#0b1550', roughness: .42, metalness: .15 })); shell.position.y = -.5; shell.receiveShadow = shell.castShadow = true; board.add(shell);
  const floor = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: .34, color: '#050a3c' })); floor.rotation.x = -Math.PI / 2; floor.position.y = -.95; floor.receiveShadow = true; scene.add(floor);

  const geo = {}, max = R.capabilities.getMaxAnisotropy();
  await Promise.all(keys.map(async k => { k.map = await capTexture(k, max); }));
  for (const k of keys) { const m = k.mesh = new T.Mesh(geo[k.w] ||= capGeometry(k.w), new T.MeshStandardMaterial({ map: k.map, vertexColors: true, roughness: .46, metalness: 0 })); m.position.set(k.x, 0, k.z); m.castShadow = m.receiveShadow = true; m.userData.k = k; board.add(m); }

  // ---------------------------------------------------------------- framing
  const view = compact ? { yaw: -.3, pitch: .98 } : { yaw: -.46, pitch: .8 };
  let W = 0, HH = 0, dist = 20;
  const aim = () => { cam.position.set(Math.sin(view.yaw) * Math.cos(view.pitch) * dist, Math.sin(view.pitch) * dist, Math.cos(view.yaw) * Math.cos(view.pitch) * dist); cam.lookAt(0, compact ? -.05 : -.1, compact ? .06 : .1); };
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || (w === W && h === HH)) return; W = w; HH = h; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    // step back until the whole board fits
    const c = []; for (const x of [-bw / 2 - .1, bw / 2 + .1]) for (const z of [-bd / 2 - .1, bd / 2 + .1]) for (const y of [-.6, H]) c.push(new T.Vector3(x, y, z)); const v = new T.Vector3();
    for (dist = 5; dist < 60; dist += .15) { aim(); cam.updateMatrixWorld(); if (c.every(p => { v.copy(p).project(cam); return Math.abs(v.x) < .97 && Math.abs(v.y) < .95; })) break; } wake();
  }

  // ---------------------------------------------------------------- motion: every key is a small spring
  let raf = 0, last = 0, visible = true, tx = 0, ty = 0, rx = 0, ry = 0, intro = still ? 9 : 0, dead = false;
  if (!still) keys.forEach(k => { k.y = 4.2 + Math.random() * 1.4; k.hold = .05 + (k.x + bw / 2) / bw * .5 + Math.random() * .12; }); const DROP = 1.6;
  function frame(t) {
    raf = 0; if (dead || !visible) { last = 0; return; } const dt = Math.min(.032, (t - (last || t - 16)) / 1000); last = t; intro += dt; let busy = intro < DROP, moved = false;
    for (const k of keys) {
      if (k.hold > 0) { k.hold -= dt; if (k.hold > 0) { k.mesh.visible = false; continue; } } k.mesh.visible = true;
      const goal = k.to + k.lift, f = (goal - k.y) * 620 - k.v * 30; k.v += f * dt; k.y += k.v * dt; if (k.y < -TRAVEL - .04) { k.y = -TRAVEL - .04; k.v *= -.25; }
      if (Math.abs(k.v) > .004 || Math.abs(goal - k.y) > .0015) busy = moved = true; else { k.y = goal; k.v = 0; } k.mesh.position.y = k.y;
    }
    rx += (tx - rx) * Math.min(1, dt * 7); ry += (ty - ry) * Math.min(1, dt * 7); if (Math.abs(tx - rx) + Math.abs(ty - ry) > .0006) busy = true; board.rotation.set(rx, ry, 0);
    if (moved || busy) R.shadowMap.needsUpdate = true; R.render(scene, cam); if (busy) wake(); else last = 0;
  }
  const wake = () => { if (!raf && visible && !dead) raf = requestAnimationFrame(frame); };

  // ---------------------------------------------------------------- pressing
  function down(k) { k.to = -TRAVEL; if (still) { k.y = 0; } for (const o of keys) if (o !== k) { const d = Math.hypot(o.x - k.x, o.z - k.z); if (d < 3.4 && !still) setTimeout(() => { o.v += .95 * (1 - d / 3.4); wake(); }, d * 42); } wake(); }
  function up(k) { k.to = 0; wake(); }
  const tap = (k, ms = 130) => { down(k); setTimeout(() => up(k), ms); };
  const ray = new T.Raycaster(), p = new T.Vector2(); const at = e => { const r = canvas.getBoundingClientRect(); p.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(p, cam); const h = ray.intersectObjects(keys.map(k => k.mesh), false)[0]; return h ? h.object.userData.k : null; };
  let hot = null, held = null, sx = 0, sy = 0;
  const hover = k => { if (k === hot) return; if (hot) hot.lift = 0; hot = k; if (k) k.lift = .07; canvas.style.cursor = k ? 'pointer' : ''; onHover && onHover(k); wake(); };
  canvas.addEventListener('pointermove', e => { if (held && Math.hypot(e.clientX - sx, e.clientY - sy) > 12) { up(held); held = null; } if (e.pointerType === 'mouse') hover(at(e)); });
  canvas.addEventListener('pointerleave', () => { hover(null); if (held) { up(held); held = null; } });
  canvas.addEventListener('pointercancel', () => { if (held) { up(held); held = null; } });
  canvas.addEventListener('pointerdown', e => { const k = at(e); if (!k) return; held = k; sx = e.clientX; sy = e.clientY; down(k); });
  canvas.addEventListener('pointerup', () => { if (!held) return; const k = held; held = null; setTimeout(() => up(k), 70); onPick(k, 'pointer'); });

  const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { last = 0; wake(); } }); seen.observe(canvas);
  const ro = new ResizeObserver(size); ro.observe(canvas); size(); R.shadowMap.needsUpdate = true; wake();
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; canvas.dispatchEvent(new CustomEvent('gone')); });

  return {
    keys, find: ch => keys.find(k => k.ch === ch), press: (ch, from = 'key') => { const k = keys.find(q => q.ch === ch); if (k) { tap(k); onPick(k, from); } return !!k; },
    down: ch => { const k = keys.find(q => q.ch === ch); if (k) down(k); return k; }, up: ch => { const k = keys.find(q => q.ch === ch); if (k) up(k); },
    tilt: (x, y) => { if (still) return; tx = y * .07; ty = x * .1; wake(); }, scroll: q => { if (!still) { tx = -q * .5; wake(); } },
    destroy: () => { dead = true; cancelAnimationFrame(raf); seen.disconnect(); ro.disconnect(); R.dispose(); },
  };
}
