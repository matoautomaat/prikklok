// The browser store talks to the service's rules via serialized Request/Response
// bodies. Only storage, identity, clock and random seed are test fixtures.
import assert from 'node:assert/strict';
import test from 'node:test';
import { MAX_BODY } from '../../supabase/functions/echo/server.js';
import { createCore } from '../../supabase/functions/echo/rules/core.js';
import { rng } from '../../supabase/functions/echo/rules/rand.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { createStore } from '../../web/sky/echo/store.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { createRace, newRunner } from '../../web/sky/sim.js';
import { combatGround } from '../../web/sky/combat/profile_ground.js';
import { beginCombat } from '../../web/sky/combat/profile_record.js';
import { SHORT } from '../../web/sky/combat/rules.js';
import { serverEngine } from '../../supabase/functions/echo/sky/combat/profile_server.js';

const ticks = SHORT - 1; // the step after this one ends every fight
function pilot(F) {
  // Circle the platform with an analog stick. Vary radius and pace, reverse
  // direction, and dodge inward as a hostile attack approaches its active frame.
  const { frame, player, primary, hero } = F;
  const dx = player.x - 53.5, dz = player.z + 19.5;
  const sign = Math.floor(frame / 1100) % 2 ? -1 : 1;
  const radius = 3.3 + .52 * Math.cos(frame / 145);
  const inward = Math.atan2(Math.hypot(dx, dz) - radius, 1.4);
  const w = F.warnings[0];
  const dodge = !!w && !w.started && w.progress >= .91 && w.progress < .94 && !hero.dodgeCd;
  const angle = Math.atan2(dx, dz) + sign * (Math.PI/2 + inward + (dodge ? .48 : 0));
  const strength = .8 + .17 * Math.sin(frame / 85);

  // Pace the arrows and stop firing at low HP, so the fight lasts to the end. Only the normal control inputs change the fight.
  const fire = primary.hp > primary.max * Math.max(.2, 1.04 - .9 * frame / 6700);
  let skill = 0;
  if (frame % 1200 === 33 || frame % 1200 === 160) skill = 23; // the line round you, on and off again
  else if (frame % 800 === 265) skill = 19;                   // levitate
  else if (frame % 850 === 179 || frame % 425 === 390) skill = 1; // lightning, also where the cut that repeats itself was
  return {
    x: Math.sin(angle) * strength, z: Math.cos(angle) * strength, dodge, skill,
    // Start locked on, then track the moving boss independently of the left stick.
    attack: !skill && fire && frame % 57 === 8, lock: frame === 0 || frame === 900,
    aim: frame < 900 ? undefined : Math.atan2(primary.x-player.x, primary.z-player.z) + .053 * Math.sin(frame / 31),
    assist: .65,
    held: frame % 850 < 218 && (skill === 1 || hero.action?.skill === 1 || hero.pending?.key === 1) ? 1 : 0,
    up: hero.hover ? frame % 800 < 355 : !!player.ground && frame % 1300 === 211,
    down: !!hero.hover && frame % 800 > 477 && frame % 800 < 530,
  };
}

test('two-minute moving Raijin fight settles in one bounded request with an independent service replay', t => run(t, false));
test('high-entropy inputs use bounded requests and a repeated part cannot award anything', t => run(t, true));

