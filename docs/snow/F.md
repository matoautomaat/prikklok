# BUILDER F: SONG

This text and the git repository are all you need. Sections 0-2 are the same for all six builders; your own part is section F, after them. Read all of it before you begin.

## 0. WHAT WE MAKE (the same for all six builders)

"Wolkentuin / Echo Isles" (云上花园) is a small 3D browser game: three.js r188, vanilla JavaScript modules, no build step, phone first. Lands lie on the backs of flying lion turtles.
This job is one big quest with an in-game film at its end:

1. **Hints.** The frost side of Ebbstone Coast (land `skerry`) is empty. Somebody in rags hangs in a cage above the bull giant, Warlord Ashyoke (land `peak`, his place is the Slag Yard, level 38), and hums.
2. **The cage.** She sits there before, during and after his fight. When he falls he drops an ice key and seven old ox shields come down on chains. Take the key, jump up, open the cage.
3. **"Please, take me home."** She does not know her own name any more. You press "Follow me". She follows for eight minutes of play and describes her home; you work out which land it is. When the time is over she walks home by herself. Nothing is ever lost.
4. **At home** there is only snow. "Please, I need my little one." Her living snowman, Tuantuan 团团, got lost in the Whispering Woods (land `isles`, area `grove`). You follow his traces and find him. He follows you, or rolls home by himself.
5. She and the snowman may be found **in any order**.
6. **Both home.** One button: "Let her sing". A film of 96 seconds in the game itself: she sings (Chinese, English beneath) and pulls a palace of ice out of the earth with her hands. At the top she remembers who she is: Eira 霜澜. The rags leave as feathers. The dress under them is her normal dress.
7. The castle is real for **one real day**: stairs, hall, gallery, spiral, roof, an ice slide down. Then it melts and the quest can be done again.

**What makes it ours.** A Chinese winter palace (moon gate, upturned eaves, cracked-ice-and-plum lattice, lotus lamps, moon pavilion) that breaks out of the ground as raw blue glacier. A home built with others watching. A theme: *remembering who you are*. A gourd-shaped snowman with a rice bowl for a hat.
**Everything is original.** No character, dress, building, dance, melody, sentence or name from any existing film, game or song. Do not search for one as an example, do not name one in code, comments or commits. In particular do not make: a cloak thrown into the wind; a foot stamped on the ground to make a star-shaped floor; a six-pointed star floor; running up a stair while it grows in front of her; letting her hair down; a dress that grows up her body; slamming doors; a snowman of three balls with a carrot and twigs; a song about letting go, being alone, or fearing her own power.

---------------------------------------------------------------------------------------------------
## 1. RULES

**Repository and branches.** `github.com/matoautomaat/prikklok`. It is **public**: no names of staff, no keys, no photos, no private notes, nothing that was sent to you privately.
- Read first: `AGENTS.md`, `docs/AI-DEVELOPMENT-COORDINATION.md`, `docs/style/STYLE-GUIDE.md`.
- Base: `origin/claude/release-47b`, commit `a5470570`. All line numbers here are of that commit; if a line moved, search the quoted name. (Do not start from `claude/release-47`: that is another line of work.)
- Your branch: `claude/w-snow-a` … `claude/w-snow-f`. Integration: `claude/w-snow`, only builder A pushes there. Never push to `main`: it goes live to everybody within a minute. No force push, no reset of other people's work, never a bare `git stash`.
- Paths without a root below are under `web/sky/`.

**Never.** No paid or credit service, no generated pictures, models or music from outside. No change to Eira's present figure: `assets/tales_eira.pack`, `tales_eira.webp`, `tales_eira_s.webp`, her lines in `echo/tales/looks.js` and her paint stay byte for byte. No pet or snowman ever fights. No word in another language than English and Chinese. No client trust: the service decides the key, progress and reward. Nothing of the staff app (`web/app.js`, `index.html`, …) and nothing in the live database. No deploy.

**Style.** Painterly toon: big calm shapes, soft edges, warm light against cool shade, a dark outline only on medium and high. It must look made by the same hand as the rest of the coast. Take pictures and look at them; send the ugly ones too.

