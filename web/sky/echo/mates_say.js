// WOLKENTUIN, playing together: what the others need to draw you well, besides where you are (together.js): what you wear and hold, who walks along,
// what you are doing, and your fight. Only talking, no picture, no rules: what comes in here is checked or dropped, and nothing here gives anybody
// damage, experience or things. A page of before this version does not look at any of it; from such a page these fields are simply missing.
//
//   telling:   const S = createTeller()          friends.js makes one and gives it to createTogether({ say: S })
//     S.wear(state)                 what you hold, wear and who walks along, from store.state. Goes with the greeting, again when it changes
//     S.doing(what, anim)           '' or a short word: 'coaster', 'swing', 'book' ... and the pose of your figure ('sit', 'cheer' ...)
//     S.watch(tale, fell)           after every step of the rules; tale: parts.combat.tale -> { F, kind, on } or null. It looks and never touches F
//     S.mirror(ms)                  MIRROR: your three copies walk with you for so long after a fight; 0: not any more
//   hearing:   P.gear, P.mates, P.doing, fightOf(P)     as they were at the moment you see P at (a little ago), see createTale below
//   doingOf(P)                      { what, anim, since, for } as you see him now; for: ms since he began
//   statsFor(P.gear)                what the drawing of a weapon, a shield and armour asks for (combat/view_carry.js: options.stats)
import { FORMS } from '../combat/view_chain.js'; // CHAIN
import { helm } from './helm.js'; // WORN
import { actsOf, GREAT, swung } from '../combat/rt_peril.js';
import { ITEMS } from './rules/hero.js';
import { BY_ID, HUES } from './rules/species.js';
import { canShield, isSpell, LAST } from './rules/spells.js';
import { rideOf } from './rules/grow.js';
import { painted } from '../combat/finale_early.js'; // FINALE
import { cleanSmall, marksOf, packSmall, smallAt, tellSet } from './mates_wild.js'; // WILD TOGETHER

const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), num = (v, a, b) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : null), whole = (v, a, b) => (Number.isInteger(v) && v >= a && v <= b ? v : null);
const r = (v, k) => Math.round((Number.isFinite(v) ? v : 0) * k) / k || 0, TAU = Math.PI * 2, wrap = a => a - TAU * Math.round(a / TAU), has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
export const BEATEN = 90000; // ms: the next one stands there by then (rules/wilds.js: LIFE)
export const TOLD = 4000, SILENT = 7000, STALE = 2500, FOES = 6; // ms between two times of saying who is in the fight, ms without a word and it is over, ms after which something that happened is not worth showing any more, animals at most

// ------------------------------------------------------------ what you hold and wear, and who walks along
// said as `e`: [item, ...] with 1 at the end for the other shape; `m`: [[species, stage, hue], ...]
const PUT = ['weapon', 'offhand', 'helmet', 'chest', 'gloves', 'boots', 'necklace', 'ring', 'ring2', 'artifact', 'cloak'];
export const packGear = hero => { const g = hero?.gear; if (!isObj(g)) return []; const l = PUT.map(k => g[k]).filter(id => has(ITEMS, id)); if (hero.form) l.push(1); if (g.helmet && !helm.shown) l.push(2); /* his helmet is off to look at */ return l; };
export function cleanGear(v) { // -> { weapon: id, offhand: id ..., form } or null: a page that does not say it, or nothing on
  if (!Array.isArray(v) || !v.length) return null; const o = { form: false }; let n = 0;
  for (const id of v.slice(0, 13)) { if (id === 1) { o.form = true; continue; } if (id === 2) { o.bare = true; continue; } if (!has(ITEMS, id)) continue; let k = ITEMS[id].slot; if (k === 'ring' && o.ring) k = 'ring2'; if (!o[k]) { o[k] = id; n++; } } return n ? o : null;
}
export function statsFor(g) { const a = ITEMS[g?.weapon], b = ITEMS[g?.offhand], c = ITEMS[g?.cloak]; return { family: a?.family || 'sword', perk: a?.perk || null, tint: a?.tint || null, shield: !!b && canShield(a?.family || 'sword'), shieldTint: b?.tint ?? null /* BAG: it rests in the bag with every other weapon */, wing: !!c, wingTint: c?.tint ?? null, form: !!g?.form, armed: !!a, gear: g || {} }; }
export const packMates = s => (s?.team?.walk || []).map(id => s.creatures?.find(c => c.id === id)).filter(c => c && has(BY_ID, c.species)).slice(0, 3).map(c => [c.species, c.stage ? 1 : 0, has(HUES, c.hue) ? c.hue : 'plain']);
export const cleanMates = v => (Array.isArray(v) ? v.slice(0, 3) : []).map(c => (Array.isArray(c) && has(BY_ID, c[0]) ? { species: c[0], stage: c[1] === 1 ? 1 : 0, hue: has(HUES, c[2]) ? c[2] : 'plain' } : null)).filter(Boolean);
export const ticket = v => (typeof v === 'string' && /^[a-z0-9][a-z0-9-]{1,59}$/i.test(v) ? v : ''); // TOGETHER: with which ticket somebody fights. Only the service can say what it is worth (rules/shared.js)
const WORD = /^[a-z][a-z0-9_.-]{0,23}$/i, word = v => (typeof v === 'string' && WORD.test(v) ? v : '');
export const cleanDoing = v => (Array.isArray(v) && num(v[2], 0, 1e10) != null ? { what: word(v[0]), anim: word(v[1]), since: num(v[2], 0, 1e10) } : null);

