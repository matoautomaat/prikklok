// DRAWN FIRE, for the film and the cast of spell 66: flames as a hand draws them. Every tongue is a shape with a sharp curled point: near-black ink round it, crimson and hot pink at the
// edge, orange and gold inside, white only in the thin heart. No soft particles, no fog.
//   band(n, how)      a strip along a line that changes every picture: put(i, point, side, width, heat, along), done(). how: 'flame' (tongues at one side), 'both' (at both sides), 'stroke' (one mark of a brush), 'glow' (light round it, added)
//   dashes(n)         gold sparks as short strokes of a pen, all in one drawing
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const END = '\n#include <colorspace_fragment>\n', uni = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));
export const HUES = 'const vec3 INK=vec3(.012,.004,.010),WINE=vec3(.16,.006,.022),RED=vec3(.74,.030,.014),PINK=vec3(1.,.10,.03),ORA=vec3(1.,.21,.015),GOLD=vec3(1.,.56,.07),HOT=vec3(1.,.90,.55);';
export const RND = 'float h1(float n){return fract(sin(n*127.1+11.7)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}';
// how deep inside a row of tongues a point is. p.x along the root, p.y up; w: how far apart; H: how high; lean: how far the points are blown along
export const TONGUE = `float tongues(vec2 p,float w,float H,float lean,float s,float t){float best=-9.,k=floor(p.x/w);for(int i=-3;i<2;i++){float id=k+float(i),r=h1(id+s*17.),r2=h1(id*1.7+s*5.+3.),hh=H*(.34+.66*r)*(.84+.16*sin(t*(4.+4.*r2)+r*40.)),v=p.y/hh;if(v>1.)continue;float vv=max(v,0.),bend=t*5.+r*30.,cx=(id+.5+(r2-.5)*.8)*w+hh*(lean*(vv*vv*vv*.95+.12*vv)+(.20*sin(vv*4.6-bend)+.12)*vv*(1.-vv*.35)),hw=w*(.52+.42*r2)*(1.-vv)*(1.+1.15*vv-.55*vv*vv);best=max(best,hw-abs(p.x-cx));}return best;}`;
// a, b: colours laid over one another with a sharp edge that is one pixel wide
const FLAME = `varying vec2 q;varying float vW,vHeat;uniform float t,ink,wide,lean,fast,seed,k,dry,root,pink;uniform vec3 night;${HUES}${RND}${TONGUE}
void lay(inout vec4 c,vec3 col,float d,float px){float a=smoothstep(-px,px,d);c.rgb=mix(c.rgb,col,a);c.a=max(c.a,a);}
void main(){float W=1.,y=q.y,s=seed;
#ifdef BOTH
 s+=step(0.,y)*7.;y=abs(y);
#endif
 vec2 p=vec2(q.x-t*fast,y);float px=fwidth(p.y)*.75+fwidth(p.x)*.35+1e-5,w=wide*W,H=W*(.55+.45*vHeat);if(vHeat<.004)discard;
 float base=W*.16*vHeat*root-(1.-root)*W*.05;
 float a=max(tongues(p,w,H,lean,s,t),tongues(p+vec2(w*.4,0.),w*.55,H*.62,lean*1.15,s+3.,t));a=max(a,base-y*W+w*.05);
 float b=max(tongues(p+vec2(w*.05,-H*.0),w*.86,H*.70,lean,s,t)-w*.10,base*.92-y*W);
 float c1=max(tongues(p+vec2(w*.1,0.),w*.74,H*.46,lean*.9,s,t)-w*.13,base*.72-y*W);
 float d1=max(tongues(p,w*.5,H*.22,lean*.8,s,t)-w*.10,base*.42-y*W);
 if(root<.5){if(y<W*(.03+.20*n2(vec2(p.x*3.1,floor(t*12.)*.7))))discard;d1=-9.;c1-=W*.10;} // a row on the ground: torn below, no glowing wire
 vec4 c=vec4(0.);float I=ink*W;lay(c,INK+night*.0,a,px);lay(c,mix(RED,PINK,smoothstep(.1,.75,y)),a-I,px);lay(c,RED*.82,a-I-w*.075,px);lay(c,ORA,b,px);lay(c,GOLD,c1,px);lay(c,HOT*1.25,d1,px);
 if(pink>.5){ // the fire of a sword: hot pink, a thin rim of dark crimson, and great holes of white in it that run to the point
  float ho=n2(vec2(p.x*2.1/W,p.y*3./W+floor(t*12.)*.37))*.65+n2(p*5.3/W+3.)*.35,hd=min(b+w*.02,(ho-.47)*W*.9);c=vec4(0.);lay(c,vec3(.13,.0,.03),a,px);lay(c,vec3(1.,.035,.23),a-I*.8,px);lay(c,vec3(1.,.16,.34),b-w*.05,px);lay(c,vec3(1.,.55,.52),hd,px);lay(c,vec3(1.35,1.22,1.12),hd-W*.035,px);lay(c,vec3(1.5,1.35,1.2),d1+w*.06,px);}
 // the brush: dry streaks along the stroke
 float st=n2(vec2(q.x*1.6/W+s,y*13.+n2(p*2./W)*2.));c.rgb*=1.-dry*.45*smoothstep(.55,.85,st);
 if(c.a<.01)discard;gl_FragColor=vec4(c.rgb*c.a*k,c.a);${END}}`;
