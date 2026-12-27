# Things to discover: ready building blocks

![eight of the blocks, day and night, on the lowest quality](discover.jpg)
![the smugglers' cave and the sunken shrine, on the lowest quality](discover-large.jpg)

Twenty ideas in three sizes. **Bold** = **built and ready to be laid down** (twelve); the other eight are ideas. The first ten the lead chose are 1, 2, 4, 5, 7, 8, 9, 10, 17 and 18; the birds (3) and the wind harp (6) were made as well and may come later. They give joy by themselves: no list, no timer, no pop-up, no duty. Found is found, for ever.
`r` = the free, flat round piece of ground it needs, in metres. `gives` is once and for ever; "nothing" is on purpose, the thing itself is the present.

## Small (10 to 40 seconds)
| # | block | what happens | r | gives |
|---|---|---|---|---|
| **1** | `bench` a view with a bench | You sit, the lens slowly looks where the bench looks. Stay, and soft notes play along. | 3 | nothing |
| **2** | `nest` tracks that lead to a nest | Little prints in the ground, and at the end a nest. Three chicks look up at you, hop when you come close, and like to be stroked. | 14 long | nothing |
| **3** | `flock` birds that fly up | Forty white birds on the ground. They all go up when you run at them, circle over you and come back when you are calm. | 6 | nothing |
| 11 | `cat` a hidden cat | You hear it before you see it: in a barrel, on a beam, in somebody's hat. It is asleep. It opens one eye. | 1 | nothing |
| 12 | `bottle` a message in a bottle | Two sentences from somebody who sat here too. The next bottle, in another land, is the answer. | 1 | the letter |
| 13 | `scarecrow` that is not where it was | It stands still as long as you look at it. | 5 | a small laugh |
| 14 | `stones` a stack of stones | Every traveller lays one on top. Yours stays, and those of your friends too. | 2 | nothing |

## Middle (half a minute to 2 minutes)
| # | block | what happens | r | gives |
|---|---|---|---|---|
| **4** | `cave` a cave with light and an echo | Dark, one shaft of light, crystals. Knock on a crystal and the cave sings it back, lower and later. Three in a row and the whole roof lights up like stars. | 11 | crystals |
| **5** | `wreck` a stranded boat to climb | Up the slanted deck, from yard to yard, into the crow's nest with its little chest. You may take the wheel. The ship's log says how it came here. | 9 | log + stone |
| **6** | `harp` a wind harp | A big arch with strings. It plays when the wind blows, when you walk through it, and when you pluck it. | 5 | nothing |
| **7** | `ruin` a picture puzzle | Three stones that turn, with a sun, a fish and a mountain. What is right you see on the door behind them, from left to right. The door sinks into the ground. | 8 | stone |
| **8** | `spring` a hot spring | Steam, a stone lantern, towels, and two seats in the water. | 5 | nothing |
| **9** | `gate` a shortcut that opens from the other side | A barred door in a wall. Walk round, lift the bar, and it is open for ever. Its walls are 2.5 m high: who jumps twice gets over, so set it between rocks. | 5.5 | the shortcut |
| 15 | `slide` a rope slide | Hang on, and fly over everything you walked past. | 2 ends | the ride |
| 16 | `pedlar` a merchant who is each time elsewhere | One lamp in the distance. Trades one odd thing for a story. | 4 | a story |

## Large (2 to 4 minutes)
| # | block | what happens | r | gives |
|---|---|---|---|---|
| **10** | `tree` a tree you climb from inside | A room between the roots with somebody's tea on the table, a stair of mushrooms round the outside, a balcony with a bench. | 7 | story + stone |
| **17** | `shrine` a sunken shrine | A round pool with a stair up to its rim. Three bells let the water sink, step by step; in every step stands the next bell. Each step shows more of who sleeps down there. You wade, you never drown. For Bellwater. | 10 | crystals + stone |
| **18** | `den` a smugglers' cave | Two ways in, a boat with a chest high on a rope, and a wall that sways in the draught: it is only a curtain. Behind it is the winch that lets the boat down. For Ebbstone Coast. | 10.5 | dumplings + stone |
| 19 | `bridge` a bridge you repair together | Four planks lie around it. Alone you can do it too, with two it is faster and funnier. | 14 long | the crossing |
| 20 | `bell` a bell without a clapper | You see it high up; the clapper lies somewhere else in the land. When it rings, the whole land hears it. | 5 | the sound |

## Already in the game, so not made again
Lucky cats and big chests (`echo/finds.js`), sliding rocks (`echo/trials.js`), stones that sing a tune (`echo/wonders.js`), temples, the sleeping hill, the falling star.

## Where they stand now
![six of them, walked to by touch on the lowest quality](discover-lands.jpg)

| land | what | the ones you have to look for |
|---|---|---|
| Home isles (7) | hollow tree, sky ship, hot spring, singing cave, nest, bench, wind harp | the tree, the ship, the spring and the cave each have a new little isle of their own; the bench is on the highest little isle, by the tea table: ride the water that flows up and glide over; the harp stands above the falls |
| Haunted house (8) | cave, ruin, hollow tree, nest, harp, bench, birds, hot spring | all in the garden, none in the house |
| Giants' mountain (6) | nest, hot spring, birds at the foot; two benches and a harp at the resting places of the path | nothing on the climbing faces |
| Sky castle (8) | cave, hollow tree, sky ship, bench, harp, hot spring, nest, birds | the ship lies behind the castle |

Nothing stands in Bellwater, Ebbstone Coast, the demon castle or the park. No sunken shrine, smugglers' cave or gate was laid down: these lands have no room for the first two that is not a fighting ground, and no wall where a gate is a real short cut.
What `tests/sky/discover.test.mjs` keeps watch over: 6 to 10 in a land, level ground, away from monsters, guards, animals, finds and chests, not in a wind that carries you up, a tree or a ship at least 14 m from monsters (there the jump button is the sword), at most one other close by.

## How a land sets one down
In `web/sky/places/<land>.js`, after the ground is there (`C.ground = at`) and before `K.seal(...)`:

```js
import { lay } from './discover.js';
lay(K, C, 'cave', { id: 'sk_cave', x: -30, z: 12, yaw: 1.2, size: 1, hue: 'basalt', level: 26 });
```

One line gives the picture, what you stand on, the button, the sound, the words and the gift. `yaw` is where its front looks (0 = south, +z). `hue`: `basalt`, `moss` or `sand`. `level` decides how good the gift is.
After that: `node tests/sky/lands.test.mjs --write` (the isles: `node tests/sky/isles.test.mjs --write`), then `node tests/echo/copy.mjs`, so the service knows it too.
Keep the round piece of ground free and nearly flat: no wild home, lamp, tree or road through it. A road to its front is welcome.
- `door` kinds (`ruin`, `gate`): no monsters within 14 m. The service walks a fight again with the door shut. `tests/sky/discover.test.mjs` checks this, the level ground and the ids for Ebbstone Coast and Bellwater.
- Not in a tide pool with steep banks (you must jump to every crystal), not where a giant or a boss lives (there is no button there), not behind something tall.
- A land without `C.ground` (all but Ebbstone Coast and Bellwater): give `y` yourself; prints and birds then find the floor by themselves.
- Extra: `y` when it should not stand on `C.ground(x, z)`; `hue` may also be three numbers.

## How it is made
| what | where |
|---|---|
| models: near, light and far, a file for every kind | `art/sky/discover.py` -> `web/sky/assets/discover/*.pack`, then `node art/sky/files.mjs` |
| what you stand on and bump into | the end of `web/sky/kit.js`, handed on by `web/sky/places/discover.js` (also on the service) |
| picture, button, sitting, gift | `web/sky/echo/discover.js` |
| what each kind does; its words | `web/sky/echo/discover/life.js`, `words.js` |
| gifts, and the answer of a ruin | `web/sky/echo/rules/treasures.js`, action `discover`, kept in `discovered` |

Going live: the function first, then the web. A page that asks an older service gets a refusal: the place still works, only the gift does not come.
Cost on the lowest quality, measured in the page: at most 8 drawings and 13,600 triangles near, one drawing from about 26 m on, and nothing at all from where it would be a few dots (50 to 90 m, by its size). A block shows its next form only when all of it is ready. The blocks come right after the wild animals, so what you can bump into is there early. A kind is fetched only when one of it is within 210 m.
