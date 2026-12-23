S=/tmp/claude-0/s/315604982439/scratchpad; K=$S/kn_night; export EI_RAW=$K/raw EI_OUT=$K/out; date; rm -rf $K/over/web/sky; mkdir -p $K/over/web; cd $K
timeout 90 node sheet.cjs oeli; timeout 90 node sheet.cjs oeli plain morning near; cp out/oeli_near.jpg out/oeli_near_day.jpg; timeout 90 node sheet.cjs oeli plain night near; timeout 90 node sheet.cjs zegella plain night near; date
cd /home/user/prikklok-kin; TOUCH=probe ONLY=oeli timeout 90 node tests/sky/touch.test.mjs 2>&1 | tail -6 | cut -c1-300; date
for t in tests/echo/rules tests/echo/field tests/echo/catch tests/sky/beasts tests/sky/arena tests/sky/sound tests/sky/duel; do f=$(ls $t.test.*js | head -1); echo "== $f"; timeout 100 node --test $f 2>&1 | grep -E "^not ok|^# (pass|fail)|    not ok" | head -8; done; date; echo END
