// What the film of spell 64 (Starless Hour, finale_64.js) is drawn with: its own light on the one who casts it, eyes with real lids and a small galaxy in them, a silk
// blindfold, hands near enough to fill the picture, and the skies: dusk, torn white, the wormhole, the black hole that bends the light of the stars, and the sphere.
// Works for everybody who can be worn: the skin, the face and where the eyes are come from the figure itself (people.js: sight).
import { splitOf } from './finale_pieces.js';
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { bytes } from '../fetch.js';
import { NOISE } from './finale_stage.js';
const { sin, cos, min, max, abs, PI, hypot, atan2, exp } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), C = c => ({ value: new T.Color(c) });
const END = '\n#include <colorspace_fragment>\n';

// ------------------------------------------------------------------ the light: one lamp, its shade, one light along the edge, and what the eyes and the ring give
export const lamps = () => ({ Ld: { value: V(-.5, .6, .6) }, Lc: C(0xffd9b0), Sc: C(0x5a4a70), Rd: { value: V(.8, .2, -.5) }, Rc: C(0xff9a50), Gp: { value: V() }, Gc: C(0x000000), Gr: { value: .3 }, ink: { value: 0 } });
const LIGHT = `uniform vec3 Ld,Lc,Sc,Rd,Rc,Gp,Gc;uniform float Gr,ink;
vec3 lamp(vec3 alb,vec3 N,vec3 P,float soft){vec3 E=normalize(cameraPosition-P),L=normalize(Ld);float h=dot(N,L)*.5+.5,lit=smoothstep(.5-soft,.5+soft,h),f=1.-max(dot(N,E),0.);
vec3 c=alb*mix(Sc,Lc,lit);c+=alb*vec3(.9,.25,.15)*Lc*.16*smoothstep(.22,.0,abs(h-.5));float r=smoothstep(.45,.9,f)*smoothstep(-.15,.5,dot(N,normalize(Rd)));c+=Rc*r*(.35+.65*alb);
vec3 g=Gp-P;float d=length(g);c+=(alb*.8+.08)*Gc*smoothstep(-.25,.7,dot(N,g/max(d,1e-4)))/(1.+d*d/(Gr*Gr));return mix(c,vec3(.002,.002,.006)+Rc*smoothstep(.72,1.,f)*.5*ink,ink);}`;
const SKIN = `varying vec3 vN,vP,vO;varying vec2 vU;uniform float part,eyeY;
#include <common>
#include <skinning_pars_vertex>
void main(){vU=uv;vO=position;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
if(part>.0){float low=eyeY+.030,w=part*smoothstep(.115,.090,abs(position.x))*smoothstep(.0,.045,position.z);transformed.y+=w*max(0.,low-position.y)*.94;} // the hair before the eyes is short in the picture of the eyes
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*objectNormal);gl_Position=projectionMatrix*viewMatrix*w;}`;

// ------------------------------------------------------------------ the eyes. e: in one eye, x to the outer corner -1..1, y up, in half widths of the eye
const EYES = `uniform vec4 eyes;uniform float mouth,open,wide,glow,t,smile;uniform vec2 gaze,cell,lips;
float up_(float x){float w=max(0.,1.-pow(abs(x+.06),2.3));return mix(-.13*(1.-x*x),.47*pow(w,.72)*wide+.05*x,open);}
float low_(float x){return -.13*(1.-x*x)-.17*max(0.,1.-x*x*x*x)*open+.05*x*open;}
float seg(vec2 p,vec2 a,vec2 b,float r1,float r2){vec2 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r1,r2,h);}
vec3 iris(vec2 q,float px,float side){ // q: 1 = the edge of the iris
  float r=length(q),a=atan(q.y,q.x),deep=1.-r*r*.35;vec2 par=q*(1.-.16*(1.-r));float rr=length(par),sw=a*side+3.2*log(rr+.12)-t*.55;
  vec3 c=mix(vec3(.05,.55,1.),vec3(.0,.16,.62),smoothstep(.35,1.,r));c=mix(c,vec3(.35,.92,1.),smoothstep(.62,.30,rr)*.75);
  float fib=n(vec3(a*9.,rr*2.5,1.))*.6+n(vec3(a*23.,rr*4.,5.))*.4;c*=.72+.62*fib;
  float arm=pow(.5+.5*cos(sw*2.),3.)*smoothstep(.95,.45,rr)*smoothstep(.16,.34,rr);c+=vec3(.55,.9,1.)*arm*.62*(.35+.9*n(vec3(par*9.,2.)));c+=vec3(.75,.5,1.)*pow(.5+.5*cos(sw*2.+1.1),5.)*.35*smoothstep(.9,.4,rr);
  vec2 s=par*7.;vec2 id=floor(s);float z=h(vec3(id,side+3.));vec2 f=fract(s)-.5-(vec2(h(vec3(id,1.)),h(vec3(id,2.)))-.5)*.6;c+=step(.55,z)*smoothstep(.17,.0,length(f))*(.6+.6*sin(t*3.+z*40.))*vec3(1.);
  c*=.92+.62*smoothstep(.3,-1.,q.y);c=mix(c,vec3(.0,.03,.14),smoothstep(.80,.99,r)*.9);
  float pu=smoothstep(.27,.225,rr);c=mix(c,vec3(.0,.006,.03),pu);c+=vec3(.7,.95,1.)*smoothstep(.055,.0,abs(rr-.255))*.55;
  return c;}
vec4 eye(vec2 fc,vec3 skin,out float emit){emit=0.;float side=fc.x<.5?-1.:1.;vec2 e=vec2(abs(fc.x-.5)-eyes.x,eyes.y-fc.y)/eyes.z;float px=length(vec2(dFdx(fc.y),dFdy(fc.y)))/eyes.z*1.2+.0015,x=e.x,y=e.y;
  float tall=eyes.w/eyes.z,hi=max(.62,tall*1.12),lo_=max(.62,tall*1.34),hide=smoothstep(1.42,1.22,abs(x-.02))*smoothstep(hi,hi-.12,y)*smoothstep(-lo_,-lo_+.14,y); /* so far as the drawn eye reaches */if(hide<=0.)return vec4(0.);
  vec3 c=skin;float U=up_(x),L=low_(x),in_=smoothstep(1.02,.98,abs(x));
  // the lid: rounder than the skin round it, with its fold
  float ball=smoothstep(1.1,.2,length(vec2(x,(y-.02)*1.7)));c=mix(c,c*vec3(1.04,.93,.92)+.02*ball,ball*.55);float fold=mix(.17,.62*wide,open)*(1.-.55*x*x)+.02;c*=1.-vec3(.30,.42,.40)*smoothstep(.045,.0,abs(y-fold))*smoothstep(1.02,.55,abs(x+.05))*.8;c*=1.-vec3(.10,.16,.14)*smoothstep(.0,.16,y-U)*smoothstep(.30,.1,y-U)*in_;
  c*=1.-vec3(.16,.24,.22)*smoothstep(.05,.0,abs(y-L+.10+.05*open))*smoothstep(.95,.3,abs(x))*.6;
  if(open>.01){float d=min(U-y,y-L),m=smoothstep(-px,px,d)*in_;vec2 ic=vec2(gaze.x*side-.02,gaze.y+.045),q=(vec2(x,y)-ic)/.385;
    vec3 w=mix(vec3(.80,.88,.97),vec3(.50,.60,.80),smoothstep(.45,1.,abs(x)));w=mix(w,vec3(.35,.72,1.),exp(-max(0.,length(q)-1.)*3.)*.5*glow);w*=1.-.6*smoothstep(.20,.0,U-y);
    float r=length(q),im=smoothstep(1.+px*2.6,1.-px*2.6,r);vec3 i=iris(q,px,side)*(.62+.30*glow);i*=1.-.55*smoothstep(.17,.0,U-y);vec3 b=mix(w,i,im);
    b=mix(b,vec3(1.),smoothstep(.17+px*3.,.15,length((q-vec2(-.34*1.,.40))*vec2(1.,.85))));b=mix(b,vec3(.85,.97,1.),.85*smoothstep(.085+px*3.,.06,length(q-vec2(.36,-.36))));b=mix(b,vec3(.75,.93,1.),.35*smoothstep(.06,.0,abs(length(q-vec2(0.,.05))-.80))*smoothstep(-.3,-.8,q.y));
    c=mix(c,b,m);emit=m*(im*.9+.12);}
  // the edge of the lids and the lashes
  float ln=abs(y-U-.012),wd=.034*(.45+.75*smoothstep(-1.,.6,x))*smoothstep(1.13,.98,abs(x));float dk=smoothstep(wd+px,wd-px,ln);float lo=smoothstep(.013+px,.004,abs(y-L))*smoothstep(-.1,.7,x)*smoothstep(1.02,.9,abs(x))*.7*step(.02,open);
  float la=0.;for(int k=0;k<11;k++){float u=float(k)/10.,rx=mix(-.62,1.0,u),j=h(vec3(float(k),7.,1.))-.5,ry=up_(rx);float ll=(.10+.17*u*(1.2-.3*u))*(1.+.35*j);vec2 a=vec2(rx,ry),dir=normalize(vec2(-.25+1.15*u+.2*j,mix(-.95,.85,smoothstep(.1,.8,open)))),b=a+dir*ll+vec2(.05*u,.0),mid=mix(a,b,.55)+vec2(.02,-.018*open-.01);la=max(la,max(smoothstep(px,-px,seg(vec2(x,y),a,mid,.017,.011)),smoothstep(px,-px,seg(vec2(x,y),mid,b,.011,.002))));}
  vec3 lash=vec3(.018,.014,.03);c=mix(c,lash,max(max(dk,la),lo));emit*=1.-max(dk,la);
  return vec4(c,hide);}`;
