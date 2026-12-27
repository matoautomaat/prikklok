// Fire in flat tones: a moving noise field, cut at four heights. Violet, rose, turquoise. flames(g,f,{grow 0..1, base y, top}) f = frame at 24 fps
let FN=null;function fnoise(x,y){if(!FN){const r=rng(77);FN=new Float32Array(65536);for(let i=0;i<65536;i++)FN[i]=r()}const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v),q=(s,t)=>FN[((t&255)<<8)|(s&255)];return lp(lp(q(i,j),q(i+1,j),a),lp(q(i,j+1),q(i+1,j+1),a),b)}
function flames(g,f,o={}){const k=o.grow??1,B=o.base||760,H=(o.top||720)*k;if(k<=.01)return;const W=640,h=360,c=mk(W,h),q=c.getContext('2d'),t=f/24,V=new Float32Array((W+1)*(h+1));
 for(let y=0;y<=h;y++)for(let x=0;x<=W;x++){const X=x*3,Y=y*3,u=(B-Y)/H;if(u<-.02||u>1.35){V[y*(W+1)+x]=-1;continue}
  const s=o.seed||0,w=(fnoise(X/260+s,Y/330+t*1.5)-.5)*190*u,n=fnoise((X+w)/62+s,Y/420+t*2.1)*.60+fnoise((X+w*1.3)/27+9,Y/210+t*3.4)*.30+fnoise((X+w)/13+3,Y/100+t*5)*.10,m=.62+.75*fnoise(X/210+20+s,t*.6);V[y*(W+1)+x]=n+.50-u*.92/m}
 const I=g.getImageData(0,0,1920,Math.min(1080,B|0)),D=I.data,L=[[.42,[62,20,120],.86],[.55,[128,48,206],1],[.68,[228,84,168],1],[.83,[92,214,214],1],[1.02,[236,255,246],1]];
 for(let Y=0;Y<I.height;Y++)for(let X=0;X<1920;X++){const a=X/3|0,b=Y/3|0,u=X/3-a,v=Y/3-b,z=b*(W+1)+a,n=(V[z]*(1-u)+V[z+1]*u)*(1-v)+(V[z+W+1]*(1-u)+V[z+W+2]*u)*v;if(n<.40)continue;const p=(Y*1920+X)*4;for(const[lv,col,al]of L){const e=cl((n-lv)/.012)*al;if(e<=0)break;for(let i=0;i<3;i++)D[p+i]+=(col[i]-D[p+i])*e}}
 g.putImageData(I,0,0)}