// ------------------------------------------------------------ the words of a fight
export const KINDS = ['wild', 'giant', 'boss', 'yard', 'air'], ENDS = ['win', 'lose', 'away', 'fall', 'gone'], ELEMENTS = ['physical', 'fire', 'water', 'lightning', 'shadow', 'ice', 'wind', 'poison', 'gravity', 'light'];
export const MOVES = ['charge', 'dive', 'breath', 'beam', 'bolt', 'tail', 'slam', 'blast', 'meteor', 'pool', 'wave', 'burst', 'star'], SHAPES = ['disc', 'lane', 'cone', 'ring'], STAGES = ['wind', 'start', 'pulse', 'peak', 'land', 'break', 'end'], TIERS = ['light', 'third', 'spell', 'heavy'];
export const REACTS = ['slick', 'dark', 'eclipse', 'fracture', 'ignite', 'orbit', 'pulse', 'shatter', 'steam', 'surge', 'tempest', 'vortex'];
export const HERO = { dodge: 1, hover: 2, hidden: 4, rage: 8, channel: 16, ward: 32, still: 64 }, FOE = { stun: 1, broken: 2, open: 4, shield: 8, frost: 16, burn: 32, shock: 64, wet: 128, poison: 256, slow: 512 };
// each word: who it is about (0: you, 1: an animal, 2: either) and what follows. A list: one of these; [lowest, highest, how fine]: a number; 'id': a short name
const yaw = [-4, 4, 100], ms = [0, 60000, 1], X = [-2000, 2000, 10], Y = [-500, 1500, 10], one = [0, 1, 1];
const SHAPE = { kind: SHAPES, x: X, y: Y, z: X, yaw, range: [0, 60, 10], size: [0, 60, 100] }; // size: the width of a lane, the angle of a cone, the hole of a ring
const STRIKES = ['bite', 'claw', 'butt', 'peck', 'slap', 'shot']; // the order of KINDS in combat/view_strike.js; new ones only at the end
export const SAY = {
  swing: [0, { combo: [1, 3, 1], yaw, heavy: one, duration: ms, contact: ms, form: [0, 31, 1, 0] /* CHAIN: how he does it (combat/view_chain.js FORMS) */ }], dodge: [0, { yaw }],
  cast: [0, { skill: [1, LAST, 1], rank: [1, 4, 1], yaw, contact: ms, duration: ms, x: X, y: Y, z: X }], spell: [0, { skill: [1, LAST, 1], rank: [1, 4, 1], stage: STAGES, yaw, x: X, y: Y, z: X, targets: [0, 63, 1] }], // targets: one bit for each animal
  stop: [0, {}], hurt: [0, { element: ELEMENTS }], perfect: [0, {}], block: [0, {}], heal: [0, {}], fallen: [0, {}],
  warn: [1, { id: 'id', move: MOVES, element: ELEMENTS, duration: ms, lock: ms, yaw, light: one, side: [-1, 1, 1], n: [1, 3, 1], ...SHAPE }], aim: [1, { i: [0, 2, 1], ...SHAPE }], go: [1, {}], calm: [1, {}],
  hit: [1, { tier: TIERS, element: ELEMENTS, crit: one, combo: [0, 3, 1], skill: [0, LAST, 1] }], death: [1, { yaw, force: [0, 1, 100] }], down: [1, {}], break: [1, {}], phase: [1, { phase: [1, 3, 1] }], call: [1, {}], react: [1, { name: REACTS }], help: [1, { mate: [0, 2, 1], element: ELEMENTS }],
  // PERIL (combat/rt_peril.js): the free slices of a great blow; floor that stays dangerous (life 0: until it is gone; round: metres it wanders round mx, mz; reach, every: it swings through mx, mz); and that it is gone. New words only at the end: an older page drops them
  gaps: [1, { n: [1, 8, 1], yaw, angle: [0, 6.3, 100], turn: [-4, 4, 100], last: ms }], lies: [1, { i: [0, 63, 1], element: ELEMENTS, sign: ms, life: ms, speed: [-4, 4, 100], round: [0, 30, 10], mx: X, mz: X, way: yaw, ...SHAPE, reach: [0, 30, 10], every: ms }], gone: [1, { i: [0, 63, 1] }],
  // WILD TOGETHER (mates_wild.js): a set of blows, every mark of it at once; and that it holds you: 1 held, 0 thrown off, 2 you broke free
  set: [1, { x: X, y: Y, z: X, yaw, first: [-1, 1, 1], phase: [1, 3, 1], duration: ms }], grip: [1, { on: [0, 2, 1] }],
  // FINALE (combat/finale.js): his great spell ends this one, its long film begins now; x, y, z: where he stands
  finale: [1, { skill: [1, LAST, 1], late: one, yaw, x: X, y: Y, z: X }],
  // STRIKES: a plain blow of an animal (combat/view_strike.js), from its first movement on
  strike: [1, { kind: STRIKES, side: [-1, 1, 1], wind: ms, back: ms }],
  // FULL (combat/rt_full.js): his great spell with all three saved: its long film begins now and the giant lives on
  epic: [1, { skill: [1, LAST, 1], late: one, yaw, x: X, y: Y, z: X }],
};
const CODES = Object.keys(SAY), ID = /^[a-z][a-z0-9]{0,15}$/;
export function packEvent(type, t, who, o = {}) { const c = CODES.indexOf(type), l = [Math.round(t), c, who]; for (const [k, d] of Object.entries(SAY[type][1])) l.push(d === 'id' ? String(o[k]) : typeof d[0] === 'string' ? Math.max(0, d.indexOf(o[k])) : r(Math.min(d[1], Math.max(d[0], Number.isFinite(o[k]) ? o[k] : 0)), d[2])); return l; }
export function unpackEvent(l) {
  if (!Array.isArray(l) || l.length > 24) return null; const t = num(l[0], 0, 1e10), type = CODES[whole(l[1], 0, CODES.length - 1)], who = whole(l[2], -1, FOES - 1); if (t == null || !type || who == null) return null; const [about, form] = SAY[type]; if ((who < 0) !== (about === 0)) return null;
  const o = { type, t, who }; let i = 3; for (const [k, d] of Object.entries(form)) { const v = l[i] ?? d[3]; i++; if (d === 'id') { if (typeof v !== 'string' || !ID.test(v)) return null; o[k] = v; } else if (typeof d[0] === 'string') { if (whole(v, 0, d.length - 1) == null) return null; o[k] = d[v]; } else { const n = num(v, d[0], d[1]); if (n == null) return null; o[k] = d[2] === 1 ? Math.round(n) : n; } }
  if ((type === 'cast' || type === 'spell' || type === 'finale' || type === 'epic') && !isSpell(o.skill)) return null; return o;
}
const shapeOf = s => ({ kind: s.kind, x: s.x, y: s.y, z: s.z, yaw: wrap(s.yaw || 0), range: s.range, size: s.kind === 'lane' ? s.width : s.kind === 'cone' ? s.angle : s.inner || 0 });
const drawn = o => ({ kind: o.kind, x: o.x, y: o.y, z: o.z, yaw: o.yaw, range: o.range, ...(o.kind === 'lane' ? { width: o.size } : o.kind === 'cone' ? { angle: o.size } : o.kind === 'ring' ? { inner: o.size } : {}) }); // the names of combat/rt_space.js again

