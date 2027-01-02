// What every kind does in a fight. Pure data. Ticks are 1/60 s.
// A string is a line: blow+wind-up, pause, blow+wind-up ... ; '!' behind a blow: its own long wind-up (the clear, heavy one).
// Light blows: move, strength, length/radius, width/angle, metres it steps in before the line stands still.
export const LIGHT = {
  nip:   ['tail', 7, 2.4, 1.5, 1.3],     // teeth, straight ahead
  claw:  ['tail', 8, 2.7, 2.3, .9],      // one paw, wide
  back:  ['tail', 8, 2.7, 2.3, .5],      // the other paw, comes back
  shove: ['charge', 9, 3, 1.3, 0],       // a short run with the shoulder
  dash:  ['charge', 8, 6, 1.2, 0],       // the same from further away
  pounce:['dive', 9, 1.35, 0, 0],        // up to 7 m, lands in its shadow
  spit:  ['bolt', 7, 10, 1.1, 0],        // one small thing through the air
  puff:  ['breath', 7, 3.6, 1.25, .6],   // a short breath
  line:  ['beam', 8, 8, 1, 0],           // a thin line
  thump: ['blast', 8, 2.2, 0, .8],       // round itself
  lob:   ['meteor', 8, 1.35, 0, 0],      // one falls where you stand
  ripple:['wave', 8, 4.6, .7, 0],        // a low ring: jump or walk out
};
// job: close (stands in front), far (shoots), ring (walks round you), help (calls, mends). keep: metres it likes. gait: m/s.
// strings: [from m, to m, tag, line, opening ticks]. tags: C comes closer, R makes room, L holds a blow back, S from afar, H heavy ends it.
const k = (job, keep, gait, ...s) => ({ job, keep, gait, strings: s.map(([from, to, tag, line, open, name]) => ({ from, to, tag, line, open, steps: parse(line), ...(name && { name }) })) });
// The first sign of a string is the one you have to notice: never under .47 s, and 4 steps longer than written (more). Giants: as written.
export function parse(line, more = 4) {
  const out = []; let gap = 0;
  for (const w of line.split(' ')) {
    if (/^\d+$/.test(w)) { gap = +w; continue; }
    const [, id, heavy, ticks] = w.match(/^([a-z]+)(!?)(\d*)$/); out.push({ id, heavy: !!heavy, ticks: heavy || out.length ? +ticks || 0 : Math.max(28, +ticks + more), gap }); gap = 0;
  }
  return out;
}
// An ordinary monster: its normal attack (rt_plain.js) and at most two red abilities.
//   w(job, keep, gait, [blow of LIGHT, seconds between two, its force (1 = ordinary), its reach in metres, 'far' for a shot], ability, ability)
//   ability: [from m, to m, tag, its long wind-up from `patterns` in rt_threats.js, opening ticks, seconds before it may come again]. The first one is the one its kind is known by.
const w = (job, keep, gait, [id, beat, force, reach, far], ...reds) => ({ job, keep, gait, plain: { id, beat, force, reach, far: !!far },
  strings: reds.map(([from, to, tag, line, open, cool]) => ({ from, to, tag, line, open, cool, steps: parse(line) })) });
