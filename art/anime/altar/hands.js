// Hands with real bones: a small hand built of rounded bones that melt together, ray marched to depth, normals and part numbers, then coloured in two flat tones with drawn lines.
// handPic(list, cam, look) -> canvas. A hand: {side:1|-1, m:[...12] (axes x,y,z in columns, then place), pose:{i,m,r,l:[mcp,pip,dip,spread], t:[in,across,mcp,ip]}}. Unit = 1 cm. In the hand: y along the fingers, x to the thumb, z out of the back of the hand.
const V={add:(a,b)=>a.map((x,i)=>x+b[i]),mul:(a,k)=>a.map(x=>x*k),dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm:a=>{const l=Math.hypot(...a);return a.map(x=>x/l)},rot:(v,k,a)=>{const c=Math.cos(a),s=Math.sin(a),d=V.dot(v,k),x=V.cross(k,v);return v.map((q,i)=>q*c+x[i]*s+k[i]*d*(1-c))}};
const FING={i:{b:[2.75,9.3,.05],L:[4.7,2.9,2.2],r:[.98,.86,.76,.60]},m:{b:[.75,9.7,.3],L:[5.3,3.4,2.35],r:[1.0,.88,.78,.62]},r:{b:[-1.25,9.3,.15],L:[4.9,3.1,2.3],r:[.94,.83,.74,.59]},l:{b:[-3.0,8.4,-.25],L:[3.9,2.3,2.0],r:[.84,.72,.64,.52]}};
const D2=Math.PI/180;
function bones(h){const B=[];const P=h.pose;let id=1; // [ax,ay,az,ar, bx,by,bz,br, part, nailx,naily,nailz]
 for(const k of['i','m','r','l']){const F=FING[k],[a,b,c,sp=0]=P[k];let x=[1,0,0],y=V.rot([0,1,0],[0,0,1],sp*D2);x=V.rot(x,[0,0,1],sp*D2);let p=F.b;const A=[a,b,c];
  B.push([.18*p[0]+.1,1.2,-.1,1.35,...p,F.r[0]*1.16,0,0,0,0]);
  for(let j=0;j<3;j++){y=V.rot(y,x,-A[j]*D2);const z=V.cross(x,y),e=V.add(p,V.mul(y,F.L[j]));B.push([...p,F.r[j]*(j?1.03:1.05),...e,F.r[j+1],id,...(j==2?z:[0,0,0])]);p=e}id++}
 {const[t1,t2,t3,t4]=P.t||[0,0,0,0];let y=V.nrm([.72,.66,-.22]),x=V.nrm([.35,-.1,.93]);y=V.rot(y,[0,1,0],t1*D2);x=V.rot(x,[0,1,0],t1*D2);y=V.rot(y,[0,0,1],t2*D2);x=V.rot(x,[0,0,1],t2*D2);x=V.nrm(V.add(x,V.mul(y,-V.dot(x,y))));
  if(P.T){let p=[1.5,2.0,-.5];const L=[4.5,3.5,2.7],r=[1.45,1.08,.95,.72];P.T.forEach((d,j)=>{d=V.nrm(d);const e=V.add(p,V.mul(d,L[j]));let z=[0,0,0];if(j==2){z=P.Tn||[.8,0,.6];z=V.nrm(V.add(z,V.mul(d,-V.dot(z,d))))}B.push([...p,r[j],...e,r[j+1],j?5:0,...z]);p=e})}else{
  let p=[1.5,2.0,-.5];const L=[4.5,3.5,2.7],r=[1.45,1.08,.95,.72],A=[0,t3,t4];for(let j=0;j<3;j++){y=V.rot(y,x,A[j]*D2);const e=V.add(p,V.mul(y,L[j]));const z=V.cross(y,x);B.push([...p,r[j],...e,r[j+1],j?5:0,...(j==2?z:[0,0,0])]);p=e}}}
 B.push([.2,1.4,-.1,1.75,0,-3,0,1.6,0,0,0,0],[0,-3,0,1.65,0,-16,0,2.5,0,0,0,0]);
 const M=h.m,X=h.side,tr=(v,w)=>{const u=[v[0]*X,v[1],v[2]];return[0,1,2].map(i=>M[i]*u[0]+M[3+i]*u[1]+M[6+i]*u[2]+(w?M[9+i]:0))};
 return B.map(b=>[...tr(b.slice(0,3),1),b[3],...tr(b.slice(4,7),1),b[7],b[8],...tr(b.slice(9),0)])}