// ------------------------------------------------------------ telling
// In a message `s` goes: d [what, anim, since]; f [{ n, k, b, h, e, v, z }, ...]: which fight, its kind, b [since, [[id, species, stage, level, 1 giant or boss, 2 its Echo, 4 leads], ...]],
// h [[t, life, shield, marks, whom]], e [[t, who, x, y, z, yaw, lift, life, marks]], v what happened, z [t, how it ended]. Life is a share of 100, t the clock of the places.
export function createTeller() {
  let clock = () => 0, gear = [], mates = [], great = [], guest = '', ice = null, wood = null, doing = ['', '', 0], fresh = false, three = null, news = false /* MIRROR */, N = 0, A = null, seen = -1, act = null, old = null, wild = null; let laid = 0; const small = new Map(), brood = [], grips = new Set(), floors = new Map(), cues = new Map(), foes = [], rows = [], hero = [], ev = [], end = [], held = [], last = [];
  const share = (v, m) => (v > 0 ? Math.max(1, Math.round(100 * Math.min(1, v / (m || 1)))) : 0), note = (type, who, o) => { ev.push(packEvent(type, clock(), who, o)); if (ev.length > 60) ev.shift(); };
  function begin(F, kind, group = '', hunt = '') { if (A) finish('away'); A = { F, n: ++N, kind, hunt: ticket(hunt) /* TOGETHER */, group: word(group), at: clock(), told: -1e9, sent: -1e9, said: false }; foes.length = rows.length = hero.length = ev.length = held.length = last.length = 0; cues.clear(); floors.clear(); small.clear(); grips.clear(); brood.length = 0; act = null; old = null; wild = {}; if (kind !== 'air') join(F); }
  function join(F) { for (const e of F.enemies) if (!e.dummy || A.kind === 'yard') if (!foes.includes(e) && foes.length < FOES && e.species !== 'skitter') { foes.push(e); A.told = -1e9; } }
  function finish(how) { if (!A) return; end.push({ n: A.n, k: A.kind, z: [Math.round(clock()), Math.max(0, ENDS.indexOf(how))], f: body(!A.said), times: 4 /* LOST: a word can get lost */ }); if (end.length > 2) end.shift(); act = A.F.hero.action; A = null; hero.length = rows.length = brood.length = ev.length = 0; }
  let later = null; // FULL: the spell itself, for who sees no film: [{ at: s, ev }]
  function spelled(e) { const three = e.skill === 55 && e.copy >= 0 /* MIRROR: which of the three, in the place of the rank */, key = e.skill + e.stage + (three ? e.copy : ''), now = clock(); if (now - (wild[key] ?? -1e9) < (e.stage === 'pulse' ? 200 : 40)) return; wild[key] = now; let m = 0; for (const id of e.targets || []) { const i = foes.findIndex(q => q.id === id); if (i >= 0) m |= 1 << i; } const q = e.at || e; note('spell', -1, { skill: e.skill, rank: three ? e.copy + 1 : e.rank, stage: e.stage, yaw: wrap(e.yaw || 0), x: q.x, y: q.y, z: q.z, targets: m }); }
  function events(F) {
    const a = F.hero.action; if (a !== act) {
      if (act?.skill && !a) note('stop', -1); act = a;
      if (a?.kind === 'swing') note('swing', -1, { combo: a.combo, yaw: wrap(a.yaw || 0), heavy: a.combo === 3 ? 1 : 0, duration: a.duration * 1000, contact: a.contact * 1000, form: Math.max(0, FORMS.indexOf(a.form || '')) });
      else if (a?.skill) { const q = a.at || a.target || F.target || F.player; note('cast', -1, { skill: a.skill, rank: a.rank, yaw: wrap(a.yaw || 0), contact: a.contact * 1000, duration: a.duration * 1000, x: q.x, y: q.y, z: q.z }); }
    }
    for (const e of F.events) {
      const you = e.to === F.player, who = foes.indexOf(e.to), k = e.type; if (k === 'strike') { const i = foes.indexOf(e.from); if (i >= 0) note('strike', i, { kind: e.kind, side: e.side < 0 ? -1 : 1, wind: (e.wind || .25) * 1000, back: (e.back || .35) * 1000 }); continue; } // STRIKES
      if (k === 'spell') spelled(e);
      else if (you) { if (k === 'dodge') note('dodge', -1, { yaw: wrap(e.yaw || 0) }); else if (k === 'hurt') note('hurt', -1, { element: e.element }); else if (k === 'perfect') note('perfect', -1); else if (k === 'shield') note('block', -1); else if (k === 'heal' && !(clock() - wild.heal < 400)) { wild.heal = clock(); note('heal', -1); } else if (k === 'death') note('fallen', -1); }
      else if (who < 0) continue;
      else if (k === 'hit') { if (e.tier !== 'tick') note('hit', who, { tier: e.tier, element: e.element, crit: e.crit ? 1 : 0, combo: e.combo, skill: e.skill }); }
      else if (k === 'finale') { if (e.full) later = { at: clock(), list: (F.finale?.tale || []).slice() }; /* FULL: who sees no film sees the spell itself, at its own pace, while you see it: friends beside small animals, and at a giant whoever does not fight it (mates_show.js leaves it out for who watches the film) */ if (!e.full || e.to.boss) note(e.live ? 'epic' : 'finale', who, { skill: e.skill, late: e.late ? 1 : 0, yaw: wrap(e.yaw || 0), x: F.player.x, y: F.player.y, z: F.player.z }); } else if (k === 'death') note('death', who, { yaw: wrap(e.yaw || 0), force: e.force }); else if (k === 'stagger') { if (e.to.stun > 0) note('down', who); /* FLINCH: whose guard only opens (a giant) goes on with its blow */ } else if (k === 'interrupt') note('break', who); else if (k === 'phase') note('phase', who, { phase: e.phase }); else if (k === 'call') note('call', who);
      else if (k === 'reaction') note('react', who, { name: e.name }); else if (e.by && F.companions.includes(e.by)) note('help', who, { mate: F.companions.indexOf(e.by), element: e.element });
    }
    for (const [s, v] of floors) if (s.done || !foes[v.i]?.lies?.includes(s)) { floors.delete(s); if (!(s.t >= s.at + s.life)) note('gone', v.i, { i: v.n }); }
    foes.forEach((e, i) => { // what it is busy with: the tell, where it will land once that stands still, and that it lands
      const q = e.cue?.plain ? null : e.cue || null, c = cues.get(e); /* a normal attack is told as a strike */ if (q !== (c?.q || null)) { if (c) note('calm', i); if (!q) cues.delete(e); else { cues.set(e, { q, lock: false, go: false }); note('warn', i, { id: q.id, move: q.move, element: q.element, duration: q.duration * 1000, lock: q.duration * q.lock * 1000, yaw: wrap(q.yaw), light: q.light ? 1 : 0, side: q.side, n: q.marks.length, ...shapeOf(q.marks[0] || { kind: 'disc', x: e.x, y: e.y, z: e.z, range: 0 }) /* a blow of the demon castle can begin without a mark */ }); const g = q.marks[0]?.gap; if (g?.n) { const G = GREAT[q.id]; note('gaps', i, { n: g.n, yaw: wrap(g.yaw), angle: g.angle, turn: (G?.turn || 0) * q.side, last: (G?.last || 0) * 1000 }); } } }
      else if (q) { if (!c.lock && q.t >= q.duration * q.lock) { c.lock = true; q.marks.slice(0, 3).forEach((s, n) => note('aim', i, { i: n, ...shapeOf(s) })); } if (q.set && !c.set && c.lock && q.id !== 'brood' && q.id !== 'herdcall' /* HIS HERD: nothing lies on the floor */) { c.set = true; note('set', i, { ...tellSet(e, q), duration: q.duration * 1000 }); } if (!c.go && q.t + 1e-8 >= q.duration) { c.go = true; note('go', i); } }
      if (!e.holds === grips.has(e)) { const v = !e.holds && F.events.find(v => v.type === 'loose' && v.from === e); e.holds ? grips.add(e) : grips.delete(e); note('grip', i, { on: e.holds ? 1 : v?.how === 'dodge' ? 2 : 0 }); }
      for (const s of e.lies || []) if (!floors.has(s)) { floors.set(s, { i, n: laid = (laid + 1) % 64 }); note('lies', i, { i: laid, element: s.element, sign: (s.at - s.t) * 1000, life: s.life < 60 ? s.life * 1000 : 0, speed: s.mid ? actsOf(e)?.arena.speed : 0, round: s.mid ? actsOf(e)?.arena.round : 0, mx: s.mid?.x || 0, mz: s.mid?.z || 0, way: wrap(s.way || 0), ...shapeOf(s), reach: s.reach || 0, every: (s.every || 0) * 1000 }); }
    });
  }
  function sample() { // where everybody in it is now; only what changed, and the last place before it began to move
    const F = A.F, t = Math.round(clock()), h = F.hero, a = h.action; let m = 0; if (h.dodge > 0) m |= HERO.dodge; if (h.hover > 0) m |= HERO.hover; if (h.hidden) m |= HERO.hidden; if (h.rage) m |= HERO.rage; if (a?.kind === 'channel') m |= HERO.channel; if (h.ward) m |= HERO.ward; if (h.still) m |= HERO.still;
    const you = [t, share(h.hp, h.max), share(h.shield, h.max), m, foes.indexOf(F.target)]; if (!old || you.some((v, i) => i && v !== old[i])) hero.push(old = you); if (hero.length > 24) hero.shift();
    foes.forEach((e, i) => {
      let f = 0; for (const k in FOE) if (e[k] > 0) f |= FOE[k]; if (e.duel?.state === 'kneel') f |= FOE.broken; /* DUEL */ const q = [t, i, r(e.x, 100), r(e.y, 100), r(e.z, 100), r(wrap(e.yaw || 0), 100), r(e.lift, 100), share(e.hp, e.max), f], b = last[i];
      if (b && Math.hypot(q[2] - b[2], q[3] + q[6] - b[3] - b[6], q[4] - b[4]) < 0.04 && Math.abs(wrap(q[5] - b[5])) < 0.1 && q[7] === b[7] && q[8] === b[8]) { held[i] = q; return; }
      if (held[i] && b && t - held[i][0] < 1200) rows.push(held[i]); held[i] = null; rows.push(last[i] = q);
    }); while (rows.length > 60) rows.shift(); brood.push(...packSmall(F, small, t)); while (brood.length > 60) brood.shift();
  }
  function body(all) { if (all) { last.length = held.length = 0; small.clear(); old = null; sample(); } const o = { n: A.n, k: KINDS.indexOf(A.kind) }; if (A.group) o.g = A.group; if (all && A.hunt) o.t = A.hunt; if (all) o.b = [Math.round(A.at), foes.map(e => [String(e.id).slice(0, 40), e.species, e.stage ? 1 : 0, Math.min(99, Math.max(1, Math.round(e.level || 1))), (e.boss ? 1 : 0) | (e.echo || e.id === 'echo' ? 2 : 0) | (e.leads ? 4 : 0)])]; if (hero.length) o.h = hero.slice(); if (rows.length) o.e = rows.slice(); if (brood.length) o.m = brood.slice(); if (ev.length) o.v = ev.slice(); return o; }
  let gap = 0, sent = null; const beaten = []; // [id, when]: what you beat a moment ago, for who comes now: it is away for him as well
  return {
    get fighting() { return !!A; },
    wear(s) { gear = packGear(s?.hero); mates = packMates(s); great = painted(s?.hero?.skills); guest = word(s?.tales?.guest?.id); const q = s?.tales?.snow; ice = q?.until > Date.now() ? [q.until, q.base] : null; const r = s?.tales?.rose; wood = r?.until > Date.now() ? [r.until, r.base] : null; }, doing(what, anim) { what = word(what); anim = word(anim); if (what === doing[0] && anim === doing[1]) return; doing = [what, anim, Math.round(clock())]; fresh = true; },
    watch(tale, fell = false) {
      const F = tale?.F || null, kind = KINDS.includes(tale?.kind) ? tale.kind : 'wild'; if (A && (A.F !== F || A.kind !== 'air' && !tale.on)) { if (F === A.F && F.frame !== seen) { seen = F.frame; events(F); } if (F === A.F) sample(); finish(F === A.F && ENDS.includes({ escape: 'away' }[F.result] || F.result) ? { escape: 'away' }[F.result] || F.result : fell ? 'fall' : 'away'); }
      if (!F || F.result && tale.on && !A) return; if (!A) { if (tale.on) { begin(F, kind, tale.group, tale.hunt); seen = -1; } else if (F.hero.action && F.hero.action !== act) { begin(F, 'air'); seen = -1; } else return; }
      if (F.frame === seen) return; seen = F.frame; if (A.kind !== 'air') join(F); events(F); if (F.result && tale.on) { sample(); finish({ escape: 'away' }[F.result] || F.result); }
    },
    mirror(ms) { three = ms > 0 ? [Math.round(clock()), Math.round(clock() + Math.min(ms, 60000))] : three && [Math.round(clock()), 0]; news = !!three; }, // MIRROR: from when, until when, in the clock of the places
    // for together.js
    start(f) { clock = f; three = null; news = false; brood.length = ev.length = rows.length = hero.length = end.length = held.length = last.length = 0; old = null; wild = {}; gap = -1e9; fresh = true; doing[2] = 0; if (A) { A.at = 0; A.told = A.sent = -1e9; A.said = false; } }, renew() { if (A) A.told = -1e9; },
    get dress() { return JSON.stringify([gear, mates, guest, great, ...(ice || []), ...(wood || [])]); }, hi: () => { const t = Date.now(), B = beaten.filter(q => t - q[1] < BEATEN).slice(-8), b = B.map(q => q[0]); return { e: gear, m: mates, d: doing, ...(b.length && { b, bt: B.map(q => q[2]) }), ...(great.length && { g: great }), ...(guest ? { u: guest } : {}), ...(three?.[1] > clock() ? { c: three } : {}), ...(ice && { z: ice }), ...(wood && { o: wood }) }; /* u: the princess who walks with you (guest.js) */ }, beat(id, hunt = '') { beaten.push([String(id).slice(0, 40), Date.now(), ticket(hunt)]); if (beaten.length > 8) beaten.shift(); },
    tick(period) { if (!A) return later = null; const t = clock(); while (later?.list.length && later.list[0].at * 1000 <= t - later.at) spelled(later.list.shift().ev); if (t - gap >= (period > 1000 ? 480 : 230)) { gap = t; sample(); } },
    get waits() { return fresh || news || end.length > 0 || !!A && (hero.length + rows.length + brood.length + ev.length > 0 || clock() - Math.max(A.told, A.sent) > 1500); },
    show() { // what goes along with this message; sent() when it is really gone
      sent = {}; if (fresh) sent.d = doing; if (news) sent.c = three; const f = end.map(e => ({ ...(e.f || { n: e.n, k: KINDS.indexOf(e.k) }), z: e.z }));
      if (A) f.push(body(!A.said || clock() - A.told >= TOLD)); if (f.length) sent.f = f; return sent;
    },
    sent() { if (!sent) return; if (sent.d) fresh = false; if (sent.c === three) news = false; for (const e of end) { e.times--; e.f = null; } while (end[0]?.times <= 0) end.shift(); if (A) { if (sent.f?.at(-1).b) A.told = clock(); A.sent = clock(); hero.length = rows.length = brood.length = ev.length = 0; A.said = true; } sent = null; },
    quiet() { if (!A) { end.length = 0; fresh = news = false; } hero.length = rows.length = brood.length = ev.length = 0; old = null; last.length = held.length = 0; if (A) { A.told = -1e9; A.said = false; } }, // nobody is there
  };
}

