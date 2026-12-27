# Film 2 as a recorded film: test and list of shots

Nothing of the whole film is drawn before the owner's yes, and no mp4 stands in `web/`. The film drawn live stays as it is.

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

## Shots (24 pictures a second; from 68.6 s on the game draws the land itself)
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
