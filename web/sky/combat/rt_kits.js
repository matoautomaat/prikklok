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
const k = (job, keep, gait, ...s) => ({ job, keep, gait, strings: s.map(([from, to, tag, line, open]) => ({ from, to, tag, line, open, steps: parse(line) })) });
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
  mooguard: { ...k('close', 2.9, 1.9, [0, 3.6, '', 'shove28 26 back26', 46], [0, 5, 'H', 'cleave!', 78], [0, 4.6, 'R', 'reap!', 56], [0, 4.4, 'L', 'back28 26 reap! 40 cleave!', 84], [1.6, 11, 'S', 'stampede!', 60]), wait: [66, 104] },
  lampio: k('help', 5, 2.8, [0, 3.8, '', 'back24 16 claw20', 36], [0, 4, 'H', 'back24 18 tassel!', 48], [4, 10, 'S', 'spit27 20 spit22', 34], [2.5, 8, 'L', 'spit26 22 tide!78', 48]),
};
// The five giants: a list of strings for each of their three parts. Same words. Their light blows are 1.6 times as long.
const g = (keep, gait, ...parts) => parts.map(p => { const q = k('close', keep, gait, ...p); for (const s of q.strings) s.steps = parse(s.line, 0); return q; });
export const GIANTS = {
  nian: g(3.4, 2.4, // PERIL: act 1 teaches, act 2 burns behind its run and under its stones, act 3 has fire all round and its great blow (rt_peril.js)
    [[0, 5, '', 'claw30 20 back28', 52], [0, 5.5, 'H', 'nip30 22 sweep!', 62], [4, 14, 'C', 'dash32 26 horns!', 60], [2, 8, 'L', 'nip30 20 flare!84', 60]],
    [[0, 5, '', 'claw28 18 back26 22 sweep!', 50], [0, 8, 'H', 'sweep! 30 horns! 32 over!', 62], [4, 16, 'C', 'pounce30 22 horns! 30 sweep!', 58], [2, 16, 'S', 'lob28 24 flames! 30 leap!', 58], [2, 14, 'L', 'over! 26 sweep! 30 quake!', 62], [0, 9, 'H', 'puff30 24 furnace! 32 horns!', 72]],
    [[0, 5, '', 'claw26 16 back26 20 sweep! 28 thump28', 48], [4, 18, 'C', 'dash28 22 horns! 30 flare! 28 sweep!', 64], [0, 9, 'H', 'quake! 30 sweep! 28 horns!', 60], [2, 16, 'L', 'over! 28 quake! 30 over!', 60], [2, 18, 'S', 'leap! 26 leap! 26 leap! 30 quake!', 64]]),
  krakel: g(3.6, 2, // MOUNTAIN: act 1 teaches the dry curve; act 2 rains, and the rows change over; act 3 hunts, and its body goes round (rt_mountain.js)
    [[0, 5.4, '', 'back30 22 claw30', 56], [0, 6, 'H', 'nip30 24 sweep!', 66], [2, 9, 'C', 'ripple32 28 tremor!', 60], [0, 5, 'L', 'back30 22 quake!92', 66]],
    [[0, 14, 'S', 'rows! 30 back26 18 claw26', 72], [2, 14, 'S', 'lob30 24 hail!', 66], [0, 6, 'H', 'claw28 18 back26 18 claw26 28 scythe!', 72], [2, 12, 'L', 'spit30 26 poison! 30 tremor!', 72], [3, 14, 'C', 'rush! 28 quake!', 70]],
    [[0, 9, 'H', 'reel! 28 back26 18 claw26', 74], [0, 6, 'H', 'claw26 16 back24 16 claw24 26 scythe!', 78], [2, 14, 'C', 'rush! 24 scythe! 28 quake!', 78], [0, 14, 'S', 'rows! 28 dash26 18 claw24 18 back24', 76], [0, 6, 'L', 'back26 18 claw26 18 back24 28 crush!', 76]]),
  diepbek: g(3.8, 2.2, // MOUNTAIN: act 1 teaches where the water leaves you a way out; act 2 has its lamp and its throat; act 3 the lake (rt_mountain.js)
    [[0, 5.4, '', 'nip30 22 back28', 54], [0, 6, 'H', 'nip30 24 lashes!', 60], [2, 9, 'C', 'puff32 24 tide!', 60], [3, 14, 'S', 'spit30 22 spit28', 50]],
    [[0, 14, 'S', 'lamp!', 72], [0, 7, 'H', 'gulp!', 74], [3, 14, 'S', 'spit28 20 spit26 28 dart!', 60], [2, 12, 'L', 'nip28 20 back26 26 flood!', 64], [3, 14, 'C', 'rush! 28 lashes!', 72], [0, 5.4, '', 'nip28 16 nip26 16 back26 18 claw26', 58]],
    [[3, 14, 'S', 'spit28 18 spit26 26 dart!', 66], [0, 7, 'H', 'gulp! 26 nip26 16 back24', 76], [2, 9, 'C', 'puff28 22 tide!', 66], [0, 6, 'H', 'nip26 16 back24 16 claw24 26 scythe!', 74], [3, 14, 'C', 'plunge! 28 scythe!', 74], [0, 6, 'L', 'claw26 18 back26 28 crush!', 72]]),
  donderwiek: g(5, 3.4, // PERIL: act 2 leaves charged floor where it comes down, act 3 has a storm cloud that wanders and the turning star
    [[2, 12, 'C', 'pounce32 24 swoop!', 60], [0, 5.4, '', 'claw30 20 back28', 52], [3, 14, 'S', 'spit30 24 gale!', 58], [3, 14, 'L', 'lob30 26 hail!', 62]],
    [[2, 16, 'S', 'line28 20 line26 24 flash! 30 swoop!', 58], [2, 14, 'C', 'pounce28 24 plunge! 30 gale!', 60], [3, 16, 'H', 'storm! 30 swoop! 30 plunge!', 66], [0, 9, 'L', 'gale! 28 plunge! 30 flash!', 64], [0, 5.4, '', 'claw26 16 back26 24 gale!', 50]],
    [[2, 16, 'H', 'thunder! 30 swoop! 28 swoop!', 60], [2, 14, 'C', 'pounce28 22 pounce28 26 plunge! 30 gale!', 62], [3, 16, 'S', 'hail! 28 flash! 30 swoop!', 60], [0, 9, 'L', 'final! 34 over! 30 plunge!', 66], [0, 5.4, '', 'claw26 16 back24 20 gale! 28 over!', 48]]),
  holle: g(3.6, 2.2, // MOUNTAIN: act 1 its glaive, one blow at a time; act 2 its moon; act 3 all of it, faster (rt_mountain.js)
    [[0, 6, '', 'claw30 22 back28', 54], [0, 6.5, 'H', 'claw30 24 scythe!', 66], [3, 14, 'S', 'line32 26 ray!', 58], [0, 5, 'L', 'shove32 24 quake!88', 64]],
    [[2, 14, 'S', 'crosses!', 72], [0, 9, 'H', 'halves!', 74], [3, 14, 'S', 'spit30 22 lance!', 60], [0, 6, 'L', 'claw28 18 back26 26 void!88', 74], [3, 14, 'C', 'dash32 22 claw28 26 orbit!', 70], [0, 6, '', 'claw28 16 back26 16 claw26 18 shove28', 58]],
    [[2, 14, 'S', 'crosses! 28 dash30 18 claw24', 78], [0, 9, 'H', 'halves! 26 claw26 16 back24', 76], [3, 14, 'S', 'line28 20 line26 26 ray!', 66], [0, 6.5, 'H', 'claw26 16 back24 16 claw24 26 scythe!', 74], [3, 14, 'L', 'lob28 24 orbit!', 68], [0, 6, 'L', 'back26 16 shove26 26 void!', 74]]),
  plough: g(3.8, 2.3, // MAPLE PLOUGH: far it runs, close it cuts and stamps; from act 2 on every blow brings the next one with it (HARDER)
    [[3, 20, 'C', 'furrow!', 62], [0, 5, 'H', 'gash! 32 gash!', 62], [0, 4.8, '', 'nip32 28 rootstomp!', 64], [2, 14, 'L', 'furrow! 34 rootstomp!', 72]],
    [[3, 20, 'C', 'furrow! 26 furrow! 30 gash!', 74], [0, 5, 'H', 'gash! 28 gash! 32 rootstomp!', 68], [0, 6, 'L', 'nip30 24 rootstomp! 32 furrow!', 70], [0, 12, 'S', 'acre! 34 gash!', 74]], // AUTUMN
    [[0, 13, 'S', 'acre! 30 gash! 28 rootstomp!', 78], [2, 20, 'C', 'furrow! 24 furrow! 24 furrow!', 74], [0, 5, 'L', 'rootstomp! 30 gash! 28 gash!', 70], [0, 6, 'H', 'gash! 28 furrow! 28 rootstomp!', 74]]),
  empress: g(4.2, 2.6, // THE EMPRESS: always in this order (rt_empress.js choose); act 2 has the ring and the hands, act 3 all of it in pairs
    [[2, 14, 'S', 'venom!', 66], [0, 6.6, 'H', 'shears!', 66], [0, 11, 'L', 'legs!', 70], [0, 18, 'C', 'burrow!', 88]],
    [[2, 14, 'S', 'venom!', 62], [0, 12, 'L', 'coil!', 74], [0, 6.6, 'H', 'shears!', 62], [0, 18, 'S', 'brood!', 40], [0, 18, 'C', 'burrow!', 86], [1, 9, 'H', 'clasp!', 72], [0, 11, 'L', 'legs!', 66]],
    [[0, 18, 'C', 'burrow! 34 shears!', 84], [0, 12, 'L', 'coil! 40 legs!', 82], [1, 9, 'H', 'clasp!', 70], [2, 14, 'S', 'venom! 34 burrow!', 86], [0, 18, 'S', 'brood!', 40], [0, 11, 'H', 'legs! 32 shears!', 78]]),
  ashyoke: g(4.2, 2.4, // WARLORD ASHYOKE: act 1 one thing at a time; act 2 out to the chains and in again, cracks and then the run; act 3 the run comes twice
    [[0, 6.6, 'H', 'hook!', 64], [4.5, 18, 'C', 'brunt!', 66], [0, 9, 'L', 'stamp!', 70], [0, 5.6, '', 'claw30 22 hook!', 62]],
    [[2, 18, 'S', 'cracks! 30 brunt!', 64], [0, 7, 'H', 'hook! 28 hook! 32 stamp!', 62], [0, 12, 'L', 'chains! 32 stamp!', 66], [4, 18, 'C', 'brunt! 28 hook! 30 chains!', 66], [0, 5.6, '', 'claw28 18 back26 24 hook!', 50]],
    [[0, 18, 'C', 'brunt! 26 brunt! 30 stamp!', 66], [0, 16, 'S', 'cracks! 30 chains! 28 hook!', 66], [0, 7, 'H', 'hook! 26 hook! 28 brunt!', 60], [0, 12, 'L', 'stamp! 30 chains! 30 cracks!', 70], [0, 5.6, '', 'claw26 16 back26 22 hook! 28 stamp!', 52]]),
  croaker: g(5, 2, // PEARL CROAKER: act 1 teaches beads, tongue and leap, one at a time; act 2 pearls and pools; act 3 everything behind each other, round the bubbles (rt_waters.js)
    [[0, 18, 'S', 'beads!', 66], [0, 6, 'H', 'tongue!', 58], [3.5, 16, 'C', 'pondfall!', 62], [0, 5, '', 'thump32 28 tongue!', 60]],
    [[0, 18, 'S', 'beads! 104 pondfall!', 66], [0, 7, 'H', 'tongue! 30 tongue!', 60], [0, 16, 'C', 'pondfall! 36 tongue!', 62], [0, 14, 'L', 'pearls! 34 tongue!', 62], [0, 5, '', 'thump30 26 pearls!', 58]],
    [[0, 18, 'S', 'beads! 104 tongue! 24 pondfall! 30 tongue!', 58], [0, 16, 'C', 'pondfall! 32 pearls! 26 tongue!', 56], [0, 7, 'H', 'tongue! 22 tongue! 24 pondfall!', 54], [0, 14, 'L', 'pearls! 28 pondfall! 28 tongue!', 58], [0, 5, '', 'thump28 24 tongue! 24 pondfall! 32 pearls!', 56]]),
  bellhart: g(4.2, 2.6, // BELLHART: close it sweeps, far it runs, in between the hoof; from act 2 on always two or three behind each other (HARDER)
    [[0, 6.4, 'H', 'antlers! 34 antlers!', 66], [0, 5.4, '', 'nip32 26 antlers!', 62], [5.5, 18, 'C', 'gore!', 66], [0, 8, 'L', 'nip32 28 stomp!', 64]],
    [[0, 7, 'H', 'antlers! 30 antlers! 32 stomp!', 76], [0, 18, 'C', 'gore! 32 antlers! 30 stomp!', 76], [0, 9, 'L', 'stomp! 40 stomp! 44 gore!', 80], [0, 5.4, '', 'nip30 24 antlers! 30 antlers!', 66], [0, 11, 'S', 'peal! 34 antlers!', 78]], // AUTUMN
    [[0, 12, 'S', 'peal! 34 antlers! 32 stomp!', 82], [0, 18, 'C', 'gore! 34 stomp! 44 antlers!', 84], [0, 6, 'H', 'antlers! 28 antlers! 30 stomp!', 78], [7, 18, 'C', 'gore! 38 stomp! 44 antlers! 30 antlers!', 90], [0, 11, 'S', 'stomp! 44 peal!', 80]]),
  skerrok: g(4, 2.1, // SKERROK: act 1 teaches: aside, out, in; act 2 the sea, the jets and out-and-in-again; act 3 half the shore is water and it hardly stops (rt_waters.js)
    [[0, 6, 'H', 'maw!', 62], [0, 5.4, '', 'nip32 26 maw!', 64], [4.5, 12, 'S', 'lash!', 66], [7, 20, 'C', 'slide!', 70], [0, 5, 'L', 'nip32 28 flop!', 64]],
    [[0, 6, 'H', 'flop! 38 lash!', 74], [5, 20, 'C', 'slide! 34 maw!', 72], [0, 6, '', 'nip30 24 maw! 30 flop!', 66], [0, 14, 'S', 'spouts! 32 lash!', 72], [4, 14, 'L', 'lob30 26 lash!', 68]],
    [[0, 6, 'H', 'flop! 36 lash! 34 maw!', 76], [0, 20, 'C', 'slide! 32 flop! 38 lash!', 80], [0, 6, 'L', 'maw! 28 maw! 32 spouts!', 72], [0, 14, 'S', 'spouts! 30 slide!', 74], [0, 7, '', 'nip28 22 lash! 34 slide!', 70]]),
};
// Each part of a giant's fight is another fight: how far it stays, how fast it walks, how long it waits (ticks) between two strings.
// What it does in between stands in rt_habits.js (PHASES).
const STYLE = {
  nian: [{ keep: 5, gait: 2.4, wait: [56, 88] }, { keep: 6.4, gait: 2.7, wait: [30, 48] }, { keep: 3.2, gait: 3.3, wait: [12, 24] }],
  krakel: [{ keep: 3.8, gait: 2.6, wait: [44, 68] }, { keep: 5, gait: .5, wait: [26, 42] }, { keep: 3.4, gait: 3.3, wait: [14, 26] }],
  diepbek: [{ keep: 4.8, gait: 1.2, wait: [46, 70] }, { keep: 6, gait: 2.6, wait: [26, 42] }, { keep: 4.6, gait: 3, wait: [14, 26] }],
  donderwiek: [{ keep: 6.6, gait: 3.8 }, { keep: 6, gait: 1, wait: [30, 48] }, { keep: 4.4, gait: 3.6, wait: [12, 24] }],
  plough: [{ keep: 4.6, gait: 2.4, wait: [46, 70] }, { keep: 5.2, gait: 2.8, wait: [28, 46] }, { keep: 4.4, gait: 3.3, wait: [18, 34] }], // MAPLE PLOUGH
  empress: [{ keep: 4.4, gait: 2.5, wait: [40, 60] }, { keep: 5, gait: 2.9, wait: [28, 44] }, { keep: 4.4, gait: 3.3, wait: [18, 34] }], // THE EMPRESS
  ashyoke: [{ keep: 4.6, gait: 2.3, wait: [48, 74] }, { keep: 5.4, gait: 2.6, wait: [30, 48] }, { keep: 4.2, gait: 3.2, wait: [14, 28] }], // WARLORD ASHYOKE
  croaker: [{ keep: 5, gait: 1.8, wait: [50, 76] }, { keep: 5.4, gait: 2.2, wait: [30, 48] }, { keep: 4.2, gait: 3, wait: [8, 18] }], // PEARL CROAKER
  bellhart: [{ keep: 4.6, gait: 2.7, wait: [46, 70] }, { keep: 5.4, gait: 3, wait: [28, 46] }, { keep: 6, gait: 3.4, wait: [18, 34] }], // BELLHART
  skerrok: [{ keep: 4.4, gait: 2.2, wait: [48, 74] }, { keep: 4.8, gait: 2.6, wait: [30, 48] }, { keep: 4.4, gait: 3.1, wait: [14, 28] }], // SKERROK
  holle: [{ keep: 3.4, gait: 1.8, wait: [44, 68] }, { keep: 4.6, gait: 2.8, wait: [26, 42] }, { keep: 3.4, gait: 2.8, wait: [14, 26] }],
};
for (const [id, l] of Object.entries(STYLE)) l.forEach((s, i) => Object.assign(GIANTS[id][i], s));
