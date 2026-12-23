# DEX: the monster book and the name at the top
04:23 written: web/sky/echo/dex.js (rules, no screen), book_dex.js (the tab), nametag.js; small edits in book.js, faces.js (greyOf, ghostOf dark), beasts.js (shade()), icons.js (lamp0 lamp1 ask crown), texts.js (dex.*, tag.*), profile.js (dex marks), store.js (scan guess), guide.js, rules/wilds.js (wildThen) + core.js scan, main.js (part `nametag`), sky.css (dx-*, sky-near).
- status: caught = book / star caught / own one; met = pages, trust, spar.
- giants: found through BY_ID[..].giant, then rules/giants.js; save `giants[id].n > 0` = bowed, an entry at all = met.
- book_finds.js (maker FINDS): second page "Verzameling" appears by itself when the file is there.
- base before my work: 246 ok, 2 fail (duel meet, sound ui_no from other makers).
Next: tests/sky/dex.test.mjs, pictures (own server, port 8475), then corrections.

## 04:47
- tests/sky/dex.test.mjs: 14 tests, all pass. copy.mjs run (core.js, wilds.js): the server needs a new deploy by the lead for "met" that is told late.
- Book looked at with stand-in faces in all sizes (flat.cjs), real pictures through run.sh + want_tour / want_flat (the list is read when the door opens).
- Found an old fault: small faces were cut to the belly on an upright phone (faces.js measured on the full height, kept only the middle square). Repaired in faces.js.
- Label "Onbekend" instead of "Niet ontmoet" in the filter: the two labels touched at 360.
- Verzameling page: FINDS' file is there and is called.

## 08:26 taken over by a new maker (machine was restarted at 08:22; server on 8475 started again)
- letters in the grid at least 11 px (wish of LEAD). Test 14/14 ok.
- running: tour.cjs job_e (rain, fight, cost), then b, c, d

## 08:35
- job_e (night, rain, 360): tag shows on a new one ("Nieuw, nog niet gevangen"), wish line hides, gone when the fight begins; 6 ms per 1000 rounds. Earlier "none" was the test helper being too quick on a slow machine (tour.cjs repaired, tour_old.cjs = before).
- next: job_b (zh, night), job_c (new player), job_d (full book, memory)

## 08:41
- job_b (zh, night, 360) looked at: tag, book, page, collection all fine. job_c running, then job_d.

## 08:50
- book_dex.js: who is new since the last look stands on the plate when the book opens. texts.js find.some zh repaired (for FINDS).
- job_c (new player) fine: 13 unknown, then 12 + 1. job_d (full book + memory) running.
- red tests that are not from here: play 16 (WARDROBE), sound 7, duel 6 (battles).

## 08:56 done
- job_f, job_g looked at: new player (Bambas on the plate) and full book, all faces painted; memory flat over 24 times opening and turning (644 shapes, 122-123 pictures).
- open: server deploy by the lead (core.js scan); giants part only tested with stand-ins, their rules are on another branch; speed not measured on a real phone.
- server on 8475 stopped. Run again: python3 -m http.server 8475 in web/, put job names in want_tour, bash ../slot_low.sh timeout 280 bash run.sh
