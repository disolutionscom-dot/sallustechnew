// Back and forth talk, in set patterns of turns: the hero with somebody, and two neighbours between themselves.
import { TALK } from '../data/talk.js';
import { FEMALE } from '../people/looks.js';

const any = l => l[Math.random() * l.length | 0], chance = k => Math.random() < k;
export const HERO = ['ഉണ്ണി', 'Unni'];

// what the hero can bring up, in the order shown
export const TOPICS = [
  { id: 'hello', ml: 'ഹലോ പറയാം', en: 'Say hello' },
  { id: 'home', ml: 'വീട്ടുകാര്യം ചോദിക്കാം', en: 'Ask about home' },
  { id: 'news', ml: 'നാട്ടുവാർത്ത ചോദിക്കാം', en: 'Ask for the news' },
  { id: 'way', ml: 'വഴി ചോദിക്കാം', en: 'Ask the way' },
  { id: 'bye', ml: 'ശരി, പിന്നെ കാണാം', en: 'Say goodbye' },
];

// a rumour that suits the two who will tell it: [number, is the second half a match too]
function rumour(va, vb, skip) {
  const man = v => v !== 'f', all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(n => n !== skip);
  const first = all.filter(n => man(TALK[`r${n}a`][0].v) === man(va)), both = first.filter(n => !vb || man(TALK[`r${n}b`][0].v) === man(vb));
  return any(both.length ? both : first.length ? first : all);
}

// ---------------------------------------------------------------- the hero asks, somebody answers
// a turn is [who, line]: 'me', 'them' or 'other' (somebody standing by); the line is a key of TALK, or {id}
export function ask(G, p, topic, other) {
  const V = G.voice, v = V.kind(p), me = k => ['me', { id: any(TALK[k]).id }], them = k => ['them', k], h = G.hour, rep = G.save.rep || 0;
  const own = { raghavan: 'tea', mammad: 'mam', sajeevan: 'saj', shiju: 'shi', leela: 'lee', vatsala: 'tch', bijoy: 'bij', shantha: 'sha', amina: 'ami' }[p.id];
  const opener = { hello: 'q_hi', home: 'q_how', news: 'q_news', way: 'q_way', bye: 'q_bye' }[topic];
  if (p.id === 'kumaran') return [me(opener), ['them', topic === 'home' ? { id: 109 } : topic === 'bye' ? 'dn' : topic === 'hello' ? { id: h < 8 ? 94 : h > 20 ? 104 : any([96, 100, 103]) } : 'dd']];
  if (p.o === 'police') return [me(opener), them('cop')];
  if (rep < -24 && topic !== 'bye') return [me(opener), them('bad')];
  if (topic === 'bye') return [me(opener), them('bye')];
  if (topic === 'way') return [me(opener), ['them', 'way', { point: true }]];
  if (topic === 'hello') {
    const T = [me(opener), them(rep > 24 && chance(.4) ? 'good' : own || 'rep')];
    if (chance(.65)) { const yes = chance(.5); T.push(them('food'), me(yes ? 'a_yes' : 'a_no'), them(yes ? 'ate_yes' : 'ate_no')); }
    return T;
  }
  if (topic === 'home') {
    const T = [me(opener), them('how')];
    if (chance(.7)) T.push(them('gulf'), me('a_home'), them('nice'));
    return T;
  }
  const n = rumour(v, other && V.kind(other), G.chatNews); G.chatNews = n;
  const T = [me(opener), ['them', `r${n}a`]];
  if (other) T.push(['other', `r${n}b`], them('yes')); else T.push(me('q_really'), them('swear'));
  return T;
}

// ---------------------------------------------------------------- two neighbours
export function neighbours(G, a, b) {
  const V = G.voice, n = rumour(V.kind(a), V.kind(b), G.lastNews), A = k => ['a', k], B = k => ['b', k];
  // "where are you off to?" in the voice of whoever asks, when there is such a line
  const off = TALK.hi.find(q => (q.id === TALK.hi[1].id || q.id === TALK.hi[6].id) && q.v === V.kind(a));
  const set = [
    () => { G.lastNews = n; return [A('hi'), B('rep'), A(`r${n}a`), B(`r${n}b`), A('yes'), B('hum')]; },
    () => { G.lastNews = n; return [A(`r${n}a`), B(`r${n}b`), A('yes')]; },
    () => [A('hi'), B('rep'), A('hum'), B('yes'), B('hum'), A('yes'), A('bye'), B('bye')],
    () => [A(off ? { id: off.id } : 'hi'), B('go'), A('yes'), B('bye')],
    () => [A('hum'), B('yes'), B('hum'), A('yes')],
  ];
  // news travels most
  return set[any([0, 0, 0, 1, 1, 2, 3, 4])]();
}

// ---------------------------------------------------------------- saying it, turn by turn
function gesture(G, p, t, o) {
  if (!p.A || p.sit || p.fix) return;
  if (p === G.player) { if (!p.v && !p.act && p.sp < .2) p.A.over('talkB', { mask: 'upper', fade: .3, end: Math.min(4, t) }); return; }
  const female = FEMALE.has(p.o) || p.look?.sk === 'f';
  p.A.over(o?.point ? 'wave' : female ? 'ftalkA' : any(['talkA', 'talkB']), { mask: 'upper', fade: .3, end: Math.min(o?.point ? 2.4 : 6, t) });
}
// runs as one of the game's little routines; stops quietly if they part or somebody starts hitting
export function* converse(G, cast, turns, ok, end, mine = false) {
  try {
    for (const [who, line, o] of turns) {
      const p = cast[who]; if (!p) continue; if (!ok()) return;
      const t = G.voice.say(p, line, p === G.player ? { name: HERO, conv: mine } : { conv: mine });
      gesture(G, p, t, o);
      for (let left = t + .3; left > 0;) { left -= yield; if (!ok()) return; }
    }
  } finally { end?.(); }
}
