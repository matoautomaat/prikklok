# WARDROBE: notes (keep current)
- 04:16 start, at most 100 minutes.
- Rules: `web/sky/echo/rules/wear.js` (22 ids, allowed()). Runtime: `web/sky/wear.js` (createWear), called only by people.js (`worn`, `dressMore`, `show`). `people.wear(id)` -> { group, h, r, update, dispose } for every id, umbrella and cloth too.
- Make again: `python art/sky/wear.py` (shapes + sheet, 12 s; again when a body or hair pack changes or somebody is added to PACKS), `wear_silk.py` (umbrellas), `wear_cloth.py who` (patterns 6 and 7, 50 s each; a new person needs a row in C), `wear_icons.py` (small pictures of the book + wear_cloth.webp for the roll).
- main.js, my lines: import `allowed`; one line before `const cam = w.cam, you = ...`: `if (store.state.owned) save.setLook(allowed(...))`.
- book.js: `wardrobe()`, `where()`, `putOn()` before PAGE, one line in the click handler (`d.wear`), me() uses `${wardrobe()}`. texts.js `wear.*`. sky.css `.sky-wear`.
- profile.js: palette 0..7, umbrella 0..11, head/face/back. net.js passes them by itself.
- Tests: tests/sky/wear.test.mjs.
- Look: `python see.py out.png "lan:straw bo:panda+shades" cols px yaws` (no browser), `st.sh jobs.json` (real light, all poses), `gm.sh steps.js` (real game, phone).
- 09:15 second maker goes on. Everything was built; now: tests/play 16, sit/fight/swim looks, crown warmer, page 'me' tighter.
