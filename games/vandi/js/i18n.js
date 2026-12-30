// Which language is heard and shown. Malayalam and Hindi keep the English underneath; English stands alone.
import { UI, PAT } from './data/ui_hi.js';
export const SET = { lang: 'ml', cap: 0 };
export const LANGS = [['ml', 'മലയാളം'], ['hi', 'हिन्दी'], ['en', 'English']];
const ML = /[\u0D00-\u0D7F]/;
export const setLang = l => { SET.lang = LANGS.some(q => q[0] === l) ? l : 'ml'; document.body.dataset.lang = SET.lang; };
export function hi(s) { if (UI[s] !== undefined) return UI[s]; for (const [re, f] of PAT) { const m = re.exec(s); if (m) return f(m); } return null; }
// a label that only exists in English
export const t = en => SET.lang === 'hi' ? hi(en) ?? en : en;
// a Malayalam and English pair as [big line, small line]
export function tr(ml, en) { if (SET.lang === 'en') return [en || ml, '']; if (SET.lang === 'hi') { const h = en && hi(en); return h ? [h, en] : [en || ml, '']; } return [ml, en]; }
export const one = (ml, en) => tr(ml, en)[0];
// "മലയാളം · English" written in one string, or plain English
export function bi(s) { s = String(s); if (SET.lang === 'ml') return s; const i = s.indexOf(' · '); return i > 0 && ML.test(s.slice(0, i)) ? one(s.slice(0, i), s.slice(i + 3)) : t(s); }
// two elements that hold one pair, written in Malayalam and English in the page
export function pair(a, b) { if (a.dataset.ml === undefined) { a.dataset.ml = a.textContent; a.dataset.en = b.textContent; } const [x, y] = tr(a.dataset.ml, a.dataset.en); a.textContent = x; b.textContent = y; }
// translate the plain words already in a piece of the page, keeping the originals to switch back
export function localise(root) { const w = document.createTreeWalker(root, 4); for (let n; (n = w.nextNode());) { if (n.nodeValue === n._out && n._in !== undefined) n.nodeValue = n._in; const raw = n._in = n.nodeValue, s = raw.trim(); if (!s) continue; n._out = SET.lang === 'ml' ? raw : raw.replace(s, () => bi(s)); n.nodeValue = n._out; } }
