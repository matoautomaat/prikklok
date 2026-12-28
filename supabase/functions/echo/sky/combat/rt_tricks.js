// REWARD: the five small effects of things you made better (echo/rules/forge.js: names, words and numbers). They only read what
// the fight itself said in this step. No clock, no chance: the same calls replay on the server. Without them nothing here runs.
import { disc, emit } from './rt_space.js';
import { strikeArea } from './rt_hits.js';
import { charge } from './rt_spells.js';
import { TRICK } from '../echo/rules/forge.js';

const { spring, burst, inhale, opening, tailwind } = TRICK;
const memory = F => F.tricks ||= { spring: 0, used: -1, perfect: -9, tail: 0, inhale: 0, heavy: -1, on: null, dazed: new Set(), marked: new Map() };
const has = (F, id) => !!F.stats.tricks?.includes(id);
const say = (F, trick, to, more) => emit(F, 'trick', to, { trick, ...more });

// Asked by hit() for every cut: how much harder it lands. The first one after a dodge at the last moment (everybody that same cut
// reaches feels it), and a third cut on an animal your friend has just hit.
export function boost(F, e, combo, secondary) {
  if (!combo || secondary || !F.stats.tricks?.length) return 1;
  const m = memory(F); let k = 1;
  if (m.used === F.t) k = spring.power;
  else if (m.spring > F.t && has(F, 'spring')) { m.spring = 0; m.used = F.t; k = spring.power; say(F, 'spring', F.player); }
  if (combo === 3 && m.marked.get(e) > F.t && has(F, 'opening')) { m.marked.delete(e); m.heavy = F.t; m.on = e; k *= opening.power; say(F, 'opening', e); }
  return k;
}
// The same cut fills the bar more. Less for a giant and for who stands firm: nobody is kept from ever acting.
export const weight = (F, e) => F.tricks?.on === e && F.tricks.heavy === F.t ? (F.tricks.on = null, opening.force * (e.boss ? .48 : e.firm > 0 ? .3 : 1)) : 0;
// Once at the end of a step.
export function tricks(F) {
  if (!F.stats.tricks?.length || F.result) return;
  const m = memory(F), n = F.events.length;
  for (let i = 0; i < n; i++) {
    const v = F.events[i], e = v.to;
    if (v.type === 'perfect') { m.perfect = F.t; m.spring = F.t + spring.lasts; }
    else if (v.type === 'reaction') {
      if (has(F, 'inhale') && m.inhale <= F.t) { m.inhale = F.t + inhale.again; charge(F, inhale.points); say(F, 'inhale', F.player); }
    } else if ((v.type === 'arc' || v.type === 'splash') && (v.by || v.lead)) { if (e.hp > 0) m.marked.set(e, F.t + opening.lasts); }
    else if (v.type === 'hit' && v.combo && v.tier !== 'tick') {
      if (has(F, 'tailwind') && F.t - m.perfect <= tailwind.within) { m.perfect = -9; m.tail = F.t + tailwind.lasts; say(F, 'tailwind', F.player); }
      if (v.combo === 3 && m.dazed.has(e) && has(F, 'burst')) {
        m.dazed.delete(e); // once for every daze
        const element = e.burn ? 'fire' : e.frost ? 'ice' : e.shock ? 'lightning' : e.wet ? 'water' : e.shadow ? 'shadow' : e.gravity ? 'gravity' : 'wind';
        say(F, 'burst', e, { element, radius: burst.range });
        strikeArea(F, disc(e, burst.range), burst.power, element, 0, { secondary: true, from: { x: e.x, y: e.y, z: e.z } });
      }
    } else if (v.type === 'stagger') m.dazed.add(e);
  }
  for (const e of m.dazed) if (!(e.broken > 0 || e.bared > 0) || !e.hp) m.dazed.delete(e);
  if (m.tail > F.t) F.hero.speed *= tailwind.speed; // for the next step on the ground; playHero begins anew every time
}
