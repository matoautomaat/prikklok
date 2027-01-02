import { Math } from './rt_exact.js'; // SPEED: the same last digit on every phone
import { BY_ID } from '../echo/rules/species.js';
import { DT, emit, cone, disc, lane, yawTo, dist, trace, spot, clamp, turn, contains } from './rt_space.js';
import { heal, hurt, tickStatuses, field } from './rt_hits.js';
import { blowIn, full, herded, lifeIn } from './rt_herd.js'; // PACKS
import { framed, gaze, into, steady } from './rt_sight.js'; // SIGHT: nobody strikes from outside the picture
import { AGAIN, COUNTER, forceOf, lifeOf, natureOf } from './rt_nature.js';
import { GIANTS, LIGHT } from './rt_kits.js';
import { joints, ended, rammed, curve, pour, MIGHT, reachOf, partsOf, hush as silence } from './rt_joints.js'; // GIANT
import { SOFTER, softLife } from './rt_beat.js'; // STORY FORM
import { kitOf, rate, read, choose, free, take, finish, clash, mend, hush, roam, shown as inView, RUN } from './rt_brain.js';
import { act as doing, answer, begin as habit, due, open as opening, patient, spent, stop } from './rt_habits.js'; // the one habit of every kind
import { apart, coast, cold, walk } from './rt_walk.js';
import { WRATH } from './rt_wrath.js'; // WRATH
import { rising } from './rt_slagherd.js'; // HIS HERD
import { restless } from './rt_unbowed.js'; // UNBOWED: no boss ever stands held
import { astray, back, placed, spotted, steps as remember } from './rt_back.js'; // BACK: the way back to where it last saw you
import { LIFE as DEER, hart, raise } from './rt_bellhart.js'; // BELLHART
import { WILDS, kept, laid, wild } from './rt_wilds.js'; // WILDS
import { calls, calm, sker, wide } from './rt_skerrok.js'; // SKERROK
import { guests } from './rt_guests.js'; // WICKS
import { duel, isDuel } from './rt_duel.js'; // DUEL: the duellist has a mind of its own
import { HEART } from './rt_duel_table.js';
import { LIFE, calling, next as pattern, began, roar, tooSoon } from './rt_rhythm.js'; // RHYTHM
import { RED, ability, come, landed, may, near, strike, swing, used, held } from './rt_plain.js'; // PLAIN: the normal attack, and the two red ones
import { show } from './rt_strike.js';
import { RANKS, RANK_OWN } from './rt_ranks.js'; // the other ranks of the Horned Kingdom
import { act as newAct, actsOf, fell as leaves, greatNow, openings, ran, wheel, within } from './rt_peril.js'; // PERIL