const FACE = `uniform sampler2D map;varying vec3 vN,vP,vO;varying vec2 vU;${NOISE}${LIGHT}${EYES}
uniform vec3 mid,line;uniform float say;vec3 pick(vec2 f,vec2 k){return texture2D(map,(clamp(f,vec2(.004),vec2(.996))+k)*vec2(.25,.5)).rgb;}
// the brows: the drawing has them as blocks; here they are thinned from the edge, run out in a point and are made of short hairs
vec3 brow(vec2 f,vec3 alb,vec3 skin){if(eyes.w/eyes.z>.7)return alb;/* large round eyes: that drawing has thin brows of itself */vec2 e=vec2(abs(f.x-.5)-eyes.x,eyes.y-f.y)/eyes.z;float lo_=max(.50,eyes.w/eyes.z*1.12-.12),in_=smoothstep(lo_,lo_+.12,e.y)*smoothstep(1.75,1.55,e.y)*smoothstep(1.75,1.5,abs(e.x));if(in_<=0.)return alb;
  float base=max(dot(skin,vec3(.3,.6,.1)),.05),k=0.;vec3 ink_=vec3(1.);for(int i=0;i<9;i++){float a=float(i)*2.4,r=.15*sqrt(float(i)/8.);vec3 q=pick(f+vec2(cos(a)*1.5,sin(a))*r*eyes.z,cell);float d=1.-dot(q,vec3(.3,.6,.1))/base;k+=smoothstep(.25,.6,d);ink_=min(ink_,q);}k/=9.;
  float tip=smoothstep(.1,1.35,e.x),lean=mix(.55,1.9,smoothstep(-1.,.6,e.x)),st=n(vec3((e.x-e.y*lean)*34.,e.y*3.5+e.x*2.,3.)),st2=n(vec3((e.x-e.y*lean)*71.,e.y*5.,9.)),m=smoothstep(.0,.42,k-.40-.18*tip+(st*.6+st2*.4-.5)*.62);
  return mix(alb,mix(skin,mix(ink_*.8,skin,.09*st2),min(1.,m*1.15)),in_);}
void main(){vec2 fc=vU;
  // speaking: under the line of the lips (line: how high in the middle, at the corners, half as wide) the drawing slides down, and the dark of the mouth shows
  vec2 lp=fc;float mx=(fc.x-.5)/line.z,ld=fc.y-mix(line.x,line.y,mx*mx),lg=say*.046*max(0.,1.-mx*mx*1.7),lin=0.;if(lg>.0005&&ld>0.){lin=smoothstep(lg+.0025,lg-.0025,ld);lp.y-=lg*smoothstep(.17,.03,ld-lg);}
  vec3 tl=mix(vec3(.16,.022,.030),vec3(.42,.09,.10),smoothstep(lg*.55,lg,ld+.004*mx*mx));tl=mix(tl,vec3(.80,.80,.80),smoothstep(.0118,.0090,ld)*smoothstep(.018,.030,lg)*smoothstep(.62,.5,abs(mx)));
  vec3 alb=mix(mix(pick(fc,cell),pick(lp,lips),smoothstep(mouth-.012,mouth+.012,fc.y)),tl,lin),skin=pick(vec2(.5+sign(fc.x-.5)*.27,eyes.y+(eyes.w/eyes.z>.7?.31:.21)),cell);float em;alb=brow(fc,alb,skin);vec4 e=eye(fc,skin,em);e.a*=smoothstep(.022,.042,abs(fc.x-.5)); /* the corners never meet over the nose */alb=mix(alb,e.rgb,e.a);
  vec3 N=normalize(mix(normalize(vN),normalize(vP-mid),.42));vec3 c=lamp(alb,N,vP,.07);c=mix(c,alb*(1.+glow*.28),em*(1.-ink)*min(1.,.35+glow));
  if(glow>.01){vec2 q=vec2(abs(fc.x-.5)-eyes.x,eyes.y-fc.y)/eyes.z;c+=(alb*.85+.05)*vec3(.05,.42,1.)*glow*open*(1.-em)*(1.-ink)*(.34*exp(-dot(q,q)*1.7)+.10*exp(-dot(q,q)*.35))*step(0.,dot(normalize(vN),normalize(cameraPosition-vP))+.3);}
  gl_FragColor=vec4(c,1.);${END}}`;