const FS_=`#version 300 es
precision highp float;uniform vec4 A[64],B[64],N[64];uniform int nh;uniform vec3 E,U,R,F;uniform vec2 res;uniform float fo;out vec4 o;
float rc(vec3 p,vec4 a,vec4 b){vec3 ba=b.xyz-a.xyz;float l2=dot(ba,ba),rr=a.w-b.w,a2=l2-rr*rr,il2=1./l2;vec3 pa=p-a.xyz;float y=dot(pa,ba),z=y-l2;vec3 q=pa*l2-ba*y;float x2=dot(q,q),y2=y*y*l2,z2=z*z*l2,k=sign(rr)*rr*rr*x2;
 if(sign(z)*a2*z2>k)return sqrt(x2+z2)*il2-b.w;if(sign(y)*a2*y2<k)return sqrt(x2+y2)*il2-a.w;return(sqrt(x2*a2*il2)+y*rr)*il2-a.w;}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float id;float map(vec3 p){float best=1e3;id=0.;
 for(int h=0;h<nh;h++){int s=h*21;float palm=1e3;for(int i=0;i<21;i++){if(N[s+i].w<.5)palm=sm(palm,rc(p,A[s+i],B[s+i]),.75);}
  float hb=palm,hi=float(h)*10.;for(int f=1;f<6;f++){float d=1e3;for(int i=0;i<21;i++)if(abs(N[s+i].w-float(f))<.5)d=sm(d,rc(p,A[s+i],B[s+i]),.62);float w=d<palm?float(f):0.;float j=sm(d,palm,.7);if(j<hb){hb=j;hi=float(h)*10.+w;}}
  if(hb<best){best=hb;id=hi;}}return best;}
void main(){vec2 q=(gl_FragCoord.xy-.5*res)/res.y;vec3 d=normalize(F*fo+R*q.x+U*q.y);float t=4.;bool hit=false;for(int i=0;i<90;i++){float m=map(E+d*t);if(m<.004*(1.+t*.01)){hit=true;break;}t+=m*.92;if(t>140.)break;}
 if(!hit){o=vec4(0,0,0,-1);return;}vec3 p=E+d*t;map(p);float I=id;vec2 e=vec2(.02,0);vec3 n=normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));
 float nail=0.;for(int i=0;i<nh*21;i++){if(dot(N[i].xyz,N[i].xyz)>.5&&abs(I-float(i/21)*10.-N[i].w)<.5){vec3 ax=B[i].xyz-A[i].xyz;float L=length(ax);ax/=L;vec3 r=p-A[i].xyz;float u=dot(r,ax),z=dot(r,N[i].xyz);float x=length(r-ax*u-N[i].xyz*z);float W=B[i].w*.72,u0=L*.52,u1=L+B[i].w*.98;if(z>B[i].w*.25&&u>u0-.2&&u<u1&&x<W*sqrt(clamp((u-u0+.25)/.5,0.,1.)))nail=.5;}}
 o=vec4(n.x,n.y,n.z,(I+nail)*1000.+t);}`;
