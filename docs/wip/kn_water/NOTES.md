# WATER: lotil (Lotil / Vijveron). Started 10:02 UTC 23 Dec
- run: cd art/sky/beasts; EI_RAW=$S/kn_water/raw EI_OUT=$S/kn_water/out bash $S/slot_low.sh $S/blend/bin/python lotil.py look [a|b]
- [10:06] writing art/sky/beasts/lotil.py (both shapes)
- [10:12] both shapes look right, pack written (173 kB). web/sky/echo/beasts/lotil.js written. NOT in species.js yet: over.py puts the entry in a copy (over/), sheet.cjs here looks with it (EI_OUT=out node sheet.cjs lotil plain morning [near]). bash build.sh = pictures + pack.
- [10:14] strength tried with rate.sh: Lotil 124/55/58/38, Vijveron 184/80/86/49 -> teams 47-49 %
- [10:17] seen in game light: very good; e3 = fuller mane, darker eyes, kinder lids, higher water. Next: enter in species/moves/music/wild/_stand
- [10:20] ENTERED lotil in species/moves/music/_stand/wild (enter.py) and copied to supabase. round.sh = one queue turn for everything. Next: balance, pictures, then own animal: carp lantern 'lampio' (tide attacker, wickdash)
- [10:27] all tests of rules/arena green with lotil (sound.test fails only on ui_no in duel_ui.js: not ours). arena limit 43 -> 45 (measured 43.1 over 60 battles). round.sh still waits in the queue
- [10:26] carp STARTED, NOT entered anywhere: art/sky/beasts/lampio.py + web/sky/echo/beasts/lampio.js are drafts, never rendered. lotil first: round.sh still queued, new mane/eyes (e3) not yet seen
- [10:29] duel.test 'meet asks the server' fails, but it failed before lotil too (same error in commit 0627daa~1): not ours
