// WOLKENTUIN: somebody asks you a small puzzle: at the temples, before the doors of the castle, at the table of the haunted house, at the stones.
// It took the place of the battles between animals: nobody's animal fights here. What it brings, the server says (rules/core.js, puzzle).
//   createAsk({ root, t, store, ui, audio }) -> { on, ask(who) -> Promise { won, got, first, road } or null when you put it away, next(area) -> who at a stone, dispose() }
import { openPuzzle } from './puzzle_view.js';
import { askerOf, puzzleBy, solvedBy } from './rules/habitat.js';
import { TRAINER, TEMPLE } from './rules/temples.js';
import { GUARD } from './rules/guards.js';
import { KEEPER, KEEPERS } from './rules/keepers.js';

// Who has a puzzle for you at a stone: the first one here you did not solve yet, else one you did longest ago. At home whoever comes next in the whole isles.
export function nextKeeper(area, beaten = {}) {
  const open = k => k.n < 2 || beaten[`${k.area}${k.n - 1}`], here = KEEPERS.filter(k => (area === 'camp' ? k.area !== 'moon' : k.area === area) && open(k)), fewest = l => l.reduce((m, k) => ((beaten[k.id] | 0) < (beaten[m.id] | 0) ? k : m), l[0]);
  return here.length ? fewest(here).id : null;
}
export function createAsk({ root, t, store, ui, audio }) {
  let sheet = null, shut = null;
  const name = who => t.of((TRAINER[who] || GUARD[who] || KEEPER[who]).name), many = o => (o && typeof o === 'object' ? Object.values(o).reduce((n, v) => n + v, 0) : o | 0);
  function told(a) { // one line: what you got, and the road that opened
    const g = a.got || {}, l = [[g.crystals, ['crystal', '水晶']], [g.dumplings, ['dumplings', '饺子']], [many(g.shards), ['shards', '碎片']], [many(g.stones), ['stones', '石头']], [many(g.lanterns), ['lanterns', '灯笼']]].filter(q => q[0] > 0).map(([n, w]) => t.of([`${n} ${w[0]}`, `${n}个${w[1]}`]));
    if (g.thing) l.unshift(t('t_' + g.thing)); const road = a.road && t.of(TEMPLE[TRAINER[a.who].area].opens);
    ui.say([l.length ? t.of(['You get: ', '你得到：']) + l.join(', ') : t.of(['Well done!', '真棒！']), road].filter(Boolean).join('. '), { icon: 'star', ms: road ? 6000 : 3800 });
  }
  return {
    get on() { return !!sheet; }, next: area => nextKeeper(area, store.state.keepers),
    ask(who) {
      if (sheet || !askerOf(who)) return Promise.resolve(null);
      return new Promise(end => {
        const visit = solvedBy(store.state, who); let out = null; shut = () => { sheet = null; if (!out) end(null); };
        sheet = openPuzzle({ root, t, game: puzzleBy(who, visit), name: name(who), sound: (n, o) => audio?.play?.(n, o), closed: () => shut(),
          done(answer) { out = true; store.do('puzzle', { who, visit, answer }).then(a => { if (!a.again) told(a); end(a); }).catch(e => { ui.say(t(e?.code === 'network' || !e?.code ? 'say.offline' : 'say.later'), { icon: 'offline' }); end(null); }); } });
      });
    },
    dispose() { sheet?.close(); },
  };
}