let HG=null;
function handRaw(H,cam,W,Hh){if(!HG){const c=mk(W,Hh),g=c.getContext('webgl2',{antialias:false});g.getExtension('EXT_color_buffer_float');const sh=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))console.log(g.getShaderInfoLog(x));return x},p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,`#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`));g.attachShader(p,sh(g.FRAGMENT_SHADER,FS_));g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))console.log(g.getProgramInfoLog(p));g.useProgram(p);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.bindAttribLocation(p,0,'a');g.vertexAttribPointer(g.getAttribLocation(p,'a'),2,g.FLOAT,false,0,0);
  const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA32F,W,Hh,0,g.RGBA,g.FLOAT,null);const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);HG={g,p,W,Hh}}
 const{g,p}=HG,u=n=>g.getUniformLocation(p,n),all=H.flatMap(bones);g.viewport(0,0,W,Hh);
 g.uniform4fv(u('A[0]'),new Float32Array(all.flatMap(b=>b.slice(0,4))));g.uniform4fv(u('B[0]'),new Float32Array(all.flatMap(b=>b.slice(4,8))));g.uniform4fv(u('N[0]'),new Float32Array(all.flatMap(b=>[...b.slice(9),b[8]])));g.uniform1i(u('nh'),H.length);
 const F=V.nrm(V.add(cam.to,V.mul(cam.at,-1))),R=V.nrm(V.cross(F,cam.up||[0,1,0])),U=V.cross(R,F);g.uniform3fv(u('E'),cam.at);g.uniform3fv(u('F'),F);g.uniform3fv(u('R'),R);g.uniform3fv(u('U'),U);g.uniform2f(u('res'),W,Hh);g.uniform1f(u('fo'),.5/Math.tan(cam.fov*D2/2));
 g.drawArrays(g.TRIANGLES,0,3);const o=new Float32Array(W*Hh*4);g.readPixels(0,0,W,Hh,g.RGBA,g.FLOAT,o);
 const pr=q=>{const d=V.add(q,V.mul(cam.at,-1)),z=V.dot(d,F),k=.5/Math.tan(cam.fov*D2/2)/z*Hh;return[W/2+V.dot(d,R)*k,Hh/2-V.dot(d,U)*k,z]};return{o,F,R,U,pr,all}}