**Phone budget.** iPhone landscape 844x390. Two tiers matter: `low` (dpr 1.6, no shadows, no outline, view 50) and `medium` (dpr 2.1, one shadow map 1024 over 21 m, outline on, view 78). Newer iPhones get `medium` (`device.js` chooseTier), so **measure both**.
| | low | medium |
|---|---|---|
| any view, everything together | goal 90 calls / 130k triangles, never over 120 / 220k | never over 140 / 260k, shadows and lines included |
| during the film | ≤ 100 / 170k | ≤ 125 / 220k |
First load unchanged: everything through dynamic `import()` and `fetch` when the player is near. Each pack ≤ 330 kB. Song ≤ 1.5 MB. Outlines: only on figures, never on the castle or land.

**Working rules.** New things in new files. Files shared with the rest of the game are changed only by builder A; others write the exact lines they need in their hand-over under "Please". No module imports another builder's module: you get everything through `K` (section 2.2). Start from the stubs of section 2, so you can work alone from the first hour.
English comments, short. "Tested" means you ran it. Say what you did not try (a real phone, two players).

**Run and test.**
```sh
python3 -m http.server 8080 -d web   # http://localhost:8080/sky/play.html  no account, nothing goes to a server
#  ?place=skerry|peak|isles  &tier=low|medium|high  &hour=0..1  &weather=clear|mist  &lang=zh  &fresh=1
node --test tests/sky/<file>.test.mjs         # one file; pictures need Playwright: NODE_PATH=$(npm root -g)
```
In the page `window.__sky` has `state, set(x,y,z,yaw), parts, store, w, cam`.

**Measuring.** `w.renderer.info.render.calls / .triangles` after one picture, written in the corner of every picture you deliver, for tier low and medium.

---------------------------------------------------------------------------------------------------
## 2. INTERFACES (exact; metres, radians, seconds unless it says ms)

World as in the game: y up. An angle a gives x = cx + r·sin a, z = cz + r·cos a. A solid's `y` is its **top**, `h` its thickness downward.

### 2.0 Places (one table for all; put in `echo/snow/places.js`, builder A, nobody writes a number of his own)
Castle middle **H = (-54, -43)** on the coast, front to +z. "Local" means x - Hx, z - Hz.
| name | land | x, z (y) | note |
|---|---|---|---|
| `open` she kneels and sings | skerry | -54, -22 (0) = local 0, 21 | 8.6 m free, on old solid ground |
| `player` in the film | skerry | -52.2, -18.5 (0) = local 1.8, 24.5 | facing the castle |
| `eira` waits | skerry | -52, -20.5 (0) | 7.2 m free |
| `pal` waits | skerry | -49, -21 (0) | 5.2 m free |
| `lantern` half-sunk stone lantern, replay | skerry | -58.5, -22 (0) | 7.7 m free |
| `tove` on her dune | skerry | -15.4, 34.6 (0) | as today |
| `beachview` for pictures | skerry | local 30, 78, eye y 7 | |
| `yard` centre, r 15 | peak | -68, -14 (0) | floor measured: 0.00 |
| `cage` floor | peak | -78, -14 (11.5) | |
| `trail` of the snowman | isles | (-36,13) (-41,14.5) (-48,13) (-54,12) (-60,14) (-65,9) (-66,2) (-66,-5) (-66,-10) | about 51 m, walked in the real simulation in 7.5 s; wood floor y -2.4 |
| `hide` | isles | -66, -10 (-2.4) | end of the trail |
Moved because of the castle: wild home `sk_rime1` → (-62, -8), `sk_rime2` → (-34, -18), fight home of the old tale (`t_ice1`) → (-28, -12). Nothing wild lives within 30 m of H.

