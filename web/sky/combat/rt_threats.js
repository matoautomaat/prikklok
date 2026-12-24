import { BY_ID } from '../echo/rules/species.js';
import { DT, emit, cone, disc, lane, yawTo, dist, trace, spot, clamp, turn, contains } from './rt_space.js';
import { hurt, tickStatuses, field } from './rt_hits.js';

// Different species share silhouettes, not timings. Sequences repeat so an attentive
// player can recognise a recovery opening. A second attacker waits for a clear beat.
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
  snap: ['tail', 'physical', .8, 13, 3.1, 1.57, 1.3],
  ram: ['charge', 'physical', 1.05, 19, 8, 1.7, 1.5, { open: .75 }],
};
export const SHOULDER = .45, DASH = 23; // how far the shoulder is before the middle of the body; metres a second of a charge
// The first one is always the animal's own: whoever knows its tell knows the animal.
const dance = {
  vonkel: 'wick flare burst flames', theepo: 'spout comet burst', porsela: 'snap steam tide flood', zijdra: 'swoop dart tide',
  bambas: 'leap rush sweep quake', mosso: 'quake rush blight tremor', vliero: 'swoop rush gale tackle', tingel: 'flash pulse hail',
  dakko: 'tackle quake sweep', geodor: 'ram tremor quake', lumi: 'leap ray void', inkra: 'ray poison scythe',
  kwaki: 'flood leap steam', zegella: 'tremor dart burst', lotil: 'tide lashes flood', snippo: 'flames rush flare',
  trommo: 'pulse tremor flash', oeli: 'swoop void ray', lampio: 'lashes tide dart',
};
const bosses = {
  nian: ['horns flare sweep', 'furnace leap flames', 'horns furnace flames quake'],
  krakel: ['sweep tremor quake', 'rush hail poison', 'crush scythe tremor hail'],
  diepbek: ['lashes steam tide', 'flood rush dart', 'tide scythe crush plunge'],
  donderwiek: ['swoop gale hail', 'flash plunge storm', 'thunder hail plunge final'],
  holle: ['scythe ray quake', 'void lance crush', 'ray scythe orbit void'],
  raijin: ['thunder sweep horns storm', 'plunge storm live flash', 'flash horns final storm'],
  sovereign: ['lance crush ray', 'void orbit flash', 'thunder orbit crush final'],
};
// How much longer a wild animal lasts than its plain number, its companion, and the part of its rest it really takes.
const LIFE = 5, SECOND = 1.5, REST = .6;
export function enemy(raw, i) {
  const { level = 1, species } = raw, kind = BY_ID[species], boss = raw.boss === true ? species : raw.boss;
  const life = boss === 'raijin' ? 1350 : boss === 'sovereign' ? 1450 : 1040;
  const max = raw.max || Math.round((boss ? life + level * 24 : ((i ? 60 : 139) + 4 * level) * (i ? SECOND : LIFE)) * (raw.elder ? 1.35 : 1));
  const family = raw.family || kind?.family || 'storm';
  return {
    ...raw, x: raw.x ?? 0, y: raw.y ?? 0, z: raw.z ?? 0, yaw: raw.yaw ?? 0, level, family, boss, max, hp: raw.hp ?? max, helper: !!raw.max, // called by a boss: its fight stays as it was
    phase: 1, shield: 0, lift: 0, stagger: 0, stun: 0, broken: 0, flinch: 0, windup: 0, wet: raw.wet || 0, burn: 0,
    metal: raw.metal ?? (family === 'stone' || boss === 'sovereign'), reacts: {}, poison: 0, slow: 0,
    capturable: false, // a fight never holds an animal back at its last breath, whatever an older page asks for
    home: { x: raw.x ?? 0, y: raw.y ?? 0, z: raw.z ?? 0 },
    rest: i ? 1.85 + .32 * i : boss ? 1 : .53, open: 0, sequence: 0, cue: null, index: i,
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
function begin(F, e) {
  const actions = actionsOf(e), own = !e.boss && e.sequence % actions.length === 0, id = actions[e.sequence++ % actions.length];
  const [move, element, windup, power, range, size, rest, more] = patterns[id];
  const duration = windup * (e.phase === 3 ? .9 : 1);
  const damage = Math.round(power * (1 + .014 * Math.min(60, e.level - 1)) * (e.index ? .7 : 1) * (e.boss ? 1 : Math.min(1, .64 + .04 * e.level))); // the first animals you meet hit softly
  const q = e.cue = { id, move, element, duration, damage, range, size, rest: e.boss ? rest * .68 : rest, t: 0, marks: [], yaw: yawTo(e, F.player),
    own, lock: more?.lock || .37, arc: e.stationary ? 0 : more?.arc || 0, side: more?.arc && F.rand() < .5 ? -1 : 1, open: more?.open || 0 };
  e.move = move;
  const count = move === 'meteor' ? 3 : 1;
  for (let i = 0; i < count; i++) {
    const s = { source: e, element, move, damage, progress: 0, locked: false, at: duration + i * .24,
      projectile: move === 'bolt' || move === 'meteor', low: ['tail', 'wave', 'slam', 'pool'].includes(move) };
    q.marks.push(s); F.warnings.push(s);
  }
  track(F, e, q);
  emit(F, 'warn', e, { from: e, element, shape: q.marks[0] });
}

function track(F, e, q) {
  const { range, size, move } = q, p = F.player, yaw = yawTo(e, p);
  e.yaw = q.yaw = yaw;
  for (const [i, s] of q.marks.entries()) {
    if (['beam', 'charge', 'bolt'].includes(move)) {
      const length = move === 'charge' ? dist(e, trace(F, e, yaw, range)) : range;
      const width = move === 'beam' ? size * Math.min(1, .14 + q.t * 4 / q.duration) : size;
      Object.assign(s, lane(e, yaw, length, width));
    } else if (move === 'breath' || move === 'tail') Object.assign(s, cone(e, yaw, range, size));
    else if (move === 'meteor' || move === 'pool' || move === 'dive') {
      const at = i ? spot(p, yaw + (i === 1 ? 1.48 : -1.48), range * 2.3) : p;
      const pool = q.id === 'live' && e.puddle?.remaining > 0;
      const pos = move === 'dive' ? trace(F, e, yaw, Math.min(9, dist(e, p))) : pool ? e.puddle : at;
      const g = F.floor(pos.x, pos.z, pos.y);
      Object.assign(s, disc(pos, range), { y: Number.isFinite(g) ? g : pos.y });
    } else if (move === 'wave') Object.assign(s, disc(e, 1), { kind: 'ring', inner: .1 });
    else Object.assign(s, disc(e, range));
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
  e.cue = e.move = null; e.windup = 0; e.rest = e.boss ? q.rest : q.t < q.duration ? .35 : q.rest * REST; if (q.t >= q.duration) e.open = q.open; // broken off: it tries again soon
}

function advance(F, e, q) {
  q.t += DT;
  const { duration, move, element } = q, active = q.t - duration;
  e.windup = clamp(q.t / duration, 0, 1);
  const lock = q.t >= duration * q.lock;
  if (!lock) {
    // It circles you a little; where the paw is put down the line stops turning with you.
    if (q.arc) Object.assign(e, trace(F, e, yawTo(e, F.player) + q.side * 1.5708, q.arc * DT / (duration * q.lock)));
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
      s.started = true;
      // A charge has only set off: it lands where and when the shoulder arrives.
      emit(F, move === 'charge' ? 'dash' : 'impact', s, { shape: { ...s }, element, from: e });
      if (move === 'charge') s.route = lane(e, s.yaw, s.range, s.width);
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
    if (move === 'charge') {
      // The line was fixed; only the shoulder hurts. What is dangerous is the strip between the last two places of the
      // body, so nobody is hit before it is there and the way behind it is safe. route: what is still to come.
      const left = s.route.range, delta = Math.min(left, DASH * DT);
      const next = trace(F, e, s.yaw, delta), gone = dist(e, next);
      live = left > delta && gone >= delta - 1e-6;
      Object.assign(s, { x: e.x, y: e.y, z: e.z, range: Math.min(left, gone + SHOULDER) });
      Object.assign(e, next);
      Object.assign(s.route, { x: e.x, y: e.y, z: e.z, range: Math.max(0, left - delta) });
    }
    const n = F.events.length;
    if ((!s.tagged || move === 'pool' && q.t > s.tagged + .66) && hurt(F, s)) {
      s.tagged = q.t;
      if (move === 'charge') { // the blow itself, before what it did to you
        emit(F, 'impact', F.player, { shape: { ...s }, element, from: e });
        F.events.splice(n, 0, F.events.pop());
      }
    }
    if (move === 'meteor' || !live) {
      s.done = true;
      F.warnings.splice(F.warnings.indexOf(s), 1);
    }
  }
  if (!live || q.marks.every(s => s.done)) clear(F, e, q);
}

function changePhase(F, e, phase) {
  if (e.cue) clear(F, e, e.cue);
  e.phase = phase; e.sequence = 0; e.rest = .48; e.stagger = 0;
  if (e.boss === 'sovereign' || e.boss === 'holle') e.shield = Math.round(e.max * .08);
  if (e.boss === 'raijin' && phase === 2) {
    for (const sign of [-1, 1]) {
      const q = trace(F, e, e.yaw + sign * 1.18, 3.2);
      if (dist(e, q) < 1.2) continue;
      const i = F.enemies.length;
      F.enemies.push(enemy({ ...q, id: 'spark-' + i, yaw: e.yaw, species: 'inkra', level: e.level, family: 'storm', max: 53, wet: 6 }, i));
    }
  }
  emit(F, 'phase', e, { from: e, phase, element: e.metal ? 'gravity' : 'lightning' });
}

// A rock or a wall between you: it comes round it, or the two of you would stand there for ever.
const TURNS = [0, .8, 1.5, 2.2, -.8, -1.5, -2.2];
function around(F, e) {
  const step = DT * (e.slow ? .9 : 2.6), way = yawTo(e, F.player);
  const r = e.round ||= { side: F.rand() < .5 ? -1 : 1, time: 0, yaw: way };
  r.time -= DT;
  if (r.time <= 0) { // choose a way that is open for a good metre, then keep to it for a moment
    const free = TURNS.map(k => way + k * r.side).find(yaw => dist(e, trace(F, e, yaw, 1.1)) > 1);
    r.yaw = free ?? way + Math.PI; r.time = free === way ? .2 : .55;
    if (Math.sin(turn(r.yaw - way)) * r.side < -.1) r.side *= -1;
  }
  Object.assign(e, trace(F, e, r.yaw, step));
}

export function foes(F) {
  const p = F.player;
  for (const e of F.enemies) {
    if (e.hp) tickStatuses(F, e);
    if (!e.hp || e.peaceful || e.stun || F.result) {
      if (e.cue) clear(F, e, e.cue);
      continue;
    }
    if (e.boss) {
      const phase = e.hp > .7 * e.max ? 1 : e.hp > .35 * e.max ? 2 : 3;
      // Finish the committed attack before changing phase, even on a big combo.
      if (e.phase !== phase && !e.cue) changePhase(F, e, phase);
      if (e.boss === 'raijin' && e.move !== 'dive') {
        const height = phase === 2 ? .82 + .16 * Math.sin(F.t * 3) : 0;
        e.lift += clamp(height - e.lift, -.04, .04);
      }
    }
    if (e.cue) { advance(F, e, e.cue); continue; }
    const d = dist(p, e);
    if (d > 22) continue;
    // The species' exploration AI controls sleeping and foraging. Here only a committed
    // opponent can move, and even a brave one never chases the player off its island.
    if (d < 1.6 && e.temper === 'shy' && e.rest > .34) {
      Object.assign(e, trace(F, e, e.yaw + Math.PI, 1.65 * DT));
    }
    e.rest -= DT;
    if (e.open > 0) { e.open = Math.max(0, e.open - DT); continue; } // carried past you: the flank is free
    e.yaw += clamp(turn(yawTo(e, p) - e.yaw), -.12, .12);
    const sees = F.visible(e, p);
    if (sees) e.round = null;
    if (e.rest <= 0 && !F.warnings.length && sees && reaches(e, d)) begin(F, e);
    else if (!sees && e.rest < .3 && !e.stationary) around(F, e);
    else if (e.rest < .62 && d > (e.boss ? 3.6 : 2.15) && !e.stationary) {
      Object.assign(e, trace(F, e, e.yaw, DT * (e.slow ? .9 : e.temper === 'brave' ? 3.3 : 2.45)));
    }
  }
}
