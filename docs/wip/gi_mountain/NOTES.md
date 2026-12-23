# MOUNTAIN notes (goes on from gi_lair). Start 11:24, stop about 12:40.
- 11:27 read everything; first pictures of LAIR (gi_lair/shots/a_*.png, quick bake) exist, now looking.
- How to run: job.sh here (copy of gi_lair), port 8461; bake: $S/blend/bin/python art/sky/peak.py [quick]
- 11:45 WHY NOTHING WAS SEEN: points in the pack are in steps of 1/8192, peak_rock.js never divided. Repaired (info.place in createRock). Now the whole mountain shows (shots/b1.jpg). look.cjs = my picture script: `node look.cjs out.jpg 0.4 camp,gate,...` (server on 8461, pid in server.pid).
- plan: (1) glowing things as instances instead of baked triangles (saves ~370 kB), lairs and ways kept free of them; (2) shader: hewn stone streaks, two sizes of paint, moss low, frost high; (3) flame of the four lamps only when lit; (4) real bake H0 ~1.6, H1 ~1.35, <= 1.2 MB; (5) talus, top, look of nest.
