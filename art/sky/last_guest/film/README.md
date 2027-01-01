# Recording film 3, "The last guest"

The film is recorded picture by picture in a browser, then joined with the sound. Nothing here is opened by the game; it stays outside `web/` until the owner has seen the whole film.
The `.js` files are the newer versions of the ones in `web/sky/echo/rose/` (`last_arms.js`, arms and hands with bones, is new); `film.cjs` serves them in their place.

1. A checkout with claude/game-english and claude/w-robot (1f02282bd) merged. The sound is `web/sky/assets/rose/guest.mp3` of claude/w-games (50da3e116).
2. Make the skins (about 34 MB, not in the repository): `UP=4 python3 art/sky/last_guest/guests.py SKIN film magda`, then without UP: `python3 art/sky/last_guest/guests.py SKIN film alive sewn hat`.
3. `WEB=checkout/web SKIN=SKIN node film.cjs out 1280 592 24 FROM TO lan 2` for the seconds FROM to TO. Any piece can be made alone, on any machine; the number of a picture is its place in the film. Keep pieces under 6 s: a browser that draws long pieces beside others can run out of memory. `T=16.1,48.5` instead makes single pictures.
4. With `NOWORDS=1` the pictures have no words. The whole film as it is shown: pictures in `full/`, then `node words.cjs`, then `python3 join.py whole.mp4 1600 26`.
5. The video of the page: `UNSEEN=1` records the four shots with a hero once more, seen without a hero, in `fullu/`; put both together in `mix/` and run `page_video.sh`, then `python3 stills.py guest.mp4 guest_stills.webp film3.js`. Both are in `out/`.

## How it plays in the game

`film3.js` is the player, to take the place of `web/sky/echo/rose/film3.js` (`create(K) -> { play(done, { first, guest }), stop(), update(dt), late(dt), dispose(), ready }`). `last_film.js` draws. The sound (`guest_song.js` of claude/w-games) is the clock.
- The video tells the whole film, with a hero nobody sees. In shots 1, 5, 9 and the boots the page draws the same shot with the player's own hero on top, and only when that picture was drawn behind the video before the cut. It overlaps the cut on both sides.
- Your hero late or broken: the video goes on. Video refused or not there: one still a shot (`guest_stills.webp`) with the live shots, the words and the sound. Never black.
- A phone allows a video at a touch: the first touch after the part is made wakes it, at the latest the chair button.
- To join: `bash art/sky/last_guest/film/join.sh CHECKOUT` puts everything into a checkout with the quest and sets `SHOWN.film3`. `HAS_TALL` in film3.js waits for the upright video.
- Played in the real quest (28-12, claude/w-house bb4c9ecfa with claude/w-games caa67147b): `last_guest_play.mjs`, steps whole (beat her, chair, film 3, film 1, film 2, the awake forest), first, skip, refuse, friend. Under the video the page draws one dark colour: a picture that is all black makes the guard of the game (`echo/watch.js`) build everything again.
- `WEB=checkout/web node play.cjs - 844 390 FROM TO bo low 4` plays it and counts (`refuse` or `novideo` at the end for a phone without video). Measured on tier low, 844x390, processor slowed four times: shot 1 20 to 23 draws and 63,000 triangles, shot 5 17 and 52,000, shot 9 12 and 26,000, boots 11 and 26,000; 3.6 to 6.5 ms of processor for a picture. No graphics card here, so pictures a second on a real phone are not measured.

Time, on a machine with 4 cores and no graphics card, 1280x592 drawn at twice the size, two browsers at once, for one second of film in one browser: Magda alone (shot 3) 70 s; the dinner (36.5-37.5) 86 s; the seven sewn guests (48-49) 162 s. That was before the hands of `last_arms.js`; with them and with LAYERS=1, shot 2 took 77 s and shot 3 124 s for a second of film.

`LAYERS=1` before step 3 writes the picture without words (`f00312.png`) and the words apart (`f00312_words.png`). The painted version is made from these: `python3 art/sky/last_guest/paint/paint.py IN OUT` (3.3 to 5 s a picture on one core, so about 2 minutes for a second of film; one shot at a time, because the marks follow what they paint). Two at the same time: start the second when the first has made a picture, they share one helper file in /tmp.

`NOWORDS=1` leaves the words out of the picture: the finished film has none, the page draws them. The owner chose the smooth look on 28-12, so the painted one is not used.
