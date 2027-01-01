# Cooler phones: the plan of 1-1-2027

Measured by five readers, checked by a sixth. Work per second, not watts. Part 7 (staff app) and part 8 are NOT to be built without the owner.

## 1. Saver: fewer pixels and a calmer rhythm

- **files:** web/sky/device.js (71-75, 85, 92, 94-101, 107, 128), web/sky/main.js (354, 372, 388), web/sky/echo/meter.js (22, 32), supabase/functions/echo/server.js (31)
- **change:** SAVE = 4 (0.77 instead of 0.88). Do not store the step while mode >= 2. FPS = [0, 30, 30, 15, 20, 10]. In turn(), for every mode above 0, go by the clock: want = 1000 / FPS[mode]; in mode 4 use 33 ms when the quickest of the last 12 beats is slower than 1/40 s (the phone itself gives 30); return false if ms - drawn < want - 4, else drawn = ms and return true. calm(v) sets drawn far back, so the next beat is drawn at once; going from one saving mode to another leaves the sharpness alone (v >= 2 and was >= 2). frame() judges nothing in modes 1, 3, 4 and 5. frameMode: mode 4 = saver, state play, nothing active, still > 2, push <= 0.1, idle > 5, no friend and no animal in a fight near; mode 5 = world map open and nothing active. Without the saver nothing changes. main.js 388 in mode 5: 0.11 and 7 steps instead of 0.066 and 4, or the world runs in slow motion. meter.js: late above 1.55 x the wanted time. Report: idle seconds, megapixels a second, thrift 0/1; add the three names to the server list and deploy the server first.
- **seen:** Textures a touch softer; buttons and text stay sharp. After 5 seconds without touch, grass and water move at 20 a second; a finger brings 30 back at the next beat of the screen. The map itself stays smooth.
- **tests:** Existing: pace.test, park_render.test. Must change: meter.test (0.88 becomes 0.77) and fight-heat.test line 21 (standing still becomes mode 4). New: modes 2-5 at 30, 60, 90 and 120 Hz with 6-26 ms work and 3 ms jitter: 30 +- 0.5 in mode 2, never below 20 in mode 4 on 60 and 120 Hz, 30 on a 30 Hz phone; first beat after calm(2) is drawn; the stored step is unchanged; the world's clock runs 1 second a second in mode 5.
- **saving:** Pixels -23% in every picture (calculated); picture time -16 to -24% (measured, software renderer, 3 lands). Standing still another -33% pictures, map -67% (counted).

## 2. Saver look: medium without shadow map and lines

- **files:** web/sky/look.js (620-622), web/sky/world.js (34, 45), web/sky/main.js (62-65, 337)
- **change:** cool = touch && quality is 'auto' && (saver || the phone was warm in the land before). Pass it through createWorld to createLook. In of(t): if cool and t is 'medium', return { ...q, shadow: 0, outline: false }, together with lean. The name stays 'medium', so grass, view distance, people and effects stay. Read once per land. Switching the saver during play changes only rhythm and sharpness at once, with one line on screen: 'The simpler look comes with the next land'. Keep shadow and outline as two separate values, so the shadow can come back with 2 looks instead of 5 if he misses it.
- **seen:** Same colours, grass and distance (I compared isles, castle and bellwater). Gone: the dark shade under trees, the slanting shadow of the hero and the thin dark lines. The soft round spot under the hero stays. Most visible in bellwater.
- **tests:** Existing: first_drawing, cells, crowd, quiet, peak, snow_people, boat. New: createLook with cool gives shadow 0 and outline false on medium and leaves low and high alone; switching the saver never calls setTier; no invisible stand-in for shadows is drawn in the normal picture; pictures of all 8 lands, a fight, a cave and the restaurant.
- **saving:** Picture time -15 to -24%, triangles -10 to -14%, draws -18 to -19% (measured, software renderer). Together with commits 1 and 3: picture time -31 to -34%.

## 3. Cheaper ground, same picture

- **files:** web/sky/nature.js (88), web/sky/look.js (797)
- **change:** painted(): every tier except high. Keep the size (512 on the long side); only make it larger if a great land looks blurry. Separate second part behind its own switch: after renderer.render, only when post is off and the canvas itself is bound, gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH]); never the colour.
- **seen:** Nothing that I could find in the isles and bellwater pictures.
- **tests:** Existing: first_drawing and the nature and ground tests. New: medium uses the painted program and high does not; picture difference below a small limit in isles, bellwater, skerry and the awake forest; no graphics error after 100 pictures.
- **saving:** 2 of 29 texture looks on the ground (counted). Measured -3 to -13% (median), but inside the noise. The depth line: about 19 MB a picture at 1.20 million pixels if the phone stores it now (estimate), or nothing.

## 4. Cheaper sound in the saver

