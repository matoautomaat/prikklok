# bash rate.sh <id> "hp atk def speed" "hp atk def speed": win rates with other numbers, from over/, in a copy
T=/tmp/claude-0/s/315604982439/scratchpad/kn_fire/rate; R=/home/user/prikklok-kin; O=/tmp/claude-0/s/315604982439/scratchpad/kn_fire/over
rm -rf $T; mkdir -p $T/web/sky/echo $T/tests; cp -r $R/web/sky/echo/rules $T/web/sky/echo/; cp $O/web/sky/echo/rules/* $T/web/sky/echo/rules/; cp -r $R/tests/echo $T/tests/
ID=$1 A="$2" B="$3" python3 - <<'P'
import os,re
T='/tmp/claude-0/s/315604982439/scratchpad/kn_fire/rate/'
f=T+'web/sky/echo/rules/species.js'; t=open(f).read(); i=t.index("S('"+os.environ['ID']+"'"); h,u=t[:i],t[i:]
for v,k in ((os.environ['A'],0),(os.environ['B'],1)):
    if v: m=list(re.finditer(r"st\('[^']+', '[^']+', (\d+, \d+, \d+, \d+)",u))[k]; u=u[:m.start(1)]+", ".join(v.split())+u[m.end(1):]
open(f,'w').write(h+u)
f=T+'tests/echo/rules.test.mjs'; t=open(f).read(); a="    for (const i of IDS) assert.ok(pc[i] > 45.5"; assert a in t; t=t.replace(a,"    console.log('TEAM', stage, Object.entries(pc).sort((a,b)=>b[1]-a[1]).map(x=>x.join(' ')).join(', '));\n"+a).replace("9680 /","24000 /"); open(f,'w').write(t)
f=T+'tests/echo/field.test.mjs'; t=open(f).read(); t=t.replace("k < 8000","k < 20000"); a="  for (const [o, lo, hi] of [[kind, 0.34"; assert a in t; t=t.replace(a,"  console.log('ONE', Object.entries(kind).map(([k,v])=>[k,+mean(v).toFixed(2)]).sort((a,b)=>b[1]-a[1]).map(x=>x.join(' ')).join(', '));\n"+a); open(f,'w').write(t)
P
cd $T; (nice node --test --test-name-pattern="no kind is too" tests/echo/rules.test.mjs 2>&1 | grep -E "TEAM|not ok") & (nice node --test --test-name-pattern="no kind, no family" tests/echo/field.test.mjs 2>&1 | grep -E "ONE|not ok|rror") ; wait
