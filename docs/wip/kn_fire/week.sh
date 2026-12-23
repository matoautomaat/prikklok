# week.sh: the test "fifteen minutes a day" with 24 seeds, with the shared files as in HEAD (without the new kinds) and as they are now
R=/home/user/prikklok-kin; for v in head now; do T=$PWD/week_$v; rm -rf $T; mkdir -p $T/web/sky/echo $T/tests; cp -r $R/web/sky/echo/rules $T/web/sky/echo/; cp -r $R/tests/echo $T/tests/
[ $v = head ] && for f in species moves; do git -C $R show HEAD:web/sky/echo/rules/$f.js > $T/web/sky/echo/rules/$f.js; done
python3 - $T <<'P'
import sys
f=sys.argv[1]+'/tests/echo/rules.test.mjs'; t=open(f).read(); i=t.index("test('fifteen minutes a day"); h,u=t[:i],t[i:]
u=u.replace("for (const seed of [1, 2])","const OUT = []; for (const seed of Array.from({ length: 24 }, (_, i) => i + 1))",1).replace("STARTERS[seed]","STARTERS[seed % 3]",1); a=u.index("    const say = JSON"); b=u.index("  }\n});",a); u=u[:a]+"    OUT.push([after[0].grown, after[0].friends, after[0].top, after[2].grown, after[2].keepers, after[6].keepers, after[4].top].join('/'));\n  } console.log('DAY', OUT.length, 'grown0', OUT.filter(x => x[0] === '0').length, OUT.join(' '));\n});"+u[b+7:]
open(f,'w').write(h+u)
P
(cd $T; nice -n 12 node --test --test-name-pattern="fifteen minutes" tests/echo/rules.test.mjs 2>&1 | grep -E "DAY|not ok|rror:" | sed "s/^/$v /") & done; wait
