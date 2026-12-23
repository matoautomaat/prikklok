# FINDS (jump pads, lucky cats, chests, Asami's terrace, page Verzameling) -- 09:25
Done: rules/treasures.js + core.js + store.js, places/isles.js (60 cats, 8 chests, 10 pads, tea terrace), tests, echo/finds_shapes.js, echo/finds.js, echo/finds_hints.js, echo/book_finds.js, texts find.*, css .fd-*, icon luck.
Lines in main.js: close list 'finds'; look(): finds.near -> put; draw(): guard finds update; FILES: ['finds','createFinds'].
Line in book_dex.js (DEX): createFinds also gets `save` (hides the moon garden until you were there).
09:15 second maker goes on. Repaired: without a connection a chest showed nothing and a cat gave no count (`tell()` in finds.js waits 0.9 s, then trusts the store); after a refusal the cat waits 12 s; what comes out is larger and above the head; the dots of the pads larger; the tapped hint stays in sight in the book.
Look: `bash ../slot_low.sh timeout 280 node batch.cjs jobs2.js` (server on 8177: `cd web && python3 -m http.server 8177`), pictures in shots/, `python sheet.py out.jpg 300 a.png b.png`.
Not ours: play 16 (WARDROBE), duel 6, sound 7 (battles), Asami's body (HEROES).
