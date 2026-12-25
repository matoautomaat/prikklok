// WOLKENTUIN: the head start. Everything the first picture needs is known beforehand, so it is asked for at once and not in waves:
// first the scripts that show the loading screen (each used to bring the next), then all others with the pictures and shapes for who you are and where
// you stood. In two steps: on a thin line the pictures would keep the loading screen waiting.
//   early({ id, opts })   as soon as somebody opens the game, before main.js. It never fails and nothing waits for it: what is not
//                         asked for here is simply fetched when it is needed.
// The list of scripts is written by art/sky/files.mjs (tests/sky/files.test.mjs says when it is out of date); what else is needed stands in first().
const SCRIPTS = /* LIST */ {
  start: 'main.js sim.js combat/rt_exact.js places.js kit.js courses.js world.js ../vendor/three-0.188.0/three-wok.min.js camera.js lens.js herd.js aside.js plain.js input.js icons.js ui.js texts.js profile.js echo/rules/wear.js device.js again.js fetch.js files.js echo/meter.js echo/store.js echo/rules/core.js echo/rules/species.js echo/rules/giants.js echo/rules/giant_bellhart.js echo/rules/grow.js echo/rules/clock.js echo/rules/rand.js echo/rules/wilds.js echo/rules/battle.js echo/rules/keepers.js echo/rules/field.js echo/rules/moves.js echo/rules/catch.js echo/rules/temples.js echo/rules/trials.js echo/rules/treasures.js echo/rules/guards.js echo/rules/lands.js echo/rules/hero.js echo/rules/spells.js echo/rules/forge.js echo/rules/hunt.js echo/rules/mood.js echo/rules/habitat.js echo/rules/homes_a.js echo/rules/homes_b.js echo/rules/homes.js echo/guide.js echo/lights.js echo/nav.js echo/faces.js echo/watch.js echo/feel.js echo/voices.js combat/same_ground.js places/wharf.js places/harbour.js moves.js echo/same_clock.js',
  home: 'pieces.js look.js stars.js nature.js people.js wear.js fx.js audio.js echo/music.js places/isles.js places/resto_plan.js places/resto_front.js places/resto_yard.js echo/giant_gifts.js echo/habitat/ground.js',
  castle: 'places/castle.js places/turtle.js echo/castle.js echo/folk.js echo/folk_draw.js echo/folk_dragon.js echo/folk_moves.js echo/race_look.js echo/race.js echo/finds_shapes.js echo/cannon.js echo/castle_guide.js echo/cards/door.js echo/travel.js echo/turtles.js echo/turtle_body.js echo/turtle_voice.js echo/homeshell.js echo/park/skyline.js echo/berth.js echo/ship.js echo/harbour.js',
  haunt: 'places/haunt.js places/turtle.js echo/haunt.js echo/haunt_house.js echo/haunt_rules.js echo/folk.js echo/folk_draw.js echo/folk_dragon.js echo/folk_moves.js echo/travel.js echo/turtles.js echo/turtle_body.js echo/turtle_voice.js echo/homeshell.js echo/park/skyline.js echo/berth.js echo/ship.js echo/harbour.js',
  fair: 'places/fair.js places/turtle.js places/fair_rides.js echo/fair.js echo/fair_scene.js echo/fair_stalls.js echo/fair_folk.js echo/folk.js echo/folk_draw.js echo/folk_dragon.js echo/folk_moves.js echo/travel.js echo/turtles.js echo/turtle_body.js echo/turtle_voice.js echo/homeshell.js echo/park/skyline.js echo/berth.js echo/ship.js echo/harbour.js',
  peak: 'places/peak.js places/turtle.js places/peak_face.js echo/peak.js echo/peak_rock.js echo/peak_veil.js echo/giants.js combat/lair.js combat/profile_open.js combat/profile_ground.js combat/profile_path.js combat/rules.js combat/rt_space.js combat/rt_target.js combat/rt_assist.js combat/rt_hits.js combat/rt_nature.js combat/rt_habits.js combat/rt_kits.js combat/rt_walk.js combat/rt_brain.js combat/rt_bellhart.js combat/rt_spells.js combat/rt_skills.js combat/rt_magic.js combat/rt_joints.js combat/rt_tricks.js combat/rt_beat.js combat/rt_threats.js combat/rt_hero.js combat/profile_version.js echo/peak_back.js echo/travel.js echo/turtles.js echo/turtle_body.js echo/turtle_voice.js echo/homeshell.js echo/park/skyline.js echo/berth.js echo/ship.js echo/harbour.js',
  park: 'places/park.js places/park_gardens.js places/turtle.js echo/park.js places/park_rides.js places/fair_rides.js echo/park/kit.js echo/park/craft.js echo/park/town.js echo/park/facades.js echo/park/palace.js echo/park/machines.js echo/park/seats.js echo/park/workshop.js echo/park/festival.js echo/park/passengers.js echo/folk_draw.js echo/park/visitors.js echo/folk.js echo/folk_dragon.js echo/folk_moves.js echo/park/guide.js echo/park/companions.js echo/park/occupant.js echo/travel.js echo/turtles.js echo/turtle_body.js echo/turtle_voice.js echo/homeshell.js echo/park/skyline.js echo/berth.js echo/ship.js echo/harbour.js',
  bellwater: 'places/bellwater.js places/turtle.js echo/bellwater.js echo/bellwater/build.js echo/beasts/bellhart_bells.js echo/folk.js echo/folk_draw.js echo/folk_dragon.js echo/folk_moves.js echo/travel.js echo/turtles.js echo/turtle_body.js echo/turtle_voice.js echo/homeshell.js echo/park/skyline.js echo/berth.js echo/ship.js echo/harbour.js',
} /* END */;
const HOME = 'isles', here = p => new URL(p, import.meta.url).href;

