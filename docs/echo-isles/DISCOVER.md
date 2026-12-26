# Things to discover: ready building blocks

Twenty ideas in three sizes. **Bold** = in the first ten, built in the order of the number in front. They give joy by themselves: no list, no timer, no pop-up, no duty. Found is found, for ever.
`r` = the free, flat round piece of ground it needs, in metres. `gives` is once and for ever; "nothing" is on purpose, the thing itself is the present.

## Small (10 to 40 seconds)
| # | block | what happens | r | gives |
|---|---|---|---|---|
| **1** | `bench` a view with a bench | You sit, the lens slowly looks where the bench looks. Stay a moment and a flock comes over. | 3 | nothing |
| **2** | `nest` tracks that lead to a nest | Little prints in the ground, a broken twig, one blue feather, and behind a bush a nest. The chicks look up at you. | 14 long | nothing |
| **3** | `flock` birds that fly up | Forty white birds on the ground. They all go up at once when you run, and stay when you walk. | 6 | nothing |
| 11 | `cat` a hidden cat | You hear it before you see it: in a barrel, on a beam, in somebody's hat. It is asleep. It opens one eye. | 1 | nothing |
| 12 | `bottle` a message in a bottle | Two sentences from somebody who sat here too. The next bottle, in another land, is the answer. | 1 | the letter |
| 13 | `scarecrow` that is not where it was | It stands still as long as you look at it. | 5 | a small laugh |
| 14 | `stones` a stack of stones | Every traveller lays one on top. Yours stays, and those of your friends too. | 2 | nothing |

## Middle (half a minute to 2 minutes)
| # | block | what happens | r | gives |
|---|---|---|---|---|
| **4** | `cave` a cave with light and an echo | Dark, one shaft of light, crystals. Knock on a crystal and the cave sings it back, lower and later. Three in a row and the whole roof lights up like stars. | 11 | crystals |
| **5** | `wreck` a stranded boat to climb | Up the slanted deck, along the mast, into the crow's nest. The ship's log says how it came here. | 13 | log + stone |
| **6** | `harp` a wind harp | A big arch with strings. It plays when the wind blows, and when you walk through it. | 5 | nothing |
| **7** | `ruin` a picture puzzle | Three stones that turn, with a sun, a fish and a mountain. What is right you see in the painted wall behind them, and only there. A stone door sinks. | 10 | stone |
| **8** | `spring` a hot spring | Steam, warm lamps, a stone ledge to sit on. Sit, and a small animal comes to sit beside you. | 7 | nothing |
| **9** | `gate` a shortcut that opens from the other side | A barred door in a wall: "Not from this side." Walk round, lift the bar, and it is open for ever. | 5 | the shortcut |
| 15 | `slide` a rope slide | Hang on, and fly over everything you walked past. | 2 ends | the ride |
| 16 | `pedlar` a merchant who is each time elsewhere | One lamp in the distance. Trades one odd thing for a story. | 4 | a story |

## Large (2 to 4 minutes)
| # | block | what happens | r | gives |
|---|---|---|---|---|
| **10** | `tree` a tree you climb from inside | A door between the roots, a stair of fungus round and round, small windows with a view, somebody's tea still warm, a balcony in the crown. | 9 | story + stone |
| 17 | `shrine` a sunken shrine | Three bells let the water sink, step by step. Each step shows more of who sleeps down there. | 14 | to wear |
| 18 | `den` a smugglers' cave | Two ways in, a boat on a rope inside, a wall that is only a curtain. | 16 | to wear |
| 19 | `bridge` a bridge you repair together | Four planks lie around it. Alone you can do it too, with two it is faster and funnier. | 14 long | the crossing |
| 20 | `bell` a bell without a clapper | You see it high up; the clapper lies somewhere else in the land. When it rings, the whole land hears it. | 5 | the sound |

## Already in the game, so not made again
Lucky cats and big chests (`echo/finds.js`), sliding rocks (`echo/trials.js`), stones that sing a tune (`echo/wonders.js`), temples, the sleeping hill, the falling star.

## How a land sets one down
In `web/sky/places/<land>.js`, after the ground is there (`C.ground = at`) and before `K.seal(...)`:

```js
import { lay } from './discover.js';
lay(K, C, 'cave', { id: 'sk_cave', x: -30, z: 12, yaw: 1.2, size: 1, hue: 'basalt', level: 26 });
```

One line gives the picture, what you stand on, the button, the sound, the words and the gift. `yaw` is where its front looks (0 = south, +z). `hue`: `basalt`, `moss` or `sand`. `level` decides how good the gift is.
After that: `node tests/sky/lands.test.mjs --write`, then `node tests/echo/copy.mjs`, so the service knows it too.
Keep the round piece of ground free and nearly flat: no wild home, lamp, tree or road through it. A road to its front is welcome.
