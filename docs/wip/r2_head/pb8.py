import re
F='/home/user/prikklok-r2/art/sky/crowd_parts/cloth_who.py'; t=open(F).read()
def ed(a,b):
    global t; assert t.count(a)==1,(t.count(a),a[:60]); t=t.replace(a,b)
ed("R = '#B3202C'","R = '#97182A'"); ed("'#8E1622', .05, .1); cloth(s, K, R, f_skirt, k=.36, n=7, wide=10)","'#7C1220', .05, .1); cloth(s, K, R, f_skirt, k=.22, n=4, wide=12)"); ed("[(.335, .172, .138, .150, 0), (.44, .158, .124, .138, 0)","[(.335, .154, .126, .140, 0), (.44, .150, .119, .134, 0)"); ed("1.2, .30, '#94674E')","1.1, .22, '#77513F')")
i=t.index('def g18():'); j=t.index('def g19():'); q=t[i:j]; print(re.findall(r"'#[0-9A-F]{6}'",q)); t=t[:i]+q+t[j:]; open(F,'w').write(t)
