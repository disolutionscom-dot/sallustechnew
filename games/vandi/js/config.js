// Quality presets. `auto` picks one from the device and the frame rate then nudges resolution.
export const PRESETS = {
  low: { name: 'low', std: false, nrm: 0, tex: 256, dpr: 1.2, shadow: 0, shadowFar: 80, env: false, water: 0, reflect: 0, view: 420, haze: 600, terrain: 620, roads: 420, lod: 70, near: 24, mid: 90, under: 26, props: 170, trees: .55, shadowKeep: 40, post: 0, peds: 14, cars: 18, parked: 60 },
  medium: { name: 'medium', std: true, nrm: 1, tex: 256, dpr: 1.65, shadow: 1024, shadowFar: 85, env: true, water: 0, reflect: .34, view: 620, haze: 900, terrain: 860, roads: 560, lod: 110, near: 38, mid: 140, under: 38, props: 230, trees: .75, shadowKeep: 90, post: 0, peds: 22, cars: 30, parked: 80 },
  high: { name: 'high', std: true, nrm: 2, tex: 512, dpr: 1.5, shadow: 2048, shadowFar: 150, env: true, water: 1, reflect: .5, view: 900, haze: 1250, terrain: 1250, roads: 760, lod: 190, near: 70, mid: 230, under: 62, props: 320, trees: 1, shadowKeep: 150, post: 1, peds: 38, cars: 46, parked: 110 },
  ultra: { name: 'ultra', std: true, nrm: 2, tex: 512, dpr: 2, shadow: 3072, shadowFar: 210, env: true, water: 1, reflect: .66, view: 1300, haze: 1800, terrain: 1650, roads: 1000, lod: 260, near: 105, mid: 320, under: 90, props: 420, trees: 1.15, shadowKeep: 190, post: 2, peds: 52, cars: 60, parked: 140 },
};
export const isTouch = () => matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
export function autoPreset(gl) {
  const touch = isTouch(), mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4; let gpu = '';
  try { const e = gl.getExtension('WEBGL_debug_renderer_info'); gpu = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); } catch { }
  if (/swiftshader|llvmpipe|software/i.test(gpu)) return 'low';
  if (touch) { const a = /Adreno.*?(\d{3})/.exec(gpu); if (a) return +a[1] >= 640 || (+a[1] >= 610 && mem >= 8) ? 'medium' : 'low'; return /Apple|Mali-G(7[6-9]|[6-9]1\d|7\d\d)|Immortalis|Xclipse/i.test(gpu) || (mem >= 6 && cores >= 8) ? 'medium' : 'low'; }
  if (/Intel.*(HD|UHD)|Mali|PowerVR/i.test(gpu)) return 'medium';
  return 'high';
}
