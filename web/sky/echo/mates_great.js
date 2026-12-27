// WOLKENTUIN, playing together: the great spells of a friend that were only strokes and rings for everybody else: 8 Meteor Rain, 37 Sovereign's Verdict, 47 Sky Hand, 48 Tide Dragon,
// 49 Cold Lines and 53 the river of light. The very pictures he has himself (combat/view_*.js), with one set of marks of its own (one stroke for the graphics card) and few marks on a small phone;
// your lens does not shake, your day hardly darkens. At most two friends at the same moment (MOST), each with a set of marks of its own; whoever calls while two stand, gets the rings of mates_magic.js.
// Time: the beats of a spell are fixed (AT), so they run here by themselves; before each beat that counts the clock waits for his word. What the line leaves out (every second stroke of 49, all but
// the first landing of 47, the way of the dragon of 48) is filled in here. Only a picture: nothing here touches a fight.
//   const G = createGreat(w, floor, see, held, room)     room(): how many may stand now     G.event(F, e, foes, who) -> true: it is shown here     G.draw(dt, shown, low)     G.drop(F)   G.hide()   G.dispose()     held(F): what he has in his hand
import { createKit } from '../combat/spell_kit.js';
import { meteor } from '../combat/view_spell_meteor.js';
import judge from '../combat/view_spell_judge.js';
import blades from '../combat/view_more_great.js';
import river from '../combat/view_river.js';
import '../combat/view_spells.js'; // all the marks there are: one sheet for everybody, made once, so nothing may come later
import { SPELLS } from './rules/spells.js';
const s = SPELLS, K = 1 / 60, none = () => {}, { sin, cos, min, max, atan2, hypot, PI } = Math;
export const AT = { // ticks from the cast: the beats he tells, in order; the last one is the blow, after which it goes on without him
  8: [['start', s[8].wind], ['peak', s[8].at]], 37: [['pulse', s[37].wind - 12], ['peak', s[37].wind]], 47: [['start', s[47].wind], ['pulse', s[47].grab], ['peak', s[47].land]],
  48: [['start', s[48].wind], ['pulse', s[48].slash]], 49: [['start', s[49].wind], ['pulse', s[49].rush], ['peak', s[49].rush + s[49].strokes * s[49].each + s[49].still]], 53: [['start', s[53].wind], ['peak', s[53].open]],
};
export const MOST = 2, WAIT = 2.5, REST = 1.9, DUSK = .4; // s: so long it waits for his word; what lies on the ground goes out; how much of his dark sky is yours
const SET = { 8: 'rocks', 37: 'swords', 47: 'blades', 48: 'blades', 49: 'blades', 53: 'river' }, MAKE = { rocks: meteor, swords: judge, blades: k => blades.make(k), river: k => river.make(k) };
const of = (v, rank) => (Array.isArray(v) ? v[max(0, min(v.length, rank || 1) - 1)] : v), turn = a => atan2(sin(a), cos(a));

