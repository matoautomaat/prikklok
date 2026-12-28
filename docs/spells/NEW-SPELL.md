# A new spell, from its own files

Five small lists, one line in each. Nothing else has to change: the set, the save, the server, the recording of a fight, the
buttons and the book read these lists.

| What | Your file | One line in |
|---|---|---|
| numbers, words, class, level | (in the list itself: one script with the first picture, not ten) | `web/sky/echo/rules/spells_more.js` |
| what it does | `web/sky/combat/rt_does_<name>.js` | `web/sky/combat/rt_more.js` |
| how it looks (and the pose) | `web/sky/combat/view_more_<name>.js` | `web/sky/combat/view_spells_more.js` |
| its sign on the button | (in the list itself) | `web/sky/combat/glyph_spells_more.js` |
| its sound (may wait) | `web/sky/combat/sound_more_<name>.js` | `web/sky/combat/sound_spells_more.js` |

Numbers 47 to 61, 64, 65 and 66 are taken; **62 and 63 are never a spell** (`ORDERS`: what you tell your companion). The next free number is 67: raise `LAST` in
`web/sky/echo/rules/spells.js` with it. The recording of a fight keeps a spell in seven bits (`WIDE` in `combat/profile_codec.js`, tape `5`), so 127 is the highest;
beyond that the recording needs a new `TAPE`. Give a number once and never use it again for something else.

A change of the rules changes `HUNT_VERSION` (`copy.mjs` does it). A fight that was begun before it gets the usual "The game was updated" and costs nothing; the version is looked
at before the recording is read, so a new `TAPE` needs nothing extra.

These small lists do not follow by themselves; without the first three a test fails:
| For | Where |
|---|---|
| its place in the book (four or five in a row) | `GRID` in `web/sky/echo/skills.js` |
| ten words at most, English and Chinese | `SHORT` in `web/sky/echo/skill_says.js` |
| an ultimate: its blows in the finishing film | `BLOWS` in `web/sky/combat/rt_finale.js` (the film itself: `finale_<number>.js`) |
| who may carry it, which branch | `CARRIES`, `BRANCHES` in `web/sky/echo/rules/spells.js` |
| the camera, the example in the book, its plain colour | `spell_scene.js`, `stage_shows.js`, `own_colour.js` in `web/sky/combat/` |
| what a friend sees | `FORM` in `web/sky/echo/mates_magic.js` |
| many small blows: one number that counts on | `COUNTS` in `web/sky/combat/view_numbers.js` |

An ultimate gets its three charges and "one ultimate in a set" from `class: 'ultimate'`. Measure its strength against the others: `tests/sky/starless.test.mjs` shows how.

## 1. The numbers: one block in `echo/rules/spells_more.js`
```js
{
  id: 47, class: 'basic', opens: 6,             // class: basic, medium or ultimate; opens: the level, 1 to 60
  element: 'wind',                              // lightning fire wind ice gravity shadow light water physical
  name: ['Leaf storm', '飞叶'], text: ['Leaves whirl round you.', '树叶绕身飞旋。'],    // English, Chinese
  ranks: [['3 m', '3 米'], ['3.5 m', '3.5 米'], ['4 m', '4 米'], ['5 m', '5 米']],
  numbers: { wind: 10, busy: 20, reach: [3, 3.5, 4, 5], power: [40, 42, 44, 46], targets: [2, 3, 4, 5] },
},
```
`wind`: ticks before it works, `busy`: ticks before you are free again (60 = 1 s), `breaks`: a blow of this part of your life breaks it
off before it works (0: never), `reach`: 0 or metres. A row of four is rank I to IV. Everything else in `numbers` is for yourself.
That file imports nothing. Do **not** set how fast it charges: that follows from the class (`CHARGE` in `echo/rules/spells.js`; one point for every cut of your own weapon that lands,
1.5 for the third, 2 more for the answer after a perfect dodge, 3 for the perfect dodge itself; a spell charges nothing).

- **basic**: small and quick, up to three uses wait for you. Power about 40 to 55 in all on one body.
- **medium**: one use. About 70 to 100 in all.
- **ultimate**: one use after a long time. About 160 to 220 in all, a real event. It gets a scene of its own before it works; you do nothing for that.
- A blow of the weapon is 14, 16.5 and 25, so every spell is clearly stronger. What a class may give in all counts everything together:
  a spell that also holds, heals or throws gets less power.

## 2. What it does: `combat/rt_does_leaf.js`
The name must begin with `rt_`: only those files are copied to the server.
```js
export default { id: 47, step(F, a, n, s, T) {        // every tick; n = 0, 1, 2 ...; s = your numbers at this rank
  if (n !== s.wind) return;
  T.works(F, a);                                      // exactly once: from here it is used and counts for your rank
  const p = F.player, list = T.within(F, T.disc(p, s.reach), s.targets);
  T.tell(F, 47, 'start', p, { reach: s.reach, targets: list.map(e => e.id) });
  for (const e of list) { T.blow(F, e, 47, s.power, { from: p }); T.send(F, e, 47, T.yawTo(p, e), 1); }
} };
```
Not possible after all (no floor, nobody there)? `T.stop(F)` before `T.works`: then it costs nothing.
Something that goes on after you are free again: `T.field(F, T.disc(p, 2), 'wind', 47, DT, q => { ... }, seconds, DT)`, or keep your own state in
`F.hero.more47` and work on it in `always(F, T)` (every tick of every fight, so begin with `if (!F.hero.more47) return;`). Then write `stays: true` and tell
`'end'` yourself when it is over.

`T`: `works done stop tell blow send within reachable ring field heal hit hold emit sum foesOf alive disc lane spot trace dist yawTo turn clamp even DT`.
It runs again on the server and must give the same fight to the last digit: no clock, no `Math.random` (use `F.rand()`), `sin`/`cos`/`hypot`/`atan2` only through
`import { Math } from './rt_exact.js'`, and what travels by itself is rounded: `q.x = T.even(q.x)`.
Stages: `wind start pulse peak land break end`. `wind` is told for you, `end` too unless `stays`.

## 3. How it looks: `combat/view_more_leaf.js`
`{ ids: [47], make(kit) { return { event(ev, F) {}, step(F, dt, H) {}, clear() {}, dispose() {} }; } }`. Everything through `kit` (`spell_kit.js`: `style board beam ribbon flat hoop stand
fly light tint`) is one thing to draw for all spells together. The pose of the body: `POSE[47] = (row, a, t, tools) => {}`, see `spell_pose.js`.
Sign: `47: ['filled path', 'line path']` on 48 x 48. Without one the button shows the element.

## 4. Afterwards
```sh
node tests/echo/copy.mjs && node art/sky/files.mjs
NODE_PATH=$(npm root -g) node --test tests/sky/spells-more.test.mjs tests/sky/realtime-spells.test.mjs tests/echo/rules.test.mjs
```
`spells-more.test.mjs` tries every spell in the lists by itself: words, class, one use, ends, leaves nobody behind, same fight on the server.
