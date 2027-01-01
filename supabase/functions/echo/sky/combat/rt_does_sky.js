// 56 Skyhold: a swish of the wrist, and up to two animals hang in the air. What happens to them there: rt_aloft.js. Numbers: echo/rules/spells_more.js.
import { hang, hanging } from './rt_aloft.js';
import { SPELLS } from '../echo/rules/spells.js';
export default {
  id: 56, stays: true,
  step(F, a, n, s, T) {
    if (n === s.wind) {
      const p = F.player, list = T.within(F, T.disc(p, s.reach), s.targets); if (!list.length) return T.stop(F); // nobody there: it costs nothing
      T.works(F, a); const up = [];
      for (const e of list) { T.blow(F, e, 56, s.power, { from: p, stagger: 14 }); if (T.alive(e) && hang(F, e, s.lasts * T.DT, s.harder)) up.push(e.id); }
      T.tell(F, 56, 'start', p, { reach: s.reach, targets: list.map(e => e.id), up, time: s.lasts * T.DT });
      F.hero.more56 = { rank: a.rank };
    }
    if (n >= s.busy) T.done(F, a);
  },
  always(F, T) {
    const m = F.hero.more56; if (!m) return;
    const n = hanging(F, e => { T.tell(F, 56, 'land', e, { rank: m.rank, targets: [e.id] }); T.blow(F, e, 56, SPELLS[56].slam[m.rank - 1], { from: F.player }); }); // SHORT: it comes down hard
    if (!n) { F.hero.more56 = null; T.tell(F, 56, 'end', F.player, { rank: m.rank }); }
  },
};
