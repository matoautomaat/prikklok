# bash rate.sh "hp atk def speed" "hp atk def speed" ["move,move,.."]  -> who wins how often, with other numbers for lotil, in a copy
T=/tmp/claude-0/s/315604982439/scratchpad/kn_water/rate; R=/home/user/prikklok-kin
rm -rf $T; mkdir -p $T/web/sky/echo $T/tests; cp -r $R/web/sky/echo/rules $T/web/sky/echo/; cp -r $R/tests/echo $T/tests/
A="$1" B="$2" M="$3" python3 - <<'P'
import os,re,sys
W='/tmp/claude-0/s/315604982439/scratchpad/kn_water/'; T=W+'rate/'; sys.path.insert(0,W); import over
f=T+'web/sky/echo/rules/species.js'; t=open(f).read()
if "S('lotil'" not in t: t=t.replace('];\n\nexport const BY_ID',over.SP+'];\n\nexport const BY_ID')
for n,v in (("'Lotil', '荷叶龟'",os.environ['A']),("'Vijveron', '荷塘龟'",os.environ['B'])):
    if v: t,c=re.subn(re.escape(n)+r", \d+, \d+, \d+, \d+",n+", "+", ".join(v.split()),t); assert c==1
open(f,'w').write(t)
f=T+'web/sky/echo/rules/moves.js'; t=open(f).read(); m=os.environ['M'] or 'leafbrush,pollenpuff,gardenwall,puddletap,springsap,mirrorpond,blossomfall,oldtrunk'; l="  lotil: ["+", ".join(f"'{x}'" for x in m.split(','))+"],\n"
t=re.sub(r"  lotil: .*\n","",t); t=t.replace("  mosso: ['leafbrush'",l+"  mosso: ['leafbrush'",1); open(f,'w').write(t)
f=T+'tests/echo/rules.test.mjs'; t=open(f).read(); a="    for (const i of IDS) assert.ok(pc[i] > 45.5"; assert a in t; t=t.replace(a,"    console.log('TEAM', stage, Object.entries(pc).sort((a,b)=>b[1]-a[1]).map(x=>x.join(' ')).join(', '));\n"+a).replace("9680 /","24000 /"); t=re.sub(r"\n    for \(const i of IDS\) assert.ok\(pc\[i\] > 45.5.*","",t); open(f,'w').write(t)
f=T+'tests/echo/field.test.mjs'; t=open(f).read(); t=t.replace("k < 8000","k < 20000"); a="  for (const [o, lo, hi] of [[kind, 0.34"; assert a in t; t=t.replace(a,"  console.log('ONE', Object.entries(kind).map(([k,v])=>[k,+mean(v).toFixed(2)]).sort((a,b)=>b[1]-a[1]).map(x=>x.join(' ')).join(', '));\n"+a); open(f,'w').write(t)
P
cd $T; (nice -n 12 node --test --test-name-pattern="no kind is too" tests/echo/rules.test.mjs 2>&1 | grep -E "TEAM|not ok|Error") ; (nice -n 12 node --test --test-name-pattern="no kind, no family" tests/echo/field.test.mjs 2>&1 | grep -E "ONE|not ok")
