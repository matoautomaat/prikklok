# How long until you can walk: what was measured (27-12)

Own server with HTTP/2, brotli and the headers of `web/vercel.json`; Chromium that draws in software; isles, tier low, 390x844, opened the way the staff app does.
Median of 5 runs (lowest-highest), seconds. **No real phone**: use these only to compare. slow 4G = 100 ms, 1.6 Mbit/s; 4G = 100 ms, 9 Mbit/s; wifi = 15 ms, 50 Mbit/s.

| Bundles (release 62) | now, first | bundles, first | now, second | bundles, second |
|---|---|---|---|---|
| slow 4G | 26.4 (25.9-26.7) | 29.2 (29.0-29.9) | 9.1 (8.2-9.7) | 8.8 (7.8-10.3) |
| 4G | 9.8 (9.8-10.8) | 10.6 (10.4-10.7) | 8.2 (7.6-8.9) | 8.7 (8.2-9.5) |
| wifi | 7.4 (7.4-8.0) | 7.9 (7.7-8.5) | 7.9 (7.7-8.5) | 8.4 (8.0-9.7) |

Requests on a second visit: about 460 now, 26-30 with bundles. A small change renames 191 bundles (2.7 MB in all; now about 78 KB of scripts). **Decided: no bundles.** Old and new scripts are kept apart by the stamp (`echo/release.js`).

| Asking for scripts earlier (second visit) | now | the ten most used import() | everything of a visit |
|---|---|---|---|
| slow 4G | 7.5 (7.1-8.1) | 7.8 (7.4-8.4) | 8.6 (8.3-9.2) |
| 4G | 6.8 (6.7-7.6) | 7.1 (6.9-8.1) | 7.4 (7.1-8.6) |

First visit, slow 4G: 25.6 / 26.0 / 33.2. **Nothing changed:** none of it wins time. The number of requests is not what a second visit waits for.

The prototype and its tools are only in the history: commit `3d210f18fd8f` (`art/sky/proto/`, `tests/sky/tools/proto_*.cjs`). Not for release.

## What a second visit waits for (release 65, 27-12)

4G, isles, tier low, median of 3, seconds. "4x slowed" slows the page's own work four times; the drawing is done by a program instead of a graphics card and is not slowed, so **that line says little about a phone**.

| Piece | normal | 4x slowed |
|---|---|---|
| Scripts and files in, read and started, until the land begins | 0.7 | 1.7 |
| Building the land (70 isles: edges, cliffs, grass, map); the models are unpacked in between | 1.4 | 4.2 |
| Placing the things, you, the lanterns | 0.2 | 0.6 |
| First drawing: making 51 programs and handing over the pictures | 4.3 | 5.2 |
| (of which drawing alone, once they are made) | (0.07) | not measured |
| From there until you can walk | 0.5 | 0.6 |
| **Together** | **7.1** | **12.2** |

Tried: making the programs of the sky, stars and sparks while the land is built. 7.1 / 6.6 became 6.3 on the normal machine (two runs of the comparison), 12.2 became 12.6 slowed. **Not built in.** The land cannot come later without starting with half a world.
