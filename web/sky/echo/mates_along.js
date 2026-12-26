// WOLKENTUIN, fighting ALONG with a friend: every animal of the open world, alone or in a group, and the storm of the temple. The giants have mates_pack.js.
//
// The same honest way as there. Everybody has a PART of every animal: own ticket, own recorded fight, own reward, and the service plays that recording again.
// Nothing that a friend's page says goes into it. The BAR of an animal is everybody's part added up; it is made here, on your own phone, and is only a picture.
// - One animal is one body and one bar on every screen, however many people fight it: yours when you fight it, else that of the first friend.
// - Whose part is done has the reward at once. The animal itself goes down when the last part of it is done: then it falls for everybody.
// - Who falls or walks off takes his own part along; the others go on, and nobody loses anything by it.
// - Two people: twice the life, three: three times, so with more it stays a fight. Your part is never far above your own level (rules/mood.js, partOf), so
//   somebody of level 1 can fight along. For who is far above the animal his own part falls at once; the other one keeps his.
//   const A = createAlong({ zh })     friends.js makes one
//   A.hear(key, name, f)   a friend's fight (fightOf) or null, once a picture     A.leave(key)     A.own(F)   your own fight (combat's tale.F) or null, after hear()
//   A.mine(k) -> your own living animal with this key     A.others(k) -> names of who still has a part of it     A.left(k, done) -> 0..1 what is left of it     A.bar(e) -> { hp, max, people, line } or null
import { MOST, WORDS } from './mates_pack.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), share = v => (Number.isFinite(v) ? clamp(v, 0, 1) : 1);
export const keyOf = (f, first) => (f.id === 'echo' ? 'echo.' + (first?.id ?? '') : f.id); // an Echo belongs to the animal it came with
export const ALONG = ['wild', 'boss'];

export function createAlong({ zh = false } = {}) {
  const parts = new Map(), me = new Map(), keys = new Map(); // parts: friend -> key -> { name, n, life, done }; me: key -> your animal; keys: your animal -> its key
  const of = k => { const l = []; for (const m of parts.values()) { const q = m.get(k); if (q) l.push(q); } return l; }, busy = k => of(k).some(q => !q.done);
  return {
    parts, of,
    hear(key, name, f) {
      let m = parts.get(key); const on = f && ALONG.includes(f.kind); if (!on) { if (m) { for (const [k, q] of m) if (!q.done) m.delete(k); if (!m.size) parts.delete(key); } return; }
      if (!m) { if (f.over || parts.size >= MOST) return; parts.set(key, m = new Map()); }
      for (const o of f.foes) {
        const k = keyOf(o, f.foes[0]), q = m.get(k), won = f.over === 'win' || o.seen && o.life <= 0; if (f.over && !won) { if (q && !q.done) m.delete(k); continue; }
        if (q && q.n === f.n) { q.life = won ? 0 : share(o.life); q.done ||= won; } else if (!won) m.set(k, { name, n: f.n, life: o.seen ? share(o.life) : 1, done: false }); // over before you heard of it: no part
      }
    },
    leave(key) { parts.delete(key); },
    own(F) {
      me.clear(); keys.clear(); if (F) for (const e of F.enemies) if (!e.dummy) { const k = keyOf(e, F.primary); me.set(k, e); keys.set(e, k); }
      for (const [who, m] of parts) { for (const [k, q] of m) if (q.done && !(me.get(k)?.hp > 0) && !busy(k)) m.delete(k); if (!m.size) parts.delete(who); } // everybody is done with it
    },
    mine(k) { const e = me.get(k); return e?.hp > 0 ? e : null; }, others: k => of(k).filter(q => !q.done).map(q => q.name), key: e => keys.get(e) ?? null, get any() { for (const k of me.keys()) if (of(k).length) return true; return false; },
    // the bar over an animal that you only see: everybody's part, with yours at nothing when you did that already (done)
    left(k, done = false) { const l = of(k); if (!l.length) return null; let sum = 0; for (const q of l) sum += q.life; return sum / (l.length + (done || me.has(k) ? 1 : 0)); },
    bar(e) {
      const k = keys.get(e), l = k ? of(k) : []; if (!l.length || !(e.max > 0)) return null; let hp = Math.max(0, e.hp); for (const q of l) hp += q.life * e.max;
      const n = [...new Set(l.map(q => q.name))], say = WORDS.part[zh ? 1 : 0], names = n.slice(0, 2).join(zh ? '、' : ', ') + (n.length > 2 ? ' +' + (n.length - 2) : '');
      return { hp, max: e.max * (l.length + 1), people: l.length + 1, line: say.replace(/\{n\}/, () => names).replace('{p}', Math.ceil(100 * clamp(e.hp / e.max, 0, 1))) };
    },
    clear() { parts.clear(); me.clear(); keys.clear(); },
  };
}
