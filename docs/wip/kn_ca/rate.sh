S=/tmp/claude-0/s/315604982439/scratchpad; T=$S/kn_ca/rate; R=$S/kn_ca/cand; rm -rf $T; mkdir -p $T/web/sky/echo $T/tests; cp -r $R/web/sky/echo/rules $T/web/sky/echo/; cp -r $R/tests/echo $T/tests/
python3 - <<'P'
import re
T='/tmp/claude-0/s/315604982439/scratchpad/kn_ca/rate/'
f=T+'tests/echo/rules.test.mjs'; t=open(f).read(); a="    for (const i of IDS) assert.ok(pc[i] > 45.5"; assert a in t; t=t.replace(a,"    console.log('TEAM', stage, Object.entries(pc).sort((a,b)=>b[1]-a[1]).map(x=>x.join(' ')).join(', '));\n"+a).replace("9680 /","24000 /"); t=re.sub(r"\n    for \(const i of IDS\) assert.ok\(pc\[i\] > 45.5.*","",t); open(f,'w').write(t)
f=T+'tests/echo/field.test.mjs'; t=open(f).read(); t=t.replace("k < 8000","k < 20000"); a="  for (const [o, lo, hi] of [[kind, 0.34"; assert a in t; t=t.replace(a,"  console.log('ONE', Object.entries(kind).map(([k,v])=>[k,+mean(v).toFixed(2)]).sort((a,b)=>b[1]-a[1]).map(x=>x.join(' ')).join(', '));\n"+a); open(f,'w').write(t)
P
cd $T; nice -n 12 node --test --test-name-pattern="no kind is too" tests/echo/rules.test.mjs 2>&1 | grep -E "TEAM|not ok|Error"; nice -n 12 node --test --test-name-pattern="no kind, no family" tests/echo/field.test.mjs 2>&1 | grep -E "ONE|not ok"