const CLOTH = `uniform sampler2D map;uniform float hasMap,hairy;varying vec3 vN,vP,vO;varying vec2 vU;${LIGHT}
void main(){vec4 a=hasMap>.5?texture2D(map,vU):vec4(.1,.1,.13,1.);vec3 N=normalize(vN);vec3 c=lamp(a.rgb,N,vP,hairy>.5?.16:.09);if(hairy>.5){vec3 E=normalize(cameraPosition-vP),H=normalize(normalize(Ld)+E);float b=1.-abs(dot(N,H));c+=(Lc*.10+Rc*.10)*smoothstep(.22,.03,b)*.5*(1.-ink);/* even: a wave over it gave broad stripes, the strands are in the picture of the hair */}gl_FragColor=vec4(c,1.);${END}}`;

// who wears a mask or paint has hands of another colour than the face: then the colour comes from the back of the hand of the figure itself
function palmOf(you) {
  if (you.look?.who !== 'masker') return null; const map = you.body?.material?.map, g = you.body?.geometry, hand = you.skeleton.bones.indexOf(you.bones.hand_r); if (!map || !g?.attributes.uv || hand < 0) return null;
  const J = g.attributes.skinIndex, W = g.attributes.skinWeight, U = g.attributes.uv, l = []; for (let i = 0; i < J.count; i++) if (J.getX(i) === hand && W.getX(i) > .9) l.push(i); if (!l.length) return null; const i = l[l.length >> 1]; return { map: { value: map }, cheek: { value: new T.Vector2(U.getX(i), U.getY(i)) } };
}
const skinPaint = (fragmentShader, uniforms) => new T.ShaderMaterial({ toneMapped: false, vertexShader: SKIN, fragmentShader, uniforms });
// The figure in the light of the film. dress(true) every picture of the film, dress(false) gives everything back
export function figure(you, L) {
  const sight = you.sight, face = { map: { value: null }, mid: { value: V() }, eyes: { value: V() }, mouth: { value: .68 }, open: { value: 0 }, wide: { value: 1 }, glow: { value: 0 }, t: { value: 0 }, smile: { value: 0 }, say: { value: 0 }, line: { value: V(.745, .712, .118) }, gaze: { value: new T.Vector2() }, cell: { value: new T.Vector2(3, 0) }, lips: { value: new T.Vector2(3, 0) }, part: { value: 0 }, eyeY: { value: 0 }, ...L }, was = new Map();
  face.eyes.value = sight?.skEyes?.value?.clone() || new T.Vector4(.2, .42, .12, .07); face.mouth.value = sight?.skMouth?.value || .68; const ew = face.eyes.value; ew.z *= 1.04;
  const part = { value: 0 }, eyeY = { value: 1.38 };
  const mk = (m, hairy) => { const map = m?.material?.map || null; return skinPaint(CLOTH, { map: { value: map }, hasMap: { value: map ? 1 : 0 }, hairy: { value: hairy ? 1 : 0 }, part: hairy ? part : { value: 0 }, eyeY, ...L }); };
  const head = you.head, own = !head?.material?.map; if (!own) face.map.value = head.material.map; const mats = new Map([[you.body, mk(you.body)], [you.hair, mk(you.hair, true)], [head, own ? mk(head) : skinPaint(FACE, face)]]);
  // the line of the lips in the calm drawing: the darkest place under where the mouth begins, in the middle and beside it
  try { const im = face.map.value?.image, c = document.createElement('canvas'), W = im.width / 4 | 0, H = im.height / 2 | 0; c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, W, H, 0, 0, W, H); const at = u => { const y0 = face.mouth.value * H | 0, d = x.getImageData(u * W | 0, y0, 1, H * .9 - y0 | 0).data; let best = 0, dark = 1e9; for (let i = 0; i < d.length; i += 4) { const l = d[i] + d[i + 1] + d[i + 2]; if (l < dark) { dark = l; best = i / 4; } } return dark < 520 ? (y0 + best) / H : 0; }; const m = at(.5), s = (at(.42) + at(.58)) / 2; if (m && at(.42) && at(.58)) face.line.value.set(m, m + (s - m) * (.118 / .08) ** 2, .118); } catch { }
  // where the eyes really are, in the shape of rest: the points of the face nearest to them in its picture
  const eyeAt = [-1, 1].map(k => { const g = head.geometry, U = g.attributes.uv, P = g.attributes.position, I = g.index, x = .5 + k * ew.x, y = ew.y, v = i => [U.getX(i), U.getY(i)], out = V(); for (let i = 0; i < I.count; i += 3) { const [a, b, c] = [I.getX(i), I.getX(i + 1), I.getX(i + 2)], [A, B, D] = [v(a), v(b), v(c)], d = (B[0] - A[0]) * (D[1] - A[1]) - (D[0] - A[0]) * (B[1] - A[1]); if (abs(d) < 1e-9) continue; const s = ((x - A[0]) * (D[1] - A[1]) - (D[0] - A[0]) * (y - A[1])) / d, t = ((B[0] - A[0]) * (y - A[1]) - (x - A[0]) * (B[1] - A[1])) / d; if (s < 0 || t < 0 || s + t > 1) continue; out.fromBufferAttribute(P, a).multiplyScalar(1 - s - t); const q = V().fromBufferAttribute(P, b); out.addScaledVector(q, s); out.addScaledVector(q.fromBufferAttribute(P, c), t); if (out.z > 0) return out; } return out.set(k * .035, sight?.skEye?.value || 1.38, .09); });
  const hi = you.skeleton.bones.indexOf(you.bones.head), M = new T.Matrix4();
  let far = null; eyeY.value = (eyeAt[0].y + eyeAt[1].y) / 2;
  return { face, part, mats: [...mats.values()], skin: palmOf(you) || { map: face.map, cheek: { value: new T.Vector2((.77 + 3) * .25, (ew.y + .21) * .5) } },
    dress(on, lines = true) { for (const [m, k] of mats) { if (!m) continue; if (on) { if (!was.has(m)) was.set(m, m.material); m.material = k; m.visible = true; for (const c of m.children) if (c.name.startsWith('line')) c.visible = lines && !(m === you.hair && part.value); } else if (was.has(m)) { m.material = was.get(m); for (const c of m.children) if (c.name.startsWith('line')) c.visible = true; } } if (on) { far ??= you.away.layers.mask; you.away.layers.set(30); /* the game shows the simple body again after this step: on a layer that nobody films */ you.umb.visible = false; } else { if (far !== null) you.away.layers.mask = far; far = null; was.clear(); you.umb.visible = true; } },
    // the shape of rest -> the world, for what sits on the head
    head(out = M) { return out.multiplyMatrices(you.bones.head.matrixWorld, you.skeleton.boneInverses[hi]); }, eyeAt, get eyeY() { return (eyeAt[0].y + eyeAt[1].y) / 2; },
    dispose() { for (const m of mats.values()) m.dispose(); } };
}

