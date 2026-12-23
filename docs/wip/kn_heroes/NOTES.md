# HEROES: notes (keep current)
- 04:16 start. 8171 is somebody else's server: mine is 8237 (serve.py, server.pid).
- 04:52 Asami whole and in the game files. art/sky/people_parts/asami_{shape,hair,head,face,paint,skin,moves}.py -> web/sky/assets/asami.pack, people/asami_*. Remake: `bash run.sh asami_face; asami_paint out; asami_skin; asami_moves` (in w/, needs qem.so, kit.so).
- Look without the browser queue: posed.sh out.jpg "[figures]" yaws size midy cols W H palette (real bones and swing from people.js, own light).
- people.js: PEOPLE.asami, TWINS, LIKE, SWING/BODY/BACK/STICKS/EYE/KINDS.asami, SLIM, `down` in swing(). profile.js, texts.js who.asami. book.js: not found yet = dark shape, tap = where to look (.sky-hid).
- FINDS does the meeting (finds.js, treasures.js). Still mine: joining film, TWINS used in resto + village, wear fits for her, bone x_two (two fingers), tests, browser pictures.
- 09:12 second HEROES run started (going on from here): face first.
- 09:20 found: heroes.test.mjs + joinfilm.js + TWINS are already done (8/8 green). In the old game pictures (g1, g2) Asami is INVISIBLE (only the umbrella): look for why. asami_face/hair/paint changed at 04:54 but the pack is still from 04:49: must be remade.
- 09:19 face/hair/head reworked (eyes 20% larger, lower hairline, front locks over the forehead, fewer and wider waves, softer jaw); saved earlier forms in old/. g4.js = why invisible.
- 09:28 pack, pictures, wear fits (wear.py) and cloth 6/7 (wear_cloth.py asami) remade with the new head and hair. Waiting for the queue: st.log (stagebig.sh, light stage in the browser), g4.log (diagnosis in the game).
- 09:34 invisible = NOT a bug of hers: look.js shows new things only when their paint is made, in the slow test browser that takes long. look.js ready_() now does root.userData.first (people.js make(), you) first. g5.js waits for it (look.isWaiting). Next: look at g5 pictures.
- 09:37 SLIM.asami .34 (her skirt no longer spreads like a table when she sits). Stage picture p/st.jpg.
- 09:42 people.js: when you become somebody else the old figure stays until the new one is painted (c.before / past). Gold no longer grey in the shade. Waiting for g5 (game pictures).
- 09:45 all hats and back things fit the new head (p/ws2.jpg). 9/9 heroes tests. Only g5 (pictures in the game) still waits in the queue.
- 09:48 seen in the game: she shows, first pictures p/m5.jpg good; Lan stays until she is there.
- 09:51 terrace seen (p/m6.jpg): fine, she says no below 15. g6.js = joining with level 16, film, book, night: running.
- 09:59 level 16 in the page does not reach the local rules (own memory): g7.js lowers PERSON.asami.level to 1 in the page instead, to see the joining.
- 10:02 STOP of the second run. Joining seen in the game (p/m8.jpg): talk, film, yes, wreath, choose her in the book, walk as her. Her wave went THROUGH HER NECK (right hand places are written like the left, + = outwards): repaired, also in `sit`; the two-finger greeting is now an open hand (two fingers looked rude from afar). finds.js: the Asami on the terrace leaves at once when you become her.
  NEXT: see the new wave and sitting on a real bench in the game; night picture of her; the yellow tree beside the tea terrace can stand before her from one side; bone x_two in the pack is not used any more; then De Maskerkoning (stays live: false), Noor, Elias. Run: server with `python3 serve.py` (8237), `bash ../slot_low.sh timeout 300 node game.cjs g7.js`.
