# Film 2 as a recorded film: list of shots, and the first test

Nothing of the whole film is drawn before the owner's yes, and no mp4 stands in `web/`. The film drawn live stays as it is.

## THE LIST FOR THE PAINTED FILM (the owner chose route B, `docs/style/film2-route-b.jpg`; painter: `art/sky/film2_paint`)
One subject in each picture, the lens low, something soft before it, large dark masses against burning light, water as the star. The sun always stands low and to the left; it is the same morning from the first second to the last.

**The light, one road through the film**
| seconds | state | sky low / high | sun |
|---|---|---|---|
| 0 to 16.9 | asleep: blue-violet night, leaves without green, one cold line of light at the edge of the sky | 6f7ba3 / 16244a | none |
| 16.9 to 28.2 | it stirs: the line turns to rose; colour only where the drop has come | d99a86 / 2f4a7c | none, a glow where it will rise |
| 28.2 to 31.75 | dawn: the edge of the sun over the hill, the light runs over the land | ffc58a / 4a78b4 | on the edge |
| 31.75 to the end | morning, as the chosen picture | ffd99a / 5f92c6 | low, burning |

| # | from | to | words | who | subject | lens | first moment | last moment |
|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 5 | (harp) | plants | one dead leaf on a twig | 30 cm before it, creeps nearer | the twig dark against the cold line | a drop swells at the point of the leaf and catches the light |
| 2 | 5 | 9.3 | (harp) | plants | the drop | almost inside it, still | the wood upside down in the drop, asleep | it lets go exactly at 9.3 |
| 3 | 9.3 | 12.9 | a drop of water falls into the night | wide | the crown of water | 15 cm above the pond, still | the drop touches the black water | one ring of gold and blue runs out, all round it night |
| 4 | 12.9 | 20.9 | the black lake comes back | wide | the pond | 40 cm above the water, slowly forward | black water, sleeping lilies, a dark wood; the ring runs on | at 16.9 the blue comes from the ring to the edge, lilies open, the first koi under us |
| 5 | 20.9 | 24.2 | | wide | the edge of colour | 20 cm above the grass, runs with it | grey grass and the blue pond behind us | colour jumps from flower to flower, past the lens, to the foot of an old tree |
| 6 | 24.2 | 28.2 | softly it opens its eyes | plants | one bud | 25 cm before it, still | a closed bud, grey, dew on it | open at 26.5, light in its heart; behind it soft circles of rose |
| 7 | 28.2 | 30 | | wide | one window of our house | from low in the reeds up to the house, still | the house a dark shape between dark trees | the sun touches it: one window burns, then the next |
| 8 | 30 | 31.75 | | wide | the light on the hill | low, turns a little with it | half the hill in blue shade | the edge of light runs up the hill to the lone blossom tree; at 31.75 almost white, .4 s |
| 9 | 31.75 | 37.6 | wake up, my forest | wide, opens with plants | the forest, all of it | 31.75 to 33.76 the morning drop on a flower (plants), from 33.13 a push through the drop; then high over the pond, blossom at the sides goes aside, forward | the forest upside down in one drop | pond, wood and sun lie open; our brick house half hidden behind blossom at the right; white birds go up |
| 10 | 37.6 | 40.9 | even if we have only | plants | bark that wakes | 40 cm before the trunk, slides up | grey bark | moss, rolled fern open, two mushrooms, a drop with the sun in it |
| 11 | 40.9 | 44.3 | one day | castle | the deer | knee-high in the grass, still | tall grass, dark wood; two ears | it lifts its head against the sun, breath in the cold air, looks at us |
| 12 | 44.3 | 46.6 | | castle | the kingfisher | just above the water, still | the bird on a reed, blue against gold | it dives at 45.2, splash full of light |
| 13 | 46.6 | 51.9 | I still want to dance with you | castle | Elowen sings | breast-high, slowly nearer | she from the side, sun behind her | her face, one hand opens (48.8) |
| 14 | 51.9 | 54.4 | | wide | the open gate of our garden | low on the path, forward | gate posts dark on both sides, light on the stones between them | through it: the pond glitters; a trail of violet light goes before us |
| 15 | 54.4 | 61.6 | a hundred years I waited for today | castle | she glides over the pond | just above the water, beside her | far off, her fingertips draw a line | near, she turns to us |
| 16 | 61.6 | 66.5 | for you to take my hand | castle | her hand | her eye height, still | she holds out her hand | a petal comes to rest in it (64.35) |
| 17 | 66.5 | 72.0 | (last word held to 69.95; the light stays and lives, the sound goes out from 70.0) | wide | the land, she small in it | from low by the water, rises softly | she small on the bank, wings open, sun behind her | from 67.5 the sun grows to soft warm light, never full white; behind it the own forest of the game begins (the places need not match exactly) |

"wide" is the session of this list. No figure of the player anywhere. First one still for each shot, 1280 wide; moving pictures after castle art 2's test holds and the owner has seen the sheet of 17.