// one mark of a wide brush: an ink edge, torn at the end, with gold hairs in it. q.x 0 (tail) .. 1 (front)
const STROKE = `varying vec2 q;varying float vW,vHeat;uniform float t,ink,seed,k,dry,cool;${HUES}${RND}
void main(){float x=q.x,y=q.y,ay=abs(y);float hair=n2(vec2(x*7.+seed,y*19.))*.6+n2(vec2(x*19.,y*47.+seed))*.4,edge=1.-.20*n2(vec2(x*11.+seed,sign(y)*3.))-.10*n2(vec2(x*37.,sign(y)*5.+seed));
 float px=fwidth(y)*1.2+.001,tail=smoothstep(0.,.55,x),torn=step(mix(.86,-.2,tail)*dry,hair)*step(cool*1.25-x*.25,hair+.02);float a=smoothstep(px,-px,ay-edge)*torn*step(.002,vHeat);if(a<.01)discard;
 float d=(edge-ay);vec3 c=INK;c=mix(c,PINK,smoothstep(ink-px,ink+px,d));c=mix(c,RED,smoothstep(ink+.10-px,ink+.10+px,d));c=mix(c,ORA,smoothstep(.34-px,.34+px,d+(hair-.5)*.42));c=mix(c,GOLD,smoothstep(.56-px,.56+px,d+(hair-.5)*.5));c=mix(c,HOT*1.3,smoothstep(.80-px,.80+px,d+(hair-.5)*.3));
 c=mix(c,INK,smoothstep(.72,.80,n2(vec2(x*2.6+seed*3.,y*31.)))*.75*(1.-smoothstep(.6,.95,d)));c*=1.-.55*cool;gl_FragColor=vec4(c*a*k,a);${END}}`;
// light round what burns: added, soft, never white
const GLOW = `varying vec2 q;varying float vW,vHeat;uniform float k;uniform vec3 night;void main(){float y=min(1.,abs(q.y)),g=exp(-y*y*5.)*(1.-y)*vHeat*k;gl_FragColor=vec4(night*g,0.);${END}}`;
const VERT = 'attribute vec4 info;varying vec2 q;varying float vW,vHeat;void main(){q=info.xy;vW=info.z;vHeat=info.w;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
export const firePaint = (how, o = {}) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, defines: how === 'both' ? { BOTH: 1 } : {}, uniforms: uni({ t: 0, ink: .05, wide: .42, lean: 1.1, fast: 1.5, seed: 0, k: 1, dry: 1, cool: 0, root: 1, pink: 0, night: new T.Color(0), ...o }), vertexShader: VERT, fragmentShader: how === 'glow' ? GLOW : how === 'stroke' ? STROKE : FLAME });

