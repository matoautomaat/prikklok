"""How each stuff is painted: skin, bronze, leather, iron, horn, tooth, lava. Each takes the body B and a mask, gives back the colour of the dots in the mask; every number can be passed in.
Rule taken from the generator's pictures: hardly any light is painted in (a hollow is 5 to 15 % darker, not half), the richness comes from three colours per stuff, clouds, worn rims and lines."""
from paint import *; import os; SCAN=os.path.join(os.path.dirname(os.path.abspath(__file__)),'scans')
bump=lambda B:np.clip((B.point-np.median(B.point))/.05,-1,1)
def shut(B,m,much=.30): # the little shadow that is painted: hollows darker and a little purple
    a=1-much*(1-B.near[m]**.8)*.8-much*.45*(1-B.wide[m]); return a[:,None]*mix(np.array([.93,.90,1.03]),np.ones(3),np.clip(B.near[m],0,1))
def skin(B,m,cols=('#2a0c18','#541723','#7d2730','#ad4a40'),low='#34101f',seed=0,size=.011):
    P=B.P[m]; v=.46+1.05*(B.fbm(7,seed,m=m)-.5)+.35*(B.fbm(34,seed+4,2,m=m)-.5)+.13*bump(B)[m]+.20*(B.wide[m]-.6)+.07*B.n[m,1]; c=np.zeros((len(B.P),3)); c[m]=ramp(v,*cols); d=ss(-.12,-.5,B.P[m,1])*.45; c[m]=mix(c[m],hexa(low),d)
    c=B.strokes(c,size,2.4,.62,seed=seed,mask=m); f=ss(.0045,.0008,B.fold[m])*.55; return mix(c[m],hexa(cols[0]),f)*shut(B,m,.34)
def lava(B,col,crack,D,W,colour=('#8a1c18','#d23c1c','#f7702a','#ffbe6a'),halo=.013):
    """glowing cracks over a finished colour: red shine around, orange, a yellow heart; burnt skin along the rim"""
    burnt=ss(.0075,.002,D)*(crack<=0)*np.clip(W*1.4,0,1)*.45; c=mix(col,col*.45,burnt); c=c+(hexa(colour[1])*.42)*(np.exp(-(D/halo)**2*3)*np.clip(W*1.2,0,1))[:,None]; k=crack>0; h=np.clip(crack*(.55+.6*W),0,1); c[k]=mix(c[k],ramp(h[k],*colour),ss(0,.28,crack[k])); return c
def bronze(B,m,rimof,high=None,light=None,seed=0,green=('#1f2a27','#364a43','#4d685d','#809c8c'),metal=('#33271f','#5c4733','#947650','#cfae78'),trim=.0085,ground=None):
    """old bronze under green rust. rimof: distance to the border of its plate; high, light: a relief (B.curls + B.relief)"""
    rust=B.scan(f'{SCAN}/rust.jpg',.34,seed,m=m); run=noise(B.P[m]*[70,7,70],1,seed+3); v=.46+.75*(B.fbm(11,seed,m=m)-.5)+.13*rust+.22*(run-.5)+.10*bump(B)[m]+.10*(B.wide[m]-.6); c=np.zeros((len(B.P),3)); c[m]=ramp(v,*green)
    c[m]=mix(c[m],ramp(.38+.3*rust,*metal),ss(.62,.80,B.fbm(16,seed+7,m=m)+.10*rust)*.65); c=B.strokes(c,.008,1.8,.5,seed=seed,mask=m); c=c[m]; r=rimof[m]
    if high is not None:
        h,l=high[m],light[m]; ink=ss(.0,.12,h)*0+np.where(h>0,ss(.52,.08,h),0); c=mix(c,hexa('#2b2a23'),ink*.74); top=ss(.62,.95,h); c=mix(c,ramp(.50+.18*rust,*metal) if ground else ramp(v+.26,*green),top*.6); c=c*(1+.26*np.clip(l,0,1)-.20*np.clip(-l,0,1))[:,None]
    if trim: # the border: a lip of bare metal, a groove inside it
        lip=ss(trim,trim-.0016,r); w=np.clip(.46+.24*rust+.6*(B.fbm(26,seed+2,m=m)-.5),0,1); c=mix(c,ramp(w,*metal),lip*(.80-.35*ss(.5,.7,B.fbm(18,seed+9,m=m)))); c=mix(c,hexa('#1b1c19'),ss(.0016,.0006,np.abs(r-trim-.0008))*.72); c=c*(1+.18*ss(.0012,.0004,np.abs(r-trim+.0022)))[:,None]
    e=ss(.0026,.0006,B.edge[m])*ss(.34,.56,B.fbm(45,seed+5,2,m=m)+.12*rust); c=mix(c,ramp(.86+.2*rust,*metal),e*.75); return c*shut(B,m,.36)
def leather(B,m,cols=('#140e0e','#2a1d1a','#443029','#7a5945'),seed=0,rimof=None,band=None):
    g=B.scan(f'{SCAN}/leather.jpg',.16,seed,m=m); v=.36+.75*(B.fbm(13,seed,m=m)-.5)+.16*g+.14*bump(B)[m]; c=np.zeros((len(B.P),3)); c[m]=ramp(v,*cols); c=B.strokes(c,.007,3.2,.55,seed=seed,mask=m)[m]
    if band is not None: # wound cloth or straps: lines that follow `band` (0..1 per turn)
        b=band[m]; f=np.minimum(b%1,1-b%1); c=mix(c,hexa(cols[0]),ss(.085,.02,f)*.75); c=mix(c,hexa(cols[3]),ss(.05,.0,np.abs(b%1-.16))*.38)
    s=ss(.68,.80,noise(B.P[m]*[25,240,25],1,seed+8))*.16; c=mix(c,hexa(cols[3]),s); e=ss(.0035,.0008,B.edge[m])*ss(.30,.6,B.fbm(38,seed+5,2,m=m)); c=mix(c,hexa(cols[3]),e*.62); return c*shut(B,m,.34)
def iron(B,m,cols=('#1a1718','#3a3231','#675a54','#a8978a'),seed=0):
    r=B.scan(f'{SCAN}/rust.jpg',.2,seed,m=m); v=.42+.25*B.n[m,1]+.6*(B.fbm(30,seed,m=m)-.5)+.16*bump(B)[m]; c=ramp(v,*cols); c=mix(c,ramp(.5+.3*r,'#3a1a12','#73371f','#a65a30'),ss(.48,.64,B.fbm(22,seed+3,m=m)+.1*r)*.7); return c*shut(B,m,.40)
def horn(B,m,t,cols=('#0f0d10','#1f1a1d','#3c3232','#7a675c'),rings=26,seed=0): # t: 0 at the root, 1 at the tip
    q=t[m]*rings+1.2*(B.fbm(30,seed,m=m)-.5)*2; v=.30+.35*t[m]+.16*np.sin(q*6.283)+.7*(noise(B.P[m]*[160,24,160],1,seed)-.5)*.4; c=ramp(v,*cols); return c*shut(B,m,.3)
def tooth(B,m,t,cols=('#4a2f22','#a88a62','#dccaa2','#f3ead0'),seed=0): # t: 0 in the gum, 1 at the point
    v=.12+.95*t[m]+.5*(noise(B.P[m]*[220,40,220],1,seed)-.5)*.5; return ramp(v,*cols)*shut(B,m,.3)
