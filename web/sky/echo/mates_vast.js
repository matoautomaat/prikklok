// WOLKENTUIN, playing together: the great spells of a friend that fill the whole field, 64 Starless Hour, 65 Altar of Still Water, 66 Dance of the Fire Dragon and 67 Heart of the Gale, as the others see them. Thin rings (mates_magic.js)
// were all you saw of them, and under a giant not even that. Here it is the very picture he has himself (combat/view_more_starless.js, combat/view_altar.js) with a set of marks of its own
// (one stroke for the graphics card), but your day hardly darkens and your lens stays yours. One at a time: whoever calls while another one stands, gets the rings.
// Time: the beats of a spell are fixed, so they run here by themselves; only the blow waits for his word. Only a picture: nothing here touches a fight.
//   const V = createVast(w, floor, see)     V.event(F, e, foes, who) -> true: it is shown here     V.draw(dt, shown, low)     V.drop(F)   V.hide()   V.dispose()
import { createKit } from '../combat/spell_kit.js';
import starless from '../combat/view_more_starless.js';
import altar from '../combat/view_altar.js';
import firedragon from '../combat/view_firedragon.js';
import gale from '../combat/view_gale.js';
import { SPELLS } from './rules/spells.js';
export const BLOW = { 64: SPELLS[64].strike, 65: SPELLS[65].fire, 66: SPELLS[66].strike, 67: SPELLS[67].burst }, HOLD = { 64: BLOW[64] - 1, 65: BLOW[65] - 9, 66: BLOW[66] - 2, 67: BLOW[67] - 1 }, WAIT = 2.5, REST = 1.6; // ticks: the blow; where it stands still when his word is not there yet (65: in the breath of nothing, before the lines come back: a slow phone fights slower than yours) · s: so long after the last thing he said, and so long loose bits fly on
const none = () => {}, DUSK = .6; // 64 is the light that goes: for you a part of it
export function createVast(w, floor, see = null, gone = none) { // gone(F): it went away before its end, so its sound goes too
  const you = { get bones() { return on?.F.c?.bones; } }, body = { hero: { action: null }, player: { x: 0, y: 0, z: 0, yaw: 0 }, enemies: [], stats: { skills: [] }, visible: see }; let kit = null, films = null, on = null, rest = 0; // on: { F, id, blow, wait }
  function make() { kit = createKit({ scene: w.scene, camera: w.camera, you, floor }); kit.light = kit.tint = none; kit.look = { U: w.look?.U, eclipse: k => { if (on?.id === 64) w.look?.eclipse?.(k * DUSK, 0); } }; kit.tall = e => (e.boss ? 3.4 : .9); films = { 64: starless.make(kit), 65: altar.make(kit), 66: firedragon.make(kit), 67: gale.make(kit) }; }
  function stop() { if (!kit) return; if (on) { films[on.id].event({ skill: on.id, stage: 'break', targets: [] }, body); gone(on.F); } on = null; rest = 0; kit.clear(); }
  function see_(F, foes) { const p = body.player; p.x = F.x; p.y = F.y; p.z = F.z; for (const f of foes || []) { const e = body.enemies[f.i] ||= {}; e.id = 'f' + f.i; e.boss = f.boss; e.hp = f.seen ? f.life : 0; e.x = f.x; e.y = f.y; e.z = f.z; e.lift = f.lift; } }
  function event(F, e, foes, who) {
    if (!BLOW[e.skill]) return false; if (e.stage === 'start') {
      if (on && on.F !== F) return false; if (!kit) make(); stop(); on = { F, id: e.skill, blow: false, wait: 0 }; body.enemies.length = 0; body.stats.skills = [e.skill]; body.stats.who = who; body.hero.action = null; see_(F, foes); body.player.yaw = e.yaw || 0; body.player.x = e.x; body.player.y = e.y; body.player.z = e.z; kit.F = body; kit.p = body.player;
    } else if (on?.F !== F || on.id !== e.skill) return false;
    if (e.stage === 'break' || e.stage === 'end' && !on.blow) { stop(); return true; } /* he dodged out of it: the end without a blow */ if (e.stage !== 'start' && e.stage !== 'pulse' && e.stage !== 'peak') return true;
    const l = SPELLS[e.skill].reach, film = films[e.skill]; see_(F, foes); film.event({ skill: e.skill, stage: e.stage, reach: l[Math.max(0, Math.min(l.length, e.rank || 1) - 1)], targets: body.enemies.filter((q, i) => q && e.targets >> i & 1).map(q => q.id) }, body);
    on.wait = 0; if (e.stage === 'peak' && film.on) { on.blow = true; film.on.n = BLOW[e.skill]; } return true;
  }
  function draw(dt, shown, low) {
    if (!kit || !on && !(rest > 0)) return; if (on && (!shown(on.F) || on.F.c?.root?.parent?.visible === false || on.F.film || !on.blow && (!on.F.fight || on.F.fight.over))) return stop(); // gone, too far, his long film or yours, or he was beaten before the blow
    kit.dt = dt; kit.age += dt; kit.low = low; kit.start();
    if (on) {
      const film = films[on.id], o = film.on; if (!o) { on = null; rest = REST; } else {
        see_(on.F, on.F.fight?.foes); let k = dt; if (!on.blow) { const left = (HOLD[on.id] - o.n) / 60; if (left < dt) { k = Math.max(0, left); on.wait += dt - k; if (on.wait > WAIT) return stop(); } }
        film.step(body, k, body.hero);
      }
    } else rest -= dt;
    kit.finish(dt); if (!on && rest <= 0) kit.clear();
  }
  return { event, draw, get on() { return on; }, get kit() { return kit; }, get film() { return on && films[on.id].on; }, drop(F) { if (on?.F === F) stop(); }, hide: stop, dispose() { stop(); if (kit) { for (const id in films) films[id].dispose(); kit.dispose(); } kit = films = null; } };
}
