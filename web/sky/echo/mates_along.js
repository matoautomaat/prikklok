// WOLKENTUIN, fighting ALONG with a friend: every animal of the open world, alone or in a group, and the storm of the temple. The giants have mates_pack.js.
//
// WHO BEATS IT BEATS IT FOR EVERYBODY (the owner, 27-12). Everybody fights it with his own ticket and his own recording, and has a PART of it: his own count of what is left.
// The FIRST part that is done fells it, on every screen, and everybody who struck it is paid. So with more people it is never longer or harder than alone.
// - Whose friend was first: it falls in his own fight too, in that same moment (combat/won_together.js), and the service looks up the friend's fight before it pays (rules/shared.js).
//   Nothing that a friend's page says is believed there.
// - One animal is one body and one bar on every screen: yours when you fight it, else that of the first friend.
// - The BAR counts the blows of everybody: it is as far as the one who is furthest, and goes down a little more for what the others did. It is only empty when it falls, and the same for all.
// - Your part is never far above your own level (rules/mood.js, partOf), so somebody of level 1 can fight along.
//   const A = createAlong({ zh })     friends.js makes one
//   A.of(k) -> [{ who, name, n, life, done, hunt }]     A.beat(key, name, id, hunt)   he told you when he came that he beat it, with that ticket
//   A.hear(key, name, f)   a friend's fight (fightOf) or null, once a picture     A.leave(key)     A.own(F)   your own fight (combat's tale.F) or null, after hear()
//   A.mine(k) -> your own living animal with this key     A.others(k) -> names of who still has a part of it     A.left(k) -> 0..1 what is left of it     A.bar(e) -> { hp, max, people, line } or null
import { MOST, WORDS, together } from './mates_pack.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), share = v => (Number.isFinite(v) ? clamp(v, 0, 1) : 1);
export const keyOf = (f, first) => (f.id === 'echo' ? 'echo.' + (first?.id ?? '') : f.id); // an Echo belongs to the animal it came with
export const ALONG = ['wild', 'boss'];

export function createAlong({ zh = false } = {}) {
  const fallen = new Set(); // tickets with which a friend beat something, for who fell beside him and waits (combat/won_together.js). A whole pack: only with the last of it, for he is paid at the end and you after him
  const parts = new Map(), me = new Map(), keys = new Map(); // parts: friend -> key -> { who, name, n, life, done, hunt }; me: key -> your animal; keys: your animal -> its key
  const of = k => { const l = []; for (const m of parts.values()) { const q = m.get(k); if (q) l.push(q); } return l; }, busy = k => of(k).some(q => !q.done);
  return {
    parts, of, fallen,
    hear(key, name, f) {
      let m = parts.get(key); const on = f && ALONG.includes(f.kind); if (!on) { if (m) { for (const [k, q] of m) if (!q.done) m.delete(k); if (!m.size) parts.delete(key); } return; }
      if (!m) { if (f.over && !(f.over === 'win' && me.size) || parts.size >= MOST) return; parts.set(key, m = new Map()); }
      for (const o of f.foes) {
        const k = keyOf(o, f.foes[0]), q = m.get(k), won = f.over === 'win' || o.seen && o.life <= 0, hunt = f.hunt || ''; if (f.over && !won) { if (q && !q.done) m.delete(k); continue; }
        if (q && q.n === f.n) { q.done ||= won; q.life = q.done ? 0 : share(o.life); q.hunt ||= hunt; } else if (!won || me.get(k)?.hp > 0) m.set(k, { who: key, name, n: f.n, life: won ? 0 : o.seen ? share(o.life) : 1, done: won, hunt }); // over before you heard of it: that only counts when you are fighting it yourself
      }
    },
    leave(key) { parts.delete(key); },
    own(F) {
      me.clear(); keys.clear(); if (F) for (const e of F.enemies) if (!e.dummy) { const k = keyOf(e, F.primary); me.set(k, e); keys.set(e, k); }
      for (const m of parts.values()) for (const q of m.values()) if (q.done && q.hunt && ![...m.values()].some(o => !o.done && o.hunt === q.hunt)) { fallen.add(q.hunt); if (fallen.size > 40) fallen.delete(fallen.values().next().value); }
      for (const [who, m] of parts) { for (const [k, q] of m) if (q.done && !(me.get(k)?.hp > 0) && !busy(k)) m.delete(k); if (!m.size) parts.delete(who); } // everybody is done with it
    },
    mine(k) { const e = me.get(k); return e?.hp > 0 ? e : null; }, others: k => of(k).filter(q => !q.done).map(q => q.name), key: e => keys.get(e) ?? null, get any() { for (const k of me.keys()) if (of(k).length) return true; return false; },
    beat(key, name, id, hunt) { if (!hunt || !(me.get(id)?.hp > 0)) return; let m = parts.get(key); if (!m) { if (parts.size >= MOST) return; parts.set(key, m = new Map()); } const q = m.get(id); if (q) { q.life = 0; q.done = true; q.hunt = hunt; } else m.set(id, { who: key, name, n: 0, life: 0, done: true, hunt }); },
    left(k) { const l = of(k); return l.length ? together(l.map(q => q.life)) : null; }, // the bar over an animal that you only see
    bar(e) {
      const k = keys.get(e), l = k ? of(k) : []; if (!l.length || !(e.max > 0)) return null;
      const n = [...new Set(l.map(q => q.name))], say = WORDS.part[zh ? 1 : 0], names = n.slice(0, 2).join(zh ? '、' : ', ') + (n.length > 2 ? ' +' + (n.length - 2) : '');
      return { hp: e.max * together([clamp(e.hp / e.max, 0, 1), ...l.map(q => q.life)]), max: e.max, people: l.length + 1, line: say.replace(/\{n\}/, () => names) };
    },
    clear() { parts.clear(); me.clear(); keys.clear(); },
  };
}