// The long, heavy moves. Different species share silhouettes, not timings. The quick blows are in rt_kits.js; which
// comes when is decided in rt_brain.js. Only the masked king and his helpers still go through a fixed list.
const patterns = {
  // move, element, wind-up, strength, length/radius, width/angle, recovery
  rush: ['charge', 'physical', .96, 17, 7.5, 1.65, 1.25],
  tackle: ['charge', 'physical', .73, 12, 5, 1.42, 1.05],
  horns: ['charge', 'fire', 1.12, 22, 9.5, 2.45, 1.56],
  leap: ['dive', 'physical', 1, 16, 1.9, 0, 1.35],
  swoop: ['dive', 'wind', .91, 13, 1.75, 0, 1.3],
  plunge: ['dive', 'lightning', 1.26, 24, 2.9, 0, 1.7],
  flare: ['breath', 'fire', .98, 16, 6, 1.18, 1.1],
  steam: ['breath', 'water', .85, 13, 5, 1.5, 1.3],
  blight: ['breath', 'poison', 1.14, 17, 7, 1.3, 1.25],
  gale: ['breath', 'wind', .88, 14, 8, .97, 1.24],
  furnace: ['breath', 'fire', 1.4, 27, 8, 1.91, 1.7],
  ray: ['beam', 'shadow', .93, 18, 11, 1.36, 1.2],
  thunder: ['beam', 'lightning', 1.28, 24, 14, 2.58, 1.57],
  flash: ['beam', 'lightning', .79, 16, 9, 1.43, 1.32],
  comet: ['bolt', 'fire', .83, 13, 9, 1.42, 1.15],
  dart: ['bolt', 'ice', .74, 11, 10, 1.21, 1.2],
  lance: ['bolt', 'gravity', .98, 20, 12, 1.94, 1.2],
  sweep: ['tail', 'physical', .83, 14, 3.6, 3.75, 1.3],
  scythe: ['tail', 'shadow', 1, 22, 5.2, 4.65, 1.45],
  lashes: ['tail', 'water', .77, 12, 4.2, 2.97, 1.06],
  quake: ['slam', 'physical', 1.18, 20, 3.6, 0, 1.46],
  crush: ['slam', 'gravity', 1.27, 26, 4.7, 0, 1.5],
  burst: ['blast', 'fire', .96, 15, 2.9, 0, 1.08],
  pulse: ['blast', 'lightning', .79, 13, 2.48, 0, 1.04],
  void: ['blast', 'shadow', 1.21, 22, 4.16, 0, 1.72],
  flames: ['meteor', 'fire', 1.12, 17, 1.58, 0, 1.5],
  storm: ['meteor', 'lightning', 1.24, 20, 1.94, 0, 1.45],
  hail: ['meteor', 'ice', .94, 14, 1.42, 0, 1.38],
  orbit: ['meteor', 'gravity', 1.11, 21, 1.85, 0, 1.45],
  poison: ['pool', 'poison', 1.18, 10, 1.86, 0, 1.4],
  flood: ['pool', 'water', 1, 10, 2.16, 0, 1.58],
  live: ['pool', 'lightning', 1.04, 14, 2.24, 0, 1.35],
  tide: ['wave', 'water', 1.12, 16, 8, .85, 1.35],
  tremor: ['wave', 'physical', .89, 15, 7, .82, 1.24],
  final: ['wave', 'lightning', 1.5, 30, 12, 1.17, 1.84],
  // Openings of one kind only. lock: the part of the wind-up after which the line stands still. arc: metres it walks
  // around you before that. open: seconds afterwards in which it looks the wrong way.
  wick: ['charge', 'physical', .9, 15, 5, 1.42, 1.32, { lock: .5556, arc: 1.5, open: .7 }],
  spout: ['breath', 'water', .85, 13, 5, 1.05, 1.3, { lock: .3 }],
  snap: ['tail', 'physical', .8, 13, 3.1, 1.57, 1.3, { open: .6 }],
  ribbon: ['dive','wind',0.95,13,1.75,0,1.3,{lock: 0.3,open: 0.67}],
  hops: ['dive','physical',1.05,16,1.9,0,1.35,{lock: 0.3,open: 0.65}],
  caps: ['slam','physical',0.9,18,3.4,0,1.46,{open: 0.9}],
  bank: ['charge','wind',0.83,14,6.5,1.7,1.25,{arc: 1.2,open: 0.75}],
  chime: ['beam','lightning',0.95,16,9,1.35,1.32,{open: 0.6}],
  tile: ['charge','physical',0.83,12,4,1.42,1.2,{open: 0.9}],
  pause: ['dive','physical',1,14,1.7,0,1.35,{lock: 0.3,open: 0.7}],
  whisker: ['beam','shadow',0.95,18,10,1.3,1.35,{open: 0.75}],
  throat: ['dive','water',1,13,1.8,0,1.4,{lock: 0.3,open: 0.65}],
  bells: ['wave','physical',0.9,15,7,0.82,1.3,{open: 0.9}],
  bloom: ['wave','water',1,14,6.5,0.8,1.35,{open: 0.6}],
  stamps: ['meteor','fire',1,12,1.4,0,1.5,{open: 0.8,gap: 0.25}],
  offbeat: ['blast','lightning',0.83,13,2.5,0,1.2,{open: 0.75}],
  eyes: ['dive','shadow',0.95,14,1.75,0,1.35,{lock: 0.3,open: 0.6}],
  // SLEET CRANE. lunge: along a thin line, and then its bill sticks in the ground. sleetfall: three patches of ice, one after another, beside each other: walk back, or to the one
  // that has fallen. whiteout: both wings, everything in front of it; beside and behind it there is nothing
  lunge: ['charge','physical',1.05,20,7.5,1.15,1.5,{lock: 0.5,open: 1}],
  sleetfall: ['meteor','ice',1.15,15,1.55,0,1.45,{open: 0.75,gap: 0.3}],
  whiteout: ['breath','ice',1.2,19,7,2,1.4,{lock: 0.45,open: 0.85}],
  // MOOGUARD. cleave: along one line, and then the blade sticks in the ground (its string says how long). reap: low and wide, but there is nothing right under the pole (inner).
  // stampede: it scrapes a hoof and comes; whoever it does not hit lets it stumble on (rt_nature.js stumble)
  cleave: ['beam', 'physical', 1.25, 23, 5.4, 1.9, 1.6, { open: 1.2, lock: .6 }],
  reap: ['tail', 'physical', 1.12, 16, 4.7, 3.3, 1.5, { open: .9, lock: .5, inner: 1.75 }],
  stampede: ['charge', 'physical', 1.3, 19, 11, 2, 1.6, { open: 1, lock: .62 }],
  // ONLY TO FIGHT: a leap, a low breath of salt water; one claw down a line that sticks, and the keel; a bill that sticks, and reeds three times under you; two sickles shut, and a leap
  saltleap: ['dive', 'physical', 1.02, 17, 1.95, 0, 1.35, { lock: .42, open: .7 }],
  brinebreath: ['breath', 'water', 1.12, 15, 4.8, 1.15, 1.35, { lock: .45, open: .8 }],
  anchorfall: ['beam', 'physical', 1.3, 24, 5, 2, 1.6, { open: 1.2, lock: .56 }],
  hulldrop: ['slam', 'physical', 1.2, 19, 3.5, 0, 1.46, { open: .85 }],
  reedspear: ['beam', 'physical', 1.08, 18, 5.4, 1.2, 1.5, { open: 1.05, lock: .55 }],
  reedrise: ['meteor', 'physical', 1.15, 13, 1.5, 0, 1.4, { open: .7, gap: .32 }],
  reaping: ['tail', 'physical', 1.14, 18, 4.1, 3.3, 1.45, { open: .9, lock: .44 }],
  leafdive: ['dive', 'physical', 1.06, 17, 2, 0, 1.4, { lock: .42, open: .75 }],
  // a run in one line, and every thorn at once; a fall of stone, and a jet from an old spout; two wings shut, and dust over the ground
  bramblerun: ['charge', 'physical', 1.1, 17, 8, 1.7, 1.5, { open: .8 }],
  thornburst: ['slam', 'physical', 1.16, 17, 3.5, 0, 1.45, { open: .85 }],
  stonefall: ['dive', 'physical', 1.16, 19, 2.2, 0, 1.45, { lock: .44, open: .85 }],
  gutterjet: ['beam', 'water', 1.14, 17, 7, 1.3, 1.45, { open: .9, lock: .52 }],
  shroudsweep: ['tail', 'physical', 1.08, 17, 4, 3.1, 1.4, { open: .8, lock: .44 }],
  duskdust: ['breath', 'shadow', 1.14, 14, 4.8, 1.35, 1.35, { lock: .46, open: .8 }],
  // glass teeth in one line, and lamps that burst; two blades that cross, and a hedge that leaps; a run to old music, and the heat of old lamps
  weirlunge: ['beam', 'physical', 1.12, 18, 5.6, 1.4, 1.45, { open: .9, lock: .5 }],
  lampshock: ['slam', 'lightning', 1.14, 17, 3.7, 0, 1.55, { open: .95 }],
  shearcross: ['tail', 'physical', 1.12, 18, 4, 2.5, 1.4, { open: .8, lock: .46 }],
  hedgepounce: ['dive', 'physical', 1.08, 17, 2, 0, 1.35, { lock: .42, open: .8 }],
  carousel: ['charge', 'physical', 1.14, 18, 9, 1.8, 1.6, { open: .9 }],
  lampbreath: ['breath', 'fire', 1.12, 14, 5, 1.2, 1.4, { lock: .46, open: .85 }],
  ...RANKS,
  tassel: ['tail','water',0.9,12,3.6,1.7,1.2,{open: 0.7,lock: 0.4}],
  ram: ['charge', 'physical', 1.05, 19, 8, 1.7, 1.5, { open: .75 }],
  // BELLHART. Its line stands still 0,32 s before it goes (lock); in the sweep one side is free (rt_bellhart.js raise)
  antlers: ['tail', 'physical', .8, 13, 5.6, 3.7, 1.3, { open: .8, lock: .5 }],
  gore: ['charge', 'physical', 1.1, 38, 13, 2.3, 1.5, { open: .9, lock: .709 }],
  stomp: ['slam', 'physical', 1, 37, 3.9, 0, 1.4, { open: .85 }],
  // PEARL CROAKER (rt_croaker.js). beads: only the swelling of its throat, the beads come after it
  beads: ['blast', 'water', 1.3, 13, .1, 0, 1.2],
  tongue: ['beam', 'physical', .85, 14, 7.4, 1.5, 1.2, { open: .7, lock: .6 }],
  pondfall: ['dive', 'water', 1.12, 17, 2.9, 0, 1.5, { open: .9 }],
  // WATERS (rt_waters.js): what the croaker and Skerrok only have since they fight in three acts
  pearls: ['set', 'water', 1.2, 15, 7, 0, 1.3, { open: .8, lock: .02 }],
  chorus: ['burst', 'water', 2.5, 20, 20, 0, 1.5, { open: 1.6, lock: .02 }],
  spouts: ['set', 'water', 1.25, 19, 7, 0, 1.35, { open: .9, lock: .02 }],
  springtide: ['burst', 'water', 2.6, 24, 26, 0, 1.5, { open: 1.6, lock: .02 }],
  // MAPLE PLOUGH (rt_plough.js)
  furrow: ['charge', 'physical', 1.2, 36, 15, 2.7, 1.55, { open: .9, lock: .55 }],
  gash: ['tail', 'physical', .86, 11, 4.4, 1.25, 1.3, { open: .7, lock: .55 }],
  rootstomp: ['slam', 'physical', 1.02, 36, 4.3, 0, 1.5, { open: .85 }],
  // AUTUMN (rt_autumn.js): the sound of two bells in bands, and twice over the whole shelf; three furrows at once, and roots all round
  peal: ['set', 'lightning', 1.3, 38, 9.9, 0, 1.4, { open: 1, lock: .02 }],
  knell: ['burst', 'lightning', 3.2, 38.5, 26, 0, 1.5, { open: 1.6, lock: .02 }],
  acre: ['set', 'physical', 1.45, 36, 9, 0, 1.4, { open: 1.2, lock: .02 }],
  harvest: ['burst', 'physical', 3.1, 37, 26, 0, 1.5, { open: 1.6, lock: .02 }],
  // MOUNTAIN (rt_mountain.js). KRAKEL: rows of tiles, its body a quarter at a time, the roof and then the beams
  rows: ['set', 'physical', 1.2, 19, 15, 0, 1.4, { open: 1.1, lock: .02 }],
  reel: ['set', 'physical', 1.15, 20, 9, 0, 1.4, { open: 1.2, lock: .02 }],
  cavein: ['burst', 'physical', 2.9, 22, 26, 0, 1.5, { open: 1.6, lock: .02 }],
  // DIEPBEK: the lamp in the dark, what it draws in, the whole lake
  lamp: ['set', 'water', 1.5, 24, 10, 0, 1.4, { open: 1.2, lock: .02 }],
  gulp: ['set', 'water', 1.55, 25, 15, 0, 1.4, { open: 1.2, lock: .02 }],
  maelstrom: ['burst', 'water', 3, 27, 26, 0, 1.5, { open: 1.6, lock: .02 }],
  // HOLLE: a cross that turns, its moon, the eclipse
  crosses: ['set', 'shadow', 1.25, 25, 18, 0, 1.4, { open: 1.2, lock: .02 }],
  halves: ['set', 'shadow', 1.35, 26, 20, 0, 1.4, { open: 1.2, lock: .02 }],
  eclipse: ['burst', 'shadow', 3, 29, 26, 0, 1.5, { open: 1.6, lock: .02 }],
  // SKERROK. A bite ahead, its weight round itself (get out), its tail all round but not at its chest (get in), its belly over the shore (rt_skerrok.js)
  maw: ['tail', 'physical', .86, 18, 5.6, 1.45, 1.3, { open: .85, lock: .6 }],
  flop: ['slam', 'physical', 1.08, 20, 4.8, 0, 1.4, { open: .85 }],
  lash: ['slam', 'physical', 1.12, 18, 9.6, 0, 1.4, { open: .95 }],
  slide: ['charge', 'physical', 1.16, 22, 14, 3, 1.5, { open: 1, lock: .68 }],
  // THE EMPRESS (rt_empress.js). A 'set' lays its own marks: here only when the first lands, how strong, how far
  venom: ['set', 'poison', 1.1, 16, 13, 0, 1.3, { open: .8, lock: .45 }],
  shears: ['set', 'physical', .95, 16.5, 6.4, 0, 1.3, { open: .85, lock: .5 }],
  legs: ['set', 'physical', 1, 16, 12, 0, 1.3, { open: .8, lock: .4 }],
  burrow: ['set', 'physical', 3.5, 16, 2.75, 0, 1.5, { open: 1.4 }],
  coil: ['set', 'physical', 1.35, 16, 8.2, 0, 1.4, { open: 1.1 }],
  clasp: ['set', 'physical', 1.05, 12, 8.6, 0, 1.4, { open: 1, lock: .5 }],
  brood: ['set', 'shadow', 1.3, 0, .1, 0, 1.2],
  hundred: ['burst', 'poison', 3.2, 16.5, 26, 0, 1.5, { open: 1.6, lock: .02 }],
  nibble: ['charge', 'physical', .9, 14, 4.6, 1.1, 1.3, { open: .8 }],
  // WARLORD ASHYOKE (rt_ashyoke.js): horns, a run, a hoof and then the ring round it, cracks that cross under you, chains that do not reach his chest, three hammer blows
  hook: ['tail', 'physical', 1.16, 17, 5.8, 2.1, 1.3, { open: .8, lock: .3 }],
  brunt: ['charge', 'fire', 1.2, 20, 17, 2.7, 1.5, { open: .9, lock: .55 }],
  veer: ['charge', 'fire', 1, 20, 17, 2.7, 1.5, { open: .9, lock: .3 }],
  about: ['set', 'physical', 1.25, 17, 7.4, 0, 1.4, { open: 1, lock: .02 }],
  tread: ['set', 'physical', 1.25, 18, 9.2, 0, 1.4, { open: 1, lock: .02 }],
  stamp: ['set', 'physical', 1.2, 18, 9.2, 0, 1.4, { open: 1, lock: .02 }],
  cracks: ['set', 'fire', 1.25, 17, 9, 0, 1.4, { open: 1, lock: .02 }],
  chains: ['set', 'physical', 1.2, 18, 10.4, 0, 1.4, { open: 1, lock: .02 }],
  anvil: ['burst', 'fire', 3.4, 19, 26, 0, 1.5, { open: 1.6, lock: .02 }],
  herdcall: ['set', 'fire', 1.7, 0, .1, 0, 1, { open: 0, lock: .02 }],
  // THE UNINVITED (rt_uninvited.js): one needle ahead, the other low round her front, walls of thread, stopped clocks, their hands, needles in a fan, thorns, and all of it loose
  prick: ['beam', 'physical', 1, 17, 9.5, 1.5, 1.3, { open: .8, lock: .55 }],
  hem: ['tail', 'physical', 1.2, 17, 5.9, 2.3, 1.3, { open: .8, lock: .45 }],
  weave: ['set', 'physical', 1.15, 14, 9, 0, 1.3, { open: .8, lock: .02 }],
  dial: ['set', 'shadow', 1.7, 19, 9, 0, 1.4, { open: 1, lock: .02 }],
  hours: ['set', 'shadow', 1.3, 18, 13, 0, 1.4, { open: 1, lock: .02 }],
  tacks: ['set', 'physical', 1.05, 18, 14, 0, 1.4, { open: 1, lock: .02 }],
  briars: ['set', 'physical', 1.15, 19, 9, 0, 1.4, { open: 1, lock: .02 }],
  unravel: ['burst', 'shadow', 3.3, 20, 26, 0, 1.5, { open: 1.6, lock: .02 }],
  // PERIL. The great blows (their free slices: rt_peril.js), and a leap over you that comes down behind you: its shadow is there first
  embers: ['burst', 'fire', 4.2, 34, 26, 0, 1.5, { open: 1.6, lock: .02 }],
  wheel: ['star', 'lightning', 2.8, 8, 26, 0, 1.5, { open: 1.6, lock: .02 }],
  over: ['dive', 'physical', 1.1, 17, 2.7, 0, 1.3, { open: .7 }],
};
export const SHOULDER = .45, DASH = RUN; // how far the shoulder is before the middle of the body; metres a second of a charge
// The first one is always the animal's own: whoever knows its tell knows the animal.
const dance = {
  vonkel: 'wick flare burst flames',
  theepo: 'spout comet burst',
  porsela: 'snap steam tide flood',
  zijdra: 'ribbon dart tide',
  bambas: 'hops rush sweep quake',
  mosso: 'caps rush blight tremor',
  vliero: 'bank swoop gale tackle',
  tingel: 'chime pulse hail',
  dakko: 'tile quake sweep',
  geodor: 'ram tremor quake',
  lumi: 'pause ray void',
  inkra: 'whisker poison scythe',
  kwaki: 'throat flood steam',
  zegella: 'bells dart burst',
  lotil: 'bloom lashes flood',
  snippo: 'stamps flare rush',
  trommo: 'offbeat tremor flash',
  oeli: 'eyes void ray',
  lampio: 'tassel tide dart',
  sleet: 'lunge sleetfall whiteout',
  mooguard: 'cleave reap stampede', hornlance: 'pike stampede', ironyoke: 'maul reap', horncaptain: 'moonfall cleave stampede',
  brinehound: 'saltleap brinebreath', wreckclaw: 'anchorfall hulldrop', reedwraith: 'reedspear reedrise', leafreaper: 'reaping leafdive', thornboar: 'bramblerun thornburst', eavesfang: 'stonefall gutterjet', shroudwing: 'shroudsweep duskdust', weirfang: 'weirlunge lampshock', shearlynx: 'shearcross hedgepounce', hollowmount: 'carousel lampbreath', // ONLY TO FIGHT
  skitter: 'nibble', // THE EMPRESS: her small ones
};
const bosses = {
  nian: ['horns flare sweep', 'furnace leap flames', 'horns furnace flames quake'],
  krakel: ['sweep tremor quake', 'rush hail poison', 'crush scythe tremor hail'],
  diepbek: ['lashes steam tide', 'flood rush dart', 'tide scythe crush plunge'],
  donderwiek: ['swoop gale hail', 'flash plunge storm', 'thunder hail plunge final'],
  holle: ['scythe ray quake', 'void lance crush', 'ray scythe orbit void'],
  plough: ['furrow gash furrow', 'furrow rootstomp furrow', 'furrow gash rootstomp'], // MAPLE PLOUGH
  croaker: ['tongue beads pondfall', 'beads pondfall pearls tongue', 'pondfall pearls beads tongue'],
  bellhart: ['antlers gore stomp', 'stomp antlers gore', 'gore stomp antlers'],
  skerrok: ['maw flop lash', 'slide spouts lash maw', 'flop lash slide spouts'], // SKERROK
  empress: ['venom shears legs burrow', 'venom coil shears burrow clasp', 'burrow coil clasp legs'], // THE EMPRESS
  ashyoke: ['hook brunt stamp about', 'cracks brunt chains tread', 'brunt cracks stamp'],
  uninvited: ['prick hem weave', 'dial weave hours', 'tacks briars hem'],
  raijin: ['thunder sweep horns storm', 'plunge storm live flash', 'flash horns final storm'],
  sovereign: ['lance crush ray', 'void orbit flash', 'thunder orbit crush final'],
};
const REST = .6; // the part of its rest that is really taken, outside a string
// Life. EXTRA: the first animal. LONGER: at level 8 a third more; above it a little less each level,
// because a hero of a high level hits often but not so much harder. GREAT: the five giants (2.4 before a cut became smaller, FORCE). A group: rt_herd.js.
const FIRM = [-.28, .25]; // since spells must be earned (FORCE in echo/rules/spells.js): the first animals have less life, from level 5 on (a group: 8) a little more
const HIGH = .03; // HARDER: outside Lantern Deep the strong ones last longer again
const EXTRA = 1.2, LONGER = .28 /* PLAIN: was .33; fewer red ones to answer make a fight longer by themselves */, GREAT = 2;
// Damage. LIGHTLY: a quick blow. ECHO: the second one of a pair.
const LIGHTLY = .75, ECHO = .7;
const OWN = { ...RANK_OWN, mooguard: { life: [1, 1.75, 1.75 /* 1.4 until 29-12, when your blows did less to who stands above you (rt_gap.js) */], power: [1, 1.25, .78] }, leafreaper: { life: [1, 1, .92], power: [1, 1, .86] } }; // MOOGUARD: for one, two and three together: stronger than neighbours by chance. Three of them last less and strike softer each: at 1.75 and 1.25 the three before the gate, one to three levels above a player of level 38, could hardly be beaten; and .78 counts for its normal blows too (measured with tools/horned-gate.mjs: 83 % at 38)
const mightIn = e => OWN[e.species]?.power[e.pack - 1] || 1; // its heavy blows and its normal ones alike
const FAMILY = { ember: 'fire', tide: 'water', storm: 'lightning', dusk: 'shadow' };
const OF_ITS_OWN = { sleet: 'ice' }; // light blows of another stuff than its family
const BODILY = new Set(['nip', 'claw', 'back', 'shove', 'dash', 'pounce']);
function rowOf(e, id) {
  if (patterns[id]) return patterns[id];
  const [move, power, reach, size] = LIGHT[id];
  return [move, BODILY.has(id) ? 'physical' : OF_ITS_OWN[e.species] || FAMILY[e.family] || 'physical', .42, power * LIGHTLY, reach, size, .3];
}
const DROPS = 3, LATER = .24; // stones of one heavy shower, seconds between them
// When it hurts, in seconds from now: every stone of a shower; a run sets off and then arrives.
function hurtsAt(F, e, b) {
  const [move, , windup, , reach, , , more] = rowOf(e, b.id), at = b.ticks ? b.ticks * DT : windup;
  if (move === 'meteor' && b.heavy) return Array.from({ length: DROPS }, (_, i) => at + i * (more?.gap || LATER));
  return move === 'charge' ? [at, at + Math.min(reach, dist(e, F.player)) / DASH] : [at];
}
const soonest = l => l.length === 2 ? l[1] : l[0]; // a run hurts when it arrives, a shower with its first stone
function lifeAt(raw, i, boss, level, species) {
  if (boss) return ((boss === 'raijin' ? 1350 : boss === 'sovereign' ? 1450 : 1040) + level * 24) * (GIANTS[boss] ? GREAT : isDuel({ boss }) ? HEART : 1) * (boss === 'bellhart' ? DEER : WILDS[boss]?.life || 1) * (raw.story ? softLife(boss, level) : 1) /* STORY FORM */ * (raw.life === undefined && (actsOf({ boss })?.life || 1) * (LIFE[boss] || 1) || 1) /* PERIL, RHYTHM: Lantern Deep has its own measure */;
  const second = i && !raw.pack, plain = ((second ? 60 : 139) + 4 * level) * lifeOf(species, second) * (raw.story ? SOFTER.guards.life : 1);
  return plain * (raw.life === undefined ? 1 + FIRM[0] + (FIRM[1] - FIRM[0]) * Math.max(clamp((level - 2) / 6, 0, 1), raw.pack > 1 ? 0 : clamp(level - 4, 0, 1)) : 1) * (second ? 1 : EXTRA) * (1 + LONGER * Math.min(1, level / 8) - .01 * clamp(level - 8, 0, 20) + (raw.life === undefined ? HIGH * (raw.pack > 1 ? .4 : 1) * clamp(level - (raw.pack > 1 ? 14 : 13), 0, 30) : 0) /* HARDER */) * (raw.pack ? lifeIn(raw) /* PACKS */ * (OWN[species]?.life[raw.pack - 1] || 1) : 1);
}
// SPEED: every field an animal can ever get stands there from the beginning, so that all animals have one shape and the engine finds them quickly.
const BLANK = { duel: undefined, /* DUEL */ steady: undefined, bared: undefined, /* FLINCH */ slag: undefined, summoned: undefined, born: undefined, /* HIS HERD */ strike: undefined, /* PLAIN */ since: undefined, still: undefined, roared: undefined, aside: undefined, /* RHYTHM */ turn: undefined, /* GAP */ tale: undefined, elder: undefined, story: undefined, turned: undefined, late: undefined, under: undefined, holds: undefined, /* THE EMPRESS */ aloft: undefined, hung: undefined, /* SKYHOLD */ lies: undefined, plot: undefined, /* AUTUMN */ great: undefined, yard: undefined, /* PERIL */ also: undefined, /* BAG */ eyed: undefined, beads: undefined, spit: undefined, gulps: undefined, /* WILDS */ known: undefined, /* JOIN */ tide: undefined, ebb: undefined, gorge: undefined, choked: undefined, /* SKERROK */ mute: undefined, neck: undefined, knee: undefined, tolls: undefined, stomp: undefined, /* BELLHART */ mood: undefined, was: undefined, /* BEAT */ cools: undefined, strikes: undefined, redAt: undefined, /* PLAIN */ habit: undefined, next: undefined, nextTill: undefined, hab: undefined, whole: undefined, done: undefined, shown: undefined, angry: undefined, chase: undefined, leaves: undefined, countTill: undefined, sips: undefined, pace: undefined, strode: undefined, head: undefined, detour: undefined, around: undefined, wide: undefined, cue: undefined, string: undefined, queue: undefined, last: undefined, fly: undefined, shove: undefined, skid: undefined, round: undefined, leap: undefined, back: undefined, weak: undefined, stuck: undefined, gap: undefined, part: undefined, bend: undefined, struck: undefined, beat: undefined, landed: undefined, soft: undefined, count: undefined, twice: undefined, wheel: undefined, mend: undefined, mendAt: undefined, calling: undefined, called: undefined, spur: undefined, sees: undefined, limp: undefined, rattle: undefined, shaken: undefined, held: undefined, glance: undefined, met: undefined, met21: undefined, lost: undefined, sprang: undefined, wary: undefined, pain: undefined, firm: undefined, nerve: undefined, gravity: undefined, wind: undefined, shadow: undefined, frost: undefined, shock: undefined, vulnerable: undefined, ember: undefined, burnSkill: undefined, drained: undefined, down: undefined, idle: undefined, rate: undefined, side: undefined, bite: undefined, again: undefined, puddle: undefined, move: undefined, leads: undefined, job: undefined, pack: undefined, temper: undefined, stationary: undefined, dummy: undefined, startled: undefined, drill: undefined, home: undefined, saw: undefined, /* BACK: one field, or every giant gets slower */ trod: undefined };
export function enemy(raw, i) {
  const { level = 1, species } = raw, kind = BY_ID[species], boss = raw.boss === true ? species : raw.boss;
  const max = raw.max || Math.round(lifeAt(raw, i, boss, level, species) * (raw.elder ? 1.35 : 1));
  const family = raw.family || kind?.family || 'storm';
  return {
    ...BLANK, ...raw, x: raw.x ?? 0, y: raw.y ?? 0, z: raw.z ?? 0, yaw: raw.yaw ?? 0, level, family, boss, max, hp: raw.hp ?? max, helper: i > 0 && !!raw.max, // called by a boss: its fight stays as it was
    phase: 1, shield: 0, lift: 0, stagger: 0, stun: 0, broken: 0, flinch: 0, windup: 0, wet: raw.wet || 0, burn: 0,
    metal: raw.metal ?? (family === 'stone' || boss === 'sovereign'), reacts: {}, poison: 0, slow: 0,
    capturable: false, // a fight never holds an animal back at its last breath, whatever an older page asks for
    home: { x: raw.x ?? 0, y: raw.y ?? 0, z: raw.z ?? 0 },
    rest: raw.pack ? .5 + .45 * i + (raw.startled ? .4 : 0) : i ? 1.85 + .32 * i : boss ? 1 : raw.startled ? .9 : .53, open: 0, sequence: 0, cue: null, index: i,
  };
}

