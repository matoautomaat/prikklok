// What a normal attack (rt_plain.js, and those of the demons in rt_demons.js) tells the picture and the sound (view_strike.js, sound_strike.js): nothing here decides anything.
//   e.strike = { q, kind, side, wind, back, n, t }   from its first movement until it has stepped back
//   events: strike (it begins, for a friend's screen), shot with fly (it leaves), struck (it came down; landed: it touched you)
import { DT, emit } from './rt_space.js';
export const KINDS = ['bite', 'claw', 'butt', 'peck', 'slap', 'shot'], FLY = .24;
// What suits each of them; who strikes from afar always shoots.
export const KIND_OF = {
  vonkel: 'bite', theepo: 'shot', porsela: 'claw', zijdra: 'shot', bambas: 'claw', mosso: 'claw', vliero: 'peck', tingel: 'shot', dakko: 'claw', geodor: 'butt',
  lumi: 'bite', inkra: 'bite', kwaki: 'butt', zegella: 'butt', lotil: 'bite', snippo: 'bite', trommo: 'slap', oeli: 'claw', sleet: 'peck', lampio: 'slap', brinehound: 'bite', wreckclaw: 'claw', reedwraith: 'peck', leafreaper: 'claw', thornboar: 'butt', eavesfang: 'claw', shroudwing: 'claw', weirfang: 'bite', shearlynx: 'claw', hollowmount: 'bite',
  wickimp: 'claw', wickblister: 'butt', wickcantor: 'shot', wickslag: 'butt', wicktoller: 'slap', wicklamp: 'shot', wickpurse: 'slap', wickwarden: 'butt', wicktwin: 'slap', wickkite: 'claw',
  wickcrawl: 'claw', halberdier: 'butt', wickstilt: 'claw', // of the demon castle (rt_castle.js): the halberd is pushed at you, the other two claw
};
// n: how many events there were before this one had its turn
export function show(F, e, n) {
  const q = e.hp > 0 && e.cue?.plain ? e.cue : null; let s = e.strike;
  if (q && q.t < q.duration && s?.q !== q) {
    const far = q.marks[0].projectile, own = KIND_OF[e.species] || 'bite', kind = far ? 'shot' : own === 'shot' ? 'butt' : own;
    s = e.strike = { q, kind, side: s ? -s.side : 1, wind: far ? Math.max(.1, q.duration - FLY) : q.duration, back: .35, n: (s?.n || 0) + 1, t: q.t, down: false, gone: false };
    emit(F, 'strike', e, { from: e, kind, side: s.side, wind: s.wind, back: s.back }); return;
  }
  if (!s) return;
  if (!(e.hp > 0) || !s.down && s.q !== e.cue && !F.events.slice(n).some(v => v.type === 'impact' && v.from === e && v.plain)) { e.strike = null; return; } // broken off
  s.t = q === s.q ? Math.max(s.t, q.t) : s.t + DT;
  if (s.kind === 'shot' && !s.gone && s.t >= s.wind) { s.gone = true; emit(F, 'shot', e, { from: e, fly: Math.max(.05, s.q.duration - s.t) }); }
  if (!s.down) for (const v of F.events.slice(n)) if (v.type === 'impact' && v.from === e && v.plain) {
    s.down = true; emit(F, 'struck', F.player, { from: e, kind: s.kind, side: s.side, landed: F.events.slice(n).some(w => w.plain && w.from === e && (w.type === 'hurt' || w.type === 'shield')) }); break;
  }
  if (s.down && s.t > s.q.duration + s.back) e.strike = null;
}