### 2.1 `echo/snow/cues.js` (written by F; everybody copies exactly this as a stub)
```js
export const BPM = 80, BEAT = .75, BAR = 3, END = 96;           // T = seconds since the start of film AND song
export const PARTS = { intro: 0, verse: 12, lift: 36, chorus: 48, quiet: 72, last: 78, outro: 90 };
// [id, start, seconds, kind]   kind 'burst' = raw glacier shoots up hard; 'soft' = climbs and unfolds
export const GROW = [
  ['seam', 10.5, 2, 'soft'], ['stair', 12, 9, 'soft'], ['plinth', 24, 6, 'soft'], ['falls', 27, 6, 'soft'],
  ['queL', 36, 4, 'soft'], ['queR', 37.5, 4, 'soft'], ['cols', 39, 7.5, 'soft'],   // 8 columns, one a beat: 39 + .75 i, each 2.25 s
  // 46.5 - 48: nothing moves, nothing sounds
  ['rear', 48, 1.3, 'burst'], ['shell', 49.5, 1.3, 'burst'], ['upper', 51, 1.3, 'burst'], ['gate', 52.5, 1.5, 'soft'],
  ['floor', 54, 3, 'soft'], ['walls', 55.5, 3.5, 'soft'], ['gallery', 57, 3, 'soft'],
  ['lamps', 60, 4, 'soft'], ['spiral', 62, 6, 'soft'], ['eaves', 63, 6, 'soft'],
  ['terrace', 65, 3, 'soft'], ['pavilion', 67, 3, 'soft'], ['sky', 69, 2, 'soft'],
  ['crown', 78, 6, 'soft'], ['finial', 83.4, .6, 'burst'], ['slide', 87, 3, 'soft'],
];
export const LIFT = { t0: 62, t1: 71, y0: 4.2, y1: 26.2 };       // the round moon disc of the hall floor carries her up; y = y0 + (y1-y0)·k²(3-2k)
export const LIT = { t0: 78, t1: 90, y0: 0, y1: 46 };            // lights go on from the foot to the crown
export const HANDS = [9, 12, 24, 27, 36, 37.5, 39, 48, 49.5, 51, 54, 57, 60, 62, 65, 67, 69, 72.75, 78, 83.4, 87]; // a gesture is at its furthest within .1 s of these
export const LINES = [ /* [from, to, zh, pinyin, en] */
  [12, 18, '风里有谁在叫我', 'fēng lǐ yǒu shéi zài jiào wǒ', 'Somebody calls me in the wind'],
  [18, 24, '脚下的雪还记得', 'jiǎo xià de xuě hái jì de', 'The snow beneath my feet remembers'],
  [24, 30, '我走过好长的路', 'wǒ zǒu guò hǎo cháng de lù', 'I have walked so long a road'],
  [30, 36, '原来家一直等我', 'yuán lái jiā yì zhí děng wǒ', 'And home was waiting all along'],
  [36, 42, '手心里有一点光', 'shǒu xīn lǐ yǒu yì diǎn guāng', 'There is a small light in my palm'],
  [42, 46.5, '你陪我把它点亮', 'nǐ péi wǒ bǎ tā diǎn liàng', 'With you beside me, it can shine'],
  [48, 54, '我回来了，我的雪', 'wǒ huí lái le, wǒ de xuě', 'I have come home, my snow'],
  [54, 60, '一片一片搭成家', 'yí piàn yí piàn dā chéng jiā', 'Flake upon flake becomes a home'],
  [60, 66, '我是谁，我知道了', 'wǒ shì shéi, wǒ zhī dào le', 'Who I am, now I know'],
  [66, 72, '我回来了，门开着', 'wǒ huí lái le, mén kāi zhe', 'I have come home, the door is open'],
  [78, 84, '我回来了，我的雪', 'wǒ huí lái le, wǒ de xuě', 'I have come home, my snow'],
  [84, 93, '有你们，就是家', 'yǒu nǐ men, jiù shì jiā', 'With all of you, this is home'],
];
export const MOUTH = []; // [T, how open 0..1], filled by F from the sung syllables; until then: open .5 while a line runs
```

### 2.2 `K`, given to every part by the conductor (`echo/snow.js`, builder A)
```js
K = { X, C, w, THREE, look, audio, me,      // as every living part of the game gets them (X = the shared context, C = the course, me = your place)
      tier: 'low'|'medium'|'high', low: boolean, still: boolean,   // still: the person asked for less movement
      places,                                // 2.0
      now(): ms,                             // the shared clock
      state(): Snow,                         // copy of the saved state, already renewed by fresh()
      t(key): string, say(who, key, sec), ask(who, key, [k1, k2]): Promise<boolean>,
      call(doWhat, more): Promise<{ ok, snow, gave, why }>,
      solids: { add(list): id, drop(id) },   // through C.more
      night(k),                              // 0..1, set every picture while a film runs: the coast by night over the real hour
      hush(on, who) }                        // land music off/on through one counter, never set audio.quiet yourself
```
A part is made by `create…(K)` and has at least `update(dt)`, `dispose()`, and the numbers `calls`, `tris` (what it draws now). After `dispose()` nothing of it is left in the scene, in `C.solids` or on the card.