async function run(t, noisy) {
  const C = makeCourse();
  C.late?.();
  const roll = rng(9), db = memoryDb(), token = '0'.repeat(64);
  const reviews = [], requests = [];
  const core = createCore(db, undefined, async () => ({
    ...serverEngine,
    async replay(...args) {
      const result = await serverEngine.replay(...args);
      reviews.push(result);
      return result;
    },
  }));
  let now = 1760000000000;
  const saves = new Map();
  const store = createStore({
    C, clock: () => now,
    store: { getItem:k => saves.get(k), setItem:(k,v) => saves.set(k,v) },
    async call(action, args) {
      const request = new Request('https://echo.invalid/functions/v1/echo', {
        method: 'POST', headers: { 'Content-Type':'application/json' },
        body: JSON.stringify({ token, action, args }),
      });
      const body = await request.text();
      const bytes = new TextEncoder().encode(body).length;
      assert.ok(bytes <= MAX_BODY && bytes <= 24000, action + ' envelope: ' + bytes + ' bytes');
      const wire = JSON.parse(body);
      requests.push({ action: wire.action, bytes });
      const answer = await core.run({ staff:'guest', action:wire.action, args:wire.args, now, roll });
      if (wire.args.more) {
        assert.equal(answer.received, wire.args.part + 1);
        assert.equal(db.dump().fights[wire.args.hunt].result, null);
        assert.equal(reviews.length, 0, 'only a complete recording can settle');
        const again = args => core.run({ staff:'guest', action:wire.action, args, now, roll });
        const resend = { ...wire.args, rid: 'resend-' + wire.args.part };
        assert.equal((await again(resend)).received, answer.received);
        // the first part begins the list anew; a later one may not change
        if (resend.part) await assert.rejects(again({ ...resend, rid:'conflict' + resend.part, tape:'Z' + resend.tape.slice(1) }), { code:'old' });
        else {
          assert.equal((await again({ ...resend, rid:'anew-id', tape:'Z' + resend.tape.slice(1) })).received, 1);
          assert.equal((await again({ ...resend, rid:'right-id' })).received, 1);
        }
        await assert.rejects(again({ ...resend, rid:'gap-id', part:resend.part + 2 }), { code:'old' });
      }
      return Response.json(answer).json();
    },
  });
  t.after(() => store.close());
  await store.do('start', { species:'porsela' });
  for (const choice of [{ equip:'offhand0' }, { equip:'bow0' }, { spec:5 }, { skills:[1,23,19] }]) {
    await store.do('hero', choice);
  }
  await db.tx('guest', async q => { const o = await q.player(); o.hero.level = 12; await q.savePlayer(o); }); // WALL: Raijin is of level 12
  await store.refresh?.();
  const { floor } = combatGround(C);
  const player = newRunner('me'), I = {}, hands = { me: I };
  const W = createRace({ course: C, runners: [player], countdown: 0 });
  Object.assign(player, { x:54, z:-15.8, y:floor(54,-15.8,2.4), yaw:Math.PI });
  const raijin = { id:'raijin', boss:'raijin', x:54, z:-20, y:floor(54,-20,2.4), yaw:0 };
  requests.length = 0;
  const duel = await beginCombat(store, { C, W, land:'isles', player, enemies:[raijin] });
  const { F } = duel;
  assert.equal(F.stats.level, 12);
  assert.equal(F.primary.boss, 'raijin');
  let moving = 0, distance = 0;
  const counts = {}, casts = new Set(), reactions = new Set(); let helped = 0;
  for (let i=0; i<ticks; i++) {
    const { x, z } = F.player;
    const controls = pilot(F);
    // Stress the fallback by changing assist on every tick, as well as aim.
    if (noisy) controls.assist = (i % 2) ? .64 : .66;
    duel.prepare(controls, I);
    W.step(hands);
    W.ev.length = 0;
    duel.step();
    assert.equal(F.frame, i + 1);
    assert.equal(F.result, null, 'premature resolution at frame ' + F.frame);
    const step = Math.hypot(F.player.x - x, F.player.z - z);
    if (step > .001) moving++;
    distance += step;
    for (const event of F.events) {
      if (event.by) helped++;
      if (event.type === 'reaction') reactions.add(event.name);
      counts[event.type] = (counts[event.type] || 0) + 1;
      if (event.type === 'cast') casts.add(event.skill);
    }
  }
  assert.ok(F.t > 119.9 && F.t < 120);
  assert.equal(F.player.dead, 0);
  assert.ok(moving >= 6900 && distance > 500, 'continuous movement on the island');
  assert.ok(counts.swing > 35 && counts.dodge > 25 && counts.cast > 5) /* CHARGE: a spell takes more than twice as long to fill */;
  assert.deepEqual(casts, new Set([1, 19, 23])); // three of your own; the fourth waits
  assert.equal(counts.phase, 2); assert.equal(helped, 0, 'no animal of yours does anything in the fight'); // it used to be the water friend that made the boss wet
  assert.equal(F.primary.phase, 3);
  assert.ok(F.primary.hp > 0 && F.hero.hp > 0);
  duel.prepare(pilot(F), I); W.step(hands); W.ev.length = 0; duel.step();
  assert.equal(F.result, 'escape', 'two minutes are over');
  const crystals = store.state.bag.crystals, creatures = store.state.creatures.length;
  now += 120000;
  const over = await duel.finish();
  assert.equal(requests[0].action, 'hunt');
  assert.ok(requests.slice(1).every(r => r.action === 'huntEnd'));
  if (noisy) assert.ok(requests.length >= 3);
  else assert.equal(requests.length, 2, 'one start and one settlement, no parts');
  assert.equal(reviews.length, 1);
  const [verified] = reviews;
  assert.equal(verified.tick, SHORT);
  assert.equal(verified.phase, F.primary.phase);
  assert.equal(verified.left, F.primary.hp / F.primary.max);
  assert.equal(verified.result, 'escape');
  assert.deepEqual(new Set(verified.casts), casts);
  assert.deepEqual(new Set(verified.reactions), reactions);
  assert.ok(!over.won && !over.loot && !over.heroXP && !over.creature, 'walking away pays nothing');
  assert.ok(!store.state.hero.wins && !store.state.hero.catches);
  assert.equal(store.state.bag.crystals, crystals);
  assert.equal(store.state.creatures.length, creatures);
  assert.equal(db.dump().fights[duel.hunt].result.how, over.how);
  t.diagnostic(JSON.stringify({ finishBytes: requests.slice(1).map(r => r.bytes), moving, metres: Math.round(distance),
    swings: counts.swing, casts: counts.cast, dodges: counts.dodge, verified: verified.tick }));
}