export function createGreat(w, floor, see = null, held = () => null, room = () => MOST) {
  const all = [], count = () => all.reduce((n, q) => n + (q.on ? 1 : 0), 0);
  function event(F, e, foes, who) {
    const his = all.find(q => q.on?.F === F); if (his) return his.event(F, e, foes, who); if (!AT[e.skill] || e.stage !== 'wind' && e.stage !== 'start') return false;
    let q = count() < Math.min(MOST, room()) ? all.find(q => !q.on) : all.find(q => q.over); if (!q && count() < Math.min(MOST, room())) all.push(q = createOne(w, floor, see, held)); return !!q && q.event(F, e, foes, who);
  }
  const each = f => { for (const q of all) f(q); };
  return { event, draw(dt, shown, low) { each(q => q.draw(dt, shown, low)); }, get count() { return count(); }, get all() { return all; }, drop(F) { each(q => q.drop(F)); }, hide() { each(q => q.hide()); }, dispose() { each(q => q.dispose()); all.length = 0; } };
}
function createOne(w, floor, see, held) {
  const body = { t: 0, frame: 0, hero: { action: null }, player: { x: 0, y: 0, z: 0, yaw: 0 }, enemies: [], fields: [], warnings: [], stats: { skills: [] }, visible: see || (() => true) }, films = {}; let kit = null, mine = null, on = null; // on: { F, id, rank, act, t0, step, blow, wait, left, field, more, last, n }
  const you = { get bones() { return on?.F.c?.bones; } }, figure = { get bones() { return you.bones; }, get away() { return on?.F.c?.away; }, get skeleton() { return on?.F.c?.skeleton; }, get root() { return on?.F.c?.root; } };
  function film(id) {
    if (!kit) { kit = createKit({ scene: w.scene, camera: w.camera, you, floor }); kit.light = kit.tint = none; kit.reduced = true; kit.dusk = DUSK; kit.tall = e => (e.boss ? 3.4 : .9); kit.broad = e => (e.boss ? 1.5 : .45); kit.F = body; kit.p = body.player; mine = Object.create(kit, { you: { value: figure } }); /* 49 leaves figures of him behind */ }
    return films[SET[id]] ||= MAKE[SET[id]](mine);
  }
  function stop() { if (!on) return; films[SET[on.id]].clear(); on = null; body.fields.length = 0; body.hero.action = null; kit.clear(); }
  function look(F, foes) { const p = body.player; p.x = F.x; p.y = F.y; p.z = F.z; if (F.X) p.yaw = F.X.yaw; for (const f of foes || []) { const e = body.enemies[f.i] ||= {}; e.id = 'f' + f.i; e.boss = f.boss; e.hp = f.seen ? f.life : 0; e.x = f.x; e.y = f.y; e.z = f.z; e.lift = f.lift; } }
  function tell(stage, at, more) { const id = on.id, q = s[id]; kit.as(id); films[SET[id]].event({ type: 'spell', skill: id, stage, at: { x: at.x, y: at.y, z: at.z }, rank: on.rank, yaw: at.yaw ?? body.player.yaw, targets: [], reach: of(q.reach, on.rank), radius: of(q.blast, on.rank), width: of(q.width, on.rank), time: ((q.shut || 0) - (q.open || 0)) * K, ...more }, body); }
  const alive = e => e && e.hp > 0, near = (p, l) => l.filter(alive).sort((a, b) => hypot(a.x - p.x, a.z - p.z) - hypot(b.x - p.x, b.z - p.z))[0];

  function event(F, e, foes, who) {
    const beats = AT[e.skill]; if (!beats) return false; const first = e.stage === 'wind' || e.stage === 'start' && !(on?.F === F && on.id === e.skill && on.act);
    if (first) {
      stop(); body.enemies.length = 0; look(F, foes); body.player.yaw = e.yaw; body.stats.who = who; body.stats.skills = [e.skill];
      on = { F, id: e.skill, rank: e.rank, act: { skill: e.skill, rank: e.rank, t: 0, contact: s[e.skill].wind * K, yaw: e.yaw, list: null }, t0: body.t, step: 0, blow: false, wait: 0, left: 0, field: null, more: 0, last: { x: F.x, y: F.y, z: F.z }, n: 0 }; film(e.skill); body.hero.action = on.act; tell('wind', e); if (e.stage === 'wind') return true;
    } else if (on?.F !== F || on.id !== e.skill) return false;
    look(F, foes); const list = body.enemies.filter((q, i) => q && e.targets >> i & 1), ids = list.map(q => q.id), id = on.id, i = beats.findIndex(b => b[0] === e.stage);
    if (e.stage === 'break' || e.stage === 'end' && !on.blow) { tell('break', e); on.act = body.hero.action = null; on.blow = true; on.left = .35; body.fields.length = 0; on.field = null; return true; } // he dodged out of it
    if (e.stage === 'end') { if (on.field) { body.fields.length = 0; on.field = null; tell('end', e); } else if (id !== 8) on.act = body.hero.action = null; return true; }
    if (i >= on.step) { body.t = max(body.t, on.t0 + beats[i][1] * K); on.step = i + 1; on.wait = 0; if (on.step === beats.length) { on.blow = true; on.left = REST; } }
    if (on.act) { on.act.t = max(on.act.t, body.t - on.t0); on.act.yaw = e.yaw; }
    if (id === 8 && e.stage === 'start') { on.field = { kind2: 'crack', x: e.x, y: e.y, z: e.z, k: 0 }; body.fields.push(on.field); }
    if (id === 8 && e.stage === 'peak') { body.fields.length = 0; on.field = null; }
    if (id === 47 && e.stage === 'pulse' && on.act) on.act.list = list;
    if (id === 47 && e.stage === 'land') return true; // all of them come down with the blow, here below
    if (id === 48 && e.stage === 'pulse') { on.field = { kind2: 'dragon', x: F.x, y: F.y, z: F.z, yaw: e.yaw, from: e.yaw, beat: 0, coil: s[48].coil, wait: new Set(list), last: 0 }; body.fields.push(on.field); }
    if (id === 48 && e.stage === 'land') for (const q of list) if (on.field?.wait.delete(q)) on.field.last = on.field.beat;
    if (id === 49 && e.stage === 'pulse') { stroke(e, ids); return true; }
    tell(e.stage, e, { targets: ids, n: ++on.n }); if (id === 47 && e.stage === 'peak') for (const q of list) tell('land', q, { targets: [q.id] });
    return true;
  }
  function stroke(e, ids) { // 49: he says every second one; the one between goes past another animal, or wide round
    const go = to => { if (on.n >= s[49].strokes) return; tell('pulse', to, { from: on.last, n: ++on.n, targets: ids }); on.last = { x: to.x, y: to.y, z: to.z }; }, due = min(s[49].strokes, 1 + Math.round(((body.t - on.t0) / K - s[49].rush) / s[49].each));
    if (on.n && due > on.n + 1) { const others = body.enemies.filter(q => !ids.includes(q?.id)), f = near(e, others), y = f ? atan2(f.x - on.last.x, f.z - on.last.z) : atan2(e.x - on.last.x, e.z - on.last.z) + 1.2, m = f || on.last, r = f ? 1.7 : 2.6, to = { x: m.x + sin(y) * r, y: e.y, z: m.z + cos(y) * r }; if (body.visible(on.last, to)) go(to); }
    go(e);
  }
  function fly(q) { // 48: once round him and then through all of them, the way of the rules (combat/rt_does_two.js); his word says when it is over
    q.beat++; const c = body.player; if (q.beat <= q.coil) { const u = q.beat / q.coil, t = q.from + (1 - u) * 2 * PI, r = 1.2 + .7 * u; q.x = c.x + sin(t) * r; q.z = c.z + cos(t) * r; q.y = c.y; q.yaw = q.from; return true; }
    for (const e of q.wait) if (!alive(e)) q.wait.delete(e); const goal = near(q, [...q.wait]), l = s[48].speed * K; if (goal) q.yaw += max(-.19, min(.19, turn(atan2(goal.x - q.x, goal.z - q.z) - q.yaw)));
    const to = { x: q.x + sin(q.yaw) * l, y: q.y, z: q.z + cos(q.yaw) * l }; if (!body.visible(q, to)) return false; q.x = to.x; q.z = to.z; const y = floor(q.x, q.z, q.y); if (Number.isFinite(y) && Math.abs(y - q.y) < 1.5) q.y = y;
    for (const e of q.wait) if (hypot(e.x - q.x, e.z - q.z) < 1.15 + (e.boss ? .95 : 0)) { q.wait.delete(e); q.last = q.beat; } return q.beat <= q.coil + 150 && (q.wait.size > 0 || q.beat <= max(q.last, q.coil) + 40);
  }
  function crack(q) { if (q.k++ > 24) return; const e = near(q, body.enemies), d = e ? hypot(e.x - q.x, e.z - q.z) : 9; if (d > .05 && d < 3) { const k = min(d, 3 * K) / d; q.x += (e.x - q.x) * k; q.z += (e.z - q.z) * k; } } // 8: the cracks bend after the one he meant

  function draw(dt, shown, low) {
    if (!on) return; const F = on.F; if (!shown(F) || F.c?.root?.parent?.visible === false || F.film || !on.blow && (!F.fight || F.fight.over)) return stop(); // gone, too far, a long film, or he was beaten before the blow
    look(F, F.fight?.foes); const beats = AT[on.id]; let k = dt; if (on.step < beats.length) { const left = on.t0 + (beats[on.step][1] - 1) * K - body.t; if (left < dt) { k = max(0, left); on.wait += dt - k; if (on.wait > WAIT) return stop(); } }
    body.t += k; body.frame++; if (on.act) { on.act.t = body.t - on.t0; if (on.act.t > s[on.id].busy * K) on.act = body.hero.action = null; }
    if (on.field) { on.more += k / K; while (on.more >= 1 && on.field) { on.more--; if (on.field.kind2 === 'crack') crack(on.field); else if (!fly(on.field)) { body.fields.length = 0; on.field = null; on.left = REST; } } }
    else if (!on.act && on.blow && (on.left -= dt) <= 0) return stop();
    kit.dt = dt; kit.age += dt; kit.low = low; kit.weapon = held(F); kit.start(); kit.as(on.id); films[SET[on.id]].step(body, dt, body.hero); kit.finish(dt);
  }
  return { event, draw, get on() { return on; }, get over() { return !!on && on.blow && !on.act && !on.field; } /* only what lies on the ground is left */, get kit() { return kit; }, get body() { return body; }, drop(F) { if (on?.F === F) stop(); }, hide: stop, dispose() { stop(); if (!kit) return; for (const f of Object.values(films)) f.dispose(); kit.dispose(); kit = null; } };
}
