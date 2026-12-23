#!/bin/bash
# each land by itself: a copy of the game without the files and lines of the other two; are all files there, and do its tests pass?
S=/tmp/claude-0/s/315604982439/scratchpad/ld_check/solo; R=/home/user/prikklok-lands
declare -A F=( [castle]="places/castle.js echo/castle.js assets/castle.pack assets/castle.webp assets/castle_s.webp" [haunt]="places/haunt.js echo/haunt.js echo/haunt_house.js echo/haunt_rules.js assets/haunt.pack assets/haunt.webp assets/haunt_s.webp" [fair]="places/fair.js places/fair_rides.js echo/fair.js echo/fair_scene.js echo/fair_stalls.js echo/fair_folk.js assets/fair.pack" )
for L in castle haunt fair; do rm -rf $S/$L; mkdir -p $S/$L; cp -r $R/web $R/tests $S/$L/; cp $R/package.json $S/$L/ 2>/dev/null; ln -s $R/node_modules $S/$L/node_modules 2>/dev/null
 for O in castle haunt fair; do [ $O = $L ] && continue; for f in ${F[$O]}; do rm $S/$L/web/sky/$f; done; rm -f $S/$L/tests/sky/$O*.test.mjs; sed -i "/key: '$O', land: true/d" $S/$L/web/sky/courses.js; done
 cd $S/$L; echo "== $L missing files:"; for f in $(find web/sky -name '*.js'); do d=$(dirname $f); grep -oE "(from |import\()'\.[^']+'" $f | sed "s/.*'\(.*\)'/\1/" | while read i; do [ -f $d/$i ] || echo "$f -> $i"; done; done
 for t in tests/sky/$L*.test.mjs tests/sky/travel.test.mjs tests/sky/world.test.mjs; do timeout 50 node --test $t > /tmp/solo_$L.txt 2>&1; echo "$t exit $? $(grep -E '^# (pass|fail)' /tmp/solo_$L.txt | tr '\n' ' ')"; grep -E "^not ok|error:" /tmp/solo_$L.txt | head -4; done; done
rm -f /tmp/solo_*.txt
