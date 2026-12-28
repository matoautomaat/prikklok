// ECHO ISLES, Tuantuan: what he does, written as time -> body. Every action: long (seconds), f(t, S): S.add(channel, how much) (CH in pal.js), S.both(arms:
// up, front, hands up, hands front), S.face(name), S.bowl(weight, x, y, z, turns) (his hat on its own way), S.hold(thing, weight, place), ev: [when, what] once.
// habit: he does it by himself and stops when somebody speaks. calm: it does not count as busy.
const { sin, cos, PI, max, min, abs, exp } = Math, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const go = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); }, bell = (t, a, b, c, d) => go(t, a, b) * (1 - go(t, c, d)), ring = (t, a, f, d) => (t < a ? 0 : sin((t - a) * f) * exp(-(t - a) * d)), mix = (a, b, k) => a + (b - a) * k;
const jump = (t, a, b, h) => { const u = (t - a) / (b - a); return u > 0 && u < 1 ? h * 4 * u * (1 - u) : 0; };
const land = (t, a) => ring(t, a, 15, 6);

function sneeze(t, S) {
  const { add, both, face } = S, A = 1.15, up = A + .06, down = up + 1.02, turn = 3.15, inh = go(t, 0, .35) * .5 + go(t, .5, .98) * .5, snap = bell(t, A - .07, A + .02, A + .22, A + .55);
  // it tickles ... it tickles more ...
  if (t < A) { add('hp', -.42 * inh); add('cp', -.10 * inh); add('pitch', -.07 * inh); add('sq', -.09 * inh); both(.55 * inh, .75 * inh, .4 * inh); add('hr', .05 * sin(t * 26) * inh); add('hb', .05 * inh); face(t < .12 ? 'look' : 'tickle'); }
  add('pitch', snap * .26); add('hp', snap * .52); add('cp', snap * .16); add('sq', snap * .22); add('front', snap * -.03); both(snap * -.35, snap * -1.1); add('ly', 0); if (t >= A - .07 && t < A + .42) face('tight');
  // and the bowl is gone: 1.2 m straight up, three times over
  if (t > up && t < turn + .8) {
    const u = clamp((t - up) / (down - up)), h = 4 * u * (1 - u), sat = t > down, k = sat ? 1 : go(u, 0, .12), y = sat ? 1.128 + ring(t, down, 17, 7) * .03 : mix(.86, 1.128, u) + 1.2 * h, tilt = sat ? PI + ring(t, down, 13, 4.5) * .16 : PI * 3 * u, w = turn + .05;
    if (t < w) S.bowl(k, .0, y, -.01, 0, u * 2.2 * 0, tilt); add('twig', sat ? 1.35 * (1 - go(t, w, w + .3)) : 1.35 * go(u, .7, 1));
    // he turns it round with both hands
    if (t >= w) { const q = go(t, w, w + .45), z = go(t, w + .42, w + .70); S.bowl(1 - z, 0, 1.128 + .06 * sin(q * PI) - .10 * z - .12 * q, -.01, 0, 0, PI * (1 - q)); }
  }
  if (t > A + .4 && t < down) { const l = t < A + .78 ? 1 : -1; add('ht', l * .62 * bell(t, A + .40, A + .52, down - .12, down)); face('look'); both(.35, .2); }
  if (t >= down) { add('sq', .16 * max(0, ring(t, down, 16, 6))); add('hd', -.03 * max(0, ring(t, down, 18, 7))); if (t < turn - .35) face('wow'); else if (t < turn + .55) face('look'); else face('glad'); const r = bell(t, turn - .32, turn, turn + .72, turn + 1.0); both(1.86 * r, .15 * r, .42 * r); add('hp', -.10 * r); }
  if (t > turn + .9) { const p = go(t, turn + .9, turn + 1.1) * (1 - go(t, turn + 1.25, turn + 1.5)); add('hr', .10 * p); }
}
function offer(t, S) { // he finds something, is proud of it, shows it to you with both hands and then keeps it himself, under his bowl
  const { add, both, face } = S, b = bell(t, .1, .55, .95, 1.35); add('pitch', b * .62); add('hp', b * .10); add('front', b * -.06); add('sq', b * .13); both(b * -.25, b * 1.25, 0, b * .2); if (t < 1.1) face('look');
  const o = bell(t, 1.05, 1.5, 3.9, 4.25), lift = bell(t, 4.35, 4.7, 5.3, 5.55); both(o * .42, o * 1.13, o * .05, o * .22); add('pitch', o * .05); add('hp', o * -.18); add('up', o * .012 * abs(sin(t * 7))); add('hr', o * .10 * sin(t * 2.6)); add('sq', bell(t, 1.5, 1.6, 1.7, 1.9) * -.05);
  if (t >= 1.1 && t < 4.0) face(t < 2.5 ? 'happy' : 'glad'); if (t >= 4.0 && t < 4.9) face('look');
  add('bu', lift * .15); add('bp', lift * -.18); add('ru', lift * 1.75); add('rf', lift * .25); add('rb', lift * .35); add('lu', lift * 1.35); add('lf', lift * .7); // one hand lifts the bowl, the other puts it there
  const in_ = go(t, 4.35, 4.95); if (t > .8 && t < 5.45) S.hold(S.id || 'pebble', 1 - in_, .02, 1.0, .03, go(t, .8, 1.0) * (1 - go(t, 5.3, 5.45)), t < 4 ? sin(t * 1.3) * .35 : 0);
  const p = bell(t, 5.6, 5.8, 6.3, 6.6); add('ru', p * (1.72 + .10 * sin(t * 22))); add('rf', p * .3); add('rb', p * .5); add('bu', -p * .008 * (1 + sin(t * 22))); if (t > 5.45) face('proud');
}
function tea(t, S) { // the bowl comes off, catches the dew out of the warm air, and there is iced tea
  const { add, both, face } = S, off = bell(t, .15, .5, 3.1, 3.5), o = bell(t, .55, 1.0, 2.7, 3.1), rim = bell(t, .05, .35, .55, .85) + bell(t, 2.95, 3.2, 3.45, 3.7); both(rim * 1.80 + o * .50, rim * .2 + o * 1.05, rim * .35);
  const k = go(t, .42, 1.0) * (1 - go(t, 2.7, 3.25)), sw = o * sin(t * 5.5); S.bowl(off, .035 * sw, mix(.95, .56, k), mix(-.01, .40, k), 0, 0, PI * k + .12 * sw); add('twig', k * .9); add('hr', sw * .06); add('hp', o * .22); if (t < 3.4) face(t < .9 ? 'look' : 'calm');
  const g = bell(t, 3.75, 4.15, 6.1, 6.5); both(g * .42, g * 1.13, g * .05, g * .22); add('hp', g * -.20); add('cp', g * -.05); add('sq', g * -.04); if (t > 3.7) face(t < 4.6 ? 'happy' : 'proud'); if (t > 3.65 && t < 6.5) S.hold('tea', 1, 0, 0, 0, go(t, 3.65, 3.95) * (1 - go(t, 6.25, 6.5)));
}
export const POP = 2.6, DOWN = -.90;
function hidden(S, k, shake) { S.add('up', DOWN * k); S.tail(k); S.add('roll', shake * .05); S.add('br', shake * .10); S.add('ly', DOWN * k); S.add('ry', DOWN * k); S.both(-.5 * k, .8 * k); }
export const ACTS = {
  sneeze: { long: 4.75, habit: true, f: sneeze, ev: [[.18, S => S.voice('tired')], [1.08, S => { S.voice('sneeze'); S.puff(0, .72, .3, 9, { dir: [0, .2, 1.4], size: .045, wide: .5, up: .3 }); }], [2.3, S => { S.voice('wow'); S.puff(0, 1.0, 0, 4, { size: .03 }); }], [3.95, S => S.voice('happy')]] },
  offer: { long: 6.7, habit: true, f: offer, ev: [[.3, S => S.voice('look')], [1.3, S => S.voice('happy')], [5.7, S => S.voice('la')]] },
  tea: { long: 6.7, habit: true, f: tea, ev: [[.3, S => S.voice('look')], [1.4, S => S.puff(0, .72, .42, 5, { size: .022, up: .5, wide: .25 })], [3.8, S => S.voice('wow')], [4.7, S => S.voice('happy')]] },
  // under the snow: only a cap is to be seen, it shivers now and then, and a red cord
  hide: { long: 1, loop: true, blend: .02, f(t, S) { const u = t % 3.1, s = S.still ? 0 : bell(u, 1.9, 2.0, 2.45, 2.6) * sin(t * 46); hidden(S, 1, s); S.face('calm'); } },
  pop: { long: POP, blend: .02, f(t, S) { const { add, both, face } = S, a = .75, k = 1 - go(t, a, a + .20), s = t < a ? go(t, .1, .7) * sin(t * 52) * (S.still ? .3 : 1) : 0; hidden(S, k, s); if (t < a) add('up', .05 * go(t, .3, a)); const j = jump(t, a + .02, a + .62, .42); add('up', j); add('sq', (t > a && t < a + .5 ? -.16 * sin(clamp((t - a) / .5) * PI) : 0) + max(0, land(t, a + .62)) * .30); add('bu', max(0, land(t, a + .50)) * .13); if (t > a) both(1.5 * bell(t, a, a + .12, a + .6, a + .85), 0, .5 * bell(t, a, a + .12, a + .6, a + .85)); add('lp', .5 * (j > 0)); add('rp', .5 * (j > 0)); const z = bell(t, 1.55, 1.65, 1.95, 2.1); add('ht', z * .30 * sin(t * 34)); add('hr', z * .12 * sin(t * 34 + 1)); face(t < a + .1 ? 'tight' : t < 1.5 ? 'wow' : t < 2.1 ? 'tight' : 'happy'); }, ev: [[.70, S => { S.puff(0, .1, 0, 14, { size: .075, up: 1.6, wide: 1.2, life: .9 }); S.voice('wow'); }], [1.40, S => S.puff(0, .03, 0, 6, { size: .05, wide: 1.1, up: .4 })], [1.6, S => S.puff(0, .9, 0, 5, { size: .03, wide: 1.4, up: .5 })], [2.0, S => S.voice('hello')]] },
  dizzy: { long: 1.15, calm: true, f(t, S) { const k = 1 - go(t, .2, 1.1); S.add('hr', .22 * k * sin(t * 9)); S.add('hp', .16 * k * cos(t * 9)); S.add('roll', .07 * k * sin(t * 9 - .7)); S.add('sq', .24 * land(t, .02)); S.add('pitch', .16 * ring(t, 0, 10, 5)); S.add('bu', .05 * abs(ring(t, .04, 13, 7))); S.add('br', .16 * k * sin(t * 13) + .26 * ring(t, 0, 19, 8)); S.both(.5 * k, .2 * k); S.face(t < .7 ? 'wow' : 'glad'); }, ev: [[.05, S => S.puff(0, .03, 0, 4, { size: .04, wide: .9, up: .3 })]] },
  happy: { long: 1.7, f(t, S) { const a = (t * 2.35) % 1, on = 1 - go(t, 1.45, 1.7), h = t < 1.7 ? 4 * a * (1 - a) : 0; S.add('up', .15 * h * on); S.add('sq', on * (.10 * (1 - h) - .06 * h)); S.both(on * (1.25 + .35 * sin(t * 15)), on * .1, on * .4); S.add('big', .035 * on); S.add('roll', .08 * on * sin(t * 7.4)); S.add('bu', on * .025 * max(0, sin(t * 14.8 - 1.2))); S.add('lp', .35 * h * on); S.add('rp', .35 * h * on); S.face('happy'); }, ev: [[.05, S => S.voice('happy')]] },
  clap: { long: 1.7, f(t, S) { const k = bell(t, 0, .2, 1.45, 1.7), c = .5 + .5 * sin(t * 21); S.both(k * .38, k * (.95 + .38 * c), 0, k * .3); S.add('up', k * .02 * c); S.add('hr', k * .08 * sin(t * 5)); S.face('happy'); }, ev: [[.1, S => S.voice('la')]] },
  wave: { long: 1.9, f(t, S) { const k = bell(t, 0, .25, 1.6, 1.9); S.add('lu', k * 1.75); S.add('lb', k * (.25 + .55 * sin(t * 12))); S.add('lf', k * .15); S.add('roll', k * .06); S.add('hr', k * .12); S.add('up', k * .012 * abs(sin(t * 6))); S.face('happy'); }, ev: [[.15, S => S.voice('hello')]] },
  hello: { long: 1.9, f(t, S) { ACTS.wave.f(t, S); }, ev: [[.15, S => S.voice('hello')]] },
  hop: { long: .7, f(t, S) { const j = jump(t, .12, .55, .26); S.add('up', j - .03 * bell(t, 0, .06, .08, .14)); S.add('sq', .16 * bell(t, 0, .07, .09, .15) - .10 * (j > 0 ? 1 : 0) + .2 * max(0, land(t, .55))); S.both(j * 4); S.face('happy'); } },
  look: { long: 2.4, calm: true, f(t, S) { const k = bell(t, 0, .3, 2.0, 2.4); S.add('ht', k * S.dir * (.55 - 1.05 * go(t, 1.0, 1.35))); S.add('hp', -.10 * k); S.add('up', .015 * k); S.add('hr', .06 * k * S.dir); S.face('look', k); }, ev: [[.2, S => S.voice('look')]] },
  wow: { long: 1.8, f(t, S) { const k = bell(t, 0, .12, 1.4, 1.8); S.add('hp', -.22 * k); S.add('sq', -.08 * k); S.both(.75 * k, .75 * k, .3 * k); S.add('bu', .035 * bell(t, 0, .08, .16, .3)); S.face('wow', k); }, ev: [[.03, S => S.voice('wow')]] },
  tired: { long: 3, calm: true, f(t, S) { const k = bell(t, 0, .6, 2.4, 3), y = bell(t, .7, 1.2, 1.7, 2.1); S.add('hp', .16 * k - .42 * y); S.add('sq', .07 * k - .10 * y); S.both(y * 1.3, y * .4, y * .3); S.face(y > .3 ? 'sneezy' : 'tired'); if (y > .3) S.face('wow'); }, ev: [[.8, S => S.voice('tired')]] },
  sleep: { long: 1, loop: true, calm: true, blend: .5, f(t, S) { const b = sin(t * 1.25); S.add('up', -.085); S.add('sq', .12 + .03 * b); S.add('hp', .22 + .03 * b); S.add('hr', .16); S.add('bp', .14); S.add('bu', -.035 + .006 * b); S.both(-.2, .8); S.add('lz', .11); S.add('rz', .11); S.add('lp', -.75); S.add('rp', -.75); S.add('ly', .03); S.add('ry', .03); S.face('sleep'); } },
  sit: { long: 1, loop: true, calm: true, blend: .16, f(t, S) { S.add('up', -.105 + .10 * bell(t, 0, .1, .12, .25)); S.add('front', -.03); S.add('sq', .07 + .10 * max(0, land(t, .25))); S.add('lz', .135); S.add('rz', .135); S.add('ly', .045); S.add('ry', .045); S.add('lp', -.95 + .12 * sin(t * 2.3)); S.add('rp', -.95 + .12 * sin(t * 2.3 + 1.6)); S.both(-.18, .35); S.add('hr', .03 * sin(t * 1.1)); } },
  teatime: { long: 1, loop: true, calm: true, blend: .2, f(t, S) { // his own cup of ice, between his two hands: now and then up to his mouth (tea.js)
    ACTS.sit.f(t + 1, S); const u = t % 9, k = go(u, 3, 3.8) * (1 - go(u, 6, 6.8)); S.both(.42 + k * .75, 1.13, .05, .22); S.add('hp', k * -.20); S.add('cp', k * -.05); S.face(k > .6 ? 'happy' : 'calm'); S.hold('tea', 1, 0, 0, 0, go(t, .3, .7)); } },
  astonished: { long: 1, loop: true, calm: true, blend: .16, f(t, S) { ACTS.sit.f(t + 1, S); S.add('hp', .34); S.add('pitch', .06); S.both(.55, -.3); S.face('wow'); } }, // on the step that rises: he looks down
  slide: { long: 1, loop: true, blend: .14, f(t, S) { const s = sin(t * 3.1); S.add('pitch', 1.36); S.add('up', -.065); S.add('front', -.05); S.add('cp', -.18); S.add('hp', -.80); S.add('roll', .06 * s); S.both(1.15 + .12 * s, -.5); S.add('ly', .05); S.add('ry', .05); S.add('lp', .4); S.add('rp', .4); S.add('bp', .25); S.add('bu', .012 * abs(s)); S.face('happy'); }, ev: [[.1, S => S.voice('happy')]] },
  bell: { long: 1.6, f(t, S) { const k = bell(t, .05, .2, 1.3, 1.6); S.both(k * .30, k * 1.32, k * .0, k * .45); S.add('hp', k * .16); S.add('sq', k * .05); S.face(t < .9 ? 'wow' : 'worried'); } }, // it rang in the silence: both hands over it
  hush: { long: 1.4, calm: true, f(t, S) { S.face('calm'); } },
  // small things in between
  nod: { long: 1.3, calm: true, f(t, S) { S.add('hp', .12 * bell(t, 0, .15, 1, 1.3) * (.5 + .5 * sin(t * 12))); S.face('glad'); } },
  tip: { long: 1.9, calm: true, f(t, S) { const k = bell(t, 0, .35, 1.4, 1.9); S.add('lu', 1.80 * k); S.add('lf', .2 * k); S.add('lb', .4 * k); S.add('br', .20 * bell(t, .35, .55, .75, 1.0) - .06 * bell(t, .9, 1.1, 1.3, 1.6)); S.add('hr', -.10 * k); S.face('glad', k); } }, // sets his bowl straight
  shiver: { long: 1.1, calm: true, f(t, S) { const k = bell(t, 0, .1, .7, 1.1) * (S.still ? .3 : 1); S.add('roll', .035 * k * sin(t * 48)); S.add('hr', .05 * k * sin(t * 48 + 1)); S.both(.4 * k, .3 * k); S.face(t < .8 ? 'tight' : 'glad'); }, ev: [[.2, S => S.puff(0, .8, 0, 5, { size: .022, wide: 1.1, up: .4 })]] }, // loose snow off his shoulders
  rock: { long: 2.6, calm: true, f(t, S) { const k = bell(t, 0, .4, 2.1, 2.6), s = sin(t * 4.8); S.add('roll', .09 * k * s); S.add('hr', -.10 * k * s); S.add('ly', max(0, s) * .02 * k); S.add('ry', max(0, -s) * .02 * k); S.both(.2 * k); S.face('glad', k); }, ev: [[.3, S => S.voice('la')]] },
};
export const IDLES = ['look', 'tip', 'rock', 'shiver', 'nod', 'look'];
