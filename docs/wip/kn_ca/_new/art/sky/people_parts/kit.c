#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <float.h>
typedef float f; typedef int i32;
/* pictures of triangles: P in pixels (x right, y down), bigger z is nearer */
void raster(const f*P,const i32*T,i32 nt,i32 W,i32 H,i32*id,f*bu,f*bv,f*zb){
  for(i32 t=0;t<nt;t++){const f*a=P+3*T[3*t],*b=P+3*T[3*t+1],*c=P+3*T[3*t+2];
    double d=(double)(b[0]-a[0])*(c[1]-a[1])-(double)(b[1]-a[1])*(c[0]-a[0]); if(fabs(d)<1e-12)continue; d=1/d;
    f x0=fminf(a[0],fminf(b[0],c[0])),x1=fmaxf(a[0],fmaxf(b[0],c[0])),y0=fminf(a[1],fminf(b[1],c[1])),y1=fmaxf(a[1],fmaxf(b[1],c[1]));
    i32 i0=(i32)ceilf(x0-.5f),i1=(i32)floorf(x1-.5f),j0=(i32)ceilf(y0-.5f),j1=(i32)floorf(y1-.5f); if(i0<0)i0=0;if(j0<0)j0=0;if(i1>=W)i1=W-1;if(j1>=H)j1=H-1;
    for(i32 j=j0;j<=j1;j++)for(i32 i=i0;i<=i1;i++){double x=i+.5-a[0],y=j+.5-a[1];double u=(x*(c[1]-a[1])-y*(c[0]-a[0]))*d,v=(y*(b[0]-a[0])-x*(b[1]-a[1]))*d;
      if(u<-1e-6||v<-1e-6||u+v>1+1e-6)continue; f z=(f)(a[2]+u*(b[2]-a[2])+v*(c[2]-a[2])); i32 k=j*W+i; if(z>zb[k]){zb[k]=z;id[k]=t;bu[k]=(f)u;bv[k]=(f)v;}}}}
/* a tree of boxes */
typedef struct{f lo[3],hi[3];i32 a,n;}node; typedef struct{node*N;i32*I;const f*P;const i32*T;i32 nn;f*C;}bvh;
static void grow(node*q,const f*p){for(int k=0;k<3;k++){if(p[k]<q->lo[k])q->lo[k]=p[k];if(p[k]>q->hi[k])q->hi[k]=p[k];}}
static i32 split(bvh*B,i32 at,i32 a,i32 n){node*q=B->N+at;for(int k=0;k<3;k++){q->lo[k]=FLT_MAX;q->hi[k]=-FLT_MAX;}
  f cl[3]={FLT_MAX,FLT_MAX,FLT_MAX},ch[3]={-FLT_MAX,-FLT_MAX,-FLT_MAX};
  for(i32 i=a;i<a+n;i++){i32 t=B->I[i];for(int k=0;k<3;k++)grow(q,B->P+3*B->T[3*t+k]);for(int k=0;k<3;k++){f c=B->C[3*t+k];if(c<cl[k])cl[k]=c;if(c>ch[k])ch[k]=c;}}
  if(n<=4){q->a=a;q->n=n;return at;} int ax=0;for(int k=1;k<3;k++)if(ch[k]-cl[k]>ch[ax]-cl[ax])ax=k; f m=(cl[ax]+ch[ax])*.5f; i32 i=a,j=a+n-1;
  while(i<=j){if(B->C[3*B->I[i]+ax]<m)i++;else{i32 t=B->I[i];B->I[i]=B->I[j];B->I[j]=t;j--;}} i32 l=i-a; if(l==0||l==n)l=n/2;
  i32 L=B->nn;B->nn+=2;q->a=L;q->n=0;split(B,L,a,l);split(B,L+1,a+l,n-l);return at;}
