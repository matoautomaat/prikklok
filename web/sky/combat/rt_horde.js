// THE HUNDRED WICKS: the crowd. When who arrives, who may strike, when a hall is clear. Only runs when F.horde stands: hunts and
// giants never come here. No clock, no picture, no F.rand for waves and drops: the service plays the same recording again.
//
// ---- AGREEMENT between rules (R) and monsters (M). Change it only together. -------------------------------------------------
// TICKET, made by echo/rules/wicks.js, read by profile_wicks.js:
//   { version, map, seed, kind: 'arena'|'dungeon'|'boss', stage, hall, plan, load: { alive, busy, total, helpers },
//     waves: [{ at, chamber, total, kinds: [[id, weight], ...], elite: [{ id, props: ['smoulder'|'dome'|'toll'] }] }],
//     life: { small, other, elite, boss }, expect, stats, hp, charge, run }
//   at: seconds after the hall (dungeon: after its chamber) begins. expect: the life a player has at this stage; "8%" is 8% of that.
//   life: the life of a small one; other = how many times the life in KINDS counts; elite and boss: their whole life.
// RT_DEMONS.JS (M). F.horde.expect * share = damage.
//   KINDS[id] = { role: 'small'|'other'|'elite'|'boss', points: 1|2|3, far: bool, life, speed, r, keep }
//       points: attack points, 3 = heavy. far: strikes from far away. life: with small ones 1, else its life in stage 1.
//       r: half its width in metres. keep: how far from you it likes to stand.
//   think(F, e)   one demon that is NOT in a blow, once a step. It walks and begins its blow itself. It has already been turned to you,
//                 its rest has been counted down, and e.near (metres to you) and e.sees are fresh. Where to stand: F.horde.place(e).
//   blow(F, e)    the same while e.blow stands (any object of yours). Put it to null when the blow is over: the points go back by themselves.
//   fall(F, e)    once, in the step in which it falls (blister: burst). Not needed for cinder and other gifts.
//   A mark on the floor is an entry of F.warnings as rt_threats.js makes them: { source: e, element, move, damage, progress, locked, at,
//   kind: 'disc'|'lane'|'cone'|'ring', x, y, z, range, ... }; harm with hurt(F, mark) of rt_hits.js.
// RT_DEMON_BOSS.JS (M).
//   bossStep(F, e)          instead of think and blow for a boss
//   worth(e)                how many times a blow counts now (open: 1.5; untouchable: 0)
//   border(F, e, amount)    how much of a blow may still go off his life: what goes beyond the border of a phase is lost
// WHAT R GIVES (F.horde):
//   ask(e, points, heavy, far)  before a blow. true: go; the points stay with e until e.blow is null, or it falls or is stunned
//   call(kind, places)          helpers stand up at places [{ x, z }], at most load.helpers alive, with one blow of life. -> how many came
//   place(e)                    { x, z } where it should walk to in the ring round you
//   alive, left, fallen, clear (time of the last kill or 0), fury (0, 1, 2), stage, expect, half (half the hall), at (its middle)
// A newcomer has e.born > 0 (seconds left): it cannot hit or be hit and think is not called.
// EVENTS that M draws. Each has type, x, y, z and:
//   arrive { list: [{ id, x, z }], time }  a clump glows in the floor; it stands up after `time` seconds
//   burst  { range, element, power }       a circle that goes off: cinder, blister
//   ring   { range, element }              a ring that runs out to range
//   gift   { id, rank, shape, to }         a gift works (shape: the same shapes as warnings; to: a body or null)
//   union  { id }                          two gifts became one
//   drop   { item: { slot, id, q }, n }    a column of light; take { n, item } it is picked up
//   clear  {}  chest { open }  door { i, sign }  the quiet part
//   phase  { from, phase }  arena { change }  open { from, seconds }  the boss
// Lasting things the picture reads every frame instead: F.horde.glow (clumps to come), F.gifts.candles, F.horde.drops, F.horde.doors, F.horde.chest.
// IDS: wickimp wickblister wickcantor wickslag wicktoller wicklamp wickpurse (wickwarden wicktwin wickkite) knell ozmarel vhorrak vesper
// -----------------------------------------------------------------------------------------------------------------------------
