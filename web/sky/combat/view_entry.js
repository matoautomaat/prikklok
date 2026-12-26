// THE DEMON CASTLE: how they come in, as you see it. The rules (combat/rt_late.js) already have them where they will fight, untouchable while e.born > 0; here the
// body climbs over the edge out of the lava, falls from above, or runs out of a door. And the statues: grey and still, until they break open.
//   entryAt(e) -> { x, y, z } to add to where the body stands, or null      createEntry(k): cue(event) -> it was ours   frame(F, dt)   stone(e, B) -> it is a statue now
const { sin, cos, min, max, random, PI } = Math, TAU = PI * 2, soft = x => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };
const LAND = .8, o = { x: 0, y: 0, z: 0 }; // LAND: at this part of its time who falls touches the floor
export const partOf = e => 1 - max(0, e.born) / (e.entry.time || 1);
export function entryAt(e) {
  if (!(e.born > 0) || !e.entry) return null; const { how, out } = e.entry, u = partOf(e); let far = 0, y = 0;
  if (how === 'lava') { far = 1.7 * (1 - soft((u - .5) / .5)); y = -2.9 * (1 - soft(u / .72)); } else if (how === 'gate') far = 2.7 * (1 - u); else y = 9 * (1 - min(1, u / LAND) ** 2);
  o.x = (out?.[0] || 0) * far; o.z = (out?.[1] || 0) * far; o.y = y; return o;
}
// k: what view_wicks.js draws with: { flats, sprites, FLAT, SPRITE, drop, shake, ground, beast, voice, rings, hall }
export function createEntry({ flats, sprites, FLAT, SPRITE, drop, shake, ground, beast, voice, rings, hall }) {
  const landed = new WeakSet(), hot = (x, y, z, n, up, wide) => { for (let i = 0; i < n; i++) { const a = random() * TAU, q = wide * (.4 + random()), d = drop(x, y, z, sin(a) * q, up * (.5 + random()), cos(a) * q, .06 + random() * .09, i % 3 ? '#ff6a1e' : '#ffd890', .9); d.hot = true; d.base = y - 6; } };
  const dust = (x, y, z, n, wide, colour = '#4a4650') => { for (let i = 0; i < n; i++) { const a = i / n * TAU + random() * .4, d = drop(x + sin(a) * .3, y + .1, z + cos(a) * .3, sin(a) * wide, .8 + random() * 1.6, cos(a) * wide, .07 + random() * .1, colour, .7); d.base = y; } };
  return {
    cue(e) {
      if (e.type === 'miss') return true;
      if (e.type === 'late') {
        const y = ground(e); if (e.how === 'gate') { if (hall) hall.gate = { x: e.x, z: e.z, open: 3.2 }; shake(.2); }
        for (const q of e.list) if (e.how === 'lava') hot(q.x + (q.out?.[0] || 0) * 1.6, y - 1.2, q.z + (q.out?.[1] || 0) * 1.6, 4, 5, .8);
        voice?.arrive({ ...e, list: e.list }); return true;
      }
      if (e.type === 'wake') { const y = ground(e), B = beast(e.to); dust(e.x, y + (B?.h || 1.8) * .55, e.z, 14, 2.6, '#7d7a80'); dust(e.x, y + (B?.h || 1.8) * .9, e.z, 6, 1.4, '#a19c9c'); rings.push({ x: e.x, z: e.z, y, t: 0, range: 2.2, color: '#ff8a3c', life: .5 }); B?.do('call'); shake(.35); voice?.roar(e); return true; }
      return false;
    },
    frame(F, dt, few) {
      if (hall?.gate?.open > 0) hall.gate.open -= dt;
      for (const e of F.enemies) {
        if (!e.entry || landed.has(e) || !(e.hp > 0)) continue; const u = e.born > 0 ? partOf(e) : 1, y = ground(e), { how, out } = e.entry, B = beast(e);
        if (how === 'drop') { flats.put(FLAT.shadow, e.x, y, e.z, 1.7 - .7 * min(1, u / LAND), '#000', .15 + .5 * min(1, u / LAND)); flats.put(FLAT.birth, e.x, y, e.z, 1.1, '#ff6a1e', .5 * (1 - u), 1); if (u >= LAND) { landed.add(e); dust(e.x, y, e.z, few ? 7 : 14, 3); rings.push({ x: e.x, z: e.z, y, t: 0, range: 1.9, color: '#8a8290', life: .35 }); shake(.3); B?.do('call'); voice?.burst(e); } }
        else if (how === 'lava') { const x = e.x + out[0] * 1.5, z = e.z + out[1] * 1.5; sprites.put(SPRITE.soft, x, y - .5, z, 1.3 * (1 - u), '#ff6a1e', .5 * (1 - u)); if (u >= .6) { landed.add(e); hot(x, y + .1, z, few ? 6 : 12, 4, 1.6); B?.do('call'); voice?.burst(e); } }
        else { B?.walk?.(2.6); if (u >= .95) landed.add(e); }
      }
    },
    // a statue: the colour of the floor, no light in it; light and shade stay. One a friend fights has no `wild`: it is awake. Its paint goes off again when it wakes, also when another one gets this body
    stone(e, B) {
      const b = B.body, on = !!(e.o ? e.o.wild?.statue && !e.o.anger && !e.o.inCombat : e.stone); if (!on && !b.grey) return false;
      if (b.grey = on) { b.mat.eb.ebSoak.value.set(.23, .22, .26, 1); B.white = 0; B.gl = -.9; B.bored = 99; } else { b.mat.eb.ebSoak.value.w = 0; B.gl = 0; } return on;
    },
  };
}
