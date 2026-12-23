import { BY_ID } from '../echo/rules/species.js';
import { DT, emit, cone, disc, lane, yawTo, dist, trace, spot, clamp, turn } from './rt_space.js';
import { hurt, tickStatuses } from './rt_hits.js';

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
};
const dance = {
  vonkel: 'rush flare burst flames', theepo: 'steam comet burst', porsela: 'rush steam tide flood', zijdra: 'swoop dart tide',
  bambas: 'rush leap sweep quake', mosso: 'quake rush blight tremor', vliero: 'swoop gale tackle', tingel: 'flash pulse hail',
  dakko: 'tackle quake sweep', geodor: 'rush tremor quake', lumi: 'leap ray void', inkra: 'ray poison scythe',
  kwaki: 'leap flood steam', zegella: 'tremor dart burst', lotil: 'tide lashes flood', snippo: 'rush flames flare',
  trommo: 'pulse tremor flash', oeli: 'swoop void ray', lampio: 'lashes tide dart',
};
const bosses = {
  nian: ['horns flare sweep', 'furnace leap flames', 'horns furnace flames quake'],
  krakel: ['sweep tremor quake', 'rush hail poison', 'crush scythe tremor hail'],
  diepbek: ['lashes steam tide', 'flood rush dart', 'tide scythe crush plunge'],
  donderwiek: ['swoop gale hail', 'flash plunge storm', 'thunder hail plunge final'],
  holle: ['scythe ray quake', 'void lance crush', 'ray scythe orbit void'],
  raijin: ['thunder sweep horns storm', 'plunge storm live flash', 'flash horns storm final'],
  sovereign: ['lance crush ray', 'void orbit flash', 'thunder orbit crush final'],
};
export function enemy(raw, i) {
  const { level = 1, species } = raw, kind = BY_ID[species], boss = raw.boss === true ? species : raw.boss;
  const max = raw.max || Math.round(((boss ? 530 : i ? 60 : 139) + level * (boss ? 11 : 4)) * (raw.elder ? 1.35 : 1));
  const family = raw.family || kind?.family || 'storm';
  return {
    ...raw, x: raw.x ?? 0, y: raw.y ?? 0, z: raw.z ?? 0, yaw: raw.yaw ?? 0, level, family, boss, max, hp: raw.hp ?? max,
    phase: 1, stagger: 0, stun: 0, broken: 0, flinch: 0, windup: 0, wet: raw.wet || 0, burn: 0,
    metal: raw.metal ?? (family === 'stone' || boss === 'sovereign'), reacts: {}, poison: 0, slow: 0,
    capturable: !i && (raw.capturable ?? !boss), canCapture: false, home: { x: raw.x, y: raw.y, z: raw.z },
    rest: i ? 1.85 + .32 * i : boss ? 1 : .53, sequence: 0, cue: null, index: i,
  };
}

function begin(F, e) {
  const line = bosses[e.boss]?.[e.phase - 1] || dance[e.species] || dance.vonkel;
  const actions = line.split(' '), id = actions[e.sequence++ % actions.length];
  const [move, element, windup, power, range, size, rest] = patterns[id];
  const duration = windup * (e.phase === 3 ? .9 : 1);
  const damage = Math.round(power * (1 + .014 * Math.min(60, e.level - 1)) * (e.index ? .7 : 1));
  const q = e.cue = { id, move, element, duration, damage, range, size, rest, t: 0, marks: [], yaw: yawTo(e, F.player) };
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
      Object.assign(s, lane(e, yaw, length, size));
    } else if (move === 'breath' || move === 'tail') Object.assign(s, cone(e, yaw, range, size));
    else if (move === 'meteor' || move === 'pool' || move === 'dive') {
      const at = i ? spot(p, yaw + (i === 1 ? 1.48 : -1.48), range * 2.3) : p;
      const pos = move === 'dive' ? trace(F, e, yaw, Math.min(9, dist(e, p))) : at;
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
  e.cue = e.move = null; e.windup = 0; e.rest = q.rest;
}

function advance(F, e, q) {
  q.t += DT;
  const { duration, move, element } = q, active = q.t - duration;
  e.windup = clamp(q.t / duration, 0, 1);
  const lock = q.t >= duration * .37;
  if (!lock) track(F, e, q);
  let live = false;
  for (const s of q.marks) {
    if (s.done) continue;
    s.locked = lock; s.progress = Math.min(1, q.t / s.at);
    if (q.t + 1e-8 < s.at) { live = true; continue; }
    if (!s.started) {
      s.started = true;
      emit(F, 'impact', s, { shape: { ...s }, element, from: e });
      if (move === 'dive') Object.assign(e, { x: s.x, y: s.y, z: s.z });
      if (move === 'pool' && element === 'poison') e.poison = 6;
    }
    if (move === 'wave') {
      s.range = Math.min(q.range, 1 + 8.5 * active); s.inner = Math.max(0, s.range - q.size);
      live = s.range < q.range;
    }
    if (move === 'pool') live = active < 2;
    if (move === 'charge') {
      const length = Math.min(s.range, Math.max(0, active) * 23);
      Object.assign(e, trace(F, e, s.yaw, Math.max(0, length - dist(s, e))));
      live = length < s.range;
    }
    if ((!s.tagged || move === 'pool' && q.t > s.tagged + .66) && hurt(F, s)) s.tagged = q.t;
    if (move === 'meteor' || !live) {
      s.done = true;
      F.warnings.splice(F.warnings.indexOf(s), 1);
    }
  }
  if (!live || q.marks.every(s => s.done)) clear(F, e, q);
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
      if (e.phase !== phase) {
        if (e.cue) clear(F, e, e.cue);
        e.phase = phase; e.sequence = 0; e.rest = .82;
        emit(F, 'phase', e, { from: e, phase, element: 'lightning' });
      }
    }
    if (e.cue) { advance(F, e, e.cue); continue; }
    const d = dist(p, e);
    if (d > 22) continue;
    e.rest -= DT;
    e.yaw += clamp(turn(yawTo(e, p) - e.yaw), -.12, .12);
    if (e.rest <= 0 && !F.warnings.length && F.visible(e, p)) begin(F, e);
    else if (e.rest < .62 && d > (e.boss ? 3.6 : 2.15) && !e.stationary) {
      Object.assign(e, trace(F, e, e.yaw, DT * (e.slow ? .9 : e.temper === 'brave' ? 3.3 : 2.45)));
    }
  }
}
