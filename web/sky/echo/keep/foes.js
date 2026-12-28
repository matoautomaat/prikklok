// THE DEMON CASTLE, on the phone: who stands in its yards and courts. Made by echo/castle.js, so only in that land; and there nothing of the demons is
// fetched before you are within NEAR metres of the first yard: then their rules (combat/rt_keep.js), their fire and signs (combat/view_wicks.js).
//   const K = createFoes(X)    K.foes -> the demons that stand there now, for the list of wild ones (main.js: around)    K.lair -> its lords, for combat/lair.js
//   K.update(dt)    K.dispose()    K.ready -> everything is here
// The demons live like the other wild ones (echo/wild.js, combat/aggro.js, combat/integration.js): no button, a blow or their own eyes begin it.
import { YARDS, foesAt } from '../rules/keep.js';
import { GIANT } from '../rules/giants.js';
import { createWild } from '../bellwater/wilds.js';
import { fought } from '../same_fight.js';
import { LIFE, STILL } from '../rules/wilds.js';
import { BY_ID } from '../rules/species.js';
import { hallOf } from '../vesper/door.js';

const { hypot, min, max, abs } = Math, NEAR = 80, still = { update() {}, reset() {}, dispose() {} };
// Nobody leaves his own place, also before a fight: around dc5 the floor of the hall goes on, and a group that had walked off was refused as a whole (combat/profile_open.js); you then fought one, and the rest stood by.
export function pen(b, home) {
  if (b.J?.on) return; const h = home.half - .2, x0 = home.x - h, x1 = home.x + h, z0 = home.z - h, z1 = home.z + h;
  b.x = max(x0, min(x1, b.x)); b.z = max(z0, min(z1, b.z)); if (b.going) { b.gx = max(x0, min(x1, b.gx)); b.gz = max(z0, min(z1, b.gz)); }
}
export function createFoes(X, ground = () => true) { // ground: does the castle stand there? Before that nobody comes, or they would walk on nothing
  const { C, w, store, ui, t } = X, me = X.me, land = C.key || 'castle', yards = YARDS.filter(y => y.land === land), courts = (C.guards || []).filter(g => GIANT[g.id]?.demon), zh = t.lang === 'zh';
  let ready = false, asked = false, gone = false, again = 0, hall = null, stood = false; const here = () => ready && (stood ||= !!ground());
  const near = () => { for (const y of yards) if (hypot(y.x - me.x, y.z - me.z) < NEAR) return true; for (const g of courts) if (hypot(g.x - me.x, g.z - me.z) < NEAR) return true; return false; };
  const load = () => { asked = true; Promise.all([import('../../combat/view_wicks.js'), import('../wicks/light.js'), import('../../combat/rt_keep.js')]).then(([V, L]) => { if (gone) return; hall = w.hall = room(V, L); ready = true; }, () => { asked = false; again = 6; }); };
  // What view_wicks.js asks of the hall it was made for: the two batches of light. Here they lie in the world, and are filled and sent in one go.
  function room(V, L) {
    const sprites = L.createSprites(w.scene, 160), flats = L.createFlats(w.scene, 64), calm = { warnings: [], fields: [], events: [], enemies: [], player: me, horde: null }; let age = 0;
    return { sprites, flats, scene: w.scene, paint(o) {
      const view = V.createWicks({ ...o, beast: e => e?.o ? e.o.B : o.beast(e) });
      return { ...view, draw(F, dt, how) {
        age += dt; sprites.start(age); flats.start(age);
        if (!F) { calm.enemies.length = 0; for (const q of X.parts?.wild?.list.values() || []) if (q.wild.demon && q.B && q.fade > .3) calm.enemies.push(q.lit ||= { id: q.wild.id, species: q.wild.species, hp: 1, o: q });
          for (const S of X.parts?.friends?.foes.all.values() || []) for (const q of S.L) if (q.B?.body && !q.dead && q.fade > .3 && BY_ID[q.f.species]?.demon) calm.enemies.push(q.lit ||= { id: q.id, species: q.f.species, hp: 1, o: q }); /* those of a friend burn too */ }
        view.draw(F || (calm.enemies.length ? calm : null), dt, how); /* null too: else the heartbeat of the last fight stays as loud as it was */ sprites.finish(); flats.finish();
      } };
    } };
  }
  // the bodies of who still comes are fetched while you walk up, or they would be late
  let soon = 0; const asks = new Set(); function bring() { const B = X.parts?.beasts; if (!B) return; for (const f of foesAt(store.now(), land)) if (f.slot === 0 && f.yard.late && hypot(f.yard.x - me.x, f.yard.z - me.z) < 45) for (const q of f.yard.late.who) { const id = Array.isArray(q) ? q[0] : q; if (!asks.has(id)) { asks.add(id); Promise.resolve(B.load(id)).catch(() => asks.delete(id)); } } }
  const place = new Map(yards.map(y => [y.id, { id: y.id, area: 'keep', x: y.x, y: y.y, z: y.z, r: min(2.4, max(1, y.half - 2)), kind: 'grass', busy: 1, fierce: true, enter: y.enter, half: y.half, lava: -7 }]));
  // TOGETHER: a yard is taken again every 90 seconds; while a friend still fights the ones from before, they stay for you too and the next ones wait.
  // The service gives you a ticket for them because of his (rules/hunt.js, stillFought).
  function there(now) {
    let l = foesAt(now, land); const had = fought(X.parts?.friends?.foes.all).filter(id => id.startsWith('keep.') && !l.some(q => q.id === id)); if (!had.length) return l;
    const old = []; for (let t = now - LIFE; t > now - STILL - LIFE && old.length < had.length; t -= LIFE) for (const q of foesAt(t, land)) if (had.includes(q.id) && now < q.until + STILL) old.push(q);
    const homes = new Set(old.map(q => q.home)); return l.filter(q => !homes.has(q.home)).concat(old);
  }
  // ---- the lords: the same promises to combat/lair.js as the big ones of Bellwater Reach
  const hall_ = hallOf(X, courts.find(g => g.id === 'vesper'), () => lords.get('vesper')); // VESPER: who stands in his hall once he is beaten
  const lords = new Map(courts.map(g => [g.id, createWild(X, { id: g.id, g, ...(g.id === 'vesper' && { absent: hall_.absent, needed: () => !!hall_.part?.called }), rest: 'idle', key: 'still', make: () => still, won(r) { ui.say(r ? (zh ? `${GIANT[g.id].name[1]}倒下了 · +${r.core || 0}星屑` : `${GIANT[g.id].name[0]} has fallen · +${r.core || 0} dust`) : zh ? '奖励稍后送到' : 'Your reward follows a little later', { icon: r ? 'crystal' : 'offline', ms: 4200 }); } })]));
  const lair = { realtime: null, bowed: () => false, fresh: () => false };
  for (const f of ['lend', 'lent', 'body', 'awake', 'heard', 'notice', 'calm', 'take', 'back', 'won', 'free']) lair[f] = (id, ...a) => {
    const q = lords.get(id); if (!q || !here() && (f === 'body' || f === 'awake')) return f === 'body' || f === 'lent' ? null : false;
    if (f === 'heard') for (const [k, o] of lords) if (k !== id) o.lair.forget(); return q.lair[f](...a);
  };
  return {
    lair: courts.length ? lair : null, lords, get ready() { return ready; }, get hall() { return hall_.part; }, get hallLost() { return hall_.lost; }, get near() { return hall_.part?.near || null; }, get foes() { return here() ? there(store.now()).map(q => ({ ...q, stage: 1, place: place.get(q.home) })) : []; },
    update(dt) { if (!asked && (again -= dt) <= 0) { again = .5; if (near()) load(); } if (ready) for (const q of lords.values()) q.update(dt); if (ready) for (const o of X.parts?.wild?.list.values() || []) if (o.wild.demon && o.b && o.home?.half && !o.inCombat && !(o.come > 0)) pen(o.b, o.home); if (ready && (soon -= dt) <= 0) { soon = 1; bring(); } hall_.update(dt); },
    dispose() { gone = true; hall_.dispose(); for (const q of lords.values()) q.dispose(); if (hall) { hall.sprites.dispose(); hall.flats.dispose(); if (w.hall === hall) w.hall = null; } },
  };
}
