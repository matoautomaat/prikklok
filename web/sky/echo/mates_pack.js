// WOLKENTUIN, a giant TOGETHER: one giant, one bar of life, everybody sees everybody. Pure rules and words here, friends.js and the fight use them.
//
// WHO BEATS IT BEATS IT FOR EVERYBODY (the owner, 27-12), as with every other animal (mates_along.js). There is no game server that could run one fight for all, so:
// - Everybody who joins fights the giant with his own ticket and his own recording, and the service plays that again before it gives his own reward.
// - The first one who beats his own fells it for all: yours falls in that moment too, and nothing of it can hit you any more (combat/won_together.js). The service looks up the friend's fight
//   and whether you struck it yourself before it pays you (rules/shared.js), so nobody's page can give a reward or take one away.
// - The BAR is everybody's together: as far as whoever is furthest, and a little more for what the others did. It is only empty when it falls, on every screen, and with more people it is never longer.
//   A friend's share comes from his page (0..1, cleaned in mates_say.js) and is only for the picture.
// - The PICTURE: you see one giant, your own. A friend's giant is not drawn beside it. He is put at the same place around yours as he stands around
//   his (at most SHIFT metres moved), so that his blows and his spells land on the giant that you see. Each hit of his is a ring on it.
// Joining is a choice (a button or a blow), walking past a friend's fight never starts one for you.
export const NEAR = 15, SHIFT = 16, MOST = 7; // metres from the giant to join; metres a friend is moved at most; friends that count
export const WORDS = {
  join: ['Join in', '一起打'], watch: ['Watch', '观战'] /* WATCH: you fell twice */, part: ['Together with {n}', '和{n}一起打'], all: ['Down together! {n} and you', '一起打倒了！{n}和你'],
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), num = v => (Number.isFinite(v) ? clamp(v, 0, 1) : 1);
// what is left of it: nothing when one of them is done, one when nobody struck yet, and every blow of anybody makes it less
export const together = l => { let least = 1, sum = 0; for (const v of l) { const n = num(v); least = Math.min(least, n); sum += n; } return l.length ? least * (1 + sum / l.length) / 2 : 1; };
export const giantOf = f => (f?.kind === 'giant' && f.foes[0]?.boss ? f.foes[0] : null);

export function createPack({ zh = false, tell = () => {} } = {}) {
  const parts = new Map(); let me = null, joined = null; const old = new Map(); /* friend -> his fight that was over before yours began: it fells nothing of yours */ // parts: friend -> { who, id, name, n, life, done, hunt }; me: your own fight; joined: the giant you had a part in, and with whom
  const fallen = new Map(); // WATCH: giant -> the part of the friend who beat it, until somebody has looked (combat/watch.js)
  const text = (k, o = {}) => WORDS[k][zh ? 1 : 0].replace(/\{(\w)\}/g, (_, c) => o[c] ?? '');
  const with_ = id => [...parts.values()].filter(q => q.id === id), names = l => l.slice(0, 2).map(q => q.name).join(zh ? '、' : ', ') + (l.length > 2 ? ' +' + (l.length - 2) : '');
  return {
    parts, text, of: with_, fallen,
    // what there is to see of a friend's fight at this moment (fightOf), or null
    hear(key, name, f) {
      const g = giantOf(f), was = parts.get(key);
      if (!g) { if (was && !was.done) parts.delete(key); return; }
      const win = f.over === 'win' || g.seen && g.life <= 0;
      if (win && !me) old.set(key, f.n); else if (win && !was && old.get(key) === f.n) return;
      if (f.over && !win) { parts.delete(key); return; }
      if (was && was.id === g.id && was.n === f.n) { was.done ||= win; was.life = was.done ? 0 : num(g.life); was.hunt ||= f.hunt || ''; return; }
      if (win && (!was || was.id !== g.id) && !(me?.id === g.id && me.hp > 0) || !was && parts.size >= MOST) return; // over before you heard of it: that only counts when you are fighting it yourself
      parts.set(key, { who: key, id: g.id, name, n: f.n, life: win ? 0 : g.seen ? num(g.life) : 1, done: win, hunt: f.hunt || '' });
    },
    // he came back and tells that he beat it, with that ticket: only when it is the fight that you saw him in
    beat(key, id, hunt) { const q = parts.get(key); if (hunt && q?.id === id && q.hunt === hunt) { q.life = 0; q.done = true; } },
    leave(key) { parts.delete(key); },
    // own: { id, hp, max } of the giant that you fight now, or null. Once a picture, after hear()
    update(own) {
      for (const q of parts.values()) if (q.done && q.hunt) fallen.set(q.id, { ...q });
      if (own) { me = { id: own.id, hp: own.hp, max: own.max }; const l = with_(own.id); if (l.length) joined = { id: own.id, done: false, names: names(l) }; else if (joined?.id !== own.id) joined = null; }
      else if (me) { if (joined?.id === me.id && me.hp <= 0) tell(text('all', { n: joined.names })); me = joined = null; }
      for (const id of new Set([...parts.values()].map(q => q.id))) if (me?.id !== id && !with_(id).some(q => !q.done)) for (const [k, q] of parts) if (q.id === id) parts.delete(k);
    },
    // the bar of everybody together, for your own giant e; null when you are alone with it
    bar(e) {
      const l = e?.boss ? with_(e.id) : []; if (!l.length || !(e.max > 0)) return null;
      return { hp: e.max * together([clamp(e.hp / e.max, 0, 1), ...l.map(q => q.life)]), max: e.max, people: l.length + 1, line: text('part', { n: names(l) }) };
    },
    clear() { parts.clear(); old.clear(); me = joined = null; },
  };
}

// Puts a friend, and what he aims at, around your giant as he stands around his. at: { x, z } of yours or null; F keeps how far, so that nobody jumps. stands(x, z, y): there is ground for him
export function gather(F, at, dt, stands = () => true, of = giantOf(F.fight)) { // of: the animal of his that stands at `at` for you
  const g = at && of; let x = 0, z = 0;
  if (g?.seen && !F.fight.over) { x = at.x - g.x; z = at.z - g.z; const d = Math.hypot(x, z); if (d > SHIFT) { x *= SHIFT / d; z *= SHIFT / d; }
    if (F.o.ground) for (let i = 0; i < 4 && !stands(F.o.x + x, F.o.z + z, F.o.y); i++) { const q = i < 3 ? 0.5 : 0; x *= q; z *= q; } } // never over an edge
  const k = Math.min(1, dt * 5); F.gx = (F.gx || 0) + (x - (F.gx || 0)) * k; F.gz = (F.gz || 0) + (z - (F.gz || 0)) * k; if (Math.abs(F.gx) + Math.abs(F.gz) < 0.01) { F.gx = F.gz = 0; return; }
  F.o.x += F.gx; F.o.z += F.gz; if (!F.fight) return; for (const f of F.fight.foes) if (f.seen) { f.x += F.gx; f.z += F.gz; } for (const e of F.fight.events) if (Number.isFinite(e.x)) { e.x += F.gx; e.z += F.gz; }
}