// the files of assets/ before the first picture. all: whatever you see first; tier: which size of the pictures
export function first({ place = HOME, look = {}, tier = null }) {
  const s = tier === 'high' ? '' : '_s', { who = 'lan', palette = 0, umbrella = 0 } = look, all = ['people.pack', 'base.pack', 'nature.pack', 'moves.pack', 'nature/grass.webp', 'nature/stone.webp', 'nature/rock.webp', 'look/sea.webp', 'look/wisps.webp', 'look/moon.webp', 'people/face_lan.webp', 'people/face_bo.webp', `people/${who}_${palette}f.webp`, `people/silk_${umbrella}.webp`];
  if (!['lan', 'bo'].includes(who)) all.push(`${who}.pack`, `people/face_${who}.webp`, `people/${who}_moves.pack`);
  all.push(`people/${who}_own.pack`); // how this person jumps, slides and lands
  const land = { isles: ['home.pack'], castle: ['castle.pack', 'folk.pack'], haunt: ['haunt.pack', 'folk.pack'], fair: ['fair.pack', 'folk.pack'], peak: ['peak.pack'], bellwater: ['folk.pack'] }[place] || [], sheets = [...(place === 'park' ? [] : ['isles']) /* the park has nothing of the isles */, ...({ castle: ['castle', 'folk'], haunt: ['haunt', 'folk'], fair: ['folk'], bellwater: ['folk'] }[place] || []), ...(place === HOME ? [] : ['turtle', 'turtle_skin'])];
  if (place !== HOME) all.push('turtle.pack'); all.splice(1, 0, ...land); if (!tier) return all;
  return [...['garden/garden', 'look/far', 'look/clouds', 'look/bank', 'look/hills', 'nature/leaves', 'nature/cliff', 'fx/fx', ...sheets].map(n => `${n}${s}.webp`), `people/${who}_${palette}${tier === 'high' ? '' : 's'}.webp`];
}

let begun = false;
export function early({ id = 'me', opts = {} } = {}) {
  if (begun || typeof document === 'undefined') return Promise.resolve(); begun = true;
  const want = l => { for (const f of l ? l.split(' ') : []) { const k = document.createElement('link'); k.rel = 'modulepreload'; k.href = here(f); on.push(new Promise(ok => { k.onload = k.onerror = ok; })); document.head.append(k); } }, on = []; want(SCRIPTS.start);
  const shown = Promise.race([Promise.all(on), import('./main.js').catch(() => {}), new Promise(ok => setTimeout(ok, 6000))]); // (a browser that does not know modulepreload never says that one is in)
  return (async () => {
    const [{ ahead }, { createProfile }, { deviceTier }] = await Promise.all([import('./fetch.js'), import('./profile.js'), import('./device.js'), shown]); want(SCRIPTS.home);
    const save = createProfile(id), place = opts.place || (save.at?.place in SCRIPTS ? save.at.place : HOME), look = opts.who ? { ...save.look, who: opts.who } : save.look, q = save.settings.quality; if (place !== HOME) want(SCRIPTS[place]);
    const ask = tier => ahead(first({ place, look, tier }).map(f => here('./assets/' + f))); ask(null);
    ask(opts.tier || (q !== 'auto' ? q : null) || deviceTier(!!matchMedia?.('(pointer: coarse)').matches)); // the first time this measures the graphics card: the rest is on its way by then
  })().catch(e => console.warn('sky: no head start', e?.message));
}
