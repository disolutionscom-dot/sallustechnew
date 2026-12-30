// Racing a friend. The two devices talk to each other directly (WebRTC). PeerJS's free public server only introduces
// them to one another by the invitation code. Nothing but car choice, position and finish time is sent: there is no chat.
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I/L to mix up when read out
const PREFIX = 'vandi-race-', VERSION = 1, SILENT = 30000;
export const makeCode = (n = 6) => Array.from(crypto.getRandomValues(new Uint32Array(n)), q => ABC[q % ABC.length]).join('');
export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
const why = (code, e) => Object.assign(new Error(code), { code, e });

export class NetRace {
  // on(kind, message): 'link', 'gone', 'full' and every message from the other side
  constructor(on) { this.on = on; this.peer = null; this.conn = null; this.code = ''; this.host = false; this.rtt = 200; this.heard = 0; this.beat = 0; }
  get linked() { return !!(this.conn && this.conn.open); }
  async lib() {
    if (window.Peer) return;
    await new Promise((ok, no) => { const s = document.createElement('script'); s.src = window.VANDI_PEERJS || new URL('../../vendor/peerjs.min.js', import.meta.url).href; s.onload = ok; s.onerror = () => { s.remove(); no(why('offline')); }; document.head.append(s); });
  }
  open(id) {
    return new Promise((ok, no) => {
      const p = new window.Peer(id, { debug: 0, ...(window.VANDI_PEER || {}) }), wait = setTimeout(() => { p.destroy(); no(why('offline')); }, 15000);
      p.on('open', () => { clearTimeout(wait); ok(p); });
      p.on('error', e => { clearTimeout(wait); if (!p.open) { p.destroy(); no(why(e.type === 'unavailable-id' ? 'taken' : 'offline', e)); } });
      // a phone that was busy in another app loses the introduction server: sign in again
      p.on('disconnected', () => setTimeout(() => { if (!p.destroyed && p.disconnected) try { p.reconnect(); } catch { } }, 1500));
    });
  }
  async create() {
    this.close(); await this.lib();
    for (let i = 0; ; i++) {
      const code = makeCode(); try { this.peer = await this.open(PREFIX + code); this.code = code; break; } catch (e) { if (e.code !== 'taken' || i > 2) throw e; }
    }
    this.host = true; this.peer.on('connection', c => this.accept(c)); return this.code;
  }
  async join(raw) {
    const code = cleanCode(raw); if (code.length !== 6) throw why('noroom');
    this.close(); await this.lib(); this.peer = await this.open(PREFIX + code + '-' + makeCode(8)); this.code = code; this.host = false;
    const peer = this.peer;
    await new Promise((ok, no) => {
      const c = peer.connect(PREFIX + code, { reliable: true }), wait = setTimeout(() => no(why('offline')), 20000);
      peer.on('error', e => { if (e.type === 'peer-unavailable') { clearTimeout(wait); no(why('noroom')); } });
      c.on('open', () => { clearTimeout(wait); this.wire(c); ok(); });
    });
  }
  accept(c) {
    if (this.linked) { c.on('open', () => { c.send({ t: 'full' }); setTimeout(() => c.close(), 800); }); return; }
    if (c.open) this.wire(c); else c.on('open', () => this.wire(c));
  }
  wire(c) {
    if (this.linked && this.conn !== c) return c.close();
    this.conn = c; this.heard = performance.now(); clearInterval(this.beat); this.beat = setInterval(() => this.tick(), 1500);
    this.ears?.abort(); const signal = (this.ears = new AbortController()).signal;
    addEventListener('pagehide', () => this.send({ t: 'bye' }), { signal }); // closing the game says so at once
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.heard = performance.now(); }, { signal }); // back from another app: wait before giving up on the friend
    c.on('data', m => this.data(m)); c.on('close', () => this.lost(c)); c.on('error', () => this.lost(c));
    this.on('link'); this.send({ t: 'ping', at: performance.now() });
  }
  data(m) {
    if (!m || typeof m !== 'object' || typeof m.t !== 'string') return; this.heard = performance.now();
    if (m.t === 'ping') return this.send({ t: 'pong', at: m.at });
    if (m.t === 'pong') { const r = performance.now() - m.at; if (r >= 0 && r < 5000) this.rtt = r; return; }
    if (m.t === 'bye') return this.lost(this.conn);
    if (m.t === 'full') { this.lost(this.conn, true); return this.on('full'); }
    this.on(m.t, m);
  }
  tick() { if (!this.linked) return; this.send({ t: 'ping', at: performance.now() }); if (performance.now() - this.heard > SILENT) this.lost(this.conn); }
  lost(c, quiet) { if (!c || this.conn !== c) return; this.conn = null; clearInterval(this.beat); this.ears?.abort(); try { c.close(); } catch { } if (!quiet) this.on('gone'); }
  send(m) { if (this.linked) try { this.conn.send({ v: VERSION, ...m }); } catch { } }
  close() {
    this.send({ t: 'bye' }); const c = this.conn, p = this.peer; this.conn = null; this.peer = null; this.code = ''; clearInterval(this.beat); this.ears?.abort();
    // give the goodbye a moment to leave before the channel goes
    if (p) setTimeout(() => { try { c?.close(); p.destroy(); } catch { } }, c ? 300 : 0);
  }
}
NetRace.version = VERSION;
