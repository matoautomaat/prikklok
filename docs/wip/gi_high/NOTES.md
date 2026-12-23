# HIGH: donderwiek, holle, echo/giants.js (start 10:03)
- Tools: my copy of the newer _raw.py / kit.py (from prikklok-kin, they come to this folder when it is brought up to date) is in $S/gi_high/py.
  run: EI_RAW=$S/gi_high/raw EI_OUT=$S/gi_high/out bash $S/slot_low.sh $S/blend/bin/python $S/gi_high/run.py donderwiek [look]
- Design donderwiek: stands on two legs, wings hang round like a mantle (wf 1), opens them (wf 0) = 24 m; storm heart in the chest between the wings; saw-edged beak, light in the throat.
- Design holle: emperor of empty armour rising from a coil of plates; helmet hangs loose above an empty collar, crown board with strings of beads, breast doors that open on moonlight, sword tail.

## 10:17
- donderwiek: pack built (185 kB, 13800/6496/2600 tris, 22 bones), donderwiek.js written, first game pictures shots/donderwiek_a.jpg (storm) + _b.jpg (dark). To be judged and tuned.
- holle.py written (with art/sky/beasts/_high.py = shared tools of both), quick.py <id> shows the shape in 5 s without paint. No pack, no holle.js yet.
- job.sh <id> = build + pictures in one queue turn (env A = storm cells, B = dark cells, SKIP=1 = pictures only).

## 10:21
- donderwiek: wings now fold as a mantle, thinner forked crack, swept-back quills; build + pictures wait in the queue. holle.js written, first build waits in the queue.
- web/sky/echo/giants.js written (createGiants: show/first/bow/update/at/dispose/hush). first.cjs <ids> <mood> <out> <every s> makes a strip of the first sight.
- TODO: judge pictures, tune, REQUESTS.md (peak.js has to import createGiants), node tests.

## 10:30
- holle: third build; pack 163 kB, 13184/6499/2599 tris, 26 bones, looks good (coil with thin seams of light, larger head, bead crown). Tail was invisible: a root bone may not be loose (NaN) -> tail1:false. Rebuild queued (less shine on the waist).
- donderwiek second build still waits in the queue since 10:19.
- 10:34 donderwiek 2nd build judged: very good; 3rd build queued (crest lower, mantle hangs, crack a bit higher). Then: first.cjs strip for all five, tests.
- 10:36 holle: tail longer, sword stands over its left shoulder; 5th build queued (queue4.sh).
- 10:40 holle DONE (pack 163 kB, all actions looked at by storm light and in the dark). tests/sky/beasts 15 pass, tests/echo/giants 9 pass. Waiting: donderwiek 3rd build, first.cjs strip.
- 10:41 donderwiek DONE (pack 194 kB, 13800/6495/2599, 22 bones; all actions looked at by storm light and in the dark). Waiting: day pictures (d_day, h_day) and first.cjs strips (first_high, first_deep).
- 10:45 giants.js smoke test in node (smoke.mjs): all five run to the end in 9.8-13.6 s, end on their spot, bow, stop halfway cleanly, also without own actions.
- 10:54 first strips of all five seen (DEEP's three real packs are in now): too bright dust, lights too big -> fixed; holle waits as a bent statue. New strips queued.

- 11:00 ALL DONE. first_a/b/c.jpg = the five first sights as strips (after that only the camera moved a little closer behind you, not looked at again). Open: peak.js has to use createGiants (REQUESTS.md), copy.mjs after DEEP's numbers, not seen inside the real mountain.
- 11:04 last actions looked at by day (d_day2, h_day2, h_dark2). Weak: holle's walk hardly shows the coil moving; in his bow a dark red opening shows under the breast; open doors are big pale panels by day.
