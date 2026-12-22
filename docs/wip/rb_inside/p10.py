D='/home/user/prikklok/'
p='web/sky/echo/resto_in.js'; s=open(D+p).read()
n=s.count("s = 0.03 + 0.035 * t;"); s=s.replace("s = 0.03 + 0.035 * t;","s = 0.03 + 0.035 * max(t, 0.0);"); print(n)
a="  #include <tonemapping_fragment>\n"; assert a in s
s=s.replace(a,"  gl_FragColor.rgb = min(max(gl_FragColor.rgb, 0.0), 3.0); // one wild dot would become a big flare in the bloom\n"+a,1)
open(D+p,'w').write(s)
