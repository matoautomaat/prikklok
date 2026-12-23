# HAUNT: the haunted house (maker's notes)
Files: web/sky/places/haunt.js (plan, course, words), web/sky/echo/haunt.js (life: lantern, frights, candles, table, lens), echo/haunt_house.js (picture: shader, doors, culling, mist),
echo/haunt_rules.js (pure rules), art/sky/haunt.py + haunt_tex.py (model + painted sheet -> assets/haunt.pack/.webp/_s.webp), web/sky/lens.js (same file as on feature/resto2), tests/sky/haunt.test.mjs (11 tests).
Bake: `bash $S/slot_low.sh $S/blend/bin/python art/sky/haunt.py quick` (25-50 s; without `quick` better light, longer).
Pictures: server on port 8171 (`cd web && python3 -m http.server 8171`), then `bash $S/ld_haunt/go.sh out.jpg "name|js" ...` -> shots/out.jpg; in the page: go('hall'), L (= the living part), L.fright('wall'), L.light('music'), L.lit = [...], info().
Kept on the phone: localStorage wolkentuin.haunt.1 = { soft, lit, done, seed }.
## 04:18
Done: plan, model, sheet, life written; tests 11/11. Next: first pictures in the real game, then the walk from gate to table, frights as film strips, pack smaller (700 kB now, must be 450).