// ------------------------------------------------------------------ the silk
const SILK = `varying vec3 vN,vP;varying vec2 vU;${NOISE}${LIGHT} void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;float sheen;vec3 E=normalize(cameraPosition-vP);sheen=pow(max(0.,1.-abs(dot(N,normalize(normalize(Ld)+E)))),1.5);
 vec3 alb=mix(vec3(.010,.013,.040),vec3(.028,.036,.095),n(vec3(vU*vec2(60.,8.),1.)));float ed=smoothstep(.80,.86,abs(vU.y))*smoothstep(.95,.90,abs(vU.y));alb=mix(alb,vec3(.55,.62,.78),ed*.75);
 #ifdef STAR
 vec2 q=vec2(vU.x*STAR,vU.y*.62);float a=atan(q.y,q.x),r=length(q),s=.16+.34*pow(abs(cos(a*2.)),9.)+.13*pow(abs(sin(a*2.)),14.);float st=smoothstep(s+.03,s-.03,r);alb=mix(alb,vec3(.86,.9,1.)*(.72+.28*sin((q.x+q.y)*70.)),st);
 #endif
 vec3 c=lamp(alb,N,vP,.12)+Lc*pow(1.-sheen,6.)*.10*(1.-ink);gl_FragColor=vec4(c,1.);${END}}`;
const VERT = `varying vec3 vN,vP;varying vec2 vU;uniform float y0,lift,hook,t,high;${NOISE}
 vec3 at(float a,float v,float r){float w=exp(-pow((a-hook)/.42,2.)),l=smoothstep(0.,1.,clamp(lift*1.25-.35*abs(a-hook)/1.6,0.,1.)),pull=lift*w;float hh=high*(1.-.30*l),y=y0+v*hh+l*.066+pull*.012*(1.-v)*.5;
   float fold=sin(v*7.+a*3.)*.0010+sin(v*13.-a*7.+l*5.)*.0009*(.4+l)+(n(vec3(a*5.,v*2.,l*2.))-.5)*.0028*(.3+l*1.4);r+=fold+pull*.016*(1.-smoothstep(.75,1.,lift))*(1.-v*.5)-l*.006*smoothstep(1.6,.2,abs(a));return vec3(sin(a)*r,y,cos(a)*r);}
 void main(){vU=uv;vec3 p=at(position.x,position.y,position.z),dx=at(position.x+.02,position.y,position.z)-p,dy=at(position.x,position.y+.05,position.z)-p;vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*cross(dx,dy));gl_Position=projectionMatrix*viewMatrix*w;}`;
const bandPaint = u => new T.ShaderMaterial({ side: T.DoubleSide, toneMapped: false, uniforms: u, defines: { STAR: '4.6' }, vertexShader: VERT, fragmentShader: SILK }), tailPaint = tu => new T.ShaderMaterial({ side: T.DoubleSide, toneMapped: false, uniforms: tu, vertexShader: `varying vec3 vN,vP;varying vec2 vU;uniform float y0,t,back,blow;
  vec3 at(vec2 q,float s){float u=q.x+.5,l=u*.46;float a=(.9*u*u+.12*sin(t*2.1-u*5.+s*2.)*u)*blow;return vec3(s*(.012+.05*u+.02*sin(t*1.7+u*4.+s))+q.y*.012*sin(u*3.+s),y0-.01-l*cos(a)*.9-q.y*.034*(1.-.25*u)*(.4+.6*blow),-back-l*sin(a)-.055*smoothstep(0.,.25,u)-q.y*.02);}
  void main(){float s=float(gl_InstanceID)*2.-1.;vU=vec2(position.x*3.+2.,position.y*2.);vec3 p=at(position.xy,s),a=at(position.xy+vec2(.02,0.),s)-p,b=at(position.xy+vec2(0.,.05),s)-p;vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*cross(a,b));gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: SILK });
export function silk(you, fig, L) {
  const N = 112, R = 8, pos = you.head.geometry.attributes.position, hp = you.hair?.geometry?.attributes.position, y0 = fig.eyeY, cz = .0, prof = new Float32Array(N), p = V(); // how far the head reaches in every direction, at the height of the eyes
  for (let i = 0; i < pos.count; i++) { p.fromBufferAttribute(pos, i); if (abs(p.y - y0) > .032) continue; const a = atan2(p.x, p.z - cz), r = hypot(p.x, p.z - cz), k = Math.round((a / PI * .5 + .5) * N); for (let j = -3; j <= 3; j++) { const q = (k + j + N) % N, d = (q / N - .5) * 2 * PI; prof[q] = max(prof[q], r * cos(min(1, abs(atan2(sin(d - a), cos(d - a)))))); } }
  let far = 0; for (const r of prof) far = max(far, r); for (let i = 0; i < N; i++) if (prof[i] < far * .5) prof[i] = far * .95; for (let k = 0; k < 10; k++) { const c = prof.slice(); for (let i = 0; i < N; i++) prof[i] = max(c[i], (c[(i + 1) % N] + c[(i + N - 1) % N]) / 2 * 1.0015); }
  const P = [], U = [], I = []; for (let j = 0; j <= R; j++) for (let i = 0; i <= N; i++) { const a = (i / N - .5) * 2 * PI, r = prof[i % N] + .0035; P.push(a, j / R * 2 - 1, r); U.push(a, j / R * 2 - 1); } for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; I.push(a, b, d, a, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const u = { ...L, y0: { value: y0 }, lift: { value: 0 }, hook: { value: .55 }, t: { value: 0 }, high: { value: .0225 } };
  const m = new T.Mesh(g, bandPaint(u)); m.frustumCulled = false; m.matrixAutoUpdate = false;
  // the two ends of the knot, behind the head, on the wind
  const tg = new T.PlaneGeometry(1, 1, 26, 3), tu = { ...L, y0: u.y0, t: u.t, back: { value: prof[0] + .004 }, blow: { value: 1 } }, tails = new T.InstancedMesh(tg, tailPaint(tu), 2); tails.frustumCulled = false; tails.matrixAutoUpdate = false;
  return { band: m, tails, u, tu, prof };
}

// ------------------------------------------------------------------ the hands (art/sky/spells/starless_hands.mjs)
let hands = null; const unzip = async b => { const u = new Uint8Array(b); return u[0] !== 0x1f || u[1] !== 0x8b ? u : typeof DecompressionStream === 'function' ? new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : T.gunzipSync(u); };
export const handShapes = () => hands ||= bytes(new URL('../assets/spell/starless_hands.bin', import.meta.url).href).then(unzip).then(u => { const b = u.buffer.slice(u.byteOffset, u.byteOffset + u.length), h = new Uint32Array(b, 0, 6), out = {}; let at = 24;
  for (const [i, k] of ['cross', 'palm', 'hook'].entries()) { const n = h[i * 2], m = h[i * 2 + 1]; out[k] = { P: new Int16Array(b.slice(at, at + n * 6)), N: new Int8Array(b.slice(at + n * 6, at + n * 10)), C: new Uint8Array(b.slice(at + n * 10, at + n * 14)), I: new Uint16Array(b.slice(at + n * 14, at + n * 14 + m * 2)) }; at += n * 14 + m * 2; } return out; }).catch(e => { hands = null; console.warn('sky: no hands for spell 64', e?.message); return null; });
const handPaint = uniforms => new T.ShaderMaterial({ toneMapped: false, side: T.DoubleSide, uniforms, vertexShader: 'attribute vec4 paint;varying vec3 vN,vP,vO;varying vec4 vC;void main(){vC=paint;vO=position*1e-5;vec4 w=modelMatrix*vec4(vO,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform sampler2D map;uniform vec2 cheek;varying vec3 vN,vP,vO;varying vec4 vC;${NOISE}${LIGHT} void main(){vec3 N=normalize(vN),alb=texture2D(map,cheek).rgb;alb*=mix(vec3(1.),vec3(1.0,.80,.76),max(vC.y*.30,vC.z*.5));alb=mix(alb,alb*vec3(1.05,.93,.95)+.05,vC.x);
     // the sleeve: the same dark silk, wound round the wrist
     float s=smoothstep(-.021,-.0225,vO.y+.0015*sin(atan(vO.x,vO.z)*3.)),wr=fract((vO.y+.006*sin(atan(vO.x,vO.z)))*62.);if(s>.5){alb=mix(vec3(.018,.022,.055),vec3(.055,.065,.15),smoothstep(0.,.9,wr));alb=mix(alb,vec3(.5,.57,.74),smoothstep(.10,.04,abs(vO.y+.0265)*26.));N=normalize(N+vec3(0.,(wr-.5)*.5,0.));}
     vec3 c=lamp(alb,N,vP,.07);vec3 E=normalize(cameraPosition-vP);c+=vC.x*Lc*.30*smoothstep(.93,.99,dot(N,normalize(normalize(Ld)+E)))*(1.-ink);gl_FragColor=vec4(c,1.);${END}}` });
