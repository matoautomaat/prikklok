// How you shoot. Staff, wand and book: loose wrist flicks in a fast rhythm, each a little different, the weight going from foot to foot.
// Bow: the hand comes from the back, draws to the cheek, lets go and flies past the shoulder, where the next arrow is.
// shoot(row, family, a, t) -> how far drawn; bowArm(B, a, t, w, align, v): the drawing arm. The row: view_pose.js. Only a picture; when it lands: rt_hero.js.
const { sin, PI, min, max } = Math, clamp = x => min(1, max(0, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
let last = null, count = 0; const lean = i => sin(i * 12.9898) * .5; // the same shot is the same picture
//          blade yaw, pitch  arm yaw, up, stretched  chest  side
const FROM = [[-.95, 1.35, -1.05, -.1, .45, -.45, .07], [.75, 1.05, .35, -.75, .35, .42, -.08], [-.2, 1.95, -.3, .75, .4, -.12, 0], [-1.2, .7, -.95, -.7, .4, -.38, .08]];
const TO = [[.35, .1, .28, .1, 1, .3, -.05], [-.4, .2, -.3, .14, .98, -.26, .06], [0, -.05, .04, -.02, 1, .1, 0], [.1, .55, .02, .4, 1, .3, -.04]];
export function shoot(row, family, a, t) {
  if (a !== last) { last = a; count++; }
  const post = clamp((t - a.contact) / (a.duration - a.contact)), whip = smooth(t / a.contact), back = smooth((post - .3) / .7);
  if (family === 'bow') {
    const held = 1 - smooth((post - .3) / .7), kick = sin(PI * clamp(post / .45)), step = count % 2 ? 1 : -1;
    row[1] = -.02 * held; row[2] = 1.42 - .12 * kick; row[3] = mix(-.45, .06, held); row[4] = mix(-.45, .1, held) + .09 * kick; row[5] = mix(.4, .99, held);
    row[6] = mix(-.05, .52, max(whip * (1 - post), .7 * held)) + .1 * kick; row[7] = .08 - .1 * kick; row[8] = .03 * step * held; row[9] = .045 * step * held; row[10] = .06 + .02 * kick; row[11] = -.02 - .03 * kick;
    row[12] = .85; row[13] = .5; row[14] = .3;
    return whip * (1 - back);
  }
  const i = a.combo === 3 ? 2 : (count * 7 + (count >> 2)) % 4, f = FROM[i], g = TO[i], j = lean(count), k = whip, over = sin(PI * clamp(post / .5)) * .28;
  const at = n => mix(mix(f[n], g[n], k), f[n] * .35 + g[n] * .3, back);
  row[1] = at(0) + j * .25; row[2] = at(1) - over; row[3] = at(2) + j * .18; row[4] = at(3) + .1 * over + j * .12; row[5] = mix(at(4), .55, back * .6); row[6] = at(5) + j * .1;
  row[7] = mix(-.02, .17, k) * (1 - back) + .05; row[8] = at(6) * 1.2; row[9] = at(6); row[10] = .04 + .05 * sin(PI * clamp(k * .5 + post * .5)); row[11] = .06 * k * (1 - back);
  if (family !== 'book') { row[12] = mix(.5, 1.15, k) - .3 * back + j * .3; row[13] = mix(-.6, -.1, k) - .35 * back; row[14] = mix(.35, .8, k) - .35 * back; } // the free hand balances
  else { row[12] = mix(row[12], .2 - j * .5, k); row[13] = mix(-.5, .1 + j * .3, k); row[14] = mix(.35, .85, k); }
  return whip * (1 - back);
}
export function bowArm(B, a, t, w, align, v) {
  const post = clamp((t - a.contact) / (a.duration - a.contact)), whip = smooth(t / (a.contact * .8)), away = smooth(post / .22), rest = 1 - smooth((post - .72) / .28);
  const k = w * rest, up = B.forearm_l.position, low = B.hand_l.position, m = (x, y, z, X, Y, Z, u) => v.set(mix(x, X, u), mix(y, Y, u), mix(z, Z, u));
  if (post <= 0) { align(B.upperarm_l, up, m(.5, .75, -.35, .72, .05, -.62, whip), k); align(B.forearm_l, low, m(-.35, .1, -.9, -.86, .22, .5, whip), k); } // over the shoulder -> to the cheek
  else { align(B.upperarm_l, up, m(.72, .05, -.62, .62, .55, -.55, away), k); align(B.forearm_l, low, m(-.86, .22, .5, .1, .75, -.65, away), k); } // let go: past the shoulder, to the next arrow
}
