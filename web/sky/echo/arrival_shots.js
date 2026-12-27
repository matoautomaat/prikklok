// THE ARRIVAL FILMS: what you see when you enter a land. One table per land; the player is arrival.js. Every place is asked from the land itself by its name, so a new look
// of the land keeps its film, as long as the names are there.
//   LANDS[land] = { key: where save.films remembers it, title, line: [English, Chinese], bosses: [ids], enter(C), way(X), places(C), first: [SHOT], later: [SHOT] }
//     sound: [the first film, a later one]           its own sound, one file each: assets/arrival/<name>.mp3, mixed to the times of the shots (art/sky/arrival_sound); after another cut or length: mix again
//     inward(C, me) -> the yaw of your two steps at the end (left out: the way you look)
//     enter(C) -> { armed(me), near(me), here(me) }      armed: you were outside; near: fetch what it needs; here: you walk in now
//     way(X)   -> { ready, lens } | null                 the drawn place: is it there, and where the lens is (its fires burn there, what lies behind you rests)
//   SHOT = { s: seconds, keys: [[eye, look, fov], ...], title?, boss?, walk?, home?, side? }          a hard cut between two, a soft way through the keys within one
//     eye, look = [name of a place, ahead, up, left] in metres of the way that place looks. A boss: in heights of the boss, so a small and a great one fill the picture alike
//     each piece of the place shows only that piece: the keep stands in the title, not again behind the lava, the bridge and the towers
//     boss: that one stands there, with its name and level (side 'r': on the right); lamp: [ahead, up, left, power] a warm light beside it, glow: its own fire burns harder; rim: [r, g, b, how much] the light of the fire along its edge, for a dark one      home: it ends as the lens of every day, behind you      walk: from so many seconds on you walk in
import { GIANT } from './rules/giants.js';
const { PI, abs, sin, cos } = Math;
export const at = (P, [name, ahead, up, left]) => { const q = P[name], k = q.h || 1, s = sin(q.yaw), c = cos(q.yaw); return [q.x + (s * ahead + c * left) * k, q.y + up * k, q.z + (c * ahead - s * left) * k]; };
export const long = shots => shots.reduce((n, s) => n + s.s, 0);

