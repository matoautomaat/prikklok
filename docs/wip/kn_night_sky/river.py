SIZE=.92
BAND=np.array([.8936,.4217,.1536]); CORE=np.array([-.2518,.4067,.8782]); SIDE=np.array([-.1694,0,.9855]); UP=np.array([-.4156,.9067,-.0714])
def river(n,y):
    d=n@BAND; core=np.maximum(n@CORE,0)**3; p=np.stack([np.arctan2(n@SIDE,n@UP),d*1.25],-1)
    a=tex(p*.55+.13); e=tex(p*1.45+.4); g=tex(p*3.7+.7); h=tex(p*9.1+.2); k=lambda v:v[...,None]
    s=a[...,1]*.40+e[...,1]*.32+g[...,1]*.18+h[...,1]*.10            # large and small clouds together
    w=d+(a[...,1]-.5)*.09+(e[...,1]-.5)*.05; wide=.085+.10*core; milk=np.exp(-w*w/(wide*wide)); haze=np.exp(-w*w/(wide*wide*4.5))
    r=abs(d*.95-.012+(e[...,1]-.5)*.13+(g[...,1]-.5)*.055+(h[...,1]-.5)*.022)      # the great rift, frayed
    dust=ss(.050,.004,r)*ss(.30,.52,a[...,1]*.6+g[...,1]*.4+core*.35)
    r2=abs(e[...,1]*.55+g[...,1]*.30+h[...,1]*.15-.47); dust=np.maximum(dust,ss(.075,.0,r2)*.38*milk*ss(.35,.6,a[...,1]))   # and thin lanes that leave it
    c=np.array([.020,.040,.125])*k(haze*(.5+.9*s))+np.array([.105,.135,.300])*k(milk*ss(.30,.72,s))+np.array([.265,.165,.072])*k(milk*core*ss(.25,.70,s))
    c=c+np.array([.105,.016,.060])*k(milk*ss(.60,.80,e[...,1]*.6+h[...,1]*.4)*(.4+.6*core))
    c=c*k(1-dust*.86); gr=tex(p*19.)[...,2]*tex(p*31.+.3)[...,2]; c=c+np.array([.62,.70,.92])*k(haze*ss(.52,.80,gr)*.42*(1-dust*.8))
    return c*k(ss(-.02,.26,y))
