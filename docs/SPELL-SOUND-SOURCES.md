# Where the sounds of the ordinary spells come from

Five ordinary spells have sounds from real recordings: 38, 16, 19, 23 and 42; of six more (9, 39, 45, 50, 51, 21) the one or two sounds that were weakest. `art/sky/ult_sound/fight_small.py` cuts and layers them (the exact second and speed of each one stand in there), `web/sky/combat/sound_small.js` plays them. Nothing comes from a game, a film or a series, nothing was made by a paid service.
The five were chosen because the first three spell bars of the game hold 38, 16, 19 and 23, and the first hero 42. How often people really use a spell was not measured.
Added by us, calculated: a soft deep blow under the bursts of fire and the landing of the cloud. Everything else is a recording.
**Not read on the page itself:** where the table says "page itself not opened", the licence was read in the list that comes with the FSD50K dataset (made from freesound). A person should open those pages once before release.
`python3 art/sky/ult_sound/fetch.py <this file>` builds the folder of recordings again.

| spell | sounds (`web/sky/assets/spell/<name>.mp3`) |
|---|---|
| 38 a ball of fire | `fire_charge`, `fire_ready`, `fire_off`, `fire_burst_a`, `fire_burst_b` |
| 16 a blow that comes again | `again_ready`, `again_cut_a`, `again_cut_b` |
| 19 a ride on a cloud | `cloud_puff`, `cloud_step`, `cloud_storm`, `cloud_land` |
| 23 a ring of light | `ring_draw`, `ring_ping_a`, `ring_ping_b`, `ring_off`, `ring_shatter` |
| 42 swallow arrows | `swallow_call`, `swallow_bow_a`, `swallow_bow_b`, `swallow_wings`, `swallow_tick` |
| 9 the phoenix | `phoenix_cry` |
| 39 the crown of suns | `sun_gong`, `sun_flames` |
| 45 the fox of mist | `fox_yap_a`, `fox_yap_b` |
| 51 the wind that turns with you, and the glimpse of the dragon in it | `jade_whirl`, `jade_snap_a`, `jade_snap_b`, `jade_spirit`, `jade_low` |
| 50 the shield | `shield_clang_a`, `shield_clang_b` |
| 21 the shoulder | `ram_thump_a`, `ram_thump_b` |

