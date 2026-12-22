D='/home/user/prikklok/'
def patch(p, L):
    s=open(D+p).read()
    for a,b in L:
        assert a in s, a[:90]
        s=s.replace(a,b,1)
    open(D+p,'w').write(s)
patch('art/sky/resto_in.py',[
("box(p, m+n*.018+A3(0, DADO, 0), ((b-a)/2, .022, .024), 'wood', shiny(.4), yaw, 'YZ')",
 "l = d*(b-a); o = m-l/2+n*.042+A3(0, DADO-.022, 0); quad(p, o, l, (0, .034, 0), 'wood', shiny(.4), s=(0, 1), t=(.3, .5)); quad(p, o+A3(0, .034, 0), l, A3(0, .06, 0)-n*.042, 'wood', shiny(.4), s=(0, 1), t=(.5, .8))   # steep on top, so it does not show as a stick when you look over the wall from behind"),
])
