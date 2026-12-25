// One place for an element that something ADDS to a spell (an upgrade of the spell, a thing you wear). The spell keeps its own shape,
// colour and tune; the added element is a small extra on the body that was hit. The rule only puts `added` on the hit:
//   { type: 'hit', skill: 52, to, amount, ..., added: 'fire' | 'lightning' }
// Picture: view_spells.js calls see(events) and draw(dt). Sound: sound_spells.js plays make[added] once for a whole swing through a group.
import { createFire } from './view_fire.js';
import { noise } from './spell_kit.js';
const { sin, cos, exp, min, max, PI } = Math, TAU = PI * 2;
export const ADDED = ['fire', 'lightning'];
export const LASTS = { fire: .55, lightning: .2 }, MOST = 6;
export const adds = e => e.type === 'hit' && e.skill && e.to && ADDED.includes(e.added);

export function createAdded(kit) {
  const fire = createFire(kit), a = kit.V(), b = kit.V(), line = Array.from({ length: 7 }, kit.V); let list = [];
  return {
    see(events) { for (const e of events) if (adds(e)) { list = list.filter(o => o.to !== e.to || o.kind !== e.added); list.push({ t: 0, to: e.to, kind: e.added, n: list.length + 1 }); if (list.length > MOST) list.shift(); } },
    draw(dt) {
      for (const o of list) {
        o.t += dt; const u = o.t / LASTS[o.kind]; if (u >= 1) continue; kit.chest(a, o.to); const r = min(1.1, kit.broad(o.to)), h = min(2, kit.tall(o.to));
        if (o.kind === 'fire') { // small flames that lick up along the body
          for (let i = 0, n = kit.low ? 4 : 7; i < n; i++) { const s = i * 2.4 + o.n; b.set(a.x + sin(s) * r * .7, a.y - h * .25 + h * .5 * u, a.z + cos(s) * r * .7); fire.tongue(i, b, .22 + .1 * noise(i + o.n), min(.98, u * .9 + .1 * noise(i)), 1); }
          kit.tint(o.to, 0xff7a1c, .35 * (1 - u));
        } else { // two thin bolts across it, another way every few pictures
          const beat = Math.floor(o.t * 30);
          for (let q = 0; q < 2; q++) { const s = noise(beat * 3 + q + o.n) * TAU; for (let i = 0; i < 7; i++) { const k = i / 3 - 1; line[i].copy(a).addScaledVector(kit.right, cos(s) * k * r + (noise(beat + i * 5 + q) - .5) * .3).addScaledVector(kit.up, sin(s) * k * h * .6 + (noise(beat + i * 7 + q) - .5) * .3).addScaledVector(kit.back, r * .5); } kit.style(0x4aa8ff, 0xffffff, 1 - u * u, .75).ribbon('line', line, 7, x => .11 * sin(x * PI) + .02); }
          kit.tint(o.to, 0xbfe6ff, .35 * (1 - u));
        }
      }
      list = list.filter(o => o.t < LASTS[o.kind]);
    },
    clear() { list = []; }, get count() { return list.length; },
  };
}
// tools: wave, air, grain of sound_spells.js (handed over, so that the two files do not need each other)
export const sounds = ({ wave, air, grain }) => ({
  fire: () => { const r = grain(901); return wave(.4, (t, s) => { s.k = r() > .996 ? 1 : (s.k || 0) * .97; return 1.2 * air(s, r, .25, .08) * min(1, t / .02) * exp(-t * 11) + .5 * s.k * r() * exp(-t * 5); }, .35, .03); },
  lightning: () => { const r = grain(902); return wave(.2, (t, s) => (r() * .6 + .6 * sin(TAU * 3100 * t + 9 * sin(TAU * 120 * t))) * max(0, sin(TAU * 60 * t)) ** 3 * exp(-t * 16), .3, .02); },
});
