# FAIR: notes (maker of the theme park land)
Files: web/sky/places/fair.js (ground, numbers of the rides), web/sky/echo/fair.js (what moves, riding, stalls), art/sky/fair.py -> assets/fair.pack/.webp/_s.webp
Run: `cd web && python3 -m http.server 8147`, picture: `bash $S/slot_low.sh node $S/ld_fair/shot.cjs "place=fair&hour=0.72" a.png "js" 390 844`
Started 03:41, stop at about 05:30.
## Done
- 03:45 read everything; starting on the ground plan and the ride numbers
## Next
- places/fair.js, ride numbers + node test, echo/fair.js, pack

## 04:09
Done: places/fair.js (land), places/fair_rides.js (pure numbers), echo/fair.js (rides, seat, lens, boats), echo/fair_scene.js (herd of everything that turns, track, mounts), echo/fair_stalls.js (EMPTY, next), art/sky/fair.py -> assets/fair.pack (302 kB, painted from the garden sheet, no own picture).
Works in the game: coaster fast seen from start to end (sheet_a), wheel/carousel/swing/ghost house/fountain look good (j1).
Run: server on 8147 (cd web && python3 -m http.server 8147). `$S/ld_fair/shot.sh "place=fair&hour=0.72" "a.png,b.png" "js@@js"`, film strip `$S/ld_fair/strip.sh "place=fair&hour=0.72" name "fast:0,6|wheel:0,20"` -> shots/sheet_name.jpg (6-8 pictures at most, the machine is busy), models `bash $S/slot_low.sh $S/blend/bin/python art/sky/fair.py web/sky/assets/fair.pack`.
Next: stalls (rings, lanterns, fish, noodles, buns, gifts), mounts of the carousel missing in picture, pop-up ghosts, visitors (FOLK), sounds, look at every ride, measure calls.
