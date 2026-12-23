# PEOPLE (24 people who live on the isles) - notes of the maker
Clock: started 04:03 UTC, stop about 05:45. Last update 04:36.
## Done
- art/sky/village.py -> assets/village.pack (510 kB), village.webp (268 kB), village_s.webp (138 kB). `CROWD_OUT=dir python art/sky/village.py [ids]` (9 min for all; through slot_low, in the background).
- web/sky/echo/village_who.js (who, places, day, roads), village_things.js (kite, umbrella ...; furniture), village_body.js (bodies; made from crowd_body.js), village.js (stories, waving, sitting next to, tag).
- hooks in main.js: FILES + close list ('village'), need_ gets { resto }, pose before people.pose, update after dragons, cam.view, step() when village.busy, look() offer 'village.*', stop with alive (2x).
- texts.js: do.wave do.sitby do.up do.tag.
## How to look without a browser (fast!)
- `node sim.mjs`-users: t1 (where everybody is), t2 (sheet of poses k1.jpg). sim.mjs runs the whole village in node with a stub look and paints it in software.
- In the game: server `cd web && python3 -m http.server 8341` (pid in http.pid), `PORT=8341 bash $S/slot_low.sh node shot.cjs "hour=0.4" out.png "$(cat j1.js)"`; debug: `__sky.parts.village` (folk, by, now(id, ['sit','wall','0'])).
- 04:40 long.mjs: 11 minutes of village in node (all hours, rain, you running round): nobody jumps in sight, nobody stuck, mean 0.38 ms a picture. tests/sky/village.test.mjs: 6 ok.
- Morning: the old couple strolls hand in hand, the two of the wall take a walk; the rest as before.
## main.js lines touched
FILES ('village'), close list, need_ more ({ resto }), pose, update, cam.view, step(): `else if (play() && parts.village?.busy)`, look(): V / by_ / busy, 2x stop next to alive.stop.
## Next
- pictures in the game (waiting in the queue since 04:30), buttons, night, rain, budget, next to Lan and Bo.
- 08:30 second maker took over; doing: part 6 (road to the restaurant) + TWINS, then pictures
## 08:35-: second maker. Part 6 (to the restaurant) is in
- village_who.js: DAY 'eat <home> <seat>', EAT (places at the house, metres of the site), behindWall(); village.js: DO.eat, inside(), outside(), along() (who came with somebody). village_things.js: 'box' (take-away box).
- They are P.on=false / Q.gone while in the house; they only go or come when !hid is false: wall hides them, not in the picture, or > 26 m.
- eat.mjs [hour]: the story of who goes in and out over 8 minutes, in node (30 s). patch1-3.py: what was changed.
- TWINS: village_body.js already asks `twin.away`; nobody of the village is a character you can be.
- 08:40 the way in goes on to the bar room (EAT.way) when the street can see the hall; e3.js = pictures of it (look(id, a, d, off) in there; ff(s, stop) runs the village quicker)
- 08:50 seen in the game: in, inside, out, home (j1-j9.png, sheet r6.jpg). `V.now(id, [what, ...], [x, z, yaw])` puts somebody somewhere at the start of his story. Other red tests are not ours, see REQUESTS.md.
- 09:02 lanterns did not shine: three sets diffuseColor.a to 1 for opaque things, now vColor.a (crowd_body is not affected); P.room = light of the lantern on who carries it. e6.js = night pictures
## State 09:05: finished as far as time went
Good: part 6 in the real game by day, dusk and night (r6.jpg, r7.jpg, r10.jpg). Server stopped (start again: cd web && python3 -m http.server 8341).
Not done / weak: the guests at the tables (crowd.js) are other people than who walks in; nobody sits down to eat in there. People of the village do not know the guests: they can brush through each other in the arch. "Sitting next to", tag and waving were only seen with buttons through code, not with a thumb. Rain on the way to the restaurant only in node.