// ------------------------------------------------------------ hearing
// createTale() belongs to one person. .hear(f, now, period) takes in what came; .at(when, now) -> what there is to see at that moment of his clock, or null:
//   { n, kind, group ('' or the name of a fight that several people share: room for later, tale.group), since, over: null | how, hero: { life, shield, dodge, hover, hidden, rage, channel, ward, still, target }, foes: [{ i, id, species, stage, level, boss, echo, leads,
//     x, y, z, yaw, lift, life (0..1), stun, broken, open, shield, frost, burn, shock, wet, poison, slow, cue }], events: what happened since you asked last }
//   cue: { id, move, element, duration, lock, t (s, as in combat/rt_threats.js), light, side, yaw, marks: [shape], gone } or null; an event is what SAY says, with foe: the animal
// The same objects every time: look at them, do not keep them. After the end it stays another 2.5 s (over is set), then it is null.
export function createTale() {
  const L = []; let top = 0, asked = null;
  const cleanFoe = v => { if (!Array.isArray(v) || typeof v[0] !== 'string' || !/^[a-z0-9_.:-]{1,40}$/i.test(v[0]) || !has(BY_ID, v[1])) return null; const level = whole(v[3], 1, 99), f = whole(v[4], 0, 7); return level == null || f == null ? null : { id: v[0], species: v[1], stage: v[2] === 1 ? 1 : 0, level, boss: !!(f & 1), echo: !!(f & 2), leads: !!(f & 4) }; };
  const rowOf = v => { if (!Array.isArray(v) || v.length !== 9) return null; const l = [[0, 1e10], [0, FOES - 1], [-2000, 2000], [-500, 1500], [-2000, 2000], [-4, 4], [-5, 40], [0, 100], [0, 1023]].map(([a, b], i) => num(v[i], a, b)); return l.includes(null) || !Number.isInteger(l[1]) ? null : { t: l[0], i: l[1], x: l[2], y: l[3], z: l[4], yaw: l[5], lift: l[6], life: l[7] / 100, f: l[8] | 0 }; };
  const youOf = v => { if (!Array.isArray(v) || v.length !== 5) return null; const l = [[0, 1e10], [0, 100], [0, 100], [0, 127], [-1, FOES - 1]].map(([a, b], i) => num(v[i], a, b)); return l.includes(null) ? null : { t: l[0], life: l[1] / 100, shield: l[2] / 100, f: l[3] | 0, target: Math.round(l[4]) }; };
  const list = (v, most, f) => (Array.isArray(v) ? v.slice(0, most).map(f).filter(Boolean) : []);
  function step(D, when) {
    const O = D.out; O.events.length = 0; const h = D.hero; while (h.length > 1 && h[1].t <= when) h.shift(); if (h[0]) { const q = h[0]; O.hero.life = q.life; O.hero.shield = q.shield; O.hero.target = q.target; for (const k in HERO) O.hero[k] = !!(q.f & HERO[k]); }
    for (const o of O.foes) {
      const l = D.rows[o.i]; if (!l?.length) continue; while (l.length > 1 && l[1].t <= when) l.shift(); const a = l[0], b = l[1], u = b && when > a.t ? Math.min(1, (when - a.t) / Math.max(1, b.t - a.t)) : 0, far = b ? Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) : 0, k = far > 26 * (b ? b.t - a.t : 0) / 1000 + 3 ? (u > 0.5 ? 1 : 0) : u, m = u > 0.5 ? b : a;
      o.seen = true; for (const c of ['x', 'y', 'z', 'lift']) o[c] = b ? a[c] + (b[c] - a[c]) * k : a[c]; o.yaw = b ? wrap(a.yaw + wrap(b.yaw - a.yaw) * k) : a.yaw; o.life = m.life; for (const c in FOE) o[c] = !!(m.f & FOE[c]);
    }
    while (D.ev.length && D.ev[0].t <= when) {
      const e = D.ev.shift(), o = e.who < 0 ? null : O.foes[e.who]; if (e.who >= 0 && !o) continue; e.foe = o;
      if (e.type === 'warn') o.cue = { id: e.id, move: e.move, element: e.element, duration: e.duration / 1000, lock: e.duration ? e.lock / e.duration : 0, light: !!e.light, side: e.side, yaw: e.yaw, n: e.n, marks: [drawn(e)], at: e.t, t: 0, gone: false, last: 0 }; else if (e.type === 'gaps') { if (o.cue) { o.cue.last = e.last / 1000; Object.assign(o.cue.marks[0], { move: o.cue.move, element: o.cue.element, gap: { n: e.n, yaw: e.yaw, angle: e.angle }, from: e.yaw, turn: e.turn }); } } else if (e.type === 'lies') { o.lies = o.lies.filter(s => s.i !== e.i).slice(-7); o.lies.push({ ...drawn(e), i: e.i, id: e.reach ? 'swing' : e.round ? 'cloud' : 'floor', reach: e.reach, every: e.every / 1000, mid: { x: e.mx, y: e.y, z: e.mz }, lies: true, element: e.element, born: e.t, at: Math.max(.01, e.sign / 1000), life: e.life ? e.life / 1000 : Infinity, t: 0, progress: 0, started: false, way: e.way, speed: e.speed, round: e.round, mx: e.mx, mz: e.mz }); } else if (e.type === 'set') { if (o.cue) { const l = marksOf(o.cue.id, { ...e, duration: e.duration / 1000 }); if (l) { o.cue.marks = l; o.cue.set = true; o.cue.at = e.t - o.cue.lock * o.cue.duration * 1000; /* his phone may run behind the clock: from here it counts again */ if (!l[0].gap) o.cue.yaw = e.yaw; } } } else if (e.type === 'grip') o.holds = e.on === 1 ? { t: 0, at: e.t } : null; else if (e.type === 'gone') o.lies = o.lies.filter(s => s.i !== e.i); else if (e.type === 'aim') { if (o.cue && e.i <= o.cue.marks.length && !o.cue.set) { o.cue.marks[e.i] = e.i || !o.cue.marks[0].gap ? drawn(e) : { ...o.cue.marks[0], ...drawn(e) }; if (!e.i) o.cue.yaw = e.yaw; } } else if (e.type === 'go') { if (o.cue) { o.cue.gone = true; if (o.cue.set) o.cue.at = e.t - o.cue.duration * 1000; } } else if (['calm', 'break', 'down', 'death'].includes(e.type)) { if (o.cue) o.cue.over = e.type; o.cue = null; }
      if (when - e.t < STALE || e.type === 'death' /* LOST: that it is beaten is never too old to be told: your page may have stood still for a while */) O.events.push(e);
    }
    for (const o of O.foes) if (o.cue) { o.cue.t = (when - o.cue.at) / 1000; const s = o.cue.marks[0], on = o.cue.t - o.cue.duration; if (s.turn && on > 0) s.gap.yaw = wrap(s.from + s.turn * Math.min(on, o.cue.last)); if (on > 2.5 + o.cue.last) o.cue = null; }
    for (const o of O.foes) if (o.holds) { o.holds.t = (when - o.holds.at) / 1000; if (o.holds.t > 6 || !o.life) o.holds = null; } if (D.z && when >= D.z.t) O.small.length = 0; else smallAt(D.small, when, O.small);
    for (const o of O.foes) if (o.lies.length) o.lies = !o.life || D.z && when >= D.z.t ? [] : o.lies.filter(s => { s.t = Math.max(0, (when - s.born) / 1000); s.progress = Math.min(1, s.t / s.at); s.started = s.t >= s.at; if (s.reach && s.every) { const q = swung(s); s.x = q.x; s.z = q.z; } else if (s.round) { const a = s.way + s.speed * s.t; s.x = s.mx + Math.sin(a) * s.round; s.z = s.mz + Math.cos(a) * s.round; } return s.t < s.at + s.life; });
    return O;
  }
  return {
    hear(f, now, period = 250) {
      if (!isObj(f)) return; const n = whole(f.n, 1, 1e6), kind = KINDS[whole(f.k, 0, KINDS.length - 1)]; if (n == null || !kind || n < top) return; let D = L.find(q => q.n === n);
      if (!D) { if (!Array.isArray(f.b) || L.some(q => q.n > n)) return; const since = num(f.b[0], 0, 1e10); if (since == null) return; if (L.length > 2) L.shift(); D = { n, rows: [], small: new Map(), hero: [], ev: [], z: null, heard: now, silent: SILENT, out: { n, kind, group: word(f.g), hunt: ticket(f.t), since, over: null, hero: { life: 1, shield: 0, target: -1 }, foes: [], small: [], events: [] } }; for (const k in HERO) D.out.hero[k] = false; L.push(D); top = n; }
      D.heard = now; D.silent = Math.max(SILENT, 3 * period); if (Array.isArray(f.b) && Array.isArray(f.b[1])) f.b[1].slice(0, FOES).forEach((v, i) => { if (i !== D.out.foes.length) return; const q = cleanFoe(v); if (q) D.out.foes.push({ i, ...q, x: 0, y: 0, z: 0, yaw: 0, lift: 0, life: 1, seen: false, cue: null, holds: null, lies: [] }); });
      for (const q of list(f.h, 30, youOf)) if (q.t > (D.hero.at(-1)?.t ?? -1)) D.hero.push(q); for (const q of list(f.e, 80, rowOf)) { const l = D.rows[q.i] ||= []; if (q.t > (l.at(-1)?.t ?? -1)) l.push(q); while (l.length > 40) l.shift(); }
      for (const q of list(f.m, 60, cleanSmall)) { let l = D.small.get(q.i); if (!l) { if (D.small.size >= 12) continue; D.small.set(q.i, l = []); } if (q.t > (l.at(-1)?.t ?? -1)) l.push(q); while (l.length > 20) l.shift(); }
      for (const e of list(f.v, 60, unpackEvent)) if (e.t >= (D.ev.at(-1)?.t ?? D.past ?? 0)) { D.ev.push(e); D.past = e.t; } while (D.hero.length > 60) D.hero.shift(); while (D.ev.length > 150) D.ev.shift();
      if (Array.isArray(f.z) && !D.z) { const t = num(f.z[0], 0, 1e10), how = ENDS[whole(f.z[1], 0, ENDS.length - 1)]; if (t != null && how) D.z = { t, how }; }
    },
    at(when, now) {
      if (now - asked > 1000 && asked != null) for (const D of L) D.heard += now - asked; asked = now; // LOST: your own page stood still. That was not his silence: what he said meanwhile is still waiting to be read
      for (;;) {
        const D = L[0]; if (!D) return null; if (!D.z && now - D.heard > D.silent) D.z = { t: when, how: 'gone' }; if (when < D.out.since) return null; // it has not begun yet, as far as you can see
        if (D.z && when >= D.z.t && D.told /* LOST: its end is told once at least */ && (when - D.z.t > 2500 || L[1] && when >= L[1].out.since)) { L.shift(); continue; }
        const O = step(D, when); O.over = D.z && when >= D.z.t ? D.z.how : null; D.told = !!O.over; return O;
      }
    },
    // TOGETHER: what he has beaten as far as the line knows, also when the picture is not there yet (it runs a third of a second behind): -> [{ foe, first, hunt, kind }]
    get felled() { const l = []; for (const D of L) if (D.out.hunt) for (const o of D.out.foes) if (D.z?.how === 'win' || D.ev.some(e => e.type === 'death' && e.who === o.i)) l.push({ foe: o, first: D.out.foes[0], hunt: D.out.hunt, kind: D.out.kind }); return l; },
    clear() { L.length = 0; },
  };
}
// The fight of somebody as you see it now. Once a picture, after P.at(o): it uses the same moment. now: the clock that P was heard on
export const fightOf = (P, now) => P?.tale?.at(P.track.when, now) || null;