// look: lit, shade, deep (colours), line, light (direction towards the light), rim {dir,col}, glow {p:[x,y,z],col,r}
function handPic(H,cam,L,W=1920,Hh=1080){const S=1,G=handRaw(H,cam,W*S,Hh*S),o=G.o,c=mk(W,Hh),x=c.getContext('2d'),I=x.createImageData(W,Hh),px=I.data;
 const at=(i,j)=>(((Hh-1-j)*W)+i)*4,hx=a=>typeof a=='string'?hex(a):a,lit=hx(L.lit),sh=hx(L.shade),dp=hx(L.deep),ln=hx(L.line),nl=hx(L.nail||'#f3c9c4'),lt=V.nrm(L.light),rm=L.rim&&V.nrm(L.rim.dir),rc=L.rim&&hx(L.rim.col);
 const dirs=[];for(let k=0;k<12;k++)dirs.push([Math.cos(k*TAU/12),Math.sin(k*TAU/12)]);
 for(let j=0;j<Hh;j++)for(let i=0;i<W;i++){const a=at(i,j),k=(j*W+i)*4,w=o[a+3];
  let e=0;const id=w<0?-1:Math.floor(w/1000+1e-4),dep=w<0?999:w-Math.floor(w/500)*500;
  for(const[r,q]of[[1.1,.5],[2.2,.5]])for(const[dx,dy]of dirs){const X=cl(Math.round(i+dx*r),0,W-1),Y=cl(Math.round(j+dy*r),0,Hh-1),b=at(X,Y),v=o[b+3];const I2=v<0?-1:Math.floor(v/1000+1e-4);
   if(I2!=id){const d2=v<0?999:v-Math.floor(v/500)*500;const same=I2>=0&&id>=0&&Math.floor(I2/10)==Math.floor(id/10)&&(I2%10==0||id%10==0);if(!same||Math.abs(d2-dep)>.35)e+=q/12*2.1}
   else if(id>=0){const d2=v-Math.floor(v/500)*500;if(Math.abs(d2-dep)>.5)e+=q/12*2.1;else if(Math.floor(v/500)!=Math.floor(w/500))e+=q/12*.9;else{const nd=o[a]*o[b]+o[a+1]*o[b+1]+o[a+2]*o[b+2];if(nd<.72)e+=q/12*1.3}}}
  e=cl(e);if(w<0){if(e>.04){px[k]=ln[0];px[k+1]=ln[1];px[k+2]=ln[2];px[k+3]=255*cl(e*1.0)}continue}
  const n=[o[a],o[a+1],o[a+2]],d=V.dot(n,lt);const s1=ss(.10,.16,d),s2=ss(-.34,-.28,d);let C=mix(mix(dp,sh,s2),lit,s1);const nail=Math.floor(w/500)%2;if(nail)C=mix(C,mix(sh,nl,.4+.6*s1),.75);
  if(rm){const q=ss(.62,.68,V.dot(n,rm));C=mix(C,rc,q*(L.rim.a??.9))}
  if(L.glow){const ry=(.5-(j+.5)/Hh),rx=(i+.5-W/2)/Hh,fo=.5/Math.tan(cam.fov*D2/2),dd=V.nrm([0,1,2].map(m=>G.F[m]*fo+G.R[m]*rx+G.U[m]*ry)),P3=V.add(cam.at,V.mul(dd,dep)),v=V.add(L.glow.p,V.mul(P3,-1)),l=Math.hypot(...v),q=ss(.05,.25,V.dot(n,v)/l)*cl(1-l/L.glow.r);C=mix(C,hx(L.glow.col),q)}
  C=mix(C,ln,e);px[k]=C[0];px[k+1]=C[1];px[k+2]=C[2];px[k+3]=255}
 x.putImageData(I,0,0);return Object.assign(c,{pr:G.pr,bones:G.all})}
// axes from: fingers direction y, back of the hand z
const frame3=(y,z,p,side)=>{y=V.nrm(y);z=V.nrm(V.add(z,V.mul(y,-V.dot(y,z))));const x=V.mul(V.cross(y,z),side);return[...V.mul(x,side),...y,...z,...p]};
// THE SIGN: fingertips of first, middle and little finger together, ring fingers folded in, thumbs crossed. gap 0 = closed. Thumbs look to +z.
function sign(gap=0,o={}){const L=[],lean=(o.lean||22)*D2;for(const s of[1,-1]){const y=[-s*Math.sin(lean),Math.cos(lean),0],z=[s*Math.cos(lean),Math.sin(lean),0],m=[0,0,1,...y,...z,s*(9.0+gap),0,0];
  const tip=(k,A)=>{const F=FING[k];let a=-A[0]*0,x=0,yy=0,ang=0;let py=F.b[1],pz=F.b[2];for(let j=0;j<3;j++){ang+=A[j]*D2;py+=Math.cos(ang)*F.L[j];pz-=Math.sin(ang)*F.L[j]}return s*(m[9]+y[0]*py+z[0]*pz)-F.r[3]}; // distance of the tip to the middle
  const fit=(k,p,d,sp,x0=0)=>{let a=-40,b=70;for(let i=0;i<30;i++){const c=(a+b)/2;tip(k,[c,p,d])-gap>x0?a=c:b=c}return[a,p,d,sp]};
  const f=s>0;L.push({side:1,m,pose:{i:fit('i',26,14,-2),m:fit('m',22,13,0),r:[58,116,82,1],l:fit('l',12,8,3),T:f?[[.42,.90,-.44],[.14,.86,-.95],[-.06,.5,-1]]:[[.60,.86,-.44],[.46,.86,-.9],[.16,.66,-1]],Tn:[1,.25,.2]}})}return L}
