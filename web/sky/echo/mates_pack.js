// WOLKENTUIN, a giant TOGETHER: one giant, one bar of life, everybody sees everybody. Pure rules and words here, friends.js and the fight use them.
//
// HOW IT WORKS, AND WHY IT IS HONEST. There is no game server that could run one fight for all. So everybody has a PART:
// - Everybody who joins fights the giant for himself, just as when he is alone: own ticket, own recorded fight, and the service plays that recording
//   again before it gives his own reward. Nothing that a friend's page says goes into that recording. So a friend, or somebody who plays with his
//   page, can not give you a reward and can not take one away, and can not make your part easier or harder.
// - The BAR at the top is everybody's part added up. Two people: twice the life. It is made here, on your own phone, from your own part (exact) and
//   from what the friends' pages tell about theirs (a share of 0..1, cleaned in mates_say.js; it counts for at most one part).
//   Who falls or walks off takes his part along; who has finished his keeps an empty part in the bar until nobody fights this giant any more.
// - The PICTURE: you see one giant, your own. A friend's giant is not drawn beside it. He is put at the same place around yours as he stands around
//   his (at most SHIFT metres moved), so that his blows and his spells land on the giant that you see. Each hit of his is a ring on it.
// - Your part done = your giant bows and your reward comes, also when a friend is still busy. The bar was then never empty: we say so.
// Joining is a choice (a button or a blow), walking past a friend's fight never starts one for you.
export const NEAR = 15, SHIFT = 16, MOST = 7; // metres from the giant to join; metres a friend is moved at most; friends that count
export const WORDS = {
  join: ['Join in', '一起打'], part: ['With {n} · your part {p}%', '和{n}一起 · 你的部分 {p}%'],
  rest: ['Your part is done! {n} is still fighting', '你的部分完成了！{n}还在打'], all: ['Down together! {n} and you', '一起打倒了！{n}和你'],
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), num = v => (Number.isFinite(v) ? clamp(v, 0, 1) : 1);
export const giantOf = f => (f?.kind === 'giant' && f.foes[0]?.boss ? f.foes[0] : null);

export function createPack({ zh = false, tell = () => {} } = {}) {
  const parts = new Map(); let me = null, joined = null; // parts: friend -> { id, name, life, done }; me: your own fight; joined: the giant you had a part in, and with whom
  const text = (k, o = {}) => WORDS[k][zh ? 1 : 0].replace(/\{(\w)\}/g, (_, c) => o[c] ?? '');
  const with_ = id => [...parts.values()].filter(q => q.id === id), names = l => l.slice(0, 2).map(q => q.name).join(zh ? '、' : ', ') + (l.length > 2 ? ' +' + (l.length - 2) : '');
  return {
    parts, text, of: with_,
    // what there is to see of a friend's fight at this moment (fightOf), or null
    hear(key, name, f) {
      const g = giantOf(f), was = parts.get(key);
      if (!g) { if (was && !was.done) parts.delete(key); return; }
      const win = f.over === 'win' || g.seen && g.life <= 0;
      if (f.over && !win) { parts.delete(key); return; }
      if (was && was.id === g.id && was.n === f.n) { was.life = win ? 0 : num(g.life); was.done ||= win; return; }
      if (win && (!was || was.id !== g.id) || !was && parts.size >= MOST) return; // over before you heard of it
      parts.set(key, { id: g.id, name, n: f.n, life: win ? 0 : g.seen ? num(g.life) : 1, done: win });
    },
    leave(key) { parts.delete(key); },
    // own: { id, hp, max } of the giant that you fight now, or null. Once a picture, after hear()
    update(own) {
      if (own) { me = { id: own.id, hp: own.hp, max: own.max }; const l = with_(own.id); if (l.length) joined = { id: own.id, done: false, names: names(l) }; else if (joined?.id !== own.id) joined = null; }
      else if (me) { const won = me.hp <= 0, l = with_(me.id).filter(q => !q.done); if (joined && joined.id === me.id) { if (!won) joined = null; else { joined.done = true; if (l.length) tell(text('rest', { n: names(l) })); } } me = null; }
      for (const id of new Set([...parts.values()].map(q => q.id))) if (me?.id !== id && !with_(id).some(q => !q.done)) { if (joined?.done && joined.id === id) { tell(text('all', { n: joined.names })); joined = null; } for (const [k, q] of parts) if (q.id === id) parts.delete(k); }
      if (joined?.done && !with_(joined.id).length) joined = null;
    },
    // the bar of everybody together, for your own giant e; null when you are alone with it
    bar(e) {
      const l = e?.boss ? with_(e.id) : []; if (!l.length || !(e.max > 0)) return null; let hp = Math.max(0, e.hp); for (const q of l) hp += q.life * e.max;
      return { hp, max: e.max * (l.length + 1), people: l.length + 1, line: text('part', { n: names(l), p: Math.ceil(100 * clamp(e.hp / e.max, 0, 1)) }) };
    },
    clear() { parts.clear(); me = joined = null; },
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
