import re,sys
n=0
for l in open('/tmp/claude-0/s/315604982439/scratchpad/kn_touch/'+sys.argv[1]):
    m=re.search(r'max (\S+) med (\S+) deepest (\S+) .*slide (\S+) .*body (\S+)',l)
    if not m: print(l.strip()); continue
    n+=1; g,md,d,s,b=map(float,m.groups())
    if g>2.2 or d<-1.6 or b<-1 or s>0.6: print(l.strip())
print(n)