### 2.3 The parts
```js
// B cage.js
createCage(K) -> { set({ held, key, open }), swing(k), way(on), unlock(): Promise, get near(): null|{ id:'open', at }, at:{x,y,z}, update, dispose }
// B land.js   (also owns Tove on her dune)
createLand(K) -> { set({ stage:'bare'|'castle'|'melt', k }), glow(k), prints(who, x, z, yaw, dt), aurora(k), light(on), figures: { tove }, update, dispose }
// C people.js
createCover(K, figure) -> { shown(k), hood(k), fray(k), update, dispose }          // 0..1 each. hood 1 = on; fray 1 = every strip has left
// C pal.js    the interface of echo/tales/figure.js: root r h place walk fade lookAt do float cheer update end, and
createPal(K) -> Figure & { pop(), ball(on), sneeze(), offer(id), bowl(k), give(k), sad(k), sing(k), voice(name) }   // bowl: how far it is lifted off his head
// C trail.js
createTrail(K) -> { set({ on, n }), get near(), update, dispose }
// C follow.js
createFollow(K, figure, { r:1.7, side:-1|1 }) -> { on, start(), leave(to), hold(at), update(dt) }
// D castle.js, castle_plan.js, ice.js, shapes.js, far.js
createCastle(K) -> { build(): Promise, time(T), melt(k), lit(k), view('out'|'in'|'film'), disc(): {x,y,z}, solids(): Solid[],
                     inside(x,y,z): 0..1, point(name): {x,y,z,yaw}, part(id): { box, front(T): {x,y,z} }, update, dispose }
       // point names: 'door','hall','lamp','sky','eira','pal','slide'
createFar(K) -> { show(k), melt(k), lit(k), time(T), dispose }
// E film.js, moves.js, fx.js
createFilm(K, { castle, far, land, eira, pal, cover, song }) -> { play({ again }): Promise<'end'|'skip'>, get on, get T, skip(), pose(T), dispose }
       // pose(T) puts EVERYTHING in the state of T without playing. It gives the same picture from whatever state it comes.
// F song.js
createSong(K) -> { load(): Promise<boolean>, play({ from:0 }), stop(fade=.6), get T, get running, far(m), dispose }
```
**One clock**: `film.T = song.T`. Nobody has a timer of his own; castle, light, hands, sparks and words are functions of T.
Order in one picture: follow → figures → cover → film (camera last) → castle.time → land → song.far.
Growing meshes must have `mesh.userData.always = true` (else `echo/unseen.js` hides what has not grown yet) and `geometry.userData.lite = { full: indexCount, forms: [] }` (else `echo/lighter.js` replaces the shape without its growth attributes), and `frustumCulled = false` or a hand-set bounding sphere.

### 2.4 Too heavy? This goes first, in this order
1 wall reliefs · 2 small lanterns 24 → 10 · 3 aurora in the film down to one curtain · 4 second eave of the que towers · 5 traces of others · 6 falls beside the stair · 7 gallery rail as a flat sheet · 8 beach guests off as seen from the headland · 9 half the feathers of the back roofs.
**Never**: her hands on the beat, the eruption, the lotus opening, walking to the top, the feather, Tuantuan's face, the far view from the coast.

### 2.5 Gates
1. **Before the expensive work, shown to the owner**: the hook sung with the full band and once dry; Tuantuan in 3D from four sides; Eira in the rags; the grey palace rising to a click, 96 s; **one finished piece of the palace** (moon gate, one column, a corner of a roof, the lamp) in real light of evening and night; the headland by day and night.
2. **Whole quest playable**, plain where not ready.

### 2.6 Hand-over
Push your branch, then write to the lead: commit, what works, what you saw with your own eyes, numbers (low and medium), pictures, "Please" lines for A, what is not tested. Commit messages in English, plain. Do not merge others' branches; builder A does that in the order A, B, C, D, F, E.

---------------------------------------------------------------------------------------------------

## F. THE SONG, 《雪会认得我》 "The Snow Will Know Me"

**You own**: `echo/snow/song.js`, `cues.js`, `art/sky/music/snow_song.py`, `art/sky/snow/song_voice.py`, `assets/snow_song.mp3`, `assets/snow_song.json`, `tests/sky/snow_song.test.mjs`. **You begin first**: hook and the two hardest lines, before anything else. The owner hears it before the rest of the song is made.

