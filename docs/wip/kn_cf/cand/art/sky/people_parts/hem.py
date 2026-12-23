"""where the coat ends: looked up in the shape, all the way round (the colours are not to be trusted there)"""
from low import *
def arms(P): return P['body']['W'][:,[i for i,n in enumerate(NAMES) if n.split('_')[0] in ('shoulder','upperarm','forearm','hand','fingers','thumb')]].sum(1)
def hem(who,P,A=72):
    p=P['body']; V=p['V']; arm=arms(P); m=(arm<.05)&(V[:,1]>.60)&(V[:,1]<.90); v=V[m]; a=((np.arctan2(v[:,0],v[:,2])/(2*np.pi))%1*A).astype(int)%A; ys=np.arange(.60,.90,.005); r=np.hypot(v[:,0],v[:,2]); b=((v[:,1]-.60)/.005).astype(int).clip(0,len(ys)-1); R=np.zeros((A,len(ys))); np.maximum.at(R,(a,b),r)
    for i in range(A):
        k=R[i]>0; R[i]=np.interp(ys,ys[k],R[i][k])
    lo,hi=(.655,.80) if who=='lan' else (.655,.815); h=np.zeros(A); g=np.zeros(A)
    for i in range(A):
        d=np.array([R[i][j:j+3].mean()-R[i][max(0,j-4):j-1].min() for j in range(4,len(ys)-3)]); y=ys[4:len(ys)-3]; k=(y>lo)&(y<hi); j=np.argmax(np.where(k,d,-1)); h[i]=y[j]; g[i]=d[j]
    return h,g,R,ys
def edge(P):
    """Bo's coat: height of its lower edge for every direction, and the radius that parts coat from trousers there"""
    h,g,R,ys=hem('bo',P); A=len(h); w=np.where((h>.66)&(h<.74),g**2+1e-5,1e-7); k=np.exp(-(np.arange(-5,6)/2.4)**2); r=lambda x: np.convolve(np.r_[x[-5:],x,x[:5]],k,'valid'); H=r(h*w)/r(w); at_=lambda y: np.array([np.interp(y[i],ys,R[i]) for i in range(A)]); mid=(at_(H+.012)+np.minimum(at_(H-.022),at_(H-.032)))/2; mid=np.array([np.median(np.take(mid,range(i-3,i+4),mode='wrap')) for i in range(A)])
    return H,mid
def coat(P,X,E=None):
    """is this place on Bo's coat (True) or below it"""
    H,mid=E or edge(P); A=len(H); a=(np.arctan2(X[:,0],X[:,2])/(2*np.pi))%1*A-.5; i=np.floor(a).astype(int); f=a-i; q=lambda t: t[i%A]*(1-f)+t[(i+1)%A]*f; h,m=q(H),q(mid); return (X[:,1]>h+.010)|((X[:,1]>h-.014)&(np.hypot(X[:,0],X[:,2])>m))