// What somebody does besides walking and fighting. It is heard a little before you see him do it
const does = (P, d) => { if (P.doing && d.since === P.doing.since && d.what === P.doing.what && d.anim === P.doing.anim) return; P.did = P.doing || null; P.doing = d; };
export function doingOf(P) { const when = P.track.when, d = P.doing && P.doing.since > when && P.did ? P.did : P.doing; return d ? { ...d, for: Math.max(0, when - d.since) } : { what: '', anim: '', since: 0, for: 0 }; }

// Riding is said as what you do: 'ride.<species>'. It has to be the one that walks with him, grown and with a back to sit on; else he goes on foot
export const RIDE = 'ride.';
export const rides = P => { const m = P.mates?.[0]; return !!rideOf(m) && P.tale && P.track ? doingOf(P).what === RIDE + m.species : false; };

// his palace of ice (rules/snow.js): until when it stands and when its film began, both ms. A day at most, and not from the future (five minutes of room for a clock that is wrong); anything else is nothing
export const cleanCastle = (z, now = Date.now()) => (Array.isArray(z) && z.length === 2 && z.every(Number.isSafeInteger) && z[0] > now && z[0] <= now + 86_700_000 && z[1] <= now + 300_000 && z[1] >= now - 86_700_000 ? [z[0], z[1]] : null);
// MIRROR: his three copies after a fight. -> [from, until] in his clock, or null
export const cleanThree = v => { if (!Array.isArray(v) || v.length !== 2) return null; const a = num(v[0], 0, 1e10), b = num(v[1], 0, 1e10); return a == null || b == null || b > a + 60000 ? null : [a, b]; };
export const threeOf = P => { const when = P.track?.when ?? 0, q = P.three; if (!q) return 0; const v = q[0] > when ? P.threes : q; return v && when >= v[0] && when < v[1] ? v[1] - when : 0; }; // ms they still have, as you see him now
const three = (P, v) => { const q = cleanThree(v); if (!q || P.three && q[0] < P.three[0]) return; P.threes = P.three || null; P.three = q; };