| recording | used in | maker: title | page | licence | how it was cut |
|---|---|---|---|---|---|
| anvil_strike_forge | `shield_clang_a`, `shield_clang_b` | ldezem: Anvil - Lokomo A 100 kg - Forging hot steel 1 time | https://freesound.org/s/386116/ | CC0 1.0 (http://creativecommons.org/publicdomain/zero/1.0/) | cut 0-3.0 s; hp=70, treble=-3 |
| arrow_by | `swallow_bow_a`, `swallow_bow_b` | saturdaysoundguy: ARCHERY flyby 2.wav | https://freesound.org/s/394181/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| bonfire_hiss | `fire_charge` | surrey_film: Bonfire CU with hiss.aif | https://freesound.org/s/86342/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| bowl_tibetan_long | `again_ready`, `fire_ready`, `ring_draw`, `ring_off`, `ring_ping_a`, `ring_ping_b` | dersinnsspace: Tibetan bowl_center hit.wav | https://freesound.org/s/421829/ | CC0 1.0 (http://creativecommons.org/publicdomain/zero/1.0/) | cut 0-18.0 s; hp=100, nr=6 |
| breath_out | `cloud_puff`, `cloud_step`, `jade_snap_a`, `jade_snap_b`, `jade_spirit`, `jade_low` | carroll27: 151920_carroll27_exhale_mono.aif | https://freesound.org/s/398944/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| dog_growl_big_b | `jade_spirit` | pnthr: Growling Beast | https://freesound.org/s/341178/ | CC0 1.0 (http://creativecommons.org/publicdomain/zero/1.0/) | cut 5.0-10.1 s; hp=60, nr=6 |
| burning_air | `fire_charge` | sergeeo: burning air | https://freesound.org/s/242721/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| cloth_slide | `cloud_puff`, `ram_thump_a`, `ram_thump_b` | adcbicycle: 8.wav | https://freesound.org/s/13849/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| elec_spark_chamber_snaps | `cloud_storm` | jiri.lindovsky (radio aporee): CERN, Geneva, Switzerland - Spark chamber in the CERN exposition | https://archive.org/details/aporee_18389_21355 | Public Domain Mark 1.0 (http://creativecommons.org/publicdomain/mark/1.0/) | cut 0.5-30.5 s, high-pass 900 Hz, fades, level to -1 dB peak, 48 kHz 24 bit |
| fire_crackle_close | `fire_charge` | AlexanderChe: Fire.000924_0418.wav | https://freesound.org/s/410404/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| fire_roaring_wide | `sun_flames` | Aegersum: Fire -massive no cracking.wav | https://freesound.org/s/387924/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| fire_whoosh_ignite | `fire_burst_a`, `fire_burst_b`, `fire_off`, `fire_ready`, `phoenix_cry`, `sun_flames` | brachern: Match Ignite (No Strike) | https://freesound.org/s/398448/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| footfall_stomps_heavy | `again_cut_a`, `again_cut_b`, `ring_shatter`, `ram_thump_a`, `ram_thump_b`, `jade_low` | oscaraudiogeek: Stomping Ground Super Bassy | https://freesound.org/s/334228/ | CC0 1.0 (http://creativecommons.org/publicdomain/zero/1.0/) | cut 3.8-12.4 s; hp=30, declip |
| fox_bark_a | `fox_yap_a`, `fox_yap_b` | Peter Cusack: London Borough of Lewisham, Greater London, UK - Close Fox in the rain under the Flightpath | https://archive.org/details/aporee_19236_22327 | Public Domain Mark 1.0 (http://creativecommons.org/publicdomain/mark/1.0/) | cut 0.58-1.35 s; hp=200, nr=8 |
| fox_bark_b | `fox_yap_a` | Peter Cusack: London Borough of Lewisham, Greater London, UK - Close Fox in the rain under the Flightpath | https://archive.org/details/aporee_19236_22327 | Public Domain Mark 1.0 (http://creativecommons.org/publicdomain/mark/1.0/) | cut 5.38-6.05 s; hp=200, nr=8 |
| fox_bark_c | `fox_yap_b` | Peter Cusack: London Borough of Lewisham, Greater London, UK - Close Fox in the rain under the Flightpath | https://archive.org/details/aporee_19236_22327 | Public Domain Mark 1.0 (http://creativecommons.org/publicdomain/mark/1.0/) | cut 60.1-60.85 s; hp=200, nr=8 |
| furnace_ignite_a | `fire_burst_b` | ldezem: Gas furnace - Relaxed ignition  | https://freesound.org/s/386162/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| furnace_ignite_b | `fire_burst_a`, `sun_flames` | ldezem: Gas furnace - Ignition tight | https://freesound.org/s/386163/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| glass_clink | `ring_ping_b` | TheWah: clinking glass.aiff | https://freesound.org/s/104815/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| glass_heavy_break | `ring_shatter` | FxKid2: Crash.wav | https://freesound.org/s/367624/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| glass_hit_a5 | `again_ready`, `ring_ping_a`, `ring_shatter` | spectral9: Wine Glass Hit A5 | https://freesound.org/s/255651/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| glass_tone_soft | `ring_draw`, `ring_off` | ssalo: 22 Tehoste_lasinsoitto11.m4a | https://freesound.org/s/418912/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| glass_window_break | `ring_shatter` | krnash: Breaking Glass Window.wav | https://freesound.org/s/389793/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| gong_bronze_dark | `sun_gong` | Veiler: Gong sabi 1.wav | https://freesound.org/s/209918/ | CC0 1.0 (http://creativecommons.org/publicdomain/zero/1.0/) | cut 0-16.0 s; hp=30, nr=6 |
| gong_warm_deep | `sun_gong` | psuess: Gong2_96Khz24bit.wav | https://freesound.org/s/194433/ | CC0 1.0 (http://creativecommons.org/publicdomain/zero/1.0/) | cut 0-13.0 s; hp=30, nr=6 |
| hawk_cry | `phoenix_cry` | Matt Rogalsky: Mikisew Provincial Park, Ontario, Canada - Broad-winged hawk | https://archive.org/details/aporee_32725_37609 | Public Domain Mark 1.0 (http://creativecommons.org/publicdomain/mark/1.0/) | cut 126.3-127.9 s; hp=1500, nr=10 |
| lid_b | `shield_clang_a` | Necrosensual: lid08.wav (a large pot lid) | https://freesound.org/s/33925/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| lid_c | `shield_clang_b`, `sun_gong` | Necrosensual: lid06.wav (a large pot lid) | https://freesound.org/s/33923/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| longbow_a | `swallow_bow_a` | saturdaysoundguy: Longbow Release 1.wav | https://freesound.org/s/394178/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| longbow_b | `swallow_bow_b`, `swallow_tick` | saturdaysoundguy: Arrow  Loose.wav | https://freesound.org/s/394185/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| rock_quarry_blows | `shield_clang_a`, `shield_clang_b` | Frank Schulte: Sveio, Norwegen - Norway, Sveio, stone quarry (radio aporee) | https://archive.org/details/aporee_14776_17234 | Public Domain Mark 1.0 (read in the licence field of the archive.org item) | cut 123.9-133.9 s; hp=60, nr=8 |
| smoke_bomb | `cloud_puff`, `fire_burst_a`, `fire_burst_b`, `ram_thump_a`, `ram_thump_b` | vckhaze: Smoke Bomb | https://freesound.org/s/332602/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| swallow_a | `swallow_call` | Flavien Gillié: 1 Rue Notre Dame, 24550 Villefranche-du-Périgord, France - Swallows - Hirondelles | https://archive.org/details/aporee_58039_66539 | Public Domain Mark 1.0 (https://creativecommons.org/publicdomain/mark/1.0/) | cut 6.98-7.42 s; hp=2600, nr=14 |
| swallow_b | `swallow_call` | Flavien Gillié: 1 Rue Notre Dame, 24550 Villefranche-du-Périgord, France - Swallows - Hirondelles | https://archive.org/details/aporee_58039_66539 | Public Domain Mark 1.0 (https://creativecommons.org/publicdomain/mark/1.0/) | cut 8.42-8.92 s; hp=2600, nr=14 |
| sword_clash_ring | `again_cut_a` | JohnBuhr: Sword_Clash (50).wav (the maker says: large kitchen spatulas, no real swords) | https://freesound.org/s/326800/ | CC0 1.0 (http://creativecommons.org/publicdomain/zero/1.0/) | cut 0-1.4 s; treble=-4, 500 Hz bell=4 |
| sword_clash_ring_low | `again_cut_b` | JohnBuhr: Sword_Clash (2).wav (large kitchen spatulas too) | https://freesound.org/s/326841/ | CC0 1.0 (http://creativecommons.org/publicdomain/zero/1.0/) | cut 0-1.4 s; treble=-4, rate=.66 |
| sword_draw | `again_ready` | Denys: Drawing a sword | https://freesound.org/s/394338/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| thunder_direct_hit | `cloud_land` | Rowy101: Lightning_direct_hit-Rowy101.wav | https://freesound.org/people/Rowy101/sounds/186907/ | CC0 1.0 (read in the FSD50K licence list, page itself not opened) | cut 4.9-22 s, high-pass 25 Hz, fades, level to -1 dB peak, 48 kHz 24 bit |
| thunder_rip_and_fall | `cloud_storm` | ces (radio aporee): Moabit, Berlin, Germany - Moabit gets struck by lightning | https://archive.org/details/aporee_13962_16281 | Public Domain Mark 1.0 (http://creativecommons.org/publicdomain/mark/1.0/) | cut 19.4-33.5 s, high-pass 25 Hz, fades, level to -1 dB peak, 48 kHz 24 bit |
| torch_on | `fire_ready`, `ring_ping_a`, `ring_ping_b` | ldezem: Torch - Ignite flame on | https://freesound.org/s/386379/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| wave_crash_rocks_a | `cloud_land` | henry.yohann: 5HJW+QW Valdivia, Chili - AMB_LANCOYEN_OCEAN_WAVES_ROCKS_CLOSE_2_MS MKH MATRICED | https://archive.org/details/aporee_58002_66467 | Public Domain Mark 1.0 (https://creativecommons.org/publicdomain/mark/1.0/) | cut 50-66 s, high-pass 40 Hz, fades, level to -1 dB peak, 48 kHz 24 bit |
| whoosh_swipes | `again_cut_a`, `again_cut_b`, `fire_off`, `jade_whirl`, `jade_snap_a`, `jade_snap_b`, `jade_low` | Pinball_Wiz: Sword Swipes | https://freesound.org/s/380488/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| wings_small | `cloud_step` | Godowan: wings2.wav | https://freesound.org/s/240469/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| wings_small_fast | `swallow_wings` | Godowan: wings.wav | https://freesound.org/s/240476/ | CC0 1.0 (read in the licence list of the FSD50K dataset, page itself not opened) | whole clip, high-pass 30 Hz, 48 kHz 24 bit |
| wood_dry_branch_break | `swallow_tick` | SoundCollectah: wood breaking.aiff | https://freesound.org/s/109359/ | CC0 1.0 (http://creativecommons.org/publicdomain/zero/1.0/) | cut 0-2.75 s; hp=60, nr=6 |
