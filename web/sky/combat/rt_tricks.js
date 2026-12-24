// REWARD: the five small effects of things you made better (echo/rules/forge.js: names, words and numbers). They only read what
// the fight itself said in this step. No clock, no chance: the same calls replay on the server. Without them nothing here runs.
import { disc, emit } from './rt_space.js';
import { strikeArea } from './rt_hits.js';
import { breathe } from './rt_spells.js';
import { TRICK } from '../echo/rules/forge.js';

const { spring, burst, inhale, opening, tailwind } = TRICK;
const memory = F => F.tricks ||= { spring: 0, used: -1, perfect: -9, tail: 0, inhale: 0, dazed: new Set(), marked: new Map() };
const has = (F, id) => !!F.stats.tricks?.includes(id);
const say = (F, trick, to, more) => emit(F, 'trick', to, { trick, ...more });

// Asked by hit() for every blow: your first cut after a dodge at the last moment. Everybody that same cut reaches feels it.
export function sprung(F, combo, secondary) {
  if (!combo || secondary || !has(F, 'spring')) return 1;
  const m = memory(F);
  if (m.used === F.t) return spring.power;
  if (m.spring <= F.t) return 1;
  m.spring = 0; m.used = F.t; say(F, 'spring', F.player);
  return spring.power;
}
// Asked by hit() when it fills the bar: extra weight of a third cut on an animal your friend has just hit.
export function primed(F, e, combo, secondary) {
  if (combo !== 3 || secondary || !has(F, 'opening')) return 0;
  const m = memory(F); if (!(m.marked.get(e) > F.t)) return 0;
  m.marked.delete(e); say(F, 'opening', e);
  return opening.force * (e.boss ? .48 : e.firm > 0 ? .3 : 1); // nobody is kept from ever acting
}
// Once at the end of a step.
export function tricks(F) {
  if (!F.stats.tricks?.length || F.result) return;
  const m = memory(F), n = F.events.length;
  for (let i = 0; i < n; i++) {
    const v = F.events[i], e = v.to;
    if (v.type === 'perfect') { m.perfect = F.t; m.spring = F.t + spring.lasts; }
    else if (v.type === 'reaction') {
      if (has(F, 'inhale') && m.inhale <= F.t) { m.inhale = F.t + inhale.again; breathe(F, inhale.breath); say(F, 'inhale', F.player); }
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
  for (const e of m.dazed) if (!e.broken || !e.hp) m.dazed.delete(e);
  if (m.tail > F.t) F.hero.speed *= tailwind.speed; // for the next step on the ground; playHero begins anew every time
}