const lines = {};
const steps = line => lines[line] ||= line.split(' ');
const actionsOf = e => steps(bosses[e.boss]?.[e.phase - 1] || (e.id?.startsWith?.('spark-') ? 'flash swoop pulse' : dance[e.species]) || dance.vonkel);
// The opening blow is made from where it can reach you, or nobody ever sees what it means.
function reaches(e, d) {
  if (e.boss || e.sequence || e.stationary || e.rest < -1.5) return true;
  const [move, , , , range] = patterns[actionsOf(e)[0]];
  return ['meteor', 'pool', 'dive'].includes(move) || d <= range * .85;
}
// blow: one of a string ({ id, heavy, ticks }). Without it: the next of the fixed list.
function begin(F, e, blow) {
  const actions = actionsOf(e), id = blow ? blow.id : e.queue || actions[e.sequence % actions.length];
  const own = !e.boss && (blow ? id === actions[0] : !e.queue && e.sequence % actions.length === 0), light = !!blow && !blow.heavy;
  if (own) e.known = true; // JOIN: you have seen how its own blow begins (rt_habits.js due)
  if (blow || !e.queue) e.sequence++;
  else if (e.queue === actions[e.sequence % actions.length]) e.sequence++;
  const [move, element, windup, power, reach, size, rest, more] = rowOf(e, id);
  const range = own && e.limp ? reach * .7 : light && e.boss ? reach * 1.6 : light && move === 'charge' && F.read.off > 1 ? reach * 1.5 : reachOf(e, id, reach); // GIANT
  if (own) { e.limp = false; e.rattle = 0; }
  if (!blow) e.queue = null;
  e.shaken = false; e.held = 0;
  const duration = blow?.ticks ? blow.ticks * DT : windup * (e.phase === 3 && !blow ? .9 : 1);
  const damage = Math.round(power * (1 + .014 * Math.min(60, e.level - 1)) * (e.pack ? blowIn(e) /* PACKS */ * mightIn(e) : e.index ? ECHO : 1) * (e.boss ? MIGHT[e.boss] || 1 /* GIANT */ : forceOf(e.level) * (blow?.heavy && !e.helper && e.level && kitOf(e)?.plain ? RED.power : 1) /* PLAIN */));
  const q = e.cue = { id, move, element, duration, damage, range, size, rest: e.boss ? rest * .68 : rest, t: 0, marks: [], yaw: yawTo(e, F.player),
    own, light, step: light && !e.stationary ? LIGHT[id][4] : 0, lock: more?.lock || (light ? .5 : .37), inner: more?.inner || 0, arc: e.stationary ? 0 : more?.arc || 0, side: more?.arc && F.rand() < .5 ? -1 : 1, open: more?.open || 0 };
  e.move = move;
  q.gap = openings(F, e, q) || curve(e, q); // GIANT: the dry curve. PERIL: the free slices
  const set = laid(e)?.lay?.(F, e, q); q.set = !!set; // THE EMPRESS
  if (set) for (const o of set) { const s = { source: e, element, move: 'blast', damage, progress: 0, locked: false, ...o }; q.marks.push(s); F.warnings.push(s); }
  const count = set ? 0 : move === 'meteor' && !light ? DROPS : 1;
  for (let i = 0; i < count; i++) {
    const s = { source: e, element, move, damage, progress: 0, locked: false, at: duration + i * (more?.gap || LATER),
      projectile: move === 'bolt' || move === 'meteor', low: ['tail', 'wave', 'slam', 'pool'].includes(move) };
    q.marks.push(s); F.warnings.push(s);
  }
  track(F, e, q); wild(e)?.begin?.(F, e, q); // WILDS
  emit(F, 'warn', e, { from: e, element, shape: q.marks[0] });
}

