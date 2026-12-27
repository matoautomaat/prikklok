# Where the sound of the Hundred-Year Night comes from

The files in `web/sky/assets/rose/` are made by `art/sky/rose_sound/`. Nothing comes from a film, a series or another game; no paid service was used.
The tune is our own and grows out of the lullaby the player rings on Elowen's rosebuds in "The Longest Nap" (`web/sky/echo/rules/tales.js`). Music box, hall, glassy tones and the snapping string are worked out in the scripts.

**The orchestra**: VSCO 2 Community Edition by Versilian Studios, <https://versilian-studios.com/vsco-community/>: "Licensed under CC0 (Creative Commons Zero) you can do whatever you want with these samples" (read on that page, 27-12-2026).
Taken from the maker's own download there (`VSCO-2.1-XRNI-20170216.zip`): harp, glockenspiel, violins, violas, cellos, basses, solo violin, flute, oboe, clarinet, horn, timpani, cymbals, triangle, bell tree, bass drum. No recording is in this repository as it was, only our mixed music.

**Recordings.** Cut and filtered as in `nature.py`. Freesound clips come out of the open dataset FSD50K. The licence of every archive.org item was read in its licence field.

| Short name | Recording | Page | Licence | Used for |
|---|---|---|---|---|
| wind | john grzinich: Former rail line, Jindřichovice pod Smrkem, Czechia - wind in the forest trees | <https://archive.org/details/aporee_37592_43037> | Public Domain Mark 1.0 | wind.mp3, film |
| birds | avoelzing: Rote Lache - Black Forest, morning birds | <https://archive.org/details/aporee_44034_50101> | Public Domain Mark 1.0 | birds.mp3, film |
| thrush | Tomáš Šenkyřík: Song thrush in Zahorie, dawn chorus | <https://archive.org/details/aporee_54486_62318> | Public Domain Mark 1.0 | the thrush in birds.mp3 |
| stream | Flavien Gillié: Vallée des artistes, Linkebeek - Small stream | <https://archive.org/details/aporee_65196_75293> | Public Domain Mark 1.0 | stream.mp3, film |
| bees | the recordist named on the page: Lavacquerie, France - Bees | <https://archive.org/details/aporee_30059_34570> | Public Domain Mark 1.0 | bees.mp3 |
| chime | jmdh: Regency chimes 1 | <https://freesound.org/s/388314/> | CC0 1.0 (read on the page) | the small clocks |
| tower | JarredGibb: Church Clock Strikes 5.wav | <https://freesound.org/s/219048/> | CC0 1.0 (read in the licence list of FSD50K; the page itself answered 403) | the great clock (first stroke only) |
| tick | newagesoup: grandfather-clockdown | <https://freesound.org/s/337163/> | CC0 1.0 (read on the page) | tick, tock |
| wheel | carlychristensen: Fingerpads on Bike Spokes | <https://freesound.org/s/244951/> | CC0 1.0 (read on the page) | the thread that is spun |
| snap | payattention: stick snap.wav | <https://freesound.org/s/82802/> | CC0 1.0 (read on the page) | the thread that snaps, with a string of our own |
| match | scalywhale: Match strike 01 | <https://freesound.org/s/423809/> | CC0 1.0 (read in the licence list of FSD50K; the page itself answered 403) | a candle that catches, with tones of our own |
| puff | tlcolbe: Blowing Out Candle_softer.wav | <https://freesound.org/s/406646/> | CC0 1.0 (read on the page) | a candle that goes out |
| laugh | rwan0731: 3 people laughing together.mp3 | <https://freesound.org/s/399089/> | CC0 1.0 (read in the licence list of FSD50K; the page itself answered 403) | the ghosts laugh, behind a wall |
| laugh2 | alexmahfoudh: Riesas | <https://freesound.org/s/425403/> | CC0 1.0 (read in the licence list of FSD50K; the page itself answered 403) | the ghosts laugh |
| talk | SpliceSound: Indoor adult murmur, medium group.wav | <https://freesound.org/s/260122/> | CC0 1.0 (read on the page) | the ghosts murmur: forwards and backwards at once, no word can be heard |
| drop, drop2, drop3 | giddster: Water splash & drops 2 | <https://freesound.org/s/386440/> | CC0 1.0 (read in the licence list of FSD50K; the page itself answered 403) | the drop |
| crown | wormer2: Water splash, emptying a bucket 6 | <https://freesound.org/s/417752/> | CC0 1.0 (read on the page) | the crown of water |
| splash | ssierra1202: small splash | <https://freesound.org/s/391948/> | CC0 1.0 (read on the page) | the kingfisher |
| fish | ssierra1202: splashy | <https://freesound.org/s/391949/> | CC0 1.0 (read in the licence list of FSD50K; the page itself answered 403) | the first fish |
| wing | las98: 7. Aleteo 2.wav | <https://freesound.org/s/409643/> | CC0 1.0 (read on the page) | one wing beat |
| cloth | bbrocer: Paper Fluttering.wav | <https://freesound.org/s/382654/> | CC0 1.0 (read in the licence list of FSD50K; the page itself answered 403) | the dusk pulled off the sky |

**Making it again**: a folder `ROSE_LIB` with `ins/<instrument>/` (each `.xrni` of the download unpacked with unzip), `nat/<archive.org item>.flac|mp3` and `fs/<freesound number>.wav`; then from the root of the repository
`ROSE_LIB=/folder python3 art/sky/music/rose_song.py` (the song of the film, with our own sounds under it), `art/sky/rose_sound/day.py`, `quest.py`, and `node art/sky/files.mjs`. `listen.py` measures a wav: loudness of every bar, the notes in it, cracks.