def mend(who,P,raw,part,X,N,col,mat,low,rig):
    """what the raw painting has in the wrong place. rig(P,N) looks up colour and material of another place on the body"""
    nm=raw.names; ix=lambda *a: [nm.index(k) for k in a if k in nm]; L=mat.argmax(1); ss=lambda a,b,x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
    def turn(m,k):
        m=np.flatnonzero(m); mat[m]=0; mat[m,ix(k)[0]]=1; col[m]=raw.med[ix(k)[0]]*dict(blue=.86,khaki=.70).get(k,1.)*np.exp(low[m]*.9)[:,None]
    def mirror(k):
        """the other side of the body, where this one is badly painted"""
        j=np.flatnonzero(k>0); f=np.array([-1,1,1]); c,mm,l=rig(X[j]*f,N[j]*f); q=k[j][:,None]; col[j]=col[j]*(1-q)+c*q; mat[j]=mat[j]*(1-q)+mm*q; low[j]=low[j]*(1-k[j])+l*k[j]
    if part=='hair':
        turn(np.isin(L,ix('skin','white','cream','lid','wood','boot')),'hair'); L=mat.argmax(1); mat[:,ix('skin')]=0; low[L==ix('hair')[0]]=low[L==ix('hair')[0]]
        if who=='bo': turn((L==ix('red')[0])&(X[:,1]<1.33),'hair')
        else: b=(np.abs(X[:,1]-1.115)<.02)&(X[:,0]>.08); turn((L==ix('green')[0])&~b,'hair'); turn((L==ix('green')[0])&b,'bead'); turn((L==ix('gold')[0])&(X[:,1]<1.09),'hair')
        return
    has=lambda *a: mat[:,ix(*a)].sum(1)/np.maximum(mat.sum(1),1e-6)
    if who=='lan':
        mirror(ss(.05,-.35,N[:,0])*ss(.315,.300,X[:,1])*(X[:,0]<0)); L=mat.argmax(1)
        turn((L==ix('pants')[0])&(X[:,1]<.262),'boot'); turn((L==ix('white')[0])&(X[:,0]<-.03)&(X[:,1]>1.14)&(X[:,1]<1.222)&(N[:,0]<-.45),'green')
        L=mat.argmax(1); x,y,z=X.T; bad=has('hair','boot','bead','skin','pants'); arm=0; turn((y>1.165)&(y<1.225)&(x>.055)&(z>-.02)&(bad>.12),'green'); turn((y>1.205)&(np.abs(x)<.075)&(bad>.15),'white')
        box=(x>.083)&(x<.135)&(y>1.052)&(y<1.170)&(z>.005); turn(box&(has('green')<.5)&((bad>.08)|(y>1.082)&(x>.088)&(y<1.165)),'cream')
        i,u,v,d=P['body']['T'].near(X); arm=at(arms(P),P['body']['F'],i,u,v); L=mat.argmax(1); is_=lambda *k: np.isin(L,ix(*k)); body=arm<.3
        turn(is_('pants')&(arm>.3),'green'); turn(body&(z<-.02)&(np.abs(x)<.13)&(y<.893)&(y>.715)&is_('green','pants','boot','gold','hair'),'cream'); turn(body&(z<0)&(np.abs(x)<.12)&(y>=.893)&(y<.985)&is_('pants'),'green')
        turn(body&(np.abs(x)>.045)&(y>.875)&(y<.972)&((z<0)|(np.abs(x)>.09))&(is_('boot','wood','gold','hair','white','pants','skin','streak')),'cream'); turn((y>.95)&(y<1.16)&is_('hair','boot','skin'),'cream')
        off=np.abs(col-raw.med[ix('cream')[0]]).sum(1); turn(body&(x>.075)&(x<.135)&(y>1.04)&(y<1.17)&(z>0)&is_('cream','white')&(off>60),'cream')
        return
    i,u,v,d=P['body']['T'].near(X); arm=at(arms(P),P['body']['F'],i,u,v); leg=(arm<.05)&(X[:,1]<.862); E=edge(P); c=coat(P,X,E); mid=(np.abs(X[:,0])<.064)&(X[:,2]>.03); front=(np.abs(X[:,0])<.100)&(X[:,2]>.03); y=X[:,1]
    m=leg&c&~mid&(y<.835); mirror(m*ss(-.080,-.098,X[:,0])*ss(.835,.815,y))
    bad=has('khaki','cream','streak','skin','sash','wood','boot','glove','lid','red'); side=leg&c&~front; turn(side&(y<.858)&(y>.760)&(has('khaki','cream','streak','skin')>.14)&(N[:,0]*np.sign(X[:,0])>.2),'blue'); turn(m&~front&(bad>.14)&(y>.760),'blue'); turn(m&~front&(y<=.760)&(has('sash','wood','boot','streak','skin','glove','lid','red')>.2),'blue'); turn(m&front&(has('sash','wood','boot','lid','streak')>.14),'blue')
    turn((has('streak')>.2)&(y>.93)&(y<1.12)&(np.abs(X[:,0])<.12)&(X[:,2]>0),'blue')
    L=mat.argmax(1); cool=col[:,2]>col[:,0]*1.05; turn((arm<.3)&(y>.925)&(y<1.13)&(X[:,2]>0)&(X[:,0]>.040)&cool&np.isin(L,ix('cream','white','streak')),'blue')
    turn(leg&(X[:,0]<-.085)&(X[:,2]>-.13)&(y>.70)&(y<.862)&~np.isin(L,ix('blue','gold')),'blue')
    warm=col[:,0]/np.maximum(col[:,2],1); turn(m&(X[:,0]<-.02)&(y>.757)&((has('rope','gold','wood')>.12)|(warm>.85)&~((mat.argmax(1)==ix('khaki')[0])|(mat.argmax(1)==ix('cream')[0]))),'blue')
    turn(leg&~c&(y>.30)&(y<.80)&(has('blue','gold','cream','streak','sash','red','wood')>.10)&(has('boot','rope')<.3),'khaki'); turn(leg&mid&(y<.779)&(has('khaki')<.9),'khaki'); mirror(ss(.05,-.35,N[:,0])*ss(.315,.300,y)*(X[:,0]<0))
if __name__=='__main__':
    P=fine('bo'); H,m=edge(P); print(H.round(3).tolist()); print(m.round(3).tolist())