export function handOf(shape, skin, L) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(shape.P, 3)); g.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(shape.N, 4), 3, 0, true)); g.setAttribute('paint', new T.BufferAttribute(shape.C, 4, true)); g.setIndex(new T.BufferAttribute(shape.I, 1));
  const m = new T.Mesh(g, handPaint({ ...L, ...skin })); m.frustumCulled = false; return m;
}

// ------------------------------------------------------------------ the skies: one ball round the lens, five paintings
const PAL = 'const vec3 VIO=vec3(.36,.10,.95),ROSE=vec3(1.,.20,.52),SIL=vec3(.72,.82,1.),GOLD=vec3(1.,.80,.46);';
const SKY = {
  dusk: `uniform float night;vec3 sky(vec3 p){float y=p.y;float side=.45+.55*smoothstep(-.35,.45,p.x);vec3 c=mix(vec3(.15,.032,.018),vec3(.020,.012,.030),smoothstep(-.16,.20,y));c=mix(c,vec3(.008,.008,.022),smoothstep(.15,.7,y));c+=vec3(1.,.34,.08)*.34*exp(-abs(y+.10)*13.)*(.45+.55*n(p*4.))*side;
   for(int i=0;i<3;i++){float s=5.+float(i)*4.;vec3 q=p*s+vec3(0.,-t*(.10+.05*float(i)),float(i)*7.),k=floor(q);float r=h(k);vec3 f=fract(q)-.5-(vec3(h(k+3.),h(k+5.),h(k+7.))-.5)*.5;float d=length(f),R=.10+.13*h(k+2.);c+=step(.72,r)*smoothstep(R,R*.8,d)*(.35+.65*smoothstep(R*.55,R,d))*mix(vec3(1.,.42,.12),vec3(1.,.70,.35),r)*.30*(.6+.4*sin(t*2.+r*40.));}
   vec3 z=vec3(.010,.012,.040)+vec3(.05,.04,.16)*pow(n(p*2.3+3.),2.)+vec3(.9,.95,1.)*star(p,34.,.985)*.5;return mix(c*(1.-.35*night),z,night);}`,
  torn: `uniform float rip;vec3 sky(vec3 p){vec2 q=p.xy/max(.2,abs(p.z));float a=atan(q.y,q.x),r=length(q*vec2(1.,.62)),e=rip*(1.+.35*n(vec3(cos(a)*3.,sin(a)*3.,2.))+.22*n(vec3(cos(a)*11.,sin(a)*11.,5.))+.10*n(vec3(cos(a)*37.,sin(a)*37.,8.)));float d=r-e;
   vec3 paper=vec3(.93,.94,.98)-.06*n(p*40.)-.05*n(p*9.);paper*=1.-.35*smoothstep(.16,.0,d);float sw=n(vec3(cos(a+r*1.5-t*2.)*2.,sin(a+r*1.5-t*2.)*2.,r*2.-t*3.));vec3 night=vec3(.010,.006,.030)+VIO*.55*sw*sw+ROSE*.30*pow(sw,4.)+vec3(.9,.95,1.)*(star(p,40.,.95)+star(p,19.,.97)*1.4)+VIO*.35*exp(-r*2.2);float curl=smoothstep(.035,.0,abs(d-.018));vec3 c=mix(night,paper,smoothstep(-.004,.004,d));c=mix(c,vec3(1.),curl*.8*step(0.,d));c+=VIO*.9*exp(-abs(d)*22.)*step(d,0.);return c;}`,
  worm: `uniform float go,exit_;vec3 sky(vec3 p){p=normalize(p);p.xy+=vec2(sin(t*1.3)*.10,cos(t*1.7)*.07)*(1.-abs(p.z));float z=abs(p.z)+.0001,r=length(p.xy),d=r/z,a=atan(p.x,p.y)+.55*sin(t*.7)+.5/ (d+.35),dep=1./(d+.03);vec3 c=vec3(.004,.003,.014);
   float w=n(vec3(cos(a)*2.2,sin(a)*2.2,dep*.55+go*2.2)),w2=n(vec3(cos(a)*5.,sin(a)*5.,dep*1.1+go*3.4));c+=mix(VIO*.55,ROSE*.75,smoothstep(.35,.75,w))*pow(w,2.2)*1.15*smoothstep(.0,.35,d);c+=vec3(.10,.28,1.)*pow(w2,4.)*1.2;
   for(int i=0;i<4;i++){float N=34.+float(i)*31.,k=floor(a/6.28318*N),f=fract(a/6.28318*N)-.5,s=h(vec3(k,float(i),1.)),v=dep*(.35+.25*s)+go*(2.2+2.6*s)+s*17.,m=fract(v),l=.10+.35*h(vec3(k,float(i),floor(v)));float on=step(.45,h(vec3(k,floor(v),float(i)+4.)))*smoothstep(0.,.02,m)*smoothstep(l,l*.1,m);vec3 hue=mix(ROSE,mix(VIO*1.4,SIL,step(.6,s)),step(.36,s));c+=hue*on*smoothstep(.42,.05,abs(f))*(.35+1.5*smoothstep(.0,1.2,d))*1.25;}
   float ring=0.;for(int i=0;i<3;i++){float m=fract(go*.42+float(i)/3.),R=.05+3.2*m*m*m;ring+=smoothstep(.10*R+.01,.0,abs(d-R))*(1.-m)*m*3.;}c+=mix(VIO,SIL,.5)*ring*.55;c+=vec3(1.,.93,1.)*(exp(-d*13.)*1.5+exp(-d*4.)*.26)+vec3(1.,.95,1.)*exit_*exp(-d*(9.-8.*exit_))*3.;return c;}`,
  hole: `uniform vec3 hole;uniform float rs,seen,cold;uniform int steps;
   vec3 field(vec3 p){vec3 c=vec3(.0025,.003,.009);float m=n(p*2.1+7.),m2=n(p*5.3+2.);c+=vec3(.020,.035,.12)*pow(m,3.)*1.6+vec3(.10,.03,.16)*pow(m*m2,2.)*1.1;c+=vec3(.80,.88,1.)*(star(p,46.,.972)*.75+star(p,21.,.985)*1.25)+vec3(1.,.86,.66)*star(p.zxy,33.,.988);return c;}
   vec3 sky(vec3 v){vec3 o=(cam-hole)/rs,p=o;float b=dot(p,v),far=26.;float dd=b*b-dot(p,p)+far*far;if(dot(p,p)>far*far){if(dd<0.||b>0.)return field(v)*seen;p+=v*(-b-sqrt(dd));}vec3 hv=cross(p,v);float h2=dot(hv,hv);vec3 c=vec3(0.);float a=1.;bool in_=false;vec3 nn=normalize(vec3(.10,1.,.16)),e1=normalize(cross(nn,vec3(0.,0.,1.))),e2=cross(nn,e1);float was=dot(p,nn),ph=9.;
    for(int i=0;i<steps;i++){float r=length(p);ph=min(ph,r);if(r<1.02){in_=true;break;}if(r>far+.5&&dot(p,v)>0.)break;float s=clamp((r-.9)*.20,.045,3.);vec3 ac=-1.5*h2*p/pow(r,5.);v+=ac*s;p+=v*s;float now=dot(p,nn);if(now*was<0.){vec3 q=p-v*s*(now/(now-was));float R=length(q);if(R>2.55&&R<6.6){float an=atan(dot(q,e2),dot(q,e1)),sp=an+t*3.4/pow(R,1.5)*1.6,k=n(vec3(cos(sp)*R*1.1,sin(sp)*R*1.1,R*5.))*.6+n(vec3(R*13.,cos(sp)*2.,sin(sp)*2.))*.6;float den=smoothstep(2.55,2.85,R)*pow(smoothstep(6.6,2.9,R),2.)*(.35+1.1*k*k),dop=1.+.62*dot(normalize(cross(nn,q)),normalize(v))*-1.;vec3 hot=mix(vec3(1.,.95,.86),vec3(1.,.70,.34),smoothstep(2.7,5.2,R));hot=mix(hot,vec3(.62,.70,1.),cold*smoothstep(4.,7.,R)*.5);c+=a*hot*den*dop*dop*.92;a*=1.-min(.85,den*.75);}}was=now;}
    if(!in_)c+=a*field(normalize(v))*seen;c+=vec3(1.,.93,.80)*exp(-abs(ph-1.52)*26.)*.6*(in_?.35:1.);return c;}`,
  ink: `uniform float turn_,cut_;vec3 sky(vec3 p){vec2 q=p.xy/max(.2,abs(p.z));vec3 paper=vec3(.92,.93,.97)-.05*n(p*60.)-.05*n(p*11.);float wash=n(vec3(q*2.4,1.))*.6+n(vec3(q*7.,3.))*.4;paper*=1.-.45*smoothstep(.55,.95,wash)*smoothstep(.2,1.1,length(q));float hl=length(q*vec2(1.,1.15)-vec2(0.,.08));vec3 night=vec3(.004,.005,.018)+vec3(.07,.12,.44)*exp(-hl*hl*6.)*.85+vec3(.35,.45,.9)*exp(-hl*hl*30.)*.22+SIL*star(p,52.,.965)*.8;
   vec2 k=vec2(q.x*.94+q.y*.34,q.y*.94-q.x*.34);float w=.055*(1.-.55*abs(k.x))*(.6+.8*n(vec3(k.x*3.,k.y*40.,2.))),dry=n(vec3(k.x*2.2,k.y*130.,4.));float s=smoothstep(w,w*.55,abs(k.y+.03*sin(k.x*2.)))*step(k.x,-1.6+3.6*cut_)*step(.26+.22*smoothstep(.0,1.3,k.x),dry);vec3 c=mix(paper,night,turn_);return mix(c,mix(VIO*.9,VIO*1.7+.15,turn_),s);}`,
};
export function skies(S) {
  const cam = { value: V() }, t = { value: 0 }, dim = { value: 1 }, extra = { dusk: { night: { value: 0 } }, torn: { rip: { value: 0 } }, worm: { go: { value: 0 }, exit_: { value: 0 } }, hole: { hole: { value: V(0, 5, -60) }, rs: { value: 7 }, seen: { value: 1 }, cold: { value: 1 }, steps: { value: 64 } }, ink: { turn_: { value: 0 }, cut_: { value: 0 } } }, mats = {};
  for (const k in SKY) mats[k] = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, toneMapped: false, uniforms: { t, dim, cam, ...extra[k] }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform float t,dim;uniform vec3 cam;${NOISE}${PAL}${SKY[k]} void main(){gl_FragColor=vec4(sky(normalize(d))*dim,1.);${END}}` });
  const ball = new T.Mesh(new T.IcosahedronGeometry(500, 3), mats.dusk); ball.frustumCulled = false; ball.renderOrder = -20; return { ball, mats, u: extra, cam, t, dim, set(k) { ball.material = mats[k]; } };
}
// Whole galaxies that pass in the wormhole
export function galaxies(n) {
  const g = new T.PlaneGeometry(2, 2), st = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4), m = new T.InstancedMesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false, uniforms: { t: { value: 0 } }, vertexShader: 'attribute vec4 st;varying vec2 q;varying vec4 s;void main(){q=position.xy;s=st;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 q;varying vec4 s;uniform float t;${NOISE} void main(){float r=length(q);if(r>1.)discard;float a=atan(q.y,q.x),w=a*2.+7.5*log(r+.07)*(s.x>.5?1.:-1.)-t*.5,arm=pow(.5+.5*cos(w),2.2),d=n(vec3(q*7.,s.x*9.))*.6+n(vec3(q*19.,s.x*5.))*.4,f=smoothstep(1.,.25,r);vec3 c=mix(vec3(.35,.45,1.),vec3(1.,.42,.75),s.y)*arm*f*(.25+1.3*d*d)*1.3;c+=mix(vec3(.5,.6,1.),vec3(1.,.8,.6),.5)*exp(-r*r*9.)*.9+vec3(1.,.95,.88)*exp(-r*r*70.)*1.6;vec2 k=q*34.;vec2 i=floor(k);float z=h(vec3(i,s.x));c+=vec3(1.)*step(.86,z)*smoothstep(.4,.0,length(fract(k)-.5))*(arm*.9+.2)*f;c*=1.-.75*smoothstep(.55,.85,n(vec3(q*9.+4.,2.)))*(1.-exp(-r*8.))*.8;gl_FragColor=vec4(c*s.z,1.);${END}}` }), n); g.setAttribute('st', st); m.frustumCulled = false; m.st = st; return m;
}