### F1. Form
D major pentatonic colour (D E F# A B), 80 beats a minute, 4/4, 32 bars = 96.0 s. Voice A3-D5: warm chest colour in the verse, open in the chorus. A homecoming song, warm and proud, not sad and not angry.
| bars | T | chords, one a bar |
|---|---|---|
| intro 4 | 0-12 | D without its third, D, Gmaj7, nothing (from 9.0; at 10.5 the turtle calls) |
| verse 8 | 12-36 | D Bm7 G A / D F#m G Asus4 |
| lift 4 | 36-48 | Em G A A (last bar: two beats, then **silence** 46.5-48) |
| chorus 8 | 48-72 | G A F#m Bm / G A Em7 A |
| quiet 2 | 72-78 | Gmaj7, Asus4 |
| last chorus 4 | 78-90 | G A Bm D |
| outro 2 | 90-96 | G over D, D |

### F2. Melody (beats; r = rest)
| T | words | notes / beats | English line |
|---|---|---|---|
| 12 | 风里有谁在叫我 | D4 1, E4 1, F#4 1, A4 1, F#4 1, E4 1, D4 2 | Somebody calls me in the wind |
| 18 | 脚下的雪还记得 | E4 1, F#4 1, A4 1, B4 1, A4 1, F#4 1, E4 2 | The snow beneath my feet remembers |
| 24 | 我走过好长的路 | r .5, F#4 .5, A4 1, B4 .5, A4 1.5, F#4 1, E4 .5, F#4 2.5 | I have walked so long a road |
| 30 | 原来家一直等我 | A4 1, F#4 1, E4 1, D4 1, E4 1, F#4 1, E4 2 | And home was waiting all along |
| 36 | 手心里有一点光 | r .5, E4 .5, F#4 .5, A4 .5, F#4 1, A4 .5, B4 .5, A4 3, r 1 | There is a small light in my palm |
| 42 | 你陪我把它点亮 | F#4 .5, F#4 .5, A4 1, A4 1, B4 1, A4 .5, B4 1.5, r 2 | With you beside me, it can shine |
| 48 | 我回来了，我的雪 | F#4 .5, B4 .5, A4 1, D5 2, B4 1, A4 1, F#4 2 | I have come home, my snow |
| 54 | 一片一片搭成家 | E4 .5, A4 .5, F#4 1, B4 2, A4 1, F#4 1, E4 2 | Flake upon flake becomes a home |
| 60 | 我是谁，我知道了 | F#4 1, B4 1, A4 2, B4 .5, D5 .5, B4 1, A4 2 | Who I am, now I know |
| 66 | 我回来了，门开着 | F#4 .5, B4 .5, A4 1, D5 2, B4 1, D5 1, A4 2 | I have come home, the door is open |
| 72 | (hum) | A4 2, F#4 1, E4 1, F#4 2, A4 2 |  |
| 78 | 我回来了，我的雪 | F#4 .5, B4 .5, A4 1, D5 2, B4 1, A4 1, F#4 2 | I have come home, my snow |
| 84 | 有你们，就是家 | A4 1, B4 1, D5 2, B4 1, A4 1, D5 6 | With all of you, this is home |
- **The hook** is the line at 48: up a fourth, a small step back, up to the top. People should hum it after two hearings. It is prepared four times: her humming from the cage, her hum in the intro, a music box in the lift, Tuantuan's two notes (A5 D6).
- 24 and 36 start off the beat and move faster: the song walks, then hurries, before it opens.
- 66 is the hook again with a new ending. 78 is the hook with a second voice a third below.
- The syllables 了 (48, 60, 66) and 得 (18) are held: listen to these first. Neutral syllables 的 了 着 们 stay light.
- **Is it new?** Compare the interval row of the hook (+5 -2 +5 -3 -2 -3) with melodies you know and have three listeners say what it reminds them of. Too near to something: change the notes, not the words or the beats. Then only `cues.js` and this table change.
- All words were written for this job. Have a native speaker read them before the mix.

### F3. Band, all own synthesis
Base in the repository: `art/sky/music/coral_nights.py`, `listen.py`; and `git show origin/claude/w-summon:art/sky/kite_song.py` (plucked string, keys, bass, formant choir, drums, hall, 147 lines). Python 3 with numpy, scipy, soundfile, ffmpeg.
Guzheng figures; bamboo flute answering in the gaps; soft low strings; frame drum from 24, off-beat clicks of ice from 36; **from 48 big drum and drums in double time**, broad strings and warm low brass; glass harp for the ice; choir of women on "a" from 60 and 78. Each GROW start has a pitched ice sound inside the chord. 48, 49.5 and 51 are the three deepest hits of the song (40-90 Hz, short, no roar), each with a crack of glacier. The turtle at 10.5 like `echo/turtle_voice.js`, mixed into the file.

### F4. The voice
Kokoro (open text-to-speech, Apache 2.0, runs without a graphics card) speaks, your own processing sings.
```sh
python3 -m venv v && . v/bin/activate
pip install numpy scipy soundfile onnxruntime "misaki[zh]" faster-whisper pyworld-prebuilt    # or pyworld
# model: the public ONNX export of hexgrad/Kokoro-82M (model .onnx, tokenizer.json, voices/*.bin, 522 kB a voice)
# voices to try: zf_xiaoxiao, zf_xiaoyi, zf_xiaobei, zf_xiaoni (female Chinese; the makers themselves rate them "D")
```
Model and voices stay out of the repository; only the finished song goes in, with the licence named in the script.
1. Get the sound signs with misaki; check them by hand for the about 45 different syllables. Speak whole lines slowly (speed .7-.8), very short text sounds bad.
2. Find the borders of the syllables by energy and voicing, correct once by hand, keep the table in the script.
3. pyworld: pitch, spectrum, breath. Stretch only the vowel. The consonant keeps its spoken length and comes **before** the beat; the vowel starts on it.
4. New pitch: glide 60 ms, a small overshoot, vibrato 5.4 Hz ± 25 cents from .35 s on long notes, drift ± 6 cents. Keep 15 % of the spoken tone in the first 120 ms, so words stay clear.
5. Formants moved by at most 4 %; lift 2.8-3.4 kHz on long notes; loudness by phrase; breaths between lines.
6. Chorus doubled (± 7 cents, 18 ms), a third below in the last chorus, hall 1.8 s, voice 3 dB over the band.
7. Whisper reads at least 80 % of the characters of the dry voice; held notes under 15 cents wrong. Then people listen: numbers alone do not decide.
**If it is not good enough**, decide after the first two lines: (a) another voice; (b) the voice softer inside a choir that sings the same words; (c) verse half spoken, close and quiet, chorus by the choir; (d) hum and choir on "a" and "u". Words on the screen and the film stay the same. The owner hears the hook **with the full band and once dry**, and what you think of it yourself. No paid voice, no song generator, no singer's voice copied.

### F5. File and player
- MP3, 96 kb/s, **mono**, 32 kHz, about 1.15 MB (limit 1.5), -16 LUFS, peaks ≤ -1.5 dB. Pad .2 s at the start: T = place in the file - .2; measure the real start after decoding on Chromium and WebKit and put the difference in `snow_song.json`.
- Load by distance only: when both are at home, or within 60 m of H while the castle stands or a friend sings. Low priority, one try again after 30 s. Decode with `OfflineAudioContext(1, 1, 32000)`: 96 s mono = about 12.3 MB of memory; let it go 60 m away or 30 s after the film. Pattern: `echo/beach/dj.js:38-56`.
- `get T`: from `ctx.currentTime`; when the context is not `running` or the file is not there: from `performance.now()`. It never jumps back; when sound returns within the film, start the file at the running T.
- Land music off and on only with `K.hush(true/false, 'snow')`.
- `far(m)`: hum from the cage (few notes in code, no file), a friend's song by distance (0 at 90 m), music box with the hook every 90 s in the hall.
- Out: `cues.js` with `MOUTH` filled (from the measured vowels), and `snow_song.json` with the line starts.

### F6. Tests
- `tests/sky/snow_song.test.mjs`: every line has as many notes as syllables and exactly its beats; 96.0 s; GROW and LINES without overlap or gap where none is meant; file size and length; `T` keeps running without a sound card and never goes back (fake context: suspended, closed, resumed); buffer let go.
- Report: line starts ± .04 s, loudness, whisper text of the dry voice, pitch table of held notes.
- To hear: hook dry, hook with band, verse and chorus dry, whole song, the ladder (a)-(d).

### F7. Accepted when
After two hearings you hum "wǒ huí lái le". At 48 it lifts you. A Chinese listener understands every line without reading, or you say honestly which not.