function track(F, e, q) {
  if (q.set) { laid(e).track(F, e, q); return; } // THE EMPRESS
  const { range, size, move } = q, p = F.player, yaw = yawTo(e, p);
  e.yaw = q.yaw = yaw;
  for (const [i, s] of q.marks.entries()) {
    if (['beam', 'charge', 'bolt'].includes(move)) {
      // GIANT: a giant looks for the free way every sixth step and at the moment the line stands still, not every step
      const old = e.boss && q.marks[0].kind && Math.round(q.t / DT) % 6 && q.t + DT * 1.5 < q.duration * q.lock;
      const most = move === 'charge' ? within(e, yaw, range) : range, length = move !== 'charge' ? range : old ? s.range : dist(e, trace(F, e, yaw, laid(e)?.way?.(e, yaw, range) ?? most)); // WILDS, PERIL
      const width = move === 'beam' ? size * Math.min(1, .14 + q.t * 4 / q.duration) : size;
      Object.assign(s, lane(e, yaw, length, width), { short: most - length });
    } else if (move === 'breath' || move === 'tail') { Object.assign(s, cone(e, yaw, range, size)); if (q.inner) s.inner = q.inner; if (hart(e) && !q.light) raise(F, e, q); }
    else if (move === 'meteor' || move === 'pool' || move === 'dive') {
      const at = i ? spot(p, yaw + (i === 1 ? 1.48 : -1.48), range * 2.3) : p;
      const pool = q.id === 'live' && e.puddle?.remaining > 0;
      let pos = move === 'dive' ? trace(F, e, yaw, Math.min(q.id === 'over' ? 11 : 9, dist(e, p) + (q.id === 'over' ? 1.9 : 0))) : pool ? e.puddle : at;
      if (e.boss === 'diepbek' && move === 'pool') { // GIANT: never water without a way out
        if (s.kind && Math.round(q.t / DT) % 6 && q.t + DT * 1.5 < q.duration * q.lock) continue;
        pos = pour(F, e, pos, range) || e;
      }
      if (move === 'dive' && wild(e)) pos = kept(e, pos, wild(e).keeps); // WILDS
      const g = F.floor(pos.x, pos.z, pos.y);
      Object.assign(s, disc(pos, range), { y: Number.isFinite(g) ? g : pos.y });
    } else if (move === 'wave') Object.assign(s, disc(e, 1), { kind: 'ring', inner: .1, gap: q.gap });
    else { Object.assign(s, disc(e, range), { gap: q.gap }); wide(e, q, s); /* SKERROK */ }
  }
}

