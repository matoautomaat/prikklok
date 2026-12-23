# bash rate.sh zegella|oeli "hp atk def speed" "hp atk def speed"  (young, grown): measured win rates with other numbers for kwaki, in a copy
T=/tmp/claude-0/s/315604982439/scratchpad/kn_night/old; R=/home/user/prikklok-kin
rm -rf $T/web $T/tests; mkdir -p $T/web/sky/echo $T/tests; cp -r $R/web/sky/echo/rules $T/web/sky/echo/; cp -r $R/tests/echo $T/tests/
case $1 in oeli) python3 /tmp/claude-0/s/315604982439/scratchpad/kn_night/oeli_add.py $T;; esac
case $1 in zegella) N1="'Zegella', '玉印蜗'" N2="'Pagodella', '玉塔蜗'";; *) N1="'Oeli', '扇鸮'" N2="'Waaieroel', '月扇鸮'";; esac; export N1 N2
A="$2" B="$3" python3 - <<'P'
import os,re
T='/tmp/claude-0/s/315604982439/scratchpad/kn_night/old/'
f=T+'web/sky/echo/rules/species.js'; t=open(f).read()
for n,v in ((os.environ['N1'],os.environ['A']),(os.environ['N2'],os.environ['B'])):
    if v: t,c=re.subn(re.escape(n)+r", \d+, \d+, \d+, \d+",n+", "+", ".join(v.split()),t); assert c==1
open(f,'w').write(t)
f=T+'tests/echo/rules.test.mjs'; t=open(f).read(); a="    for (const i of IDS) assert.ok(pc[i] > 45.5"; assert a in t; t=t.replace(a,"    console.log('TEAM', stage, Object.entries(pc).sort((a,b)=>b[1]-a[1]).map(x=>x.join(' ')).join(', '));\n"+a).replace("9680 /","24000 /"); open(f,'w').write(t)
f=T+'tests/echo/field.test.mjs'; t=open(f).read(); t=t.replace("k < 8000","k < 20000"); a="  for (const [o, lo, hi] of [[kind, 0.34"; assert a in t; t=t.replace(a,"  console.log('ONE', Object.entries(kind).map(([k,v])=>[k,+mean(v).toFixed(2)]).sort((a,b)=>b[1]-a[1]).map(x=>x.join(' ')).join(', '));\n"+a); open(f,'w').write(t)
P
cd $T; (node --test --test-name-pattern="no kind is too" tests/echo/rules.test.mjs 2>&1 | grep -E "TEAM|not ok") & (node --test --test-name-pattern="no kind, no family" tests/echo/field.test.mjs 2>&1 | grep -E "ONE|not ok"); wait
