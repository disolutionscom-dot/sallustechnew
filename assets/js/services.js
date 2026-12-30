// Services page: the loose keys can be pulled about with a mouse and spring home when let go.
import { $$, still, thock } from './site.js';
import { animate, spring } from '../vendor/anime-lite.min.js';

if (!still && matchMedia('(hover: hover) and (pointer: fine)').matches) $$('.loose .key').forEach(k => {
  let x = 0, y = 0, go = null; k.addEventListener('pointerdown', e => { go?.pause(); k.setPointerCapture(e.pointerId); x = e.clientX; y = e.clientY; k.style.zIndex = 5; k.style.transition = 'none'; });
  k.addEventListener('pointermove', e => { if (!k.hasPointerCapture(e.pointerId)) return; const dx = e.clientX - x, dy = e.clientY - y; k.style.transform = `translate(${dx}px, ${dy}px) rotate(${Math.max(-16, Math.min(16, dx * .07))}deg)`; k.dataset.p = [dx, dy]; });
  k.addEventListener('lostpointercapture', () => { const [dx, dy] = (k.dataset.p || '0,0').split(',').map(Number); const o = { x: dx, y: dy, r: Math.max(-16, Math.min(16, dx * .07)) }; go = animate(o, { x: 0, y: 0, r: 0, ease: spring({ stiffness: 210, damping: 13 }), onUpdate: () => { k.style.transform = `translate(${o.x}px, ${o.y}px) rotate(${o.r}deg)`; }, onComplete: () => { k.style.transform = k.style.transition = k.style.zIndex = ''; } }); k.dataset.p = '0,0'; thock(); });
});