function clear(F, e, q) {
  for (const s of q.marks) {
    const i = F.warnings.indexOf(s); if (i !== -1) F.warnings.splice(i, 1);
  }
  if (q.move === 'dive' && q.start && !q.marks[0].started) {
    const floor = F.floor(e.x, e.z, e.y);
    if (!Number.isFinite(floor) || Math.abs(floor - e.y) > .6) Object.assign(e, q.start);
    else e.y = floor;
    e.lift = 0;
  }
  if (q.move === 'charge') ran(F, e, q); // PERIL
  if (q.id === 'stampede' && natureOf(e).stumble && e.hp > 0 && !q.landed && !q.stopped && q.marks[0].started) { q.stopped = natureOf(e).stumble; emit(F, 'stumble', e, { from: e, time: q.stopped, yaw: q.yaw }); } // MOOGUARD
  e.cue = e.move = null; e.windup = 0; e.rest = e.queue ? Math.max(.6, q.open) : e.boss ? q.rest : q.rest * REST;
  if (q.t + 1e-6 < q.duration) {
    if (e.string) finish(F, e);
    e.whole = false; // no habit now: first a string that comes to its end, or a storm of spells would keep it from ever striking
    // Broken off. What makes this kind itself it tries once more, until you have seen it.
    if (e.boss || e.hp <= 0) return;
    e.rest = Math.min(e.rest, AGAIN);
    if (q.own && !e.met && !e.limp) e.sequence--;
    return;
  }
  if (q.own) e.met = true;
  if (q.landed) e.landed = true;
  if (e.string) {
    const next = e.string.steps[++e.beat];
    if (next) { e.rest = next.gap * DT; ended(F, e, q, false); return; } // GIANT
    const s = finish(F, e); e.whole = true; e.done = F.t; e.open = q.stopped || s.open * DT; e.string = null; e.soft = !e.landed; // the opening: only after the whole string
    spent(F, e, s);
    F.quiet = F.t + .3;
  } else {
    e.open = q.stopped || q.open; e.soft = !q.landed; e.rest = Math.max(e.rest, e.open);
    F.quiet = F.t + COUNTER;
  }
  ended(F, e, q, true); // GIANT
  for (const h of q.hatch || []) F.enemies.push(enemy(h, F.enemies.length)); // THE EMPRESS: her small ones
  if (e.glance) { e.open += .5; e.rest += .5; e.glance = false; emit(F, 'glance', e); }
  if (q.own && natureOf(e).skid && !q.stopped) e.skid = { yaw: q.yaw, left: natureOf(e).skid };
}

