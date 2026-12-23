# FINDS (jump pads, lucky cats, chests, Asami's terrace, page Verzameling) -- 09:25
Done: rules/treasures.js + core.js + store.js, places/isles.js (60 cats, 8 chests, 10 pads, tea terrace), tests, echo/finds_shapes.js, echo/finds.js, echo/finds_hints.js, echo/book_finds.js, texts find.*, css .fd-*, icon luck.
Lines in main.js: close list 'finds'; look(): finds.near -> put; draw(): guard finds update; FILES: ['finds','createFinds'].
Line in book_dex.js (DEX): createFinds also gets `save` (hides the moon garden until you were there).
09:15 second maker goes on. Repaired: without a connection a chest showed nothing and a cat gave no count (`tell()` in finds.js waits 0.9 s, then trusts the store); after a refusal the cat waits 12 s; what comes out is larger and above the head; the dots of the pads larger; the tapped hint stays in sight in the book.
Look: `bash ../slot_low.sh timeout 280 node batch.cjs jobs2.js` (server on 8177: `cd web && python3 -m http.server 8177`), pictures in shots/, `python sheet.py out.jpg 300 a.png b.png`.
Not ours: play 16 (WARDROBE), duel 6, sound 7 (battles), Asami's body (HEROES).
09:30 fewer draw calls (chests, awning, cats behind you are not drawn; shadows only within 18 m; gold trim within 34 m); Asami is hidden until her pack is loaded (before: a loose umbrella in the air); the drum pads stand above the slope (isles.js pad()). Checking with jobs4.js and jobs5.js (jobs4.log, jobs5.log, shots f_*, h_*).
09:39 waiting in the queue: jobs4 (day: cat, chest, milestone, pads -> f_*), jobs6 (Asami joins -> m_*), jobs7 (night, roof -> n_*). In jobs wait for the state of the game (till), not for seconds: 1-3 pictures a second here.
09:48 what comes out rises only when its material is ready (look.js meet(): layers.mask 0 until then). jobs8 = p_* checks it at night.
09:50 Asami waits until every mesh of hers can be drawn (whole()); jobs9 = q_* checks the join film again.
09:56 READY. Seen in the real game at 390x844: cat day and night, chest -> hat -> "Aandoen", 10th cat -> panda hat, Asami no (level 5) and yes (level 16, join film, wreath), page Verzameling, drum and lily, chest on the roof. Pictures: shots/s5 (book), s9, s11.jpg.
Cost: 5-7 draw calls near a chest (was 14-17). Tests: treasures 8, finds 6, finds_play 6, isles 8, play 23, dex 14, heroes 9, wear 7, rules 24, world 16 green. Red and not ours: duel 6, sound 7 (battles).
Left: real iPhone (rate, sound of the cats); pads and roof not walked by hand in the picture, only in the tests with the real moves; Noor / Elias / masker wait for HEROES; the server test with Postgres skips itself here; nobody is told when something new arrives in a chest opened long ago (hello -> found): it is simply in the wardrobe.
Look: server on 8177 is stopped, start it again; jobs*.js + batch.cjs ({ level: 16 } makes the first friend strong).
