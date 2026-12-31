// Full-screen ads in the Android app. The app gives the page `window.VandiAds`; a web browser has no such thing,
// so nothing here runs there. An ad is offered only at a break: after a finished trip, job or race, once you have
// stopped and nothing else is going on, or on a race results screen. You tap Continue first, so an ad never appears
// under a thumb that is driving.
import { tr } from '../i18n.js';

const FIRST = 150, GAP = 180, WAIT = 120; // seconds: play before the first ad, between two ads, how long a break stays open

export class Ads {
  constructor(G, bridge = window.VandiAds) {
    this.G = G; this.b = bridge || null; this.look = 0; this.due = 0; this.since = GAP - FIRST; this.on = false; this.el = null;
    if (!this.b) return;
    document.documentElement.classList.add('ads'); // lifts the touch controls a little further from the banner
    G.bus.on('break', () => { this.due = WAIT; });
    window.vandiAdClosed = () => this.close();
  }
  // whether this is a quiet moment
  calm() {
    const G = this.G, P = G.player, v = P.v, J = G.jobs;
    if (G.state !== 'play' || G.paused || G.freeze || G.race?.on || J.cur?.race || J.cur?.m || G.menu.on || !G.atlas.el.hidden || G.deal.cur || G.deal.conv) return false;
    if (G.police.h || G.fight.on || G.line.me || J.meter || J.t != null || G.hud.talking) return false;
    if (J.cur?.task || P.swim || P.climb || (P.drawn && P.arm === 'gun') || !G.hud.el.splash.hidden) return false; // a task under way, in the water, shooting cans, or the reward still on the screen
    return v ? Math.hypot(v.vx, v.vz) < .8 : P.sp < .5 && !P.air;
  }
  update(dt) {
    if (!this.b || this.on || this.G.state !== 'play') return;
    this.since += dt; if (this.due <= 0) return; this.due -= dt;
    // ask the app twice a second, not on every frame
    if (this.since >= GAP && this.calm() && (this.look -= dt) <= 0) { this.look = .5; if (this.b.ready()) this.card(); }
  }
  // a results screen: show a due ad on the tap that leaves it, then do what was tapped
  between(then) {
    if (this.on) return;
    if (this.b && this.due > 0 && this.since >= GAP && this.b.ready()) { this.then = then; this.card(); } else then();
  }
  card() {
    const G = this.G, el = this.el = document.createElement('div'); this.on = true; this.due = 0;
    G.paused = true; G.input.enabled = false; this.release();
    el.id = 'adcard'; el.setAttribute('role', 'dialog');
    const add = (tag, text) => { const n = document.createElement(tag); n.textContent = text; el.append(n); return n; };
    add('b', tr('കലക്കി!', 'Well done!')[0]); add('span', tr('ഒരു ചെറിയ പരസ്യം, പിന്നെ വീണ്ടും റോഡിലേക്ക്', 'A short ad, then back to the road')[0]);
    add('button', tr('തുടരാം', 'Continue')[0]).addEventListener('click', () => this.show());
    document.body.append(el);
  }
  show() {
    if (this.sent) return; this.sent = true; this.el.hidden = true; this.b.show();
    // if the app never answers and the page was never covered, carry on
    this.timer = setTimeout(() => { if (!document.hidden) this.close(); }, 6000);
  }
  close() {
    if (!this.on) return; clearTimeout(this.timer); this.on = this.sent = false; this.since = 0;
    this.el.remove(); this.el = null; this.release(); this.G.hold();
    const then = this.then; this.then = null; then?.();
  }
  // a finger lifted while the ad was up is never reported, so let go of every control
  release() { const i = this.G.input; i.k = {}; i.tb = {}; if (i.stick) { i.stick.on = false; i.stick.x = i.stick.y = 0; } }
}