function advance(F, e, q) {
  const dt = rate(e);
  q.t += dt;
  const { duration, move, element } = q, active = q.t - duration;
  e.windup = clamp(q.t / duration, 0, 1);
  const lock = q.t >= duration * q.lock;
  if (!lock) {
    // It circles you a little; where the paw is put down the line stops turning with you.
    if (q.step) { // a quick blow steps in, until the line stands still
      const d = dist(e, F.player) - 1.35;
      if (d > 0) Object.assign(e, trace(F, e, yawTo(e, F.player), Math.min(d, q.step * dt / (duration * q.lock))));
    }
    if (q.arc) Object.assign(e, trace(F, e, yawTo(e, F.player) + q.side * 1.5708, q.arc * dt / (duration * q.lock)));
    track(F, e, q);
  }
  if (move === 'dive' && lock && active < 0) {
    // Lift after the destination is committed, then accelerate into the shadow.
    const dest = q.marks[0], k = clamp((e.windup - .37) / .63, 0, 1);
    q.start ||= { x: e.x, y: e.y, z: e.z };
    const f = k * k;
    e.x = q.start.x + (dest.x - q.start.x) * f;
    e.y = q.start.y + (dest.y - q.start.y) * f;
    e.z = q.start.z + (dest.z - q.start.z) * f;
    e.lift = Math.sin(k * Math.PI) * (e.boss ? 2.4 : 1.25);
  }
  let live = false;
  for (const s of q.marks) {
    if (s.done) continue;
    s.locked = lock; s.progress = Math.min(1, q.t / s.at);
    if (q.t + 1e-8 < s.at) { live = true; continue; }
    if (!s.started) {
      s.started = true; F.blow = { e, t: F.t, big: !q.light };
      // A charge has only set off: it lands where and when the shoulder arrives.
      emit(F, move === 'charge' ? 'dash' : 'impact', s, { shape: { ...s }, element, from: e });
      if (move === 'charge') { s.route = lane(e, s.yaw, s.range, s.width); q.from = { x: e.x, y: e.y, z: e.z }; } else leaves(F, e, q, s); // PERIL
      if (move === 'dive') { Object.assign(e, { x: s.x, y: s.y, z: s.z }); e.lift = 0; }
      if (move === 'pool' && element === 'poison') e.poison = 6;
      if (q.id === 'storm' && e.boss === 'raijin' && e.phase === 2 && s === q.marks[0]) {
        // The middle impact leaves a puddle. Lead the smaller dragons through it for
        // a chain, then move out before the next cast electrifies this exact disc.
        e.puddle = field(F, { ...disc(s, patterns.live[4]), move: 'pool' }, 'water', 0, .1, patch => {
          for (const foe of F.enemies) if (foe.hp && contains(patch, foe) && F.visible(patch, foe)) foe.wet = 3;
        }, 6, .18);
      }
    }
    if (move === 'wave') {
      s.range = Math.min(q.range, 1 + 8.5 * active); s.inner = Math.max(0, s.range - q.size);
      live = s.range < q.range;
    }
    if (move === 'pool') live = active < 2;
    if (move === 'star') live = wheel(q, s, active); // PERIL
    if (move === 'charge') {
      // The line was fixed; only the shoulder hurts. What is dangerous is the strip between the last two places of the
      // body, so nobody is hit before it is there and the way behind it is safe. route: what is still to come.
      F.blow.t = F.t;
      const left = s.route.range, delta = Math.min(left, DASH * dt);
      const next = trace(F, e, s.yaw, delta), gone = dist(e, next);
      live = left > delta + 1e-6 && gone >= delta - 1e-6; // SPEED: a last step of exactly one step ends here on every phone
      // The way was shorter than it wanted: it runs its head into what stands there.
      if (!live && (q.own || q.id === 'stampede') && natureOf(e).wall && s.short > .2) { q.stopped = natureOf(e).wall; emit(F, 'bonk', e, { shape: { ...s } }); }
      if (!live) { const time = rammed(F, e, q, s); if (time) { q.stopped = time; emit(F, 'bonk', e, { shape: { ...s } }); } } // GIANT: nian in the rock
      Object.assign(s, { x: e.x, y: e.y, z: e.z, range: Math.min(left, gone + SHOULDER) });
      Object.assign(e, next);
      Object.assign(s.route, { x: e.x, y: e.y, z: e.z, range: Math.max(0, left - delta) });
    }
    const n = F.events.length;
    if ((!s.tagged || move === 'pool' && q.t > s.tagged + .66 || move === 'star' && q.t > s.tagged + .8) && hurt(F, s)) {
      s.tagged = q.t; if (F.events.some(v => v.type === 'hurt' && v.from === e)) q.landed = true;
      if (move === 'charge') { // the blow itself, before what it did to you
        emit(F, 'impact', F.player, { shape: { ...s }, element, from: e });
        F.events.splice(n, 0, F.events.pop());
      }
    }
    if (move === 'meteor' || q.set || !live) {
      s.done = true;
      F.warnings.splice(F.warnings.indexOf(s), 1);
    }
  }
  if (!live || q.marks.every(s => s.done)) clear(F, e, q);
}

