p='/home/user/prikklok-kin/web/sky/look.js'; s=open(p).read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
rep("own_.dark = day.dark; own_.stars = Math.max(own_.stars, day.stars);","own_.dark = day.dark; } own_.stars = Math.max(own_.stars, day.stars);")
rep("own_.lamp = Math.max(own_.lamp, day.lamp); } blend(out, out, own_, own); }","own_.lamp = Math.max(own_.lamp, day.lamp); blend(out, out, own_, own); }")
open(p,'w').write(s)