export const KITS = {
  vonkel: w('close', 2.2, 3.1, ['nip', 1.8, .95, 2.6], [0, 5, 'H', 'wick!', 48, 9], [0, 6, 'L', 'flare!66', 50, 11]),
  theepo: w('far', 6.5, 2.7, ['spit', 2.2, .85, 9.5, 'far'], [0, 6, 'H', 'spout!', 46, 9], [3, 10, 'L', 'comet!62', 46, 11]),
  porsela: w('close', 2.3, 2.3, ['claw', 2, 1.05, 2.6], [0, 3.6, 'H', 'snap!', 48, 9], [2, 8, 'H', 'tide!', 50, 11]),
  zijdra: w('far', 5.5, 3.2, ['spit', 2.1, .85, 9, 'far'], [0, 7, 'H', 'ribbon!', 44, 9], [2.5, 10, 'L', 'dart!58', 42, 11]),
  bambas: w('close', 2.6, 3.4, ['claw', 1.9, 1, 2.7], [0, 8, 'H', 'hops!', 48, 9], [0, 4, 'L', 'quake!80', 52, 11]),
  mosso: w('close', 2.4, 2, ['shove', 2.4, 1.2, 2.6], [0, 4, 'H', 'caps!', 58, 10], [0, 8, 'C', 'blight!', 52, 12]),
  vliero: w('ring', 4.4, 3.8, ['nip', 1.7, .9, 2.6], [1.5, 7.5, 'H', 'bank!', 46, 9], [0, 8, 'L', 'gale!64', 44, 11]),
  tingel: w('far', 6.5, 2.9, ['line', 2.2, .85, 9.5, 'far'], [0, 9, 'H', 'chime!', 44, 9], [0, 10, 'L', 'hail!48', 48, 11]),
  dakko: w('close', 2.2, 2.1, ['claw', 2.2, 1.15, 2.6], [0, 5, 'H', 'tile!', 56, 10], [0, 4, 'L', 'quake!84', 56, 12]),
  geodor: w('close', 2.8, 2.2, ['shove', 2.3, 1.2, 2.8], [2, 8, 'H', 'ram!', 58, 10], [0, 4.5, 'H', 'quake!', 54, 12]),
  lumi: w('ring', 4.6, 3.6, ['claw', 1.8, .9, 2.6], [1.5, 9, 'H', 'pause!', 46, 9], [0, 9, 'L', 'ray!70', 46, 11]),
  inkra: w('ring', 4, 3.1, ['back', 1.8, .95, 2.7], [0, 9, 'H', 'whisker!', 48, 9], [0, 5, 'L', 'scythe!74', 50, 11]),
  kwaki: w('close', 2.4, 3, ['nip', 1.9, 1, 2.6], [0, 8, 'H', 'throat!', 48, 9], [0, 7, 'L', 'flood!66', 48, 11]),
  zegella: w('close', 2.4, 2, ['nip', 2.3, 1.15, 2.6], [0, 6.5, 'H', 'bells!', 56, 10], [0, 9, 'L', 'dart!60', 46, 12]),
  lotil: w('help', 5.2, 2.2, ['spit', 2.3, .8, 8.5, 'far'], [0, 6, 'H', 'bloom!', 48, 10], [0, 4.2, 'L', 'lashes!62', 46, 11]),
  snippo: w('ring', 3.8, 3.5, ['nip', 1.6, .85, 2.6], [0, 9, 'H', 'stamps!', 50, 9], [0, 6, 'L', 'flare!68', 48, 11]),
  trommo: w('close', 2.4, 2.3, ['claw', 2.1, 1.1, 2.6], [0, 3.8, 'H', 'offbeat!', 50, 9], [0, 7, 'L', 'tremor!66', 50, 11]),
  oeli: w('help', 6, 3, ['spit', 2.2, .85, 9.5, 'far'], [0, 8, 'H', 'eyes!', 46, 9], [0, 10, 'L', 'ray!72', 46, 11]),
  sleet: w('ring', 5, 2.6, ['nip', 2, 1.05, 2.9], [1.5, 8, 'H', 'lunge!', 56, 10], [0, 6, 'H', 'whiteout!76', 54, 12]),
  // MOOGUARD: slow feet, long rests, and nothing small about it: a heavy shove, the great cleave and, from further away, the run
  mooguard: w('close', 2.9, 1.9, ['shove', 2.6, 1.1, 2.7], [0, 5, 'H', 'cleave!', 78, 9], [1.6, 11, 'S', 'stampede!', 60, 12]),
  // ONLY TO FIGHT (echo/rules/giants.js FOE_KINDS). The hound keeps its distance and leaps; the wreck comes slowly; the wraith stays as far as its bill is long; the reaper stands close
  brinehound: w('ring', 4.6, 3.7, ['nip', 1.9, .95, 2.7], [1.6, 8.5, 'H', 'saltleap!', 50, 10], [0, 4.4, 'H', 'brinebreath!', 54, 12]),
  wreckclaw: w('close', 2.9, 1.6, ['claw', 2.5, 1.2, 3], [0, 4.6, 'H', 'anchorfall!', 78, 9], [0, 3, 'L', 'hulldrop!', 60, 12]),
  reedwraith: w('ring', 3.8, 2.4, ['nip', 2, 1.05, 3], [0, 5, 'H', 'reedspear!', 72, 9], [2, 9, 'S', 'reedrise!', 48, 12]),
  leafreaper: w('close', 2.7, 2.9, ['claw', 1.9, 1, 2.9], [0, 4, 'H', 'reaping!', 58, 9], [2.4, 8.5, 'C', 'leafdive!', 52, 12]),
  thornboar: w('close', 3.2, 2.9, ['gore', 2, 1.05, 2.9], [2, 8, 'C', 'bramblerun!', 56, 9], [0, 3.4, 'L', 'thornburst!', 58, 11]),
  eavesfang: w('close', 3, 2.4, ['claw', 2.2, 1.1, 3], [2, 8.5, 'H', 'stonefall!', 54, 10], [0, 7, 'S', 'gutterjet!', 56, 10]),
  shroudwing: w('ring', 3.9, 3, ['claw', 1.9, .95, 2.8], [0, 4, 'H', 'shroudsweep!', 62, 9], [0, 4.6, 'S', 'duskdust!', 50, 12]),
  weirfang: w('ring', 3.7, 3, ['nip', 2, 1, 3], [0, 5.4, 'H', 'weirlunge!', 54, 9], [0, 3.6, 'L', 'lampshock!', 58, 12]),
  shearlynx: w('close', 2.9, 3.4, ['claw', 1.7, .9, 2.8], [0, 4, 'H', 'shearcross!', 54, 9], [2.5, 8.5, 'C', 'hedgepounce!', 54, 10]),
  hollowmount: w('close', 3.3, 2.9, ['nip', 2.1, 1.05, 3], [2, 9, 'C', 'carousel!', 58, 10], [0, 4.8, 'S', 'lampbreath!', 54, 11]),
  // the other ranks of the Horned Kingdom (rt_ranks.js)
  hornlance: w('close', 3.6, 2.5, ['shove', 2.3, 1, 2.9], [0, 7.4, 'H', 'pike!', 66, 9], [2.4, 11, 'S', 'stampede!', 62, 13]),
  ironyoke: w('close', 2.7, 1.5, ['shove', 2.9, 1.25, 2.7], [0, 4.2, 'L', 'maul!', 96, 10], [0, 4.8, 'H', 'reap!', 70, 12]),
  horncaptain: w('close', 3.2, 2.1, ['back', 2.4, 1.1, 2.9], [0, 5.2, 'L', 'moonfall!', 78, 10], [0, 5, 'H', 'cleave!', 80, 11]),
  lampio: w('help', 5, 2.8, ['spit', 2.1, .85, 9, 'far'], [0, 4, 'H', 'tassel!', 48, 9], [0, 8, 'L', 'tide!78', 48, 11]),
};
// The five giants: a list of strings for each of their three parts. Same words. Their light blows are 1.6 times as long.
const g = (keep, gait, ...parts) => parts.map(p => { const q = k('close', keep, gait, ...p); for (const s of q.strings) s.steps = parse(s.line, 0); return q; });
// RHYTHM (rt_rhythm.js): every line is a pattern with a name, one to four blows that belong together, and they come in this order. The last number is its rest: so
// many ticks it stands there, out of breath, and you can strike. Act 1 shows one idea at a time, act 2 puts two together, act 3 asks for all of it, and what ends big rests long.
export const GIANTS = {
  nian: g(3.4, 2.4, // PERIL: act 1 teaches, act 2 burns behind its run and under its stones, act 3 has fire all round and its great blow (rt_peril.js)
    [[0, 5, '', 'claw30 20 back28', 108, 'two paws'], [0, 16, 'C', 'dash32 26 horns!', 126, 'the run at the rock'], [0, 5.5, 'H', 'nip30 22 sweep!', 120, 'bite and tail'], [0, 8, 'L', 'flare!84', 128, 'long breath']],
    [[0, 8, 'H', 'sweep! 32 over!', 118, 'tail, then over you'], [0, 16, 'C', 'pounce30 22 horns!', 126, 'pounce and run'], [0, 16, 'S', 'flames! 30 leap!', 122, 'falling embers'], [0, 5, '', 'claw28 18 back26 22 sweep!', 112, 'paws and tail'], [0, 9, 'H', 'puff30 24 furnace!', 150, 'the furnace']],
    [[0, 9, 'H', 'quake! 30 sweep! 28 horns!', 128, 'stamp, tail, run'], [0, 5, '', 'claw26 16 back26 20 sweep!', 104, 'paws and tail'], [0, 18, 'S', 'leap! 26 leap! 30 quake!', 132, 'three times down'], [0, 18, 'C', 'dash28 22 horns! 30 flare!', 128, 'run and fire'], [0, 16, 'L', 'over! 28 over!', 118, 'to and fro over you']]),
  krakel: g(3.6, 2, // MOUNTAIN: act 1 teaches the dry curve; act 2 rains, and the rows change over; act 3 hunts, and its body goes round (rt_mountain.js)
    [[0, 5.4, '', 'back30 22 claw30', 110, 'two hooks'], [0, 9, 'C', 'tremor!', 122, 'the dry bend'], [0, 6, 'H', 'nip30 24 sweep!', 122, 'bite and coil'], [0, 5, 'L', 'quake!92', 128, 'the long lift']],
    [[0, 14, 'S', 'rows!', 124, 'roof in rows'], [0, 6, 'H', 'claw28 18 back26 28 scythe!', 120, 'hooks and body'], [0, 14, 'S', 'lob30 24 hail!', 116, 'loose tiles'], [0, 12, 'L', 'spit30 26 tremor!', 122, 'spit and wave'], [0, 14, 'C', 'rush! 28 quake!', 128, 'crash and drop']],
    [[0, 9, 'H', 'reel! 28 back26 18 claw26', 130, 'the reel'], [0, 14, 'C', 'rush! 28 quake!', 122, 'crash and drop'], [0, 14, 'S', 'rows! 28 dash26 18 claw24', 126, 'roof and hunt'], [0, 6, 'H', 'claw26 16 back24 26 scythe!', 116, 'hooks and body'], [0, 6, 'L', 'back26 28 crush!', 130, 'the crush']]),
  diepbek: g(3.8, 2.2, // MOUNTAIN: act 1 teaches where the water leaves you a way out; act 2 has its lamp and its throat; act 3 the lake (rt_mountain.js)
    [[0, 5.4, '', 'nip30 22 back28', 110, 'two bites'], [0, 9, 'C', 'puff32 24 tide!', 124, 'breath and wave'], [0, 6, 'H', 'nip30 24 lashes!', 120, 'bite and whips'], [0, 14, 'S', 'spit30 22 spit28', 100, 'two spits']],
    [[0, 14, 'S', 'lamp!', 132, 'follow the lamp'], [0, 5.4, '', 'nip28 16 nip26 16 back26', 108, 'three bites'], [0, 7, 'H', 'gulp!', 134, 'the big gulp'], [0, 14, 'C', 'rush! 28 lashes!', 122, 'shoot and whip'], [0, 12, 'L', 'nip28 26 flood!', 118, 'bite and flood']],
    [[0, 7, 'H', 'gulp! 26 nip26 16 back24', 134, 'gulp and bite'], [0, 14, 'C', 'plunge! 28 scythe!', 126, 'down and round'], [0, 9, 'S', 'puff28 22 tide!', 112, 'breath and wave'], [0, 6, 'H', 'nip26 16 back24 26 scythe!', 118, 'bites and tail'], [0, 6, 'L', 'claw26 28 crush!', 130, 'the crush']]),
  donderwiek: g(4, 3.4, // PERIL: act 2 leaves charged floor where it comes down, act 3 has a storm cloud that wanders and the turning star
    [[0, 12, 'C', 'swoop!', 122, 'one dive'], [0, 5.4, '', 'claw30 20 back28', 108, 'two talons'], [0, 14, 'S', 'spit30 24 gale!', 118, 'spark and wind'], [0, 14, 'L', 'pounce32 24 swoop!', 126, 'two dives']],
    [[0, 16, 'S', 'flash! 30 swoop!', 118, 'light, then dive'], [0, 5.4, '', 'claw26 16 back26 24 gale!', 112, 'talons and wind'], [0, 14, 'C', 'pounce28 24 plunge!', 130, 'dive and strike'], [0, 9, 'L', 'gale! 30 flash!', 118, 'wind and light'], [0, 16, 'H', 'storm! 30 plunge!', 136, 'the storm comes down']],
    [[0, 14, 'C', 'pounce28 26 plunge! 30 gale!', 128, 'dive, strike, wind'], [0, 5.4, '', 'claw26 16 back24 20 gale!', 104, 'talons and wind'], [0, 16, 'H', 'thunder! 30 swoop! 28 swoop!', 130, 'thunder and two dives'], [0, 16, 'S', 'hail! 30 flash!', 118, 'hail and light'], [0, 9, 'L', 'final! 34 over!', 140, 'the last ring']]),
  holle: g(3.6, 2.2, // MOUNTAIN: act 1 its glaive, one blow at a time; act 2 its moon; act 3 all of it, faster (rt_mountain.js)
    [[0, 6, '', 'claw30 22 back28', 110, 'to and fro'], [0, 6.5, 'H', 'claw30 24 scythe!', 124, 'the wide cut'], [0, 14, 'S', 'ray!', 114, 'one line of light'], [0, 5, 'L', 'shove32 24 quake!88', 128, 'push and pound']],
    [[0, 14, 'S', 'crosses!', 130, 'the cross'], [0, 6, '', 'claw28 16 back26 18 shove28', 108, 'three steps'], [0, 9, 'H', 'halves!', 132, 'half the moon'], [0, 14, 'C', 'dash32 22 orbit!', 120, 'step and stars'], [0, 6, 'L', 'claw28 26 void!88', 132, 'the empty hand']],
    [[0, 9, 'H', 'halves! 26 claw26 16 back24', 130, 'moon and glaive'], [0, 14, 'C', 'lance! 26 dash30 18 claw24', 116, 'spear and step'], [0, 14, 'S', 'crosses! 28 scythe!', 132, 'the cross and the cut'], [0, 6.5, 'H', 'claw26 16 back24 26 scythe!', 114, 'the wide cut'], [0, 6, 'L', 'shove26 26 void!', 128, 'the empty hand']]),
  plough: g(3.8, 2.3, // MAPLE PLOUGH: far it runs, close it cuts and stamps; from act 2 on every blow brings the next one with it (HARDER)
    [[0, 20, 'C', 'furrow!', 126, 'one furrow'], [0, 5, 'H', 'gash! 32 gash!', 116, 'two tusks'], [0, 6, 'L', 'nip32 28 rootstomp!', 126, 'nip and stamp']],
    [[0, 20, 'C', 'furrow! 26 furrow!', 130, 'there and back'], [0, 5, 'H', 'gash! 28 gash!', 106, 'two tusks'], [0, 12, 'S', 'acre!', 130, 'three furrows'], [0, 6, 'L', 'nip30 24 rootstomp! 32 gash!', 124, 'stamp and tusk']], // AUTUMN
    [[0, 20, 'C', 'furrow! 24 furrow! 24 furrow!', 140, 'the whole field'], [0, 5, 'H', 'gash! 28 gash!', 102, 'two tusks'], [0, 13, 'S', 'acre! 30 gash!', 128, 'furrows and tusk'], [0, 6, 'L', 'rootstomp! 30 gash! 28 gash!', 126, 'stamp and two tusks']]),
  empress: g(4, 2.6, // THE EMPRESS: always in this order (rt_empress.js choose); act 2 has the ring and the hands, act 3 all of it in pairs
    [[0, 14, 'S', 'venom!', 116, 'the fan'], [0, 6.6, 'H', 'shears!', 118, 'two blades'], [0, 11, 'L', 'legs!', 124, 'row after row'], [0, 18, 'C', 'burrow!', 150, 'from below']],
    [[0, 12, 'L', 'coil!', 130, 'the ring'], [0, 14, 'S', 'venom!', 104, 'the fan'], [0, 18, 'S', 'brood!', 60, 'her small ones'], [0, 6.6, 'H', 'shears!', 112, 'two blades'], [0, 18, 'C', 'burrow!', 146, 'from below'], [0, 9, 'H', 'clasp!', 124, 'the hands'], [0, 11, 'L', 'legs!', 116, 'row after row']],
    [[0, 18, 'C', 'burrow! 34 shears!', 144, 'from below, and two blades'], [0, 9, 'H', 'clasp!', 118, 'the hands'], [0, 12, 'L', 'coil! 40 legs!', 138, 'the ring opens'], [0, 14, 'S', 'venom! 34 shears!', 122, 'the fan and two blades'], [0, 18, 'S', 'brood!', 60, 'her small ones'], [0, 11, 'H', 'legs!', 116, 'row after row']]),
  ashyoke: g(3.8, 2.4, // WARLORD ASHYOKE: act 1 one thing at a time; act 2 out to the chains and in again, cracks and then the run; act 3 the run comes twice
    [[0, 6.6, 'H', 'hook!', 112, 'the horns'], [0, 18, 'C', 'brunt!', 126, 'the run'], [0, 5.6, '', 'claw30 22 hook!', 118, 'fist and horns'], [0, 9, 'L', 'stamp!', 128, 'the hoof: out, and in'], [0, 6.6, 'H', 'about!', 116, 'horns, and a kick behind']],
    [[0, 18, 'S', 'cracks! 30 brunt!', 104, 'cracks, then the run'], [0, 7, 'H', 'hook! 28 hook!', 90, 'horns twice'], [0, 12, 'L', 'tread!', 104, 'in, out, and in'], [0, 12, 'L', 'chains! 32 stamp!', 108, 'to his chest, and away'], [0, 18, 'C', 'brunt! 28 hook!', 98, 'run and turn'], [0, 5.6, '', 'claw28 18 back26 24 hook!', 90, 'fists and horns']],
    [[0, 18, 'C', 'brunt! 26 brunt!', 136, 'there and back'], [0, 5.6, '', 'claw26 16 back26 22 hook!', 104, 'fists and horns'], [0, 16, 'S', 'cracks! 30 chains!', 130, 'cracks and chains'], [0, 7, 'H', 'hook! 26 hook! 28 brunt!', 128, 'horns twice, then the run'], [0, 12, 'L', 'stamp! 30 chains!', 138, 'out, in, and to his chest']]),
  uninvited: g(3.8, 2.2, // THE UNINVITED: act 1 needles and walls; act 2 the clocks stop, between the walls; act 3 she unravels: rows and thorns, two at a time (rt_uninvited.js)
    [[0, 9, 'H', 'prick!', 112, 'one stitch'], [0, 14, 'L', 'weave!', 118, 'walls of thread'], [0, 6.2, '', 'claw30 24 hem!', 120, 'stitch and hem'], [0, 14, 'C', 'line32 28 prick!', 118, 'two stitches']],
    [[0, 14, 'S', 'dial!', 128, 'three clocks'], [0, 6.2, '', 'claw28 20 back26 26 hem!', 112, 'needles and hem'], [0, 14, 'L', 'weave! 34 prick!', 122, 'walls, then a stitch'], [0, 14, 'C', 'hours!', 130, 'the hands go round'], [0, 7, 'H', 'hem! 30 prick!', 114, 'hem and stitch']],
    [[0, 14, 'C', 'tacks!', 122, 'rows of needles'], [0, 14, 'S', 'briars! 34 prick!', 126, 'thorns: out, and in'], [0, 6.2, '', 'claw26 18 back26 24 hem!', 108, 'needles and hem'], [0, 14, 'L', 'weave! 32 tacks!', 134, 'walls and needles'], [0, 14, 'H', 'dial! 34 hem!', 128, 'clocks and hem']]),
  croaker: g(4.4, 2, // PEARL CROAKER: act 1 teaches beads, tongue and leap, one at a time; act 2 pearls and pools; act 3 two and three behind each other, round the bubbles (rt_waters.js)
    [[0, 18, 'S', 'beads!', 100, 'three beads'], [0, 6, 'H', 'tongue!', 112, 'the tongue'], [0, 16, 'C', 'pondfall!', 126, 'the leap'], [0, 5, '', 'thump32 28 tongue!', 114, 'belly and tongue']],
    [[0, 14, 'L', 'pearls! 34 tongue!', 122, 'pearls, then the tongue'], [0, 7, 'H', 'tongue! 34 tongue!', 112, 'the tongue twice'], [0, 18, 'S', 'beads! 104 pondfall!', 130, 'beads, then the leap'], [0, 5, '', 'thump30 26 pearls!', 118, 'belly and pearls'], [0, 16, 'C', 'pondfall!', 126, 'the leap']],
    [[0, 16, 'C', 'pondfall! 32 pearls! 26 tongue!', 136, 'leap, pearls, tongue'], [0, 7, 'H', 'tongue! 26 tongue! 28 pondfall!', 126, 'tongue twice, then the leap'], [0, 18, 'S', 'beads! 104 tongue!', 118, 'beads, then the tongue'], [0, 14, 'L', 'pearls! 28 pondfall!', 130, 'pearls, then the leap']]),
  bellhart: g(4, 2.6, // BELLHART: close it sweeps, far it runs, in between the hoof; from act 2 on always two or three behind each other (HARDER)
    [[0, 6.4, 'H', 'antlers!', 112, 'under the raised side'], [0, 18, 'C', 'gore!', 126, 'the run'], [0, 5.4, '', 'nip32 26 antlers!', 118, 'bite and sweep'], [0, 8, 'L', 'nip32 28 stomp!', 124, 'the hoof']],
    [[0, 9, 'L', 'stomp! 40 antlers!', 128, 'hoof, ring, sweep'], [0, 7, 'H', 'antlers! 30 antlers!', 112, 'left and right'], [0, 18, 'C', 'gore! 32 antlers!', 126, 'run and turn'], [0, 11, 'S', 'peal!', 132, 'two bells']], // AUTUMN
    [[0, 18, 'C', 'gore! 34 stomp!', 132, 'run and hoof'], [0, 6, 'H', 'antlers! 28 antlers!', 106, 'left and right'], [0, 12, 'S', 'peal! 34 antlers!', 134, 'two bells and a sweep'], [0, 18, 'L', 'stomp! 44 gore!', 132, 'ring, then the run']]),
  skerrok: g(3.8, 2.1, // SKERROK: act 1 teaches: aside, in, out; act 2 the sea, the jets and out-and-in-again; act 3 half the shore is water (rt_waters.js)
    [[0, 6, 'H', 'maw!', 112, 'one bite'], [0, 12, 'S', 'lash!', 122, 'the tail: go in'], [0, 20, 'C', 'slide!', 130, 'the slide'], [0, 5, 'L', 'nip32 28 flop!', 126, 'the weight: go out']],
    [[0, 14, 'S', 'spouts! 32 lash!', 124, 'the jets, then the tail'], [0, 6, 'H', 'flop! 38 lash!', 130, 'out, and in'], [0, 20, 'C', 'slide! 34 maw!', 128, 'slide and bite'], [0, 6, '', 'nip30 24 maw!', 110, 'two bites'], [0, 14, 'L', 'lob30 26 lash!', 118, 'stone and tail']],
    [[0, 20, 'C', 'slide! 32 flop! 38 lash!', 144, 'slide, out, in'], [0, 6, 'L', 'maw! 28 maw! 32 spouts!', 126, 'two bites and the jets'], [0, 14, 'S', 'spouts! 30 slide!', 132, 'the jets, then the slide']]),
};
// Each part of a giant's fight is another fight: how far it stays, how fast it walks, how long it walks (ticks) after its rest before the next pattern.
// What it does in between stands in rt_habits.js (PHASES). Nobody keeps far from you: it always comes closer.
const PACE = [[36, 62], [28, 48], [18, 32]], STYLE = {
  nian: [[3.8, 2.4], [4.2, 2.8], [3.2, 3.3]], krakel: [[3.8, 2.6], [4, 2.2], [3.4, 3.3]], diepbek: [[4, 2], [4.4, 2.6], [4, 3]], donderwiek: [[4.4, 3.4], [4.4, 2.8], [4, 3.6]], holle: [[3.4, 2], [4, 2.8], [3.4, 3]],
  plough: [[4.2, 2.4], [4.4, 2.8], [4, 3.3]], empress: [[4, 2.5], [4.2, 2.9], [4, 3.3]], ashyoke: [[3.8, 2.3], [4, 2.6], [3.8, 3.2]], uninvited: [[3.8, 2.1], [4, 2.4], [3.8, 3]], croaker: [[4.6, 1.8], [4.6, 2.1], [4.4, 2.4]], bellhart: [[4.2, 2.6], [4.4, 3], [4.4, 3.4]], skerrok: [[4, 2.1], [4.2, 2.4], [4.2, 2.8]],
};
for (const [id, l] of Object.entries(STYLE)) l.forEach(([keep, gait], i) => Object.assign(GIANTS[id][i], { keep, gait, wait: PACE[i] }));
// FULL: an act that has another row when he stands there as he is, not in his story form (story_form.js). The same words; what is not here is as in GIANTS.
const row = (id, act, lines) => { const q = GIANTS[id][act - 1]; return { ...q, strings: g(q.keep, q.gait, lines)[0].strings }; };
export const FULL = { ashyoke: [null, null, row('ashyoke', 3,
  [[0, 18, 'C', 'brunt! 6 veer! 44 hook!', 136, 'he turns after you'], ...GIANTS.ashyoke[2].strings.slice(1).map(s => [s.from, s.to, s.tag, s.line, s.open, s.name])])] }; // in the place of the run there and back
