# WARDROBE: notes (keep current)
State 09:42: finished and in the game. All tests green but duel 6 and sound 7 (battles, not ours).
- Rules: `web/sky/echo/rules/wear.js` (22 ids, allowed(); the same file in supabase/functions/echo/rules). Runtime: `web/sky/wear.js` (createWear), called only by people.js (`worn`, `dressMore`, `show`). `people.wear(id)` -> { group, h, r, update, dispose } for every id, umbrella and cloth too.
- Four extra bones on everybody (`HOLD` in wear.js): two on the back (wings, lantern, cat), two in the brim of the straw hat. The brim folds up beside a raised arm (`fold`), so waving, cheering and gliding do not go through it. Another wide hat: add it to `BRIM`.
- Gold shines warm in the shade by day (line with wG in `stuff`).
- Book, page "Ik": 7 across; after a choice the camera comes closer for 4 s (`NEAR` in book.js: height, middle, from how high), an umbrella opens. A dark shape = not found, tap = where it is.
- Make again: `python art/sky/wear.py` (shapes + sheet, 12 s; again when a body or hair pack changes or somebody is added to PACKS), `wear_silk.py` (umbrellas), `wear_cloth.py who` (patterns 6 and 7, 50 s each; a new person needs a row in C), `wear_icons.py` (small pictures of the book + wear_cloth.webp for the roll).
- main.js, my line: import `allowed`; one line: `if (store.state.owned) save.setLook(allowed(...))`.
- profile.js: palette 0..7, umbrella 0..11, head/face/back. net.js passes them by itself.
- Look: `python see.py out.png "lan:straw bo:panda+shades" cols px yaws` (no browser), `st.sh jobs.json` (real light, all poses; jobs3 = sit, cheer, slide, sprint, glide, far; jobs4 = brim; jobs5 = Asami + night), `gm.sh steps.js` (real game, phone; g5 = book, jump, fight). Wait with `w.sh log`.
- Not checked: clothes at night (the studio stayed day). Noor, Elias, masker need `wear.py` + `wear_cloth.py <who>` when their packs exist; pictures of pattern 6 are large (lan 287 kB, asami 258 kB, only fetched when worn).