// ------------------------------------------------------------------ the beaten giant as a cut-out: its head and the rest apart, for every giant that has a neck
const cutPaint = (part, is) => new T.ShaderMaterial({ toneMapped: false, side: T.DoubleSide, uniforms: { is: { value: is }, part: { value: part }, edge: C(0xbcd4ff), k: { value: 0 }, gone: { value: 0 }, t: { value: 0 }, away: { value: V() } }, vertexShader: `uniform float is[96];uniform vec3 away;varying float vH;varying vec3 vN,vP;
#include <common>
#include <skinning_pars_vertex>
void main(){
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vH=0.;for(int i=0;i<4;i++)vH+=skinWeight[i]*is[int(skinIndex[i]+.5)];vec4 w=modelMatrix*vec4(transformed,1.);w.xyz+=away;vP=w.xyz;vN=normalize(mat3(modelMatrix)*objectNormal);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform float part,k,gone,t;uniform vec3 edge;varying float vH;varying vec3 vN,vP;${NOISE} void main(){if((vH>.5)!=(part>.5))discard;float g=n(vP*4.)*.7+n(vP*13.)*.3;if(g<gone)discard;vec3 E=normalize(cameraPosition-vP);float f=1.-abs(dot(normalize(vN),E)),seam=smoothstep(.10,.0,abs(vH-.5))*smoothstep(.2,.9,part>.5?-vN.y+.45:vN.y+.35);vec3 c=vec3(.001,.001,.004)+edge*(smoothstep(.80,1.,f)*.20*k+seam*seam*1.5*k)+edge*k*star(vP,9.,.95)*.9;c+=edge*2.*smoothstep(.10,.0,g-gone)*step(.001,gone);gl_FragColor=vec4(c,1.);${END}}` });
// The giant with its head apart. null: it has no bones to divide (the straw figures of the practice field), and the film goes on without that
export const headOff = (B, id) => { const bones = B?.body?.form?.bones; return bones ? cutout(B, splitOf(id || '', bones).cut.find(c => c[0] === 'head')?.[1] || 'head') : null; };
function cutout(B, name) {
  const F = B.body.form, bones = F.bones.map(b => [b[0], b[1]]), root = bones.findIndex(b => b[0] === name), under = i => { for (; i >= 0; i = bones[i][1]) if (i === root) return 1; return 0; }, is = new Float32Array(96); bones.forEach((_, i) => { if (i < 96) is[i] = root >= 0 ? under(i) : 0; });
  const src = B.body.mesh, make = part => { const m = new T.SkinnedMesh(src.geometry, cutPaint(part, is)); m.bindMode = src.bindMode; m.bind(src.skeleton, src.bindMatrix); m.frustumCulled = false; m.boundingSphere = new T.Sphere(V(), 1e3); m.matrixAutoUpdate = false; m.visible = false; return m; };
  const at = (n, out) => { const i = bones.findIndex(b => b[0] === n); if (i < 0) return null; const M = B.body.frame.boneMatrices, q = F.bones[i]; out.set(q[2], q[3], q[4]).applyMatrix4(MT.fromArray(M, i * 16)).applyMatrix4(src.matrixWorld); return out; }, MT = new T.Matrix4();
  // stars where the body was: points of its skin, as it stands now
  const dust = (n = 2600) => { const g = src.geometry, P = g.attributes.position, J = g.attributes.skinIndex, W = g.attributes.skinWeight, half = P.count >> 1, out = new Float32Array(n * 3), rnd = new Float32Array(n * 3), v = V(), w = V(), M = B.body.frame.boneMatrices; let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const j = Math.floor(r() * half); v.fromBufferAttribute(P, j); w.set(0, 0, 0); let sum = 0; for (let a = 0; a < 4; a++) { const k = W.getComponent(j, a); if (k > 0) { sum += k; w.addScaledVector(q3.copy(v).applyMatrix4(MT.fromArray(M, J.getComponent(j, a) * 16)), k); } } w.multiplyScalar(1 / (sum || 1)).applyMatrix4(src.matrixWorld); out.set([w.x, w.y, w.z], i * 3); rnd.set([r(), r(), r()], i * 3); } return { out, rnd }; }, q3 = V();
  return { head: make(1), body: make(0), at, dust, src };
}
export function starburst(n, low) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('r', new T.BufferAttribute(new Float32Array(n * 3), 3)); const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, uniforms: { k: { value: 0 }, mid: { value: V() }, pull: { value: V() }, size: { value: 1 }, bright: { value: 1 } }, vertexShader: 'attribute vec3 r;uniform float k,size;uniform vec3 mid,pull;varying vec3 c;varying float a;void main(){vec3 d=normalize(position-mid+(r-.5)*1.2),p=position+d*(1.-exp(-k*2.6))*(1.2+4.8*r.x*r.x)+cross(d,vec3(0.,0.,1.))*k*(.5+r.y)*.8;p=mix(p,pull,smoothstep(.55,2.2,k*(.7+.6*r.z))*.75);vec4 v=viewMatrix*vec4(p,1.);a=smoothstep(2.2,1.2,k)*(.55+.45*sin(r.y*50.+k*18.));c=mix(vec3(.55,.75,1.),mix(vec3(.75,.55,1.),vec3(1.,.93,.8),step(.6,r.z)),step(.4,r.y));gl_PointSize=min(90.,size*(1.4+7.*pow(r.x,5.))/-v.z);gl_Position=projectionMatrix*v;}',
    fragmentShader: `varying vec3 c;varying float a;uniform float bright;void main(){vec2 q=gl_PointCoord-.5;float d=length(q),s=exp(-d*d*38.)+.35*max(0.,1.-abs(q.x)*22.)*max(0.,1.-abs(q.y)*2.2)+.35*max(0.,1.-abs(q.y)*22.)*max(0.,1.-abs(q.x)*2.2);gl_FragColor=vec4(c*s*a*bright*1.5,1.);${END}}` })); m.frustumCulled = false; return m;
}