- **files:** web/sky/audio.js (318-329, 423, 437, set, suspend/resume), web/sky/main.js (337)
- **change:** Saver on when the sound is built: G.hall becomes a plain gain into 3 short delays (about 31, 43 and 59 ms) with feedback 0.55 and one lowpass at 2600 Hz; hall() then skips laying the convolver. Everything that connects to sfxWet and musOut stays as it is. Both volumes 0 for 2 seconds: the sound sleeps; resume as soon as one goes up. Beat every 120 ms instead of 60; the look-ahead stays 0.5 s. Keep 48 kHz and both compressors.
- **seen:** Nothing. To hear: a shorter, simpler echo, mainly on headphones. He should compare it once.
- **tests:** Existing: sound, sound-small, sound-above and the rose sound tests. New: with the saver no convolver is made; volumes 0 leads to suspend after 2 s and a volume up to resume; loudness within 1 dB of the old one in an offline render; no late notes with a beat of 120 ms.
- **saving:** From 53 to about 25-32 ms of computing per second while walking (23 measured without any hall on a server, plus an estimate for the delays). Volume 0: everything.

## 5. Less work for the same picture

- **files:** web/sky/look.js (725-733, 793), web/sky/echo/minimap.js (53-62), web/sky/sky.css (hint animations)
- **change:** At the end of apply(): round the shared colours, sun direction and fog colour in U to 1/2048 (1/8192 below 0.05); never round 'now' itself. Small map in the saver: one clock of 0.1 s for the land and all pins together, so they never drift apart; the arrow keeps turning every picture. Hint hand in the saver: about 10 steps a second.
- **seen:** Nothing, or at most a very fine stepping of the small map.
- **tests:** Existing: minimap.test, page_calm.test. New: a slow sunset still reaches its end colour after rounding; colour messages to the card below 60 a picture; page_calm no longer leaves out 'sky-up'; at most 10 map moves a second in the saver.
- **saving:** 23% fewer graphics calls in the isles (counted by the colleague), script -1 to -6% (noisy). Map: a large part of 25-34 ms painting a second while walking (estimate).

## 6. Heat memory and a ceiling of 60

- **files:** web/sky/echo/heat.js (10-20), web/sky/main.js (353, 354), web/sky/device.js (82, 92, 108)
- **change:** createHeat({ from, remember }): keep the best base of this visit outside the function, apart for saver on and off, not on disk. Keep 'warm' over a change of land. createPace({ most }): touch gives 60, and the 'present' of a faster rhythm never goes above it; computers stay as they are.
- **seen:** On a long hot session the picture gets a little softer (floor 0.62, as now). On a 120 Hz phone without the saver: 60 instead of 120.
- **tests:** Existing: fight-heat.test, pace.test ('a screen of 120'). New: two heat meters one after the other, the second on a phone that is 1.65 times slower: warm within 90 s; most 60 at 120 Hz gives an even 60; without most it stays 120.
- **saving:** For the owner: the cooling that exists already starts working after a change of land (up to -36% pixels while warm; less when the 0.62 floor is reached). For a phone that reaches 120 now: half of all work.

## 7. The staff app sleeps behind the game

- **files:** web/app.js (1558 timer, openSky), web/styles.css (1193)
- **change:** While rush-open is set: the root of the app gets visibility hidden, and every animation under it pauses. The game, dialogs and toasts stay outside it. The 1 s timer stops early while playing() and runs once when the game closes. The update check stays as it is.
- **seen:** Nothing while playing. On closing, the app is back at the same place with the right time.
- **tests:** New browser test: clock in, open the game, no running animation and no changed text outside #sky-root for 5 s; close it and check scroll position, clock and focus; a toast above the game is still visible.
- **saving:** Not measured. At most one repaint per beat of the screen for somebody who is clocked in, close to nothing for others.

## 8. Only with his yes: saver on for every phone, and thinner grass

- **files:** web/sky/main.js (before 62), web/sky/texts.js (451), web/sky/echo/settings.js (37), web/sky/nature.js (19-23, 742)
- **change:** (a) Once per player on a touch device: if not told('cool'), mark it and set saver true, with one line on screen and a clear switch 'Cool and economical'. A later choice is never overwritten. (b) In the saver: grass 5.6 instead of 7 tufts a square metre and the lighter model from 17 instead of 24 m, chosen when a land is built. The distance stays 33 m.
- **seen:** (a) Colleagues who have 60 pictures now get 30. (b) Slightly thinner grass, just as far away.
- **tests:** Existing: profile tests. New: a touch player gets the saver once and a computer never; after switching it off it stays off; grass triangles with the saver lower and far still 33.
- **saving:** (a) For a phone without the saver now: half the pictures and about 40% fewer pixels per picture (calculated from full sharpness). (b) About 5-9 thousand triangles a picture (estimate).