function changePhase(F, e, phase) {
  if (e.cue) clear(F, e, e.cue);
  if (hart(e) || wild(e)) silence(F, e); // BELLHART, WILDS
  if (sker(e)) calm(F, e); // SKERROK
  stop(F, e, 'end'); e.string = e.last = e.next = null; e.phase = phase; e.sequence = 0; e.rest = .48; e.stagger = 0;
  if (e.boss === 'sovereign' || e.boss === 'holle') e.shield = Math.round(e.max * .08);
  if (e.boss === 'raijin' && phase === 2) {
    for (const sign of [-1, 1]) {
      const q = trace(F, e, e.yaw + sign * 1.18, 3.2);
      if (dist(e, q) < 1.2) continue;
      const i = F.enemies.length;
      F.enemies.push(enemy({ ...q, id: 'spark-' + i, yaw: e.yaw, species: 'inkra', level: e.level, family: 'storm', max: 53, wet: 6 }, i));
    }
  }
  if (GIANTS[e.boss]) heal(F, F.hero.max * (WRATH[e.boss]?.breath || (actsOf(e) ? .12 : .2))); // a breath between two parts
  e.rest = Math.max(e.rest, newAct(F, e)); if (GIANTS[e.boss]) { e.open = 0; roar(F, e, 'act'); e.rest = Math.max(e.rest, e.still + .3); } // PERIL, RHYTHM
  emit(F, 'phase', e, { from: e, phase, element: e.metal ? 'gravity' : 'lightning' });
}

// A rock or a wall between you: it comes round it, or the two of you would stand there for ever.
const TURNS = [0, .8, 1.5, 2.2, -.8, -1.5, -2.2];
// A giant is wide: you slip between two stones and it stands pressed against them. After 2.5 seconds without seeing you it goes back to the middle of its place and tries again from there.
const TRIED = 2.5;
function anew(F, e, step) {
  const h = e.yard || e.home; if (!e.boss || !h) return false;
  if (!e.anew) { e.tried = (e.tried || 0) + DT; if (e.tried < TRIED) return false; e.anew = true; }
  const left = dist(e, h), was = { x: e.x, z: e.z }; if (left > .01) Object.assign(e, trace(F, e, yawTo(e, h), Math.min(left, step * 1.3)));
  if (left < 1 || dist(e, was) < step * .3) { e.anew = false; e.tried = 0; e.round = null; }
  return true;
}
function around(F, e) {
  const step = rate(e) * (e.slow && !e.boss ? .9 : 2.6 * cold(e)), way = yawTo(e, F.player);
  if (anew(F, e, step) || placed(F, e)) return;
  const r = e.round ||= { side: F.rand() < .5 ? -1 : 1, time: 0, yaw: way };
  r.time -= DT;
  if (r.time <= 0) { // SPEED: first the way you went yourself, or back to where it last saw you: that is how it gets out from behind a long wall
    const goal = F.trail && F.trail.findLast(q => !r.done?.includes(q) && dist(e, q) > .5 && F.visible(e, q)) || e.saw && dist(e, e.saw) > .5 && F.visible(e, e.saw) && e.saw;
    r.goal = goal || null; if (goal) r.time = .3;
  }
  if (r.goal) {
    const left = dist(e, r.goal), was = { x: e.x, z: e.z };
    Object.assign(e, trace(F, e, yawTo(e, r.goal), Math.min(left, step * 1.3)));
    if (left < .5 || dist(e, was) < step * .3) { if (r.goal === e.saw) e.saw = null; else (r.done ||= []).push(r.goal); r.goal = null; r.time = 0; } // each point once, or it walks to and fro between two of them
    return;
  }
  if (back(F, e, r, step * 1.3)) return; // BACK
  if (r.time <= 0) { // choose a way that is open for a good metre, then keep to it for a moment
    const free = TURNS.map(k => way + k * r.side).find(yaw => dist(e, trace(F, e, yaw, 1.1)) > 1);
    r.yaw = free ?? way + Math.PI; r.time = free === way ? .2 : .55;
    if (Math.sin(turn(r.yaw - way)) * r.side < -.1) r.side *= -1;
  }
  Object.assign(e, trace(F, e, r.yaw, step));
}