void*tree(const f*P,const i32*T,i32 nt){bvh*B=malloc(sizeof*B);B->P=P;B->T=T;B->N=malloc(sizeof(node)*(2*nt+4));B->I=malloc(4*nt);B->C=malloc(12*nt);
  for(i32 t=0;t<nt;t++){B->I[t]=t;for(int k=0;k<3;k++)B->C[3*t+k]=(P[3*T[3*t]+k]+P[3*T[3*t+1]+k]+P[3*T[3*t+2]+k])/3;} B->nn=1;split(B,0,0,nt);return B;}
void untree(void*v){bvh*B=v;free(B->N);free(B->I);free(B->C);free(B);}
static f boxd(const node*q,const f*p){f d=0;for(int k=0;k<3;k++){f e=p[k]<q->lo[k]?q->lo[k]-p[k]:p[k]>q->hi[k]?p[k]-q->hi[k]:0;d+=e*e;}return d;}
static f dot(const f*a,const f*b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
static f tri(const f*p,const f*a,const f*b,const f*c,f*U,f*V){f ab[3],ac[3],ap[3];for(int k=0;k<3;k++){ab[k]=b[k]-a[k];ac[k]=c[k]-a[k];ap[k]=p[k]-a[k];}
  f d1=dot(ab,ap),d2=dot(ac,ap),u,v; if(d1<=0&&d2<=0){u=v=0;goto e;} f bp[3];for(int k=0;k<3;k++)bp[k]=p[k]-b[k]; f d3=dot(ab,bp),d4=dot(ac,bp); if(d3>=0&&d4<=d3){u=1;v=0;goto e;}
  f vc=d1*d4-d3*d2; if(vc<=0&&d1>=0&&d3<=0){u=d1/(d1-d3);v=0;goto e;} f cp[3];for(int k=0;k<3;k++)cp[k]=p[k]-c[k]; f d5=dot(ab,cp),d6=dot(ac,cp); if(d6>=0&&d5<=d6){u=0;v=1;goto e;}
  f vb=d5*d2-d1*d6; if(vb<=0&&d2>=0&&d6<=0){u=0;v=d2/(d2-d6);goto e;} f va=d3*d6-d5*d4; if(va<=0&&(d4-d3)>=0&&(d5-d6)>=0){f w=(d4-d3)/((d4-d3)+(d5-d6));u=1-w;v=w;goto e;}
  {f s=1/(va+vb+vc);u=vb*s;v=vc*s;} e:*U=u;*V=v; f d=0;for(int k=0;k<3;k++){f x=ap[k]-u*ab[k]-v*ac[k];d+=x*x;} return d;}
/* the nearest place on the mesh; N (may be 0): only triangles that face the same way as n (dot > lim); VN are face normals */
void nearest(void*v,const f*Q,const f*n,const f*FN,f lim,i32 nq,f maxd,i32*id,f*bu,f*bv,f*dd){bvh*B=v;i32 st[128];
  for(i32 q=0;q<nq;q++){const f*p=Q+3*q;f best=maxd*maxd;i32 bi=-1;f U=0,V=0;i32 s=0;st[s++]=0;
    while(s){node*N=B->N+st[--s];if(boxd(N,p)>=best)continue;if(N->n){for(i32 i=N->a;i<N->a+N->n;i++){i32 t=B->I[i];if(n&&dot(n+3*q,FN+3*t)<lim)continue;f u,w;const i32*T=B->T+3*t;f d=tri(p,B->P+3*T[0],B->P+3*T[1],B->P+3*T[2],&u,&w);if(d<best){best=d;bi=t;U=u;V=w;}}}
      else{f a=boxd(B->N+N->a,p),b=boxd(B->N+N->a+1,p);if(a<b){st[s++]=N->a+1;st[s++]=N->a;}else{st[s++]=N->a;st[s++]=N->a+1;}}}
    id[q]=bi;bu[q]=U;bv[q]=V;dd[q]=sqrtf(best);}}
/* rays: distance to the first hit, or maxd */
static f shoot(bvh*B,const f*o,const f*d,f maxd,i32*hit){f iv[3];for(int k=0;k<3;k++)iv[k]=1/(fabsf(d[k])<1e-9f?1e-9f:d[k]);i32 st[128],s=0;st[s++]=0;f best=maxd;if(hit)*hit=-1;
  while(s){node*N=B->N+st[--s];f t0=0,t1=best;for(int k=0;k<3;k++){f a=(N->lo[k]-o[k])*iv[k],b=(N->hi[k]-o[k])*iv[k];if(a>b){f t=a;a=b;b=t;}if(a>t0)t0=a;if(b<t1)t1=b;}if(t0>t1)continue;
    if(N->n){for(i32 i=N->a;i<N->a+N->n;i++){i32 t=B->I[i];const i32*T=B->T+3*t;const f*a=B->P+3*T[0],*b=B->P+3*T[1],*c=B->P+3*T[2];f e1[3],e2[3],h[3],q[3],w[3];for(int k=0;k<3;k++){e1[k]=b[k]-a[k];e2[k]=c[k]-a[k];w[k]=o[k]-a[k];}
        h[0]=d[1]*e2[2]-d[2]*e2[1];h[1]=d[2]*e2[0]-d[0]*e2[2];h[2]=d[0]*e2[1]-d[1]*e2[0];f D=dot(e1,h);if(fabsf(D)<1e-14f)continue;D=1/D;f u=D*dot(w,h);if(u<0||u>1)continue;
        q[0]=w[1]*e1[2]-w[2]*e1[1];q[1]=w[2]*e1[0]-w[0]*e1[2];q[2]=w[0]*e1[1]-w[1]*e1[0];f v=D*dot(d,q);if(v<0||u+v>1)continue;f x=D*dot(e2,q);if(x>1e-6f&&x<best){best=x;if(hit)*hit=t;}}}
    else{st[s++]=N->a;st[s++]=N->a+1;}}return best;}
void rays(void*v,const f*O,const f*D,i32 n,f maxd,f*out,i32*hit){for(i32 i=0;i<n;i++)out[i]=shoot(v,O+3*i,D+3*i,maxd,hit?hit+i:0);}
/* how open a point is: 1 = free, 0 = closed in; dirs is a set of m directions round +z */
void open_(void*v,const f*P,const f*N,i32 n,const f*dirs,i32 m,f maxd,f eps,f*out){for(i32 i=0;i<n;i++){const f*nn=N+3*i;f a[3]={1,0,0};if(fabsf(nn[0])>.8f){a[0]=0;a[1]=1;}f u[3]={nn[1]*a[2]-nn[2]*a[1],nn[2]*a[0]-nn[0]*a[2],nn[0]*a[1]-nn[1]*a[0]};f l=1/sqrtf(dot(u,u)+1e-20f);for(int k=0;k<3;k++)u[k]*=l;f w[3]={nn[1]*u[2]-nn[2]*u[1],nn[2]*u[0]-nn[0]*u[2],nn[0]*u[1]-nn[1]*u[0]};f o[3];for(int k=0;k<3;k++)o[k]=P[3*i+k]+nn[k]*eps;f s=0;
    for(i32 j=0;j<m;j++){const f*q=dirs+3*((j+i*7)%m);f d[3];for(int k=0;k<3;k++)d[k]=u[k]*q[0]+w[k]*q[1]+nn[k]*q[2];f h=shoot(v,o,d,maxd,0)/maxd;s+=sqrtf(h);}out[i]=s/m;}}
/* values on points, smoothed along the edges E (pairs) */
void blur(const i32*E,i32 ne,i32 nv,i32 c,f*X,i32 it,f k){f*S=malloc(4L*nv*c);i32*D=calloc(nv,4);for(i32 e=0;e<ne;e++){D[E[2*e]]++;D[E[2*e+1]]++;}
  for(i32 r=0;r<it;r++){memset(S,0,4L*nv*c);for(i32 e=0;e<ne;e++){i32 a=E[2*e],b=E[2*e+1];for(i32 q=0;q<c;q++){S[a*c+q]+=X[b*c+q];S[b*c+q]+=X[a*c+q];}}for(i32 v=0;v<nv;v++)if(D[v])for(i32 q=0;q<c;q++)X[v*c+q]+=k*(S[v*c+q]/D[v]-X[v*c+q]);}free(S);free(D);}