## Before that: the test in 3D (kept for the numbers)
## The test: two seconds of 33 s (`33-two-seconds.mp4`, 48 pictures, 24 a second)
Glide forward, wind in blossom, leaves and flowers, petals, butterflies. Machine: 4 cores, no graphics card.

| | time a picture | left over between two pictures* | after `calm.py` |
|---|---|---|---|
| 60 %, 10 passes, same noise | 29 s | 7.8 | 4.1 |
| 60 %, 10 passes, other noise each picture | 25 s | 8.1 | 4.1 |
| full size, 24 passes (6 pictures) | 126 s | 6.2 | 5.4 |

\* `flicker.py`: a picture laid on the next one along the movement, mean difference in steps of 255. Small leaves that really turn count too, so 0 cannot be reached.
- The noise seed makes hardly any difference. Mixing with the neighbours (`calm.py`, 0.4 s a picture) halves what is left and enlarges in the same go.
- Beside full size (`33-small-against-full.jpg`, above small, below full) the small one is a little softer in grass and leaves.
- **Size of the file:** this shot is the hardest (thousands of leaves that move). At 12 MB for the whole film grass and leaves smear; about 24 MB keeps them. Calm shots need less: 18 to 22 MB for the whole is an estimate.

## Old list, for the 3D way (24 pictures a second; from 68.6 s on the game draws the land itself)
Time = 60 %, 10 passes, one machine. **Measured** only for 33 s; the others are guesses from single stills.

| from | to | shot | pictures | s each | hours | what is there |
|---|---|---|---|---|---|---|
| 0 | 5 | leaf | 120 | 30 | 1.0 | twig with drops (flora_close), to make |
| 5 | 9.3 | drop | 103 | 35 | 1.0 | to make, from the pond |
| 9.3 | 12.9 | crown: the drop falls | 87 | 40 | 1.0 | pond.py, other camera |
| 12.9 | 20.9 | pond | 192 | 42 | 2.2 | still approved; leaf that lets the drop fall, sky in the water, sunbeams |
| 20.9 | 24.2 | colour races over the ground | 79 | 32 | 0.7 | garden.py, to make |
| 24.2 | 28.2 | the flower opens its eyes | 96 | 30 | 0.8 | to make |
| 28.2 | 30 | house: dusk goes off the sky | 43 | 30 | 0.4 | garden.py, to make |
| 30 | 31.75 | wave up the hill | 42 | 32 | 0.4 | garden.py, to make |
| 31.75 | 37.6 | the whole forest awake | 140 | 29 | 1.1 | done but for new crowns |
| 37.6 | 40.9 | bark | 80 | 20 | 0.4 | bark.py by the plants session: still ready |
| 40.9 | 44.3 | deer | 81 | 35 | 0.8 | deer model to make in Blender |
| 44.3 | 46.6 | fisher | 55 | 40 | 0.6 | kingfisher to make, wood behind it |
| 46.6 | 51.9 | she sings, close by | 128 | 34 | 1.2 | still ready; her layers are there |
| 51.9 | 54.4 | house from the garden | 60 | 32 | 0.5 | to make |
| 54.4 | 61.6 | glide over the pond | 172 | 45 | 2.1 | her path and layers are there |
| 61.6 | 66.5 | she sings, hand held out | 118 | 34 | 1.1 | her layers are there |
| 66.5 | 68.6 | forest from the other side | 50 | 32 | 0.4 | to make; ends on the picture of the game |
| | | **together** | **1646** | | **15.9** | |

At 75 % and 12 passes, which looks sharper, about 28 hours (a guess: 1.56 times the points, 1.2 times the passes, setting up stays the same). Every shot can go to a session of its own; `awake.py` shows how: it goes on where it stopped and skips pictures that exist.

**The house and the gate are those of the game** (docs/style/haunt.webp and the haunt place): two floors of red-brown brick, green shutters, stepped gable with a round window, two chimneys, green porch roof with red posts and lanterns; the gate has brick posts, a red beam and a green roof that lean a little, and an iron fence. In the painter: `house()` and `bricks()` in art/sky/film2_paint/wide.py.

**Settings for the moving film, the same for all three sessions** (nothing is drawn before the owner says yes): 24 pictures a second, picture i stands at exactly i/24 s (six digits); a shot has every i with start <= i/24 < end; 1280 x 592, painted at scale 2 and made smaller with LANCZOS, png, named 0000.png to 1645.png by film number; no colour work after `kit.finish`; one encode at the very end, 800 kbit/s in two rounds, at most 8 MB with the song. This session: 3, 4, 5, 7, 8, 9, 14, 17.

Film numbers agreed: leaf 0000 to 0119, drop 0120 to 0223, crown from 0224 (9.33 s), bud 0581 to 0676, morning drop 0762 to 0810, whole forest from 0811 (`docs/style/film2-painted/0811.png` is where the push through the drop comes out), bark 0903 to 0981. Two seconds each of 4 and 5 in motion, small, each shown twice: `docs/style/film2-painted/04-05-two-seconds.mp4`.
