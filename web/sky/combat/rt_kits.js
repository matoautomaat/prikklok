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
export const KITS = {
  vonkel: k('close', 2.2, 3.1, [0, 3.4, '', 'nip24 16 claw20', 34], [0, 3.8, 'H', 'nip24 16 back20 22 wick!', 48], [3, 8, 'C', 'dash26 16 claw20', 36], [0, 5, 'L', 'nip24 14 flare!66', 50]),
  theepo: k('far', 6.5, 2.7, [3.5, 10, 'S', 'spit27 20 spit22 14 spit22', 34], [3, 6, 'H', 'spit26 18 spout!', 46], [0, 3.6, 'R', 'puff24 18 burst!', 44], [4, 10, 'L', 'lob27 26 comet!62', 46]),
  porsela: k('close', 2.3, 2.3, [0, 3.2, '', 'nip24 18 back20 26 shove20', 38], [0, 3.6, 'H', 'back24 18 snap!', 48], [3, 7, 'C', 'dash27 18 puff22', 40], [2.5, 8, 'H', 'spit26 20 tide!', 50]),
  zijdra: k('far', 5.5, 3.2, [4, 10, 'S', 'spit26 16 spit20', 32], [2, 7, 'H', 'spit26 18 ribbon!', 44], [0, 4, 'R', 'puff24 14 puff20', 34], [3, 9, 'L', 'lob27 18 dart!58', 42]),
  bambas: k('close', 2.6, 3.4, [2, 7, 'C', 'pounce27 14 claw18', 34], [0, 3.4, '', 'claw22 14 back18 14 claw18', 38], [0, 5, 'H', 'claw22 18 hops!', 48], [0, 4, 'L', 'claw22 14 quake!80', 52]),
  mosso: k('close', 2.4, 2, [0, 3.2, '', 'shove27 24 thump24', 44], [0, 4, 'H', 'shove27 22 caps!', 58], [3, 8, 'C', 'dash28 24 blight!', 52], [2, 7, 'L', 'ripple27 22 tremor!68', 52]),
  vliero: k('ring', 4.4, 3.8, [0, 3, 'R', 'back25 16 nip18', 36], [2.5, 7.5, 'C', 'dash25 20 dash22', 36], [2.5, 7, 'H', 'dash25 20 bank!', 46], [3, 9, '', 'pounce26 16 nip18', 36], [2, 8, 'L', 'spit25 16 gale!64', 44]),
  tingel: k('far', 6.5, 2.9, [4, 10, 'S', 'line27 18 line22', 34], [3, 8, 'H', 'line27 20 chime!', 44], [0, 3.8, 'R', 'thump24 22 pulse!', 42], [3, 10, 'L', 'lob27 20 lob22 20 hail!', 48]),
  dakko: k('close', 2.2, 2.1, [0, 3.2, '', 'claw25 20 shove24', 42], [0, 4, 'H', 'claw25 20 tile!', 56], [3, 7, 'C', 'dash28 20 claw22', 42], [0, 4, 'L', 'shove26 18 quake!84', 56]),
  geodor: k('close', 2.8, 2.2, [0, 3.6, '', 'claw26 24 thump24', 44], [3, 8, 'H', 'dash28 26 ram!', 58], [2, 7, 'L', 'ripple27 24 tremor!66', 50], [0, 4.5, 'H', 'shove27 24 quake!', 54]),
  lumi: k('ring', 4.6, 3.6, [2.5, 7, 'C', 'pounce27 18 pounce22', 36], [0, 3.6, 'R', 'puff24 14 puff20', 34], [3, 9, 'H', 'line26 18 pause!', 46], [2, 8, 'L', 'line26 18 ray!70', 46]),
  inkra: k('ring', 4, 3.1, [0, 4, '', 'nip24 14 back20 14 nip18', 36], [3, 9, 'C', 'dash26 16 back20', 36], [2.5, 9, 'H', 'spit26 18 whisker!', 48], [0, 5, 'L', 'back22 16 scythe!74', 50]),
  kwaki: k('close', 2.4, 3, [2, 7, 'C', 'pounce27 18 puff22', 36], [0, 3.4, '', 'nip24 14 nip18 20 thump22', 38], [2, 7, 'H', 'spit26 18 throat!', 48], [2, 8, 'L', 'ripple27 20 flood!66', 48]),
  zegella: k('close', 2.4, 2, [0, 3.2, '', 'nip25 20 shove24', 42], [0, 5, 'H', 'nip25 18 bells!', 56], [3, 8, 'C', 'dash28 22 nip22', 42], [2.5, 8, 'L', 'spit26 20 dart!60', 46]),
  lotil: k('help', 5.2, 2.2, [0, 3.8, '', 'claw25 18 back20', 38], [0, 5, 'H', 'claw25 20 bloom!', 48], [3, 9, 'S', 'lob27 22 lob22', 36], [0, 4.5, 'L', 'back24 18 lashes!62', 46]),
  snippo: k('ring', 3.8, 3.5, [0, 3.6, '', 'nip24 12 nip16 12 back16', 36], [2.5, 7, 'C', 'dash25 16 back20', 36], [3, 9, 'H', 'spit26 18 stamps!', 50], [0, 6, 'L', 'nip24 16 flare!68', 48]),
  trommo: k('close', 2.4, 2.3, [0, 3.2, '', 'thump26 16 thump18 28 thump18', 42], [0, 3.8, 'H', 'thump26 20 offbeat!', 50], [3, 8, 'C', 'dash28 20 thump22', 42], [2, 7, 'L', 'ripple27 18 tremor!66', 50]),
  oeli: k('help', 6, 3, [4, 10, 'S', 'spit27 18 spit22', 34], [2.5, 8, 'H', 'line27 18 eyes!', 46], [0, 3.8, 'R', 'puff25 18 claw20', 38], [3, 10, 'L', 'line26 20 ray!72', 46]),
  sleet: k('ring', 5, 2.6, [0, 3.6, 'R', 'back26 18 nip20', 40], [2.5, 8, 'H', 'spit26 20 lunge!', 56], [3, 10, 'L', 'lob27 22 sleetfall!72', 50], [0, 6, 'H', 'puff26 22 whiteout!76', 54], [3, 8, 'C', 'pounce27 18 nip20', 38]),
  // slow feet, long rests, and nothing small about it. wait: it takes its time between two strings
  // AFTER THE RELEASE WITH THE PLAIN HITS (claude/w-hero 0071fe2d, rt_plain.js) this line in its place, tried in a trial join, not live:
  //   mooguard: w('close', 2.9, 1.9, ['shove', 2.6, 1.1, 2.7], [0, 5, 'H', 'cleave!', 78, 9], [1.6, 11, 'S', 'stampede!', 60, 12]),   and HERD.mooguard.power in rt_threats.js [1, 1.25, .72]
  //   (as first asked for, without its own blows: w('close', 2.4, 2.4, ['shove', 2.2, 1.2, 2.7], [2, 8, 'H', 'ram!', 58, 10], [0, 4.5, 'H', 'quake!', 54, 12]); then the gate is harder still)
  mooguard: { ...k('close', 2.9, 1.9, [0, 3.6, '', 'shove28 26 back26', 46], [0, 5, 'H', 'cleave!', 78], [0, 4.6, 'R', 'reap!', 56], [0, 4.4, 'L', 'back28 26 reap! 40 cleave!', 84], [1.6, 11, 'S', 'stampede!', 60]), wait: [66, 104] },
  lampio: k('help', 5, 2.8, [0, 3.8, '', 'back24 16 claw20', 36], [0, 4, 'H', 'back24 18 tassel!', 48], [4, 10, 'S', 'spit27 20 spit22', 34], [2.5, 8, 'L', 'spit26 22 tide!78', 48]),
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
    [[0, 6.6, 'H', 'hook!', 112, 'the horns'], [0, 18, 'C', 'brunt!', 126, 'the run'], [0, 5.6, '', 'claw30 22 hook!', 118, 'fist and horns'], [0, 9, 'L', 'stamp!', 128, 'the hoof: out, and in']],
    [[0, 18, 'S', 'cracks! 30 brunt!', 130, 'cracks, then the run'], [0, 7, 'H', 'hook! 28 hook!', 110, 'horns twice'], [0, 12, 'L', 'chains! 32 stamp!', 136, 'to his chest, and away'], [0, 18, 'C', 'brunt! 28 hook!', 122, 'run and turn'], [0, 5.6, '', 'claw28 18 back26 24 hook!', 112, 'fists and horns']],
    [[0, 18, 'C', 'brunt! 26 brunt!', 136, 'there and back'], [0, 5.6, '', 'claw26 16 back26 22 hook!', 104, 'fists and horns'], [0, 16, 'S', 'cracks! 30 chains!', 130, 'cracks and chains'], [0, 7, 'H', 'hook! 26 hook! 28 brunt!', 128, 'horns twice, then the run'], [0, 12, 'L', 'stamp! 30 chains!', 138, 'out, in, and to his chest']]),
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
  plough: [[4.2, 2.4], [4.4, 2.8], [4, 3.3]], empress: [[4, 2.5], [4.2, 2.9], [4, 3.3]], ashyoke: [[3.8, 2.3], [4, 2.6], [3.8, 3.2]], croaker: [[4.6, 1.8], [4.6, 2.1], [4.4, 2.4]], bellhart: [[4.2, 2.6], [4.4, 3], [4.4, 3.4]], skerrok: [[4, 2.1], [4.2, 2.4], [4.2, 2.8]],
};
for (const [id, l] of Object.entries(STYLE)) l.forEach(([keep, gait], i) => Object.assign(GIANTS[id][i], { keep, gait, wait: PACE[i] }));
