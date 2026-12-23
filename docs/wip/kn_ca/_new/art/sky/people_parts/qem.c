// edge collapse by quadric error, with a weight for every point (heavy = keep) ; keeps the surface a surface
#include <stdlib.h>
#include <string.h>
#include <math.h>
typedef struct{double a[10];}Q; // xx xy xz xw yy yz yw zz zw ww
typedef struct{int*v;int n,c;}L;
typedef struct{double c;int a,b,s;}H;
static H*h;static int hn,hc;
static void push(H e){if(hn==hc){hc=hc?hc*2:1024;h=realloc(h,hc*sizeof(H));}int i=hn++;while(i){int p=(i-1)/2;if(h[p].c<=e.c)break;h[i]=h[p];i=p;}h[i]=e;}
static H pop(void){H r=h[0],e=h[--hn];int i=0;for(;;){int k=2*i+1;if(k>=hn)break;if(k+1<hn&&h[k+1].c<h[k].c)k++;if(h[k].c>=e.c)break;h[i]=h[k];i=k;}h[i]=e;return r;}
static void add(L*l,int x){if(l->n==l->c){l->c=l->c?l->c*2:8;l->v=realloc(l->v,l->c*4);}l->v[l->n++]=x;}
static void plane(Q*q,double a,double b,double c,double d,double w){double p[4]={a,b,c,d};int k=0;for(int i=0;i<4;i++)for(int j=i;j<4;j++)q->a[k++]+=w*p[i]*p[j];}
static double err(Q*q,double*p){double*a=q->a,x=p[0],y=p[1],z=p[2];return a[0]*x*x+2*a[1]*x*y+2*a[2]*x*z+2*a[3]*x+a[4]*y*y+2*a[5]*y*z+2*a[6]*y+a[7]*z*z+2*a[8]*z+a[9];}
static double *V;static int*F;static Q*q;static L*vf;static int*st;static float*W;static char*fd;static double len;
static double best(int a,int b,double*o){Q s;for(int i=0;i<10;i++)s.a[i]=q[a].a[i]+q[b].a[i];double*m=s.a,*A=V+3*a,*B=V+3*b,M[3];for(int i=0;i<3;i++)M[i]=(A[i]+B[i])/2;double l2=0;for(int i=0;i<3;i++)l2+=(A[i]-B[i])*(A[i]-B[i]);
 double c00=m[4]*m[7]-m[5]*m[5],c01=m[2]*m[5]-m[1]*m[7],c02=m[1]*m[5]-m[2]*m[4],det=m[0]*c00+m[1]*c01+m[2]*c02,tr=m[0]+m[4]+m[7];double e=1e300;
 if(fabs(det)>1e-4*tr*tr*tr/27){double r[3]={-m[3],-m[6],-m[8]};double c11=m[0]*m[7]-m[2]*m[2],c12=m[1]*m[2]-m[0]*m[5],c22=m[0]*m[4]-m[1]*m[1];double x=(c00*r[0]+c01*r[1]+c02*r[2])/det,y=(c01*r[0]+c11*r[1]+c12*r[2])/det,z=(c02*r[0]+c12*r[1]+c22*r[2])/det;double d=0,t[3]={x,y,z};for(int i=0;i<3;i++)d+=(t[i]-M[i])*(t[i]-M[i]);if(d<l2){memcpy(o,t,24);e=err(&s,o);}}
 double*c[3]={A,B,M};for(int k=0;k<3;k++){double t=err(&s,c[k]);if(t<e){e=t;memcpy(o,c[k],24);}}
 double w=(W[a]+W[b])/2;return (fabs(e)+len*l2)*w;}
static void queue(int a,int b){double o[3];H e={best(a,b,o),a,b,st[a]+st[b]};push(e);}
static void nrm(double*a,double*b,double*c,double*n){double u[3],v[3];for(int i=0;i<3;i++){u[i]=b[i]-a[i];v[i]=c[i]-a[i];}n[0]=u[1]*v[2]-u[2]*v[1];n[1]=u[2]*v[0]-u[0]*v[2];n[2]=u[0]*v[1]-u[1]*v[0];}
static int bad(int a,int b,double*o){for(int i=0;i<vf[a].n;i++){int f=vf[a].v[i];if(fd[f])continue;int*t=F+3*f;if(t[0]==b||t[1]==b||t[2]==b)continue;double n0[3],n1[3];double*p[3],*r[3];for(int k=0;k<3;k++){p[k]=V+3*t[k];r[k]=t[k]==a?o:p[k];}nrm(p[0],p[1],p[2],n0);nrm(r[0],r[1],r[2],n1);double l0=sqrt(n0[0]*n0[0]+n0[1]*n0[1]+n0[2]*n0[2]),l1=sqrt(n1[0]*n1[0]+n1[1]*n1[1]+n1[2]*n1[2]);if(l1<1e-12)return 1;if(l0>1e-12&&(n0[0]*n1[0]+n0[1]*n1[1]+n0[2]*n1[2])<.25*l0*l1)return 1;
  double mx=0;for(int k=0;k<3;k++){double*u=r[k],*v=r[(k+1)%3];double d=0;for(int j=0;j<3;j++)d+=(u[j]-v[j])*(u[j]-v[j]);if(d>mx)mx=d;}if(l1/mx<.04&&l1/mx<l0/mx*.5)return 1;}return 0;}