// ---- THE CASTLE: its film is that of the Demon Castle, and you enter that over the pier, on foot. Not at the harbour: there you are still on a green island, and the ones who
// wait for you are far away behind the haze. At the pier you leave the grass, the iron gate stands before you, nobody can reach you yet, and all of the place is already there.
const bosses = C => Object.fromEntries((C.guards || []).filter(g => GIANT[g.id]?.demon).map(g => [g.id, { x: g.x, y: g.y, z: g.z, yaw: g.yaw, h: GIANT[g.id].h || GIANT[g.id].size || 5 }]));
const wide = [[['keep', 116, 40, -44], ['keep', 0, 10, 4], 50], [['keep', 92, 33, -40], ['keep', 0, 10, 3], 50], [['keep', 67, 16, -35], ['keep', 0, 13, 0], 52]];
// back over the gate, looking down on the stone before it, and there you walk: in that moment no sky is in the picture, and the friendly lands take their places again (arrival.js, back)
const home = [[['gate', 30, 19, 0], ['keep', 0, 16, 0], 50], [['gate', 7, 26, 0], ['gate', 31, 0, 0], 52], [['gate', -13, 17, 0], ['gate', 5, 0, 0], 54]];
const castle = {
  key: 'castle.demon', title: ['The Demon Castle', '魔王城'], line: ['Four lords wait above the lava', '四位魔主，守在熔岩之上'], bosses: ['knell', 'ozmarel', 'vhorrak', 'vesper'], sound: ['demon', 'demon_short'],
  inward: (C, me) => { const { gate } = C.demon; return Math.atan2(gate.x - 4 - me.x, gate.z - me.z); }, // the way your two steps go: through the middle of the gate
  enter: C => { const { gate, foot } = C.demon; return { armed: me => me.x > foot.x - 1 && me.x < foot.x + 60 && me.y < 40, near: me => me.x < foot.x + 31 && me.y < 40, here: me => me.x < gate.x + 11 && me.x > gate.x + 2 && abs(me.z - gate.z) < 6 && abs(me.y - gate.y) < 2 }; },
  way: X => X.parts.resto?.demon?.way || null, lord: (X, id) => X.parts.resto?.keep?.lords?.get(id) || null,
  places: C => { const { gate, KEEP, LAKE, LAVA, parts } = C.demon, b = parts.filter(q => q.what === 'walk' && q.s.y < 0 && q.s.hz > q.s.hx).sort((a, b) => b.s.hz - a.s.hz)[0].s; /* the long stone bridge just above the lava */ return { bridge: { x: b.x, y: LAVA, z: b.z, yaw: 0 }, gate: { ...gate, yaw: -PI / 2 }, keep: { x: KEEP.x, y: LAVA, z: KEEP.z, yaw: PI / 2 }, lake: { x: LAKE.x, y: LAVA, z: LAKE.z, yaw: -PI / 2 }, ...bosses(C) }; },
  first: [
    { s: 3.4, title: true, keys: wide },
    { s: 1.1, keys: [[['lake', -2, 1.7, 34], ['lake', -26, .2, 66], 56], [['lake', -20, 1.5, 51], ['lake', -40, .4, 86], 56]] }, // low and fast over the lava, to the black spikes at its shore
    { s: 1.1, keys: [[['bridge', 4, 1.8, -13.6], ['bridge', .5, 3.8, 0], 52], [['bridge', 3, 2.2, -10], ['bridge', -.8, 4, 0], 52]] }, // the bridge, from beside and below: its pillars stand in the fire
    { s: 1.2, keys: [[['keep', -29, 28, -24], ['keep', -19, 44, -12], 54], [['keep', -35, 46, -20], ['keep', -18, 45, -9], 52]] }, // up along the towers, high above the roof and its horns
    { s: 1.5, boss: 'knell', lamp: [.6, .75, .35, 1.3], keys: [[['knell', 1.15, .07, .42], ['knell', .1, .14, .03], 46], [['knell', 1.18, .08, .3], ['knell', .05, .36, .01], 46], [['knell', 1.22, .1, .18], ['knell', 0, .63, 0], 46]] }, // from the feet up: they come first, then all of him above you
    { s: 1.6, boss: 'ozmarel', lamp: [.75, 1, .5, 1.3], keys: [[['ozmarel', -.84, 1.14, .66], ['ozmarel', 1.2, .66, 0], 45], [['ozmarel', -.12, 1.06, 1.06], ['ozmarel', .1, .84, .1], 43], [['ozmarel', .8, .9, .82], ['ozmarel', .13, .87, -.07], 42]] }, // over the shoulder, and round to the face
    { s: 1.5, boss: 'vhorrak', side: 'r', glow: 1.3, rim: [1, .3, .06, .7], lamp: [.62, .75, -.7, 12], keys: [[['vhorrak', .55, .4, -1.5], ['vhorrak', .26, .6, -.05], 46], [['vhorrak', 1.25, .5, -.8], ['vhorrak', .34, .62, .12], 46]] }, // from the side, round to where his teeth burn
    { s: 1.55, boss: 'vesper', side: 'r', gaze: true, lamp: [.8, .8, -.5, .8], keys: [[['vesper', .95, 1.02, .3], ['vesper', 0, .84, 0], 38], [['vesper', .66, .96, .08], ['vesper', 0, .88, 0], 34]] }, // close, at the eyes
    { s: 2.7, home: true, walk: 1.45, keys: home },
  ],
  later: [{ s: 2.5, title: true, keys: wide.slice(1) }, { s: 2.2, home: true, walk: 1.1, keys: home }],
};
export const LANDS = { castle };