// ------------------------------------------------------------ for together.js: what came in with a greeting or with the steps
export function meet(P, m) { const was = JSON.stringify([P.gear, P.mates, P.guest || '']); P.tale ||= createTale(); P.gear = cleanGear(m.e); P.mates = cleanMates(m.m); P.guest = word(m.u); P.great = painted(m.g); P.castle = cleanCastle(m.z); P.rose = cleanCastle(m.o)?.[0] || 0; /* the Hundred-Year Night: his forest is awake until then */ if (Array.isArray(m.b)) { const l = m.b.slice(0, 8).map((id, i) => [id, ticket(m.bt?.[i])]).filter(([id]) => typeof id === 'string' && /^(?!t_)[a-z0-9_.:-]{1,40}$/i.test(id)); P.beaten = l.map(q => q[0]); P.beatenBy = Object.fromEntries(l.filter(q => q[1])); } const d = cleanDoing(m.d); if (d) does(P, d); else P.doing ||= { what: '', anim: '', since: 0 }; if (m.c) three(P, m.c); return JSON.stringify([P.gear, P.mates, P.guest]) !== was; } // true: something else on, or somebody else along
export function hear(P, m, now, period) { if (m.d !== undefined) { const d = cleanDoing(m.d); if (d) does(P, d); } if (m.c) three(P, m.c); if (!Array.isArray(m.f)) return;
  P.room = Math.min(12, (P.room ?? 12) + (now - (P.spoke ?? now)) / 120); P.spoke = now; if (P.room < 1) return; P.room--; for (const f of m.f.slice(0, 4)) P.tale?.hear(f, now, period); // a phone that shouts is not heard; a line that stood still may bring a few at once
}