int simplify(double*V_,int nv,int*F_,int nf,float*W_,int target,double lenw,double rimw,int*stopat){V=V_;F=F_;W=W_;len=lenw;q=calloc(nv,sizeof(Q));vf=calloc(nv,sizeof(L));st=calloc(nv,4);fd=calloc(nf,1);hn=0;int*mark=calloc(nv,4),tick=0;
 for(int f=0;f<nf;f++){int*t=F+3*f;double n[3];nrm(V+3*t[0],V+3*t[1],V+3*t[2],n);double l=sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]);for(int k=0;k<3;k++)add(&vf[t[k]],f);if(l<1e-20)continue;for(int i=0;i<3;i++)n[i]/=l;double*p=V+3*t[0],d=-(n[0]*p[0]+n[1]*p[1]+n[2]*p[2]);for(int k=0;k<3;k++)plane(&q[t[k]],n[0],n[1],n[2],d,l/6);}
 for(int f=0;f<nf;f++){int*t=F+3*f;for(int k=0;k<3;k++){int a=t[k],b=t[(k+1)%3],o=0;for(int i=0;i<vf[a].n;i++){int*s=F+3*vf[a].v[i];if(s[0]==b||s[1]==b||s[2]==b)o++;}
   if(o==1){double n[3],e[3],m[3];nrm(V+3*t[0],V+3*t[1],V+3*t[2],n);for(int i=0;i<3;i++)e[i]=V[3*b+i]-V[3*a+i];m[0]=n[1]*e[2]-n[2]*e[1];m[1]=n[2]*e[0]-n[0]*e[2];m[2]=n[0]*e[1]-n[1]*e[0];double l=sqrt(m[0]*m[0]+m[1]*m[1]+m[2]*m[2]),el=e[0]*e[0]+e[1]*e[1]+e[2]*e[2];if(l>1e-20){for(int i=0;i<3;i++)m[i]/=l;double*p=V+3*a,d=-(m[0]*p[0]+m[1]*p[1]+m[2]*p[2]);plane(&q[a],m[0],m[1],m[2],d,el*rimw);plane(&q[b],m[0],m[1],m[2],d,el*rimw);}}
   if(a<b||o==1)queue(a,b);}}
 int left=nf;while(left>target&&hn){H e=pop();int a=e.a,b=e.b;if(st[a]<0||st[b]<0||st[a]+st[b]!=e.s)continue;double o[3];best(a,b,o);
  // the two may share just the points of the triangles between them
  int sh=0,ft=0;tick++;for(int i=0;i<vf[a].n;i++){int f=vf[a].v[i];if(fd[f])continue;int*t=F+3*f;int has=0;for(int k=0;k<3;k++){mark[t[k]]=tick;if(t[k]==b)has=1;}ft+=has;}
  if(!ft)continue;for(int i=0;i<vf[b].n;i++){int f=vf[b].v[i];if(fd[f])continue;int*t=F+3*f;for(int k=0;k<3;k++)if(t[k]!=a&&t[k]!=b&&mark[t[k]]==tick){mark[t[k]]=0;sh++;}}
  if(sh!=ft||bad(a,b,o)||bad(b,a,o)){continue;}
  memcpy(V+3*a,o,24);for(int i=0;i<10;i++)q[a].a[i]+=q[b].a[i];W[a]=W[a]>W[b]?W[a]*.7+W[b]*.3:W[b]*.7+W[a]*.3;
  for(int i=0;i<vf[b].n;i++){int f=vf[b].v[i];if(fd[f])continue;int*t=F+3*f;int has=0;for(int k=0;k<3;k++)if(t[k]==a)has=1;if(has){fd[f]=1;left--;}else{for(int k=0;k<3;k++)if(t[k]==b)t[k]=a;add(&vf[a],f);}}
  st[b]=-1000000000;int m=0;for(int i=0;i<vf[a].n;i++)if(!fd[vf[a].v[i]])vf[a].v[m++]=vf[a].v[i];vf[a].n=m;
  st[a]++;tick++;for(int i=0;i<m;i++){int*t=F+3*vf[a].v[i];for(int k=0;k<3;k++){int c=t[k];if(c!=a&&mark[c]!=tick){mark[c]=tick;queue(a,c);}}}}
 int m=0;for(int f=0;f<nf;f++)if(!fd[f]){memmove(F+3*m,F+3*f,12);m++;}
 for(int i=0;i<nv;i++)free(vf[i].v);free(vf);free(q);free(st);free(fd);free(mark);free(h);h=0;hc=0;return m;}
