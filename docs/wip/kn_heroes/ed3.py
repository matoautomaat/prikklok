exec(open('/tmp/claude-0/s/315604982439/scratchpad/kn_heroes/ed1.py').read().split("sub('asami_face.py'")[0])
sub('asami_face.py',[
("if kind=='open': e(); b()","if kind=='open': e(open_=.93,low=.07); b()"),
("(-.0190,.0040),(-.0110,.0052)","(-.0196,.0056),(-.0112,.0056)"),
("(.0115,.0060),(.0200,.0056)],[(-.0190,.0040)","(.0118,.0064),(.0208,.0076)],[(-.0190,.0040)"),
])
s=open('asami_face.py').read(); a=s.index("if kind=='smile'"); b=s.index("if kind=='grin'"); s=s[:a]+s[a:b].replace('(-.0190,.0040)','(-.0196,.0056)').replace('(.0200,.0056)','(.0208,.0076)')+s[b:]; open('asami_face.py','w').write(s)
sub('asami_head.py',[("x=x*(1+.055*g(y-1.268,.022))","x=x*(1+.075*g(y-1.258,.022)-.030*g(y-1.40,.05))")])
sub('asami_hair.py',[
("out*ss(-.02,.16,t)*push","out*ss(.03,.20,t)*push-.004*ss(.10,.0,t)"),
("L=[(-30,.05,.60,.013),(-140,.05,.58,.014),(95,.04,.58,.013),(-22,.34,1.03,.013),(28,.36,1.03,.013),(170,.45,1.03,.015)]","L=[(-32,.05,.62,.012),(-140,.05,.58,.013),(95,.04,.58,.012),(-20,.40,1.03,.010)]"),
("t=np.linspace(t0,t1,10); q=np.linspace(0,1,10)","t=np.linspace(t0,t1,18); q=np.linspace(0,1,18)"),
("r=.0012*np.sin","r=.0009*np.sin"),("for j in range(9):","for j in range(17):"),("a=np.full(30,float(a))","a=np.full(54,float(a))"),
])
