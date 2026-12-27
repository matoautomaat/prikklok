// For the tests: hands that cook a dish of rules/cook.js so well as you ask. makeUp(dish, seed, level, tier) -> { log, ms, result }
import { createRun, PRESS, FREE, UP, LEFT, TURN, RATE } from '../../../web/sky/echo/rules/cook.js';
export function makeUp(dish, seed, level, tier) {
  const R = createRun(dish, seed, level); let step = -1, how = 2, left = tier === 2 ? 2 : tier === 1 ? 1 : 0;
  for (let n = 0; n < 40000 && !R.done; n++) {
    R.tick(); if (R.phase !== 'do') continue; const p = R.step, s = R.s; if (step !== R.i) { step = R.i; how = 2; if (tier === 0) how = 0; else if (left && p.k !== 'stir') { left--; how = tier === 2 ? 1 : 0; } }
    const off = how === 1 ? Math.trunc((s.w + s.g) / 2) + 1 : 0;
    if (p.k === 'way') { const right = s.l[s.n], wrong = right === LEFT ? UP : right + 1; R.put(how === 0 || how === 1 && !s.slip ? wrong : right); }
    else if (p.k === 'stir') { if (s.pace < (s.lo + s.hi) / 2) R.put(TURN + 4); }
    else if (p.k === 'wait') { if (how === 0 ? s.u > 3 : s.u >= s.at + off) R.put(p.by); }
    else if (p.k === 'ring') { const d = Math.abs(s.x - s.aim); if (how === 0 ? d > s.g + 5 : how === 1 ? d > s.w && d < s.g : d < s.w * .7) R.put(PRESS); }
    else if (p.k === 'fast') { if (how === 0 ? !s.on : how === 1 ? s.u % Math.max(1, Math.trunc(s.T * .88 / p.m)) === 0 : s.u % 5 === 0) R.put(PRESS); }
    else if (p.k === 'pour') { if (!s.on) { if (s.q === 0) R.put(PRESS); } else if (how && s.q >= s.line + off - 4) R.put(FREE); }
    else if (p.k === 'beat') { if (!s.on) R.put(PRESS); else if (how && s.since === s.n * p.P + off) R.put(PRESS); }
    else if (p.k === 'flare') { if (how && s.u === s.at + off) R.put(p.by); }
  }
  return { log: [...R.log], ms: (R.log.at(-2) || 0) * 1000 / RATE, result: R.result };
}