// The second one keeps to the side of the first, in front of you, and never warns from behind you.
const PLACE = { turn: 1.05, away: 3.4 };
const pairOf = (F, e) => e.index === 1 && !e.boss && !F.primary.boss && F.primary.hp > 0 && !e.stationary;
function beside(F, e, d) {
  if (!pairOf(F, e) || e.rest <= 0 && !F.warnings.length && !(F.quiet > F.t) && shown(F, e)) return false;
  const p = F.player, way = yawTo(p, F.primary), side = Math.sin(turn(yawTo(p, e) - way)) < 0 ? -1 : 1;
  const q = spot(p, way + side * PLACE.turn, PLACE.away), left = dist(e, q);
  if (left > .35 && d > 1.2) Object.assign(e, trace(F, e, yawTo(e, q), Math.min(left, DT * (e.slow ? .9 : 3.3))));
  return true;
}
// PLAIN: an ordinary monster whose turn it is. One of its two red abilities when one is ready, else its normal attack, and it comes to where it can reach you.
const shareOf = e => (e.pack ? blowIn(e) /* PACKS */ * mightIn(e) : e.index ? ECHO : 1) * forceOf(e.level);
function plain(F, e, d, kit) {
  if (e.next && F.t > e.nextTill) e.next = null;
  const in_ = d <= near(e, kit), seen = !(kit.plain.far || herded(e)) || framed(F, e) /* SIGHT */;
  if (seen && inView(F, e) && !((e.next || in_ && e.count) && F.t - (e.done || 0) > 2.6)) { // kept from striking for long: first a normal one, that one comes down
    const s = e.queue && kit.strings.find(s => s.steps[0].id === e.queue && d >= s.from && d <= s.to) || ability(F, e, d, kit), at = s && hurtsAt(F, e, s.steps[0]);
    if (s && steady(F, e) && !full(F, e) /* PACKS */ && !F.enemies.some(q => q !== e && q.hp > 0 && q.string) && !patient(F, soonest(at)) && !clash(F, e, at, true)) { e.queue = e.next = null; used(F, e, s, kit); take(F, e, s); begin(F, e, s.steps[0]); return; }
  }
  if (seen && in_ && may(F, e) && !clash(F, e, [kit.plain.far ? .5 : .4])) { const n = e.next; e.next = null; strike(F, e, kit, shareOf(e), n, rowOf(e, kit.plain.id)[1]); return; }
  if (e.stationary) return;
  const q = (kit.plain.far || herded(e)) && may(F, e) ? into(F, e, kit.plain.far ? kit.keep : near(e, kit) - .2) : null; if (q) { const l = dist(e, q); if (l > .25) walk(F, e, yawTo(e, q), Math.min(kit.gait * 1.9, l * 5)); return; } // SIGHT: its turn, so it walks into the picture; the others stay round you
  if (!in_ && may(F, e)) come(F, e, d, kit); else roam(F, e, d);
}
const shown = (F, e) => !pairOf(F, e) || e.rest < -2.5 || Math.abs(turn(yawTo(F.player, e) - yawTo(F.player, F.primary))) < 1.4;
function think(F, e, d, sees) {
  if (mend(F, e)) return;
  if (e.string) { // the next blow of its string
    const b = e.string.steps[e.beat];
    if (e.rest <= 0) { if (!clash(F, e, hurtsAt(F, e, b), b.heavy)) begin(F, e, b); else if (e.rest < -.9) finish(F, e); }
    else if (d > 1.8 && !e.stationary) Object.assign(e, trace(F, e, e.yaw, 2.2 * rate(e)));
    return;
  }
  if (e.habit) { doing(F, e, d); return; }
  if (sees && !(e.leap > 0) && answer(F, e, d, kitOf(e).gait)) return;
  if (e.rest <= 0 && !(F.quiet > F.t) && sees && inView(F, e)) {
    if (wild(e)?.holds?.(F)) { roam(F, e, d); return; } const c = wild(e)?.call?.(F, e); if (c) { e.next = null; take(F, e, c); roar(F, e, 'herd'); begin(F, e, c.steps[0]); return; } // HIS HERD
    const g = wild(e)?.waits?.(F) || tooSoon(e) ? null : greatNow(F, e); if (g) { e.next = null; e.since = 0; take(F, e, g); roar(F, e, 'great'); /* RHYTHM */ begin(F, e, g.steps[0]); return; } // PERIL
    const h = due(F, e, d); if (h) { habit(F, e, h); return; }
    if (e.next && F.t > e.nextTill) e.next = null;
    const kit = kitOf(e); if (kit.plain) { plain(F, e, d, kit); return; } // PLAIN
    // the string of its habit first; it waits its turn for that, and never strikes while you cannot roll yet
    const s = e.next ? e.next.from <= d && d <= e.next.to && free(F, e, e.next) ? e.next : null : wild(e)?.choose ? wild(e).choose(F, e, d, kitOf(e).strings) /* THE EMPRESS */ : e.boss ? pattern(F, e, d, kitOf(e).strings) /* RHYTHM */ : choose(F, e, d, actionsOf(e)[0]);
    if (s && !patient(F, soonest(hurtsAt(F, e, s.steps[0]))) && !clash(F, e, hurtsAt(F, e, s.steps[0]), s.steps[0].heavy)) { if (e.boss && !e.next && !wild(e)?.choose) began(F, e); /* RHYTHM */ if (s.name) e.since = (e.since || 0) + 1; e.next = null; take(F, e, s); begin(F, e, s.steps[0]); return; }
  }
  if (e.stationary) return;
  if (!sees && (e.rest < .3 || astray(e))) around(F, e); else roam(F, e, d);
}
// The last digit of a sine is not the same on every phone and on the server. An animal that lands exactly on you would then turn
// another way there. So where it stands and looks is kept on a fine grid, a hundredth of a millimetre.
const GRID = 65536, even = v => (Math.round(v * GRID) || 0) / GRID; // || 0: never minus zero, that looks the other way
const WAS = { x: 0, z: 0, yaw: 0 }, stood = e => { WAS.x = e.x; WAS.z = e.z; WAS.yaw = e.yaw; }, stands = e => !!e.duel || !!e.reign && (e.reign.change > 0 || !!e.reign.under); // UNBOWED: a lord whose act changes
export function foes(F) {
  read(F); gaze(F); // SIGHT
  if (F.frame % 8 === 0) { // where you walked, for who lost sight of you
    const p = F.player, l = F.trail ||= [], q = l[l.length - 1];
    if (!q || dist(q, p) > .8) { l.push({ x: even(p.x), y: p.y, z: even(p.z) }); if (l.length > 14) l.shift(); }
  }
  wild(F.primary)?.climb?.(F, F.primary, enemy); // HIS HERD
  for (const e of F.enemies) { const n = F.events.length; if (e.boss) stood(e); act(F, e); joints(F, e); /* GIANT */ if (e.boss) restless(F, e, WAS, !!e.cue || !!e.blow || e.still > 0 || stands(e)); /* UNBOWED */ coast(F, e); show(F, e, n); /* PLAIN */ }
  apart(F);
  for (const e of F.enemies) { e.x = even(e.x); e.z = even(e.z); e.yaw = even(e.yaw); e.lift = even(e.lift); }
}
// Nothing else is coming. A small one of the empress does not wait for the ring that stays along the edge, or she would have none in the last act.
const still = (F, e) => e.species !== 'skitter' ? !F.warnings.length : !F.primary.cue && !F.primary.string && !F.primary.holds && F.warnings.every(s => s.arena);
function act(F, e) {
  if (e.demon) return guests.demon(F, e); // WICKS
  if (isDuel(e)) return duel(F, e); // DUEL
  if (rising(e)) return; // HIS HERD: still half in the slag
  const p = F.player;
  if (e.hp) tickStatuses(F, e);
  if (!e.hp || e.peaceful || e.stun || F.result || e.dummy || e.side === 'friend') {
    if (e.cue) clear(F, e, e.cue); else if (e.string) finish(F, e);
    if (e.habit) stop(F, e, e.hp && e.stun ? 'broken' : 'end');
    if (e.stun) { hush(F, e); e.whole = false; if (e.hp && !e.boss && !e.demon && kitOf(e)?.plain) { if (e.rest < 6) e.rest = Math.min(e.rest, held(F, e) ? .1 : .4); if (held(F, e)) e.open = 0; } /* PLAIN: held long enough, now it strikes (not one that was told to keep quiet: the training place, a tale) */ } // on its feet again: first a string, then a habit
    return;
  }
  if (e.boss) {
    const [half, last] = partsOf(e), phase = e.hp > half * e.max ? 1 : e.hp > last * e.max ? 2 : 3;
    // Finish the committed attack before changing phase, even on a big combo.
    if (e.phase !== phase && !e.cue && !e.string && !(e.habit && e.open > 0)) changePhase(F, e, phase);
    if (e.boss === 'raijin' && e.move !== 'dive') {
      const height = phase === 2 ? .82 + .16 * Math.sin(F.t * 3) : 0;
      e.lift += clamp(height - e.lift, -.04, .04);
    }
  }
  if (e.sees === false && !e.boss) remember(F, e); // BACK: nothing to do for a giant, nor for who sees you
  if (e.cue?.plain) { const q = e.cue; if (swing(F, e, q)) { landed(F, e, q, kitOf(e)); if (q.after) spent(F, e, q); } return; } // PLAIN
  if (e.cue) { advance(F, e, e.cue); return; }
  if (calls(e)) return; // SKERROK: while it calls the sea it does nothing else (UNBOWED: but sway to and fro)
  const d = even(dist(p, e));
  if (d > 22) return;
  // The species' exploration AI controls sleeping and foraging. Here only a committed
  // opponent can move, and even a brave one never chases the player off its island.
  if (d < 1.6 && e.temper === 'shy' && e.rest > .34) {
    Object.assign(e, trace(F, e, e.yaw + Math.PI, 1.65 * DT));
  }
  e.rest -= rate(e);
  if (e.open > 0) { // carried past you: the flank is free
    e.open = Math.max(0, e.open - rate(e));
    if (e.skid) { const n = Math.min(e.skid.left, e.skid.left * 9 * DT + .004); Object.assign(e, trace(F, e, e.skid.yaw, n)); e.skid.left -= n; if (e.skid.left < .01) e.skid = null; }
    opening(F, e);
    return;
  }
  const round = turn((e.habit?.face ?? yawTo(e, p)) - e.yaw), most = e.habit?.part.slow || .12;
  e.yaw += round < 1e-6 - Math.PI ? most : clamp(round, -most, most); // you stand exactly behind it: always the same way round
  // Looking is dear on the mountain: one in four ticks, each animal on its own.
  if (e.sees === undefined || (F.frame + e.index) % 4 === 0) { e.sees = F.visible(e, p, true); if (e.sees && !e.boss) spotted(e, p); }
  const sees = e.sees;
  if (sees) { e.round = null; e.anew = false; e.tried = 0; if (e.saw) { e.saw.x = e.x; e.saw.y = e.y; e.saw.z = e.z; } else e.saw = { x: e.x, y: e.y, z: e.z }; }
  if (kitOf(e)) { if (e.boss && calling(F, e)) return; /* RHYTHM */ think(F, e, d, sees); return; }
  if (beside(F, e, d)) return;
  if (e.rest <= 0 && still(F, e) && !(F.quiet > F.t) && sees && reaches(e, d) && shown(F, e)) begin(F, e);
  else if (!sees && (e.rest < .3 || astray(e)) && !e.stationary) around(F, e);
  else if (e.rest < .62 && d > (e.boss ? 3.6 : 2.15) && !e.stationary) {
    Object.assign(e, trace(F, e, e.yaw, DT * (e.slow && !e.boss ? .9 : (e.temper === 'brave' ? 3.3 : 2.45) * cold(e))));
  }
}
