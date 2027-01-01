// The eighteen spells in the picture. Every file with spells gives { ids, make(kit) -> { event(ev, F), step(F, dt, H), clear(), dispose() } }.
//   event: every `spell` event with one of its ids (SPELL_EVENTS), in order, before step of the same picture. step: every picture of a fight.
//   clear: another fight or none. Marks, bits and light come from the kit (spell_kit.js); extra meshes a file makes itself it also disposes itself.
import { createKit } from './spell_kit.js';
import { PALETTE } from './view_look.js';
import one from './view_spell_1.js';
import two from './view_spell_2.js';
import three from './view_spell_3.js';
import four from './view_spell_4.js';
import { PICTURES } from './view_spells_more.js';
import { createAdded } from './added.js';
import layers from './view_spell_open.js'; // LOOK: what goes round the basic and medium spells
const SETS = [layers, one, two, three, four, ...PICTURES];
export const OWN = new Set(SETS.flatMap(s => s.ids)); // these no longer use the older, shared pictures

export function createSpells(o) {
  const kit = createKit(o); kit.look = o.look; kit.w = o.w; kit.art = o.art; kit.events = []; kit.copy = !!o.copy; kit.again = more => createSpells({ ...o, ...more }); /* MIRROR: your reflection has its own set of pictures */ const sets = (o.copy ? SETS.filter(s => !s.ids.includes(55)) : SETS).map(s => { const n = o.scene.children.length, it = s.make(kit); return { ids: new Set(s.ids), it, made: o.scene.children.slice(n).filter(m => m.userData.first === true) }; }), added = createAdded(kit); let fight = null, asleep = true;
  // Whose turn it is on the graphics card (look.js): your own spells before the fight, the others when there is time, or as soon as somebody uses one.
  let had = ''; const mine = l => { const k = String(l || ''); if (k === had) return; had = k; for (const s of sets) for (const m of s.made) m.userData.first = !l || l.some(id => s.ids.has(id)); }, raise = id => { for (const s of sets) if (s.ids.has(id)) for (const m of s.made) m.userData.first = true; };
  const safe = f => { try { f(); } catch (e) { console.error('spell picture', e); } }; // a picture that fails never stops a fight
  return {
    kit, added, mine,
    draw(F, dt, events, { low, reduced, weapon, stats, glow }) {
      if (F !== fight) { kit.clear(); added.clear(); for (const s of sets) safe(() => s.it.clear?.()); fight = F; if (F) mine(F.stats?.skills); }
      if (!F) { if (!asleep) { kit.start(); for (const s of sets) safe(() => s.it.clear?.()); kit.finish(0); asleep = true; } /* COURIER: who still drives off when the fight is over */ if (sets.some(s => s.it.busy)) { kit.dt = dt; kit.age += dt; kit.low = low; kit.reduced = reduced; kit.stats = stats; kit.start(); for (const s of sets) if (s.it.busy) safe(() => s.it.after(dt)); kit.finish(dt); } return; } asleep = false;
      kit.F = F; kit.H = F.hero; kit.p = F.player; kit.dt = dt; kit.age += dt; kit.low = low; kit.reduced = reduced; kit.weapon = weapon; kit.stats = stats; kit.events = events; kit.hidden = F.hero.hidden || 0;
      kit.start(); if (glow?.k > .03) kit.light(PALETTE[glow.el][1], glow.k * (reduced ? .5 : 1)); // LOOK: the light of an ordinary blow on you
      for (const ev of events) if (ev.type === 'spell') { raise(ev.skill); for (const s of sets) if (s.ids.has(ev.skill)) safe(() => { kit.as(ev.skill); s.it.event?.(ev, F); }); }
      for (const s of sets) safe(() => { kit.as(s.ids.size === 1 ? [...s.ids][0] : 0); s.it.step?.(F, dt, F.hero); }); // a file with more than one spell says itself which: kit.as(id)
      kit.as(0); safe(() => { added.see(events); added.draw(dt); });
      kit.finish(dt);
    },
    warm: () => kit.warm(), /* SCREEN */ waiting: look => kit.waiting(look),
    dispose() { for (const s of sets) safe(() => s.it.dispose?.()); kit.dispose(); },
  };
}