// ------------------------------------------------------------------ the sphere in which time stands still; the same skin becomes the pieces it bursts into
export function sphere() {
  const s = new T.IcosahedronGeometry(1, 9).toNonIndexed(), P = s.attributes.position, mid = new Float32Array(P.count * 3), rr = new Float32Array(P.count); for (let i = 0; i < P.count; i += 3) { const x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3, r = Math.abs(sin(i * 12.9898) * 43758.5453) % 1; for (let j = 0; j < 3; j++) { mid.set([x, y, z], (i + j) * 3); rr[i + j] = r; } } s.setAttribute('mid', new T.BufferAttribute(mid, 3)); s.setAttribute('rr', new T.BufferAttribute(rr, 1));
  const u = { t: { value: 0 }, pearl: { value: 0 }, crack: { value: 0 }, burst: { value: 0 }, low: { value: -1 }, show: { value: 1 } }, m = new T.Mesh(s, new T.ShaderMaterial({ side: T.DoubleSide, toneMapped: false, uniforms: u, vertexShader: `attribute vec3 mid;attribute float rr;uniform float burst,low,show;varying vec3 vO,vN,vP;varying float vR;void main(){vO=position;vR=rr;vec3 q=position-mid,p=position*show,N=normal;if(burst>0.){float a=burst*(3.+9.*rr);vec3 ax=normalize(vec3(rr-.5,fract(rr*7.)-.5,fract(rr*13.)-.5)+.01);q=q*cos(a)+cross(ax,q)*sin(a)+ax*dot(ax,q)*(1.-cos(a));N=N*cos(a)+cross(ax,N)*sin(a);q*=(1.-smoothstep(1.,1.9,burst))*(.45+.8*rr);vec3 f=normalize(mid)*(1.-exp(-burst*(2.2+1.5*rr)))*(.7+2.1*fract(rr*31.));f.y-=burst*burst*(.55+.4*fract(rr*17.));{float nr=-(viewMatrix*modelMatrix*vec4(mid+f,1.)).z;q*=smoothstep(1.3,2.0,nr);}p=mid+f+q;p.y=max(p.y,low+.01);}vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*N);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform float t,pearl,crack,burst;varying vec3 vO,vN,vP;varying float vR;${NOISE}
    float web(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z),o=g+vec3(h(i+g),h(i+g+7.),h(i+g+13.))*.9-f;float d=dot(o,o);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
    void main(){vec3 N=normalize(vN),E=normalize(cameraPosition-vP);if(dot(N,E)<0.)N=-N;float f=1.-max(dot(N,E),0.);vec3 D=refract(-E,N,.72);
     // what is held inside: the void, its stars, the ring, standing still
     vec3 c=vec3(.002,.003,.012)+vec3(.10,.05,.28)*pow(n(D*3.+5.),3.)*1.4+vec3(.85,.92,1.)*(star(D,34.,.93)*.8+star(D,17.,.95)*1.2);vec3 vn=(viewMatrix*vec4(N,0.)).xyz;vec2 q=vn.xy*1.55*(1.+.35*dot(vn.xy,vn.xy));q=vec2(q.x*.98+q.y*.16,q.y*.98-q.x*.16);float r=length(q);c=mix(c,vec3(0.),smoothstep(.36,.33,r));c+=vec3(1.,.84,.55)*(smoothstep(.035,.0,abs(r-.375))*1.1+smoothstep(.030,.0,abs(q.y-.03*q.x))*smoothstep(.95,.35,abs(q.x))*1.2);
     vec3 pe=.62+.38*cos(6.28318*(vec3(0.,.33,.62)+f*1.15+n(vO*2.2+t*.1)*.55));pe=mix(vec3(.90,.92,.97),pe,.42)*(.45+.55*max(0.,dot(N,normalize(vec3(-.4,.8,.4))))+.35*f);c=mix(c,pe,pearl*(.86+.14*f));c+=vec3(.55,.72,1.)*pow(f,3.)*(.9-.4*pearl);
     float s=pow(max(0.,dot(reflect(-E,N),normalize(vec3(-.45,.75,.5)))),60.);c+=vec3(1.)*s*.8;
     if(crack>0.&&burst<=0.){vec3 jp=vO+(vec3(n(vO*9.),n(vO*9.+5.),n(vO*9.+9.))-.5)*.16;float w=web(jp*1.9+1.),w2=web(jp*5.2+3.),go=crack*2.6-distance(normalize(vO),normalize(vec3(-.35,.55,.75)));float l=smoothstep(.030,.004,w)*step(0.,go)+.45*smoothstep(.030,.0,w2)*step(.55,go)*step(.45,n(vO*3.+2.));c=mix(c,vec3(.04,.05,.13),l*.5);c+=vec3(.55,.80,1.)*l*(.7+1.3*crack)+vec3(.6,.8,1.)*exp(-abs(go)*9.)*l;}
     if(burst>0.){c=mix(c,vec3(.75,.88,1.)*(.5+.9*step(.5,fract(vR*9.+burst*3.))),.55);c+=vec3(.7,.85,1.)*exp(-burst*5.)*1.6;}gl_FragColor=vec4(c,1.);${END}}` })); m.frustumCulled = false; m.u = u; return m;
}
// The paints of the figure alone, for the fight before a film. ember: how the face differs (film 66)
export function skins(ember = f => f) { const g = new T.BufferGeometry(); for (const [n, k] of [['position', 3], ['normal', 3], ['uv', 2], ['skinIndex', 4], ['skinWeight', 4]]) g.setAttribute(n, new T.Float32BufferAttribute(3 * k, k)); return [ember(FACE), CLOTH].map(f => new T.SkinnedMesh(g, skinPaint(f, {}))); }
// Everything that this film is painted with, once, for the fight before it (finale_spare.js). Nobody wears it and there are no numbers in it: three.js knows a program by its code
export function paints() {
  const g = new T.PlaneGeometry(1, 1), skin = new T.BufferGeometry(), on = m => new T.Mesh(g, m), worn = m => new T.SkinnedMesh(skin, m); for (const [n, k] of [['normal', 3], ['uv', 2], ['skinIndex', 4], ['skinWeight', 4]]) skin.setAttribute(n, new T.Float32BufferAttribute(3 * k, k));
  const hand = new T.PlaneGeometry(1, 1); hand.setAttribute('paint', new T.Float32BufferAttribute(16, 4));
  const sheet = new T.PlaneGeometry(1, 1); sheet.deleteAttribute('normal'); // the silk has none, and that makes another program
  return [...[FACE, CLOTH].map(f => worn(skinPaint(f, {}))), worn(cutPaint(1, new Float32Array(96))), new T.Mesh(sheet, bandPaint({})), new T.InstancedMesh(g, tailPaint({}), 1), new T.Mesh(hand, handPaint({})), ...Object.values(skies().mats).map(on), galaxies(1), starburst(1), sphere()];
}