## remaining

All numbers are work per second compared with now. They are not watts and not degrees. Commits 1-7 are included, commit 8 is not.

SAVER ON (the owner), walking or fighting, 30 pictures a second as now:
- Pixels x shading: 65-80% remains. Pixels alone 77% (calculated). Measured total picture time with commits 1-3: 66-69% in castle, isles and bellwater (software renderer, median; fastest pictures 67-74%).
- Triangles including shadow: 86-90% remains (measured).
- Draws: 81-82% remains (measured).
- Own script: 75-90% remains (estimate: fewer draws and no shadow pass, fewer colour messages).
- Sound: 50-60% remains (server measurement plus an estimate for the small echo).
- Wake-ups: screen callbacks the same (60 a second, they cost almost nothing); sound timer about 8 instead of 17.
- Everything together: about 65-80% remains (estimate). So a quarter to a third less while walking, not half.

SAVER ON, standing still for more than 5 seconds: about 45-55% remains. On an iPhone in its own low power mode 30 stays 30 there, so 65-80%.
SAVER ON, world map open: about 22-30% remains.

SAVER OFF:
- 60 Hz phone: 90-100% remains. Almost nothing changes, because that player keeps shadows, lines and 60 pictures.
- Phone that really reaches 120 now: about 50% remains.
- Standing still: 90-100% of what it is now (already 30).
- A phone that goes from saver off at 60 to saver on (commit 8a): about 25-40% remains.

HONEST ANSWER TO 'DRASTICALLY': for this owner the total depends on how often he stands still or looks at the map, and nobody has measured that. If walking is still too hot, the next step is sharpness 0.72 (67% of today's pixels), then trimmed clouds and leaves. Going below 30 pictures while walking would hurt the smoothness he asked to keep.

## rejected

- Shadow every second picture: tried before, and the uneven pictures were felt. It also keeps the more expensive part, reading the shadow.
- Tier low for the saver: takes away grass, view distance and the richer shader.
- Shorter grass (27 m), a triangle budget that hides far things, fewer clouds, no sun beams: visible loss of view distance or mood for a few percent.
- Clouds at half resolution: extra full-screen blend and soft edges around trees and hair.
- Sound at 32 kHz and one compressor less: risk of broken or distorted sound on iPhones. Perhaps 32 kHz later, after a real test with Bluetooth.
- Waiting with setTimeout between pictures: can break the even 33 ms rhythm.
- Lantern loop skipped by day: lantern strength is not 0 by day.
- Heat base kept for 14 days: low power mode would then look like heat.
- Friend positions less often, and animals stepping less often in fights: risk for playing together, small gain.
- Less garbage, slower small timers, labels on their own layer: under 2% or unproven.
- For a second round, each with its own measurement: trimmed clouds and leaves, simpler far ground, view check only when the lens moved, far scenery at half rate, the flock in bellwater for players without the saver, the sender of 375 KB a picture in the park, and the cause of the double style work in fights.

## unknown

WHAT ONLY A REAL PHONE CAN TELL
- How much cooler it gets and how long the battery lasts. Test: same land, same route, 10 minutes with the old and the new version, starting equally cool, same screen brightness, not charging; note the battery percentage before and after.
- Whether he misses the tree shadows, and whether 0.77 looks sharp enough in his hand.
- Whether 20 pictures a second while standing still bothers him.
- Whether the iPhone stores the depth picture now, so whether that line helps at all.
- How heavy the echo hall is on an iPhone: my colleague measured it on a server.
- Whether his phone gives this app 30, 60 or 120 beats a second.

WHAT WE DO NOT KNOW FROM THE REPORTS
- How much of a session he stands still or has the map open. The new fields in commit 1 will show it.
- The heat number can mislead after this release: with less work the phone may lower its own clock, and then the number rises although the phone is cooler. It also started again at 100 in every land, so old and new numbers cannot simply be compared.

LIMITS OF MY OWN CHECK
- One run per land (castle, isles, bellwater), at a smaller picture (779 px wide), software renderer, other jobs running: single differences under about 10% are noise.
- The pictures I viewed were daytime at the arrival point of those three lands. Night, caves, fights, peak, haunt, fair, park and skerry were not viewed without shadows.
- The rhythm was simulated in node with a patched copy of device.js, not in a browser.
- The game folder was not changed. I stopped my remaining browser runs (a second castle run and peak) because the disk was almost full for a while: 9 MB free at the lowest point, 1.7 GB when I last looked. Keep an eye on that before building.

DECISIONS FOR THE OWNER
1. Shadows away in the saver: yes or no. If no, commit 2 keeps the shadow with 2 looks instead of 5 and saves clearly less.
2. Saver on by default for all colleagues' phones (commit 8).