export function band(n, how = 'flame', o = {}) {
  const g = new T.BufferGeometry(), P = new T.BufferAttribute(new Float32Array(n * 6), 3), I = new T.BufferAttribute(new Float32Array(n * 8), 4), F = []; for (let i = 0; i < n - 1; i++) F.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); P.usage = I.usage = T.DynamicDrawUsage; g.setAttribute('position', P); g.setAttribute('info', I); g.setIndex(F);
  const m = new T.Mesh(g, firePaint(how, o)); m.frustumCulled = false; m.renderOrder = o.order || 4; m.name = 'spell-drawn-fire'; m.userData.first = m.userData.always = true; const a = V(), last = V(), had = { far: 0, along: 0, w: 1 };
  return { mesh: m, U: m.material.uniforms, n,
    // flame: its root on the line, the points at +side; both and stroke: the line in the middle. width: how high the fire stands; along: only which way (flame: the tongues are always as wide as they are high there) or 0..1 (stroke)
    put(i, p, side, width, heat, along) { const two = how !== 'flame'; if (how !== 'stroke' && how !== 'glow') { had.far = i ? had.far + last.distanceTo(p) / Math.max(.004, (width + had.w) / 2) * (along < had.along ? -1 : 1) : 0; had.along = along; had.w = width; last.copy(p); along = had.far; } a.copy(p).addScaledVector(side, two ? -width : 0); P.setXYZ(i * 2, a.x, a.y, a.z); a.copy(p).addScaledVector(side, width); P.setXYZ(i * 2 + 1, a.x, a.y, a.z); I.setXYZW(i * 2, along, two ? -1 : 0, width, heat); I.setXYZW(i * 2 + 1, along, 1, width, heat); },
    done() { P.needsUpdate = I.needsUpdate = true; m.visible = true; }, dispose() { g.dispose(); m.material.dispose(); } };
}
// Sparks like strokes of a pen. Every one is born at `at` + a chance inside `size`, goes with `way` (and its own chance `wild`), falls or rises with `pull`, and lives `life` seconds; `burst` >= 0: all at once, that many seconds ago
export const dashPaint = (o = {}) => new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: true, side: T.DoubleSide, toneMapped: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: uni({ t: 0, k: 1, at: V(), size: V(1, 1, 1), way: V(0, 1, 0), wild: 1, pull: V(0, .4, 0), life: 1.2, thick: .012, length_: .10, burst: -1, few: 1, ...o }),
  vertexShader: `attribute vec4 r;uniform float t,wild,life,thick,length_,burst,few;uniform vec3 at,size,way,pull;varying vec2 q;varying float a,h;float f(float x){return fract(sin(x*91.7+3.1)*47453.5);}
  void main(){q=position.xy*2.;h=r.w;float u=burst<0.?fract(r.x+t/(life*(.6+.8*r.y))):burst/(life*(.6+.8*r.y)),age=u*life*(.6+.8*r.y);float c=burst<0.?floor(r.x+t/(life*(.6+.8*r.y))):0.;vec3 z=vec3(f(r.x*7.+c),f(r.y*5.+c+2.),f(r.z*3.+c+5.))-.5,w=normalize(vec3(f(r.z+c*1.3),f(r.x+c*1.7+1.),f(r.y+c*2.1+2.))-.5+1e-3);vec3 v=way*(.5+r.z)+w*wild*(.4+r.w),p=at+z*size+v*age+pull*age*age*.5+vec3(sin(age*7.+r.x*30.),0.,cos(age*6.+r.y*30.))*.05*wild*age;
  vec3 d=v+pull*age;vec4 A=modelViewMatrix*vec4(p,1.);vec3 dv=(modelViewMatrix*vec4(d,0.)).xyz;vec2 s=normalize(dv.xy+vec2(1e-4,0.));float l=length_*(.35+1.1*r.w)*(.25+min(1.,length(d)*.35)),w2=thick*(.5+r.z)*smoothstep(1.,.55,u);a=step(u,1.)*step(r.y,few)*smoothstep(0.,.06,u);A.xy+=(s*q.x*l+vec2(-s.y,s.x)*q.y*w2)*a;gl_Position=projectionMatrix*A;}`,
  fragmentShader: `varying vec2 q;varying float a,h;uniform float k;${HUES} void main(){float w=1.-pow(abs(q.x),1.6);float d=w-abs(q.y),px=fwidth(d)+1e-3;float m=smoothstep(0.,px,d)*a;if(m<.02)discard;vec3 c=mix(ORA,GOLD,smoothstep(.15,.4,d));c=mix(c,HOT*1.2,smoothstep(.45,.7,d)*step(.35,h));gl_FragColor=vec4(c*m*k,m);${END}}` });
export function dashes(n, o = {}) {
  const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1), r = new Float32Array(n * 4); g.setAttribute('position', q.attributes.position); g.setIndex(q.index); for (let i = 0; i < n * 4; i++) { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; r[i] = x - Math.floor(x); } g.setAttribute('r', new T.InstancedBufferAttribute(r, 4)); g.instanceCount = n;
  const m = new T.Mesh(g, dashPaint(o)); m.frustumCulled = false; m.renderOrder = 6; m.name = 'spell-sparks'; m.userData.first = m.userData.always = true; return { mesh: m, U: m.material.uniforms, set count(c) { g.instanceCount = Math.min(n, c); }, dispose() { g.dispose(); q.dispose(); m.material.dispose(); } };
}
