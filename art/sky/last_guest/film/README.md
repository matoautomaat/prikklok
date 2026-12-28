# Recording film 3, "The last guest"

The film is recorded picture by picture in a browser, then joined with the sound. Nothing here is opened by the game; it stays outside `web/` until the owner has seen the whole film.
The `.js` files are the newer versions of the ones in `web/sky/echo/rose/` (`last_arms.js`, arms and hands with bones, is new); `film.cjs` serves them in their place.

1. A checkout with claude/game-english and claude/w-robot (1f02282bd) merged. The sound is `web/sky/assets/rose/guest.mp3` of claude/w-games (50da3e116).
2. Make the skins (about 34 MB, not in the repository): `UP=4 python3 art/sky/last_guest/guests.py SKIN film magda`, then without UP: `python3 art/sky/last_guest/guests.py SKIN film alive sewn hat`.
3. `WEB=checkout/web SKIN=SKIN node film.cjs out 1280 592 24 FROM TO lan 2` for the seconds FROM to TO. Any piece can be made alone, on any machine; the number of a picture is its place in the film. Keep pieces under 6 s: a browser that draws long pieces beside others can run out of memory. `T=16.1,48.5` instead makes single pictures.
4. `ffmpeg -framerate 24 -i out/f%05d.jpg -ss 0.2 -i guest.mp3 -t 85 -vf scale=1280:592:flags=lanczos,format=yuv420p -c:v libx264 -preset slow -crf 20 -c:a aac film.mp4` (the sound file starts 0.2 s before the picture).

Time, on a machine with 4 cores and no graphics card, 1280x592 drawn at twice the size, two browsers at once, for one second of film in one browser: Magda alone (shot 3) 70 s; the dinner (36.5-37.5) 86 s; the seven sewn guests (48-49) 162 s. That was before the hands of `last_arms.js`; with them and with LAYERS=1, shot 2 took 77 s and shot 3 124 s for a second of film.

`LAYERS=1` before step 3 writes the picture without words (`f00312.png`) and the words apart (`f00312_words.png`). The painted version is made from these: `python3 art/sky/last_guest/paint/paint.py IN OUT` (3.3 to 5 s a picture on one core, so about 2 minutes for a second of film; one shot at a time, because the marks follow what they paint). Two at the same time: start the second when the first has made a picture, they share one helper file in /tmp.

`NOWORDS=1` leaves the words out of the picture: the finished film has none, the page draws them. The owner chose the smooth look on 28-12, so the painted one is not used.
