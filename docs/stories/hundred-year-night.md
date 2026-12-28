# The Hundred-Year Night (Elowen) — building plan

Second big princess story. Land: `haunt`, no new world. Everything our own design; all films play in the game itself, made with our own tools, no paid generators.
Everybody's quest: it shows on the screen of every player. English and Chinese. Phone first (844x390, tier low: at most 120 draws, 130k triangles).

## The story, step by step
1. **Midnight.** In the garden of the haunted house the clocks strike thirteen. Elowen, already found in her small tale (`thorn`), falls asleep standing. Quest on the screen, marker on both maps.
2. **Carry her** out of the wood to the house. A night creature comes: she is laid on moss, you fight, you pick her up again.
3. **The house.** Light five candles. The ghosts at the long table have waited a hundred years for her birthday. One chair too many, no name on it.
4. **Into the dream.** Pieces of the garden hang in the air on golden thread (stairs, clocks, beds): climb. Falling = back where you last stood.
5. **The Uninvited**, a giant of thread and thorn with needle arms, once an old lady nobody gave a chair. Three phases: walls of thread / stopped clocks (slow rings to step out of) / she unravels. Never stunned. First time about 2 levels above you, afterwards 36. Friends can join. `OPEN_GIANTS` in the service must know her.
6. **The choice:** she asks so kindly for a chair: bring her the empty one. Up to here everybody tells the lie about poor old Magda whom nobody invited, the quest too.
   **Film 3, The Last Guest** (`docs/stories/last-guest.md`): the truth. It plays before film 1, every time she is beaten; no way out the first time. Afterwards the page of the quest in the book tells the truth.
7. **Film 1, Elowen transforms** (about 30 s): the sequence of `docs/style/change-method.md`, with her real wings. Fade in like a cinema.
8. **Film 2, the forest transforms** (60 to 75 s), right after it. See below.
9. **The awake forest.** For ONE REAL DAY the land really is what film 2 showed: green, full of flowers, water and animals. Then the dusk comes back and it is haunted again: one spool always rolls away in the dark. The story can be done again.
   Reward the first time: the night rose wings.

## The day and the state
Same pattern as the ice palace (`rules/snow.js`): `p.tales.rose = { n, step, ..., t0, until }`, the service decides, `until = now + DAY`, afterwards everything but `n` falls back. The page only shows it.
Friends in the land see it through the same way the palace is told (`mates_say.js`): is it awake for one of them, then for all who are there together.
While awake: no night creatures in garden and wood (they are asleep), the ghosts walk about cheerful and dance, Elowen can be talked to, both films can be seen again by asking her. Giants of the land stay where they are.
The last ten minutes the light gets golden, petals fall, and the dusk comes back softly while you are there; never a jump in the picture.

## Film 2: how it must feel
From grey violet to a summer morning. Colours: yellow-green grass in full sun, clear blue water, white sparkles, roses, blue and yellow meadow flowers, light that nearly burns the picture out at the highest moment.
Rules: hold your breath before a touch, then everything at once. In nearly every shot something small moves close before the lens, out of focus (petals, seeds, drops). The wind goes one way through the whole film. Near, far, near.
1. A dead leaf on black water. Silence. A drop hangs on the tip of Elowen's wing. It lets go.
2. The drop hangs in the picture, the grey forest upside down inside it; it touches: a crown of water, and COLOUR runs outward in a ring.
3. Straight down on the pond: black turns to clear blue, a net of light on the stones, the first fish.
4. Racing low over the ground: dead grass stands up green left and right.
5. Very near: a drop runs along a thorn; the thorn becomes a bud; the bud opens; the drop falls on to the next flower.
6. Bark: moss climbs, mushrooms, small lamps become blossoms, a squirrel looks out of the hole.
7. The dusk is pulled off the sky like a cloth; the first sunbeam in a hundred years goes over the roof of the house.
8. From above: flowers run up the hill like a wave.
9. Life: deer lift their heads, butterflies rise out of what was fog, birds, a kingfisher into the water with a splash.
10. The house: roses climb the walls, windows open, the ghosts put a hand in the sunlight and laugh.
11. Elowen glides low over the pond, one fingertip in the water; lilies open in her line. (Her wings, not a parasol, and nobody walks over the water.)
12. Everything: the whole land awake, light almost white, then clear. Words: "The forest is awake" / "森林醒了". The lens goes back to you, standing in that very meadow: no cut to another world, the film ends in the land as it is now.
Sound: one tone, then a waltz of our own that grows with the colour; real recordings of birds, water and wind (free licence, listed in docs/CREDITS.md).

## Who makes what
| Part | Branch |
|---|---|
| Quest, rules, state, day, quest line, markers, steps 1 and 2, friends, the frame for the films, joining all parts, tests | `claude/w-house` |
| Steps 3 and 6 (the house, the candles, the chair) and the people of the awake day | `claude/w-spells` |
| The awake forest: the land itself, both looks and the change between them | patches from `claude/peak-path` |
| Film 2, the forest transforms | `claude/monster-strikes` |
| Film 1, Elowen's wings, film 3 | `claude/castle-art-2` and its follow-ups |
| The dream climb (step 4) | joined from its own branch |
| The Uninvited: rules, fight, patterns, entrance | `claude/w-battle` |
| The Uninvited: her figure, clock and thread pieces | `claude/w-robot` |
| The song of film 2, the music of the day, all short sounds | `claude/w-games` |
| This plan, the story of film 3, the song itself | `claude/rose-plan`, `claude/rose-song` |

Parts are joined by hash, not by branch.
Base for all: main. Small commits, message with the full hash when a part can be joined. A part is ready when it was played through the page by touch.
