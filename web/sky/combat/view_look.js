// THE LOOK OF A FIGHT: one kit for every blow and every spell. Picture only: nothing here is read back by the rules.
// Everything is one batch of small shapes with one program (two meshes: `under` lies on the ground below the red warning areas, `over`
// is in the air). So a busy fight costs two draw calls, three with speed lines or a darkened world; no object is made per blow and nothing is compiled during a fight.
//
//   const L = createLook({ scene, camera, floor })      once
//   L.start(dt, { low, reduced })                       at the start of a picture; then ask for shapes; L.finish() at the end
//
// What lives by itself (ask once, it runs and fades):
//   L.slash({ at, yaw, way, el, big })        a cut: way = one of WAYS[family][combo]; at = the hero, followed until it lands
//   L.slash({ ..., hand: 'left', late: .04 }) the trail of a second blade: the same cut mirrored and a little smaller, or way.left when that blow has its own; late = seconds after the first
//   L.hit(at, dir, size, el, { roll })        star, long sparks, small ring. size 0 light, 1 heavy, 2 great
//   L.release(at, dir, el, size)              the one bright picture in which a spell leaves the hand
//   L.strike({ at, yaw, way, el })            a whole blow as WAYS says it: arc or thrust, one hand or both. L.thrust(same) is the thrust alone
//   L.burst(el, at, { n, r, up, dir })        what the element throws: tongues, drops, facets, leaves, petals, ink, stones, dust
//   L.ground(kind, at, r, el, life)           'crack' 'frost' 'scorch' 'ripple' 'shock' 'glow': lies down and fades
//   L.floor(at, r, el, life)                  the thin drawing of the element on the floor: draws itself in .15 s, stays, fades (a burst spell; 1 to 4 s)
//   L.column(at, r, h, el, life)              tall soft sheets of light in a ring: the flash of a burst spell. Short (.2 to .35 s): the enemy stands in it
//   L.fog(at, r, el, life)                    a ring of mist that opens low over the ground
//   L.glitter(at, r, el, { n, life })         slow small lights that rise afterwards
//   L.dim(power, at, life)                    the world darker round a great spell; the middle stays free
//   L.lines(power, life)                      speed lines at the edge of the picture, only for great spells
//   L.hold(seconds)                           the cut stands still with the two who touch
// What you ask for again every picture (it stops when you stop asking):
//   L.gather(at, el, k)                       what comes together in the hand, k 0..1
//   L.put(kind, at, { el, w, h, turn, u, a, flat, along })    one bare shape, for a spell with its own picture
// EL: the elements, four colours each, light to dark, and one language of shapes. Bright only in the release; the middle of a shape is thin
// enough to see through, the dark edge makes it readable on grass and on snow. Additive light only in the hot core.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';

const { sin, cos, PI, min, max, abs, exp, random, hypot, atan2, sqrt } = Math, TAU = PI * 2, V = () => new T.Vector3();
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };

export const EL = ['physical', 'fire', 'water', 'ice', 'lightning', 'wind', 'light', 'shadow', 'gravity', 'poison', 'own'];
export const PALETTE = {
  physical:  [0xffffff, 0xdff3fa, 0x62a9d2, 0x1c4568], // steel and paper
  fire:      [0xfff6c0, 0xffbe2e, 0xff5a10, 0x9c1406],
  water:     [0xf4ffff, 0x8deaff, 0x1c9fea, 0x0a489a],
  ice:       [0xffffff, 0xd2f6ff, 0x7ccbff, 0x2f66c4],
  lightning: [0xffffff, 0xdccbff, 0x8656ff, 0x3417a2],
  wind:      [0xf8fff4, 0xb8f8da, 0x35d3a0, 0x0c7264],
  light:     [0xffffff, 0xfff0b4, 0xffbf30, 0xb8661a],
  shadow:    [0xe9d0ff, 0xa062f4, 0x3d1a7c, 0x100522],
  gravity:   [0xffe8fc, 0xf08cf0, 0x9438c2, 0x351260],
  poison:    [0xfcffd2, 0xc9f25a, 0x6cb428, 0x26561a],
  own:       [0xffffff, 0xdff3fa, 0x62a9d2, 0x1c4568], // the colour of the last spell of a character: L.own(ramp of own_colour.js)
};
// The colour an animal takes on: ice paler than water, shadow light enough to be seen on a dark coat.
export const paintOf = el => el === 'ice' ? 0xc9efff : el === 'shadow' ? 0x8446d8 : PALETTE[elementOf(el)][2];
export const elementOf = e => PALETTE[e] ? e : e === 'energy' ? 'lightning' : e === 'life' ? 'light' : 'physical';
// The cut of every blow. roll: how far the plane leans (its left side down), from/to: where the edge starts and ends, radians from
// straight ahead, + is your left. r: metres, w: how wide the tail is (part of r), lead: seconds it needs to grow, it is whole at the moment of contact.
const cut = (roll, from, to, r, w, lead, fade, more) => ({ roll, from, to, r, w, lead, fade, ...more });
// The other hand: left and right change places, height stays. Kept, so a blow makes no new object.
const others = new WeakMap();
export function leftOf(way) { if (way.left) return way.left; let o = others.get(way); if (!o) others.set(way, o = { ...way, roll: -way.roll, from: -way.from, to: -way.to, r: way.r * .92 }); return o; }
export const WAYS = {
  sword: [null, cut(.34, -1.95, 1.35, 2.1, .5, .066, .19), cut(.66, 1.9, -1.6, 2.2, .54, .072, .2), cut(1.02, -2.35, 1.35, 2.7, .66, .092, .27, { big: true })],
};
WAYS.katana = [null, cut(.2, -2, 1.5, 2.4, .27, .06, .16), cut(.8, 1.95, -1.6, 2.5, .3, .064, .17), cut(.62, -2.5, 1.55, 3.3, .36, .084, .27, { big: true })];
WAYS.greatsword = [null, cut(.24, -2.1, 1.5, 2.15, .66, .08, .22), cut(.5, 2.05, -1.6, 2.2, .68, .084, .23), cut(.14, -2.7, 1.9, 2.7, .72, .098, .29, { big: true })]; // level and wide, a broad tail
WAYS.hammer = [null, cut(.8, -1.7, 1.1, 2.1, .84, .08, .2), cut(.95, 1.7, -1.1, 2.15, .84, .084, .2), cut(1.12, -2.2, 1.2, 2.75, .95, .098, .28, { big: true })]; // short and thick, from above
// Two blades (view_arms.js): the right one, then the left one, each from high outside to low across you; the great one crossed. both = seconds the left one is later.
WAYS.dual = [null, cut(.42, -1.8, 1.3, 1.95, .34, .056, .15), cut(.6, -1.8, 1.4, 2.15, .36, .058, .15, { hand: 'left' }), cut(.86, -2.3, 1.5, 2.6, .46, .082, .25, { big: true, both: .02 })];
// No arc but a thrust: r = how far it goes, w = how thick. hand: which one strikes.
WAYS.spear = [null, cut(0, 0, 0, 3.2, .27, .058, .17, { thrust: true }), cut(0, 0, 0, 3.4, .29, .058, .17, { thrust: true }), cut(0, 0, 0, 4.4, .36, .082, .26, { thrust: true, big: true })];
WAYS.gauntlets = [null, cut(0, 0, 0, 1.75, .26, .056, .14, { thrust: true }), cut(0, 0, 0, 1.75, .3, .056, .13, { thrust: true, hand: 'left' }), cut(0, 0, 0, 2.3, .46, .08, .24, { thrust: true, big: true, both: .02 })];
// Behind a shield: two cuts, then the shield pushes and the point goes straight through (view_stance.js).
WAYS.shield = [null, WAYS.sword[1], WAYS.sword[2], cut(0, 0, 0, 2.7, .34, .082, .25, { thrust: true, big: true })];
export const waysOf = stats => WAYS[stats?.family === 'sword' && stats.shield ? 'shield' : stats?.family];

const K = { slash: 0, star: 1, streak: 2, ring: 3, flame: 4, drop: 5, shard: 6, leaf: 7, ink: 8, glow: 9, mist: 10, crack: 11, frost: 12, scorch: 13, ripple: 14, stone: 15, line: 16, shade: 17, floor: 18, sheet: 19 };
const vertexShader = `
attribute vec4 kind;  // which shape, which element, how far in its life (0..1), its own number
attribute vec2 more;  // how strong, and one free number
uniform vec3 paint[44];
varying vec2 p; flat varying float vKind; flat varying float vEl; flat varying float u; flat varying float seed; flat varying float power; flat varying float extra; // flat: one shape, one number, or every point gets its own noise
flat varying vec3 c0; flat varying vec3 c1; flat varying vec3 c2; flat varying vec3 c3;
void main(){
  p=uv; vKind=kind.x; vEl=kind.y; u=kind.z; seed=kind.w; power=more.x; extra=more.y;
  int i=int(kind.y+.5)*4; c0=paint[i]; c1=paint[i+1]; c2=paint[i+2]; c3=paint[i+3];
  gl_Position = abs(kind.x-16.5)<.6 ? vec4(position,1.) : projectionMatrix*viewMatrix*vec4(position,1.);
}`;
const fragmentShader = `
varying vec2 p; flat varying float vKind; flat varying float vEl; flat varying float u; flat varying float seed; flat varying float power; flat varying float extra; // flat: one shape, one number, or every point gets its own noise
flat varying vec3 c0; flat varying vec3 c1; flat varying vec3 c2; flat varying vec3 c3;
float hash(vec2 q){ q=fract(q*vec2(.1031,.1130)+seed*.37); q+=dot(q,q.yx+33.33); return fract((q.x+q.y)*q.y*7.13); }
float noise(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y); }
uniform float like; // the own colour of a character on a spell of this element: its shapes are those of the element
float is(float a){ return step(abs((vEl>9.5?like:vEl)-a),.5); }
void main(){
  int k=int(vKind+.5); float a=0., add=0.; vec3 c=c2; float r=length(p);
  if(k==0){
    // x runs from the tail (0) to the edge that cuts (1), y from the inside (0) to the outside (1). What is over 1: loose threads of air.
    float x=p.x, y=p.y, fire=is(1.), ice=is(3.), bolt=is(4.), wind=is(5.), dark=is(7.);
    float wide=pow(clamp(sin(3.1416*pow(clamp(x,0.,1.),1.5)),0.,1.),.62)*(1.-.3*u);             // thin at both ends, widest behind the edge
    vec2 q=vec2(x*(1.7+bolt*6.+fire*2.6)-u*.9,y*(17.-fire*8.+wind*12.-ice*7.)); if(ice>.5) q=floor(q*vec2(3.,1.5))/vec2(3.,1.5);
    float n=noise(q)*.62+noise(q*vec2(1.7,2.3)+7.)*.38, in_=1.-wide, t=(y-in_)/max(wide,.02), aa=fwidth(y)*1.4+.004;
    if(fire>.5) t+=(noise(vec2(x*9.-u*3.,y*3.))-.5)*.35*(1.-t); if(bolt>.5) t-=abs(fract(x*7.+n*.6)-.5)*.5*(1.-t);
    float torn=t*1.15+(n-.5)*(1.5-.5*x)*(1.-.55*t)-.16-.3*(1.-x)*(1.-t), rag=smoothstep(.0,.07+.1*wind,torn); // the inside is torn along the way of the blade
    float edge=1.-smoothstep(1.-aa,1.,y), gone=u*1.5-.3, stay=n*.72+.2*x+.2*clamp(t,0.,1.);
    float left=smoothstep(gone-.03,gone+.05,stay);
    a=rag*edge*left*step(0.,t+.2)*smoothstep(0.,.05,x);
    float deep=min(torn*1.5,(stay-gone)*2.6+.05);                                               // dark where it is torn, also where it goes
    c=mix(c3,c2,smoothstep(.06,.3,deep)); c=mix(c,c1,smoothstep(.46,.78,t+(n-.5)*.5)*smoothstep(.2,.5,deep));
    float hot=smoothstep(.84-.1*x,.93,t)*smoothstep(.1,.45,x)*(1.-smoothstep(.3,.8,u)); c=mix(c,mix(c0,c0*.35+c3*.65,dark),hot);
    a*=mix(.72,.98,smoothstep(.2,.7,t)); add=hot*.3*(1.-dark);
    float thread=(1.-smoothstep(.006,.014+aa,abs(y-1.09-.03*sin(x*5.+seed))))*smoothstep(.3,.6,x)*(1.-smoothstep(.8,1.,x))*(1.-u); // one line of air outside it
    a=max(a,thread*.8); c=mix(c,c1,step(1.001,y));
  } else if(k==1){
    // A star of four long and four short points.
    vec2 q=abs(p), d=abs(vec2(p.x+p.y,p.x-p.y))*.7071; float far=pow(q.x,.37)+pow(q.y,.37), near=pow(d.x*2.1,.42)+pow(d.y*2.1,.42), s=max(1.-far,(1.-near)*.95)-u*u*.3;
    a=smoothstep(0.,.02,s); float h=smoothstep(.07,.16,s); c=mix(c3,c2,smoothstep(.0,.03,s)); c=mix(c,c1,smoothstep(.03,.08,s)); c=mix(c,c0,h); add=h*.5; a*=1.-smoothstep(.75,1.,u);
  } else if(k==2){
    // A long spark: x from its tail to its head.
    float w=smoothstep(0.,.8,p.x)*sqrt(max(0.,1.-smoothstep(.86,1.,p.x))), d=abs(p.y)/max(w,.01); a=1.-smoothstep(.72,1.,d); float h=1.-smoothstep(.12,.5,d); c=mix(c2,c0,h); add=h*.45; a*=1.-smoothstep(.55,1.,u);
  } else if(k==3){
    // A small front that opens: sharp outside, torn inside, never closed all round.
    float t=atan(p.y,p.x), n=noise(vec2(cos(t),sin(t))*3.2+seed), w=mix(.2,.035,u), d=(1.-r)/w; a=smoothstep(0.,.12,d)*(1.-smoothstep(.35,1.,d))*smoothstep(u*.8-.05,u*.8+.2,n+.12); c=mix(c1,c2,clamp(d+u*.5,0.,1.)); a*=1.-u*u;
  } else if(k==4){
    // A tongue of fire: broad below, licking to a point.
    float y=p.y*.5+.5, n=noise(vec2(p.x*1.7,y*2.4-u*3.2)+seed), x=abs(p.x+(n-.5)*.75*y), w=.72*sqrt(clamp(y*5.,0.,1.))*(1.-pow(y,1.25))+.02, d=1.-x/w; a=smoothstep(0.,.14,d)*step(0.,y);
    float cutoff=u*1.1; a*=smoothstep(cutoff-.2,cutoff+.02,n*.55+y*.45+.12); c=mix(c3,c2,smoothstep(.0,.3,d)); c=mix(c,c1,smoothstep(.25,.6,d-y*.35)); float h=smoothstep(.5,.85,d-y*.7-u*.6); c=mix(c,c0,h); add=h*.4;
  } else if(k==5){
    float d=1.-length(vec2(p.x,p.y*(p.y>0.?.72:1.)+.0)*(1.+.25*max(0.,p.y))); a=smoothstep(0.,.1,d); c=mix(c2,c1,smoothstep(-.3,.6,-p.y-p.x*.4)); c=mix(c3,c,smoothstep(.0,.2,d)); float h=1.-smoothstep(.12,.26,length(p-vec2(-.3,.3))); c=mix(c,c0,h); a*=.92*(1.-smoothstep(.75,1.,u));
  } else if(k==6){
    // A hard facet: two planes, one in the light.
    float d=1.-(abs(p.x)*1.15+abs(p.y+.18)*(p.y>-.18?.85:1.22)); a=smoothstep(0.,.03+fwidth(d),d); c=mix(c2,c1,step(p.x*.8+p.y*.25,.05)); c=mix(c,c0,smoothstep(.1,.02,d)*.9); a*=1.-smoothstep(.7,1.,u);
  } else if(k==7){
    float w=.46*(1.-p.y*p.y), d=w-abs(p.x+.18*p.y*p.y); a=smoothstep(0.,.04,d); c=mix(c1,c2,step(p.x+.18*p.y*p.y,0.)); c=mix(c,c3,(1.-smoothstep(.0,.06,abs(p.x+.18*p.y*p.y)))*.5); a*=1.-smoothstep(.65,1.,u);
  } else if(k==8){
    // Ink that eats the light: a dark middle, only its rim glows.
    float n=noise(p*2.3+seed+vec2(0.,-u*1.6)), d=1.-r-(n-.35)*.55-u*.55; a=smoothstep(0.,.1,d); c=mix(c1,c3,smoothstep(.04,.2,d)); a*=.94;
  } else if(k==9){
    float g=max(0.,1.-r); g=g*g*(.35+.65*g); gl_FragColor=vec4(mix(c2,c1,g),1.);
    #include <colorspace_fragment>
    gl_FragColor=vec4(gl_FragColor.rgb*g*power*(1.-u*u),0.); return;
  } else if(k==10){
    float n=noise(p*1.9+seed+u*.5)*.6+noise(p*4.1+seed)*.4, d=(1.-r)*1.5-(1.-n)*.7-u*.35; a=smoothstep(0.,.5,d)*.62*(1.-u); c=mix(c2,c1,smoothstep(.1,.7,d+p.y*.25));
  } else if(k==11){
    // Broken ground: a few long cracks with corners in them.
    float t=atan(p.y,p.x), s=7., i=floor(t/6.2832*s), h=hash(vec2(i+20.,1.)), m=(i+.5+(h-.5)*.6)*6.2832/s, bend=(abs(fract(r*3.1+h)-.5)-.25)*.5/max(r*3.,.6), o=abs(atan(sin(t-m-bend),cos(t-m-bend)))*r, len=.55+.45*hash(vec2(i+20.,5.)), w=.055*(1.-r/len)*min(1.,u*30.);
    a=(1.-smoothstep(w,w+.02,o))*step(r,len); float g=exp(-o*16.)*(1.-smoothstep(.0,.35,u))*step(r,len); c=mix(c3*.35,c1,g*(1.-a)); a=max(a*.75,g*.75); a*=1.-smoothstep(.45,1.,u);
  } else if(k==12){
    // Hard crystals that shoot out over the ground, no two as long, each with a light and a dark side.
    float t=atan(p.y,p.x), s=9., i=floor(t/6.2832*s), h=hash(vec2(i+20.,2.)), m=(i+.5+(h-.5)*.35)*6.2832/s, side=sin(t-m)*r, len=(.4+.6*h)*min(1.,u*12.), along=cos(t-m)*r, w=.1*min(1.,(len-along)*4.)*smoothstep(-.05,.25,along);
    float d=w-abs(side); a=smoothstep(0.,.012,d)*step(along,len); c=mix(c2,c1,step(0.,side)); c=mix(c,c0,smoothstep(.03,.0,d)*.8); a*=.92; float haze=(1.-smoothstep(.1,.75,r))*.3; c=mix(c1,c,step(.01,a)); a=max(a,haze)*(1.-smoothstep(.55,1.,u));
  } else if(k==13){
    float n=noise(p*3.4+seed)*.6+noise(p*8.+seed)*.4, d=1.-r-n*.42; a=smoothstep(0.,.18,d)*.62; float g=(1.-smoothstep(.0,.14,abs(d-.06-u*.25)))*(1.-smoothstep(.1,.7,u)); c=mix(c3*.16,c1,g); a=max(a,g*.9)*(1.-smoothstep(.5,1.,u));
  } else if(k==14){
    float w=0.; for(int i=0;i<3;i++){ float at=u*1.25-float(i)*.2; if(at>0.&&at<1.) w=max(w,(1.-smoothstep(.0,.05,abs(r-at)))*(1.-at)); } a=w*.95; c=mix(c1,c0,w);
  } else if(k==15){
    float d=min(1.-abs(p.x*.92+p.y*.3),1.-abs(p.y*.95-p.x*.35)); a=smoothstep(0.,.06,d); c=mix(c3,c2,step(.0,p.y-p.x*.6)); c=mix(c,c1,smoothstep(.14,.04,d)*step(0.,p.y)); a*=1.-smoothstep(.8,1.,u);
  } else if(k==16){
    float w=smoothstep(0.,1.,p.x), d=abs(p.y)/max(w,.01); a=(1.-smoothstep(.5,1.,d))*.55*(1.-u); c=c0;
  } else if(k==18){
    // The drawing of an element: two thin curves and a rim, each element its own figure. It runs round once while it draws itself.
    float t=atan(p.y,p.x), fire=is(1.), water=is(2.), ice=is(3.), bolt=is(4.), wind=is(5.), light=is(6.), dark=is(7.), pull=is(8.);
    float n=3.+fire*2.+water*2.+ice*3.+bolt*1.+wind*0.+light*5.+dark*2.+pull*1., s=t*n+u*.35, tri=abs(fract(s/6.2832)-.5)*4.-1., wave=sin(s), lobe=abs(sin(s*.5))*2.-1.;
    float f=mix(wave,tri,clamp(ice+bolt+pull,0.,1.)); f=mix(f,lobe,clamp(fire+light,0.,1.)); if(bolt>.5) f+=.45*(abs(fract(s*3./6.2832)-.5)*4.-1.); if(wind>.5) f=fract((t+r*5.)/6.2832*n)*2.-1.;
    float w=fwidth(r)*.45+.004, one=abs(r-(.66+.17*f)), two=abs(r-(.4-.12*f)), rim=abs(r-.94), line=1.-smoothstep(w,w*2.2,min(one,min(two,rim+.004)));
    if(wind>.5) line=1.-smoothstep(w,w*2.6,min(abs(f)*.75*r+step(.9,r)+step(r,.16),rim));
    float come=fract(t/6.2832+.25), drawn=smoothstep(come-.02,come+.02,min(1.1,extra*1.1)), glow=(1.-smoothstep(.0,.1,min(one,min(two,rim))))*.3, inner=(1.-smoothstep(.0,.95,r))*.12;
    a=(line*.95+glow+inner)*drawn*(1.-smoothstep(.55,1.,u))*step(r,1.); c=mix(c2,mix(c1,c0,.2),line); add=line*.25;
  } else if(k==19){
    // A sheet of light, white below, the element at its edges, gone at the top.
    float y=p.y*.5+.5, n=noise(vec2(p.x*3.,y*1.1-u*2.)+seed), x=abs(p.x+(n-.5)*.25), up=1.-smoothstep(.15+.6*(1.-u),1.,y+(n-.5)*.35), side=1.-smoothstep(.45,1.,x);
    a=side*up*smoothstep(0.,.04,y)*(1.-u*u)*.62; float h=(1.-smoothstep(.0,.6,x))*(1.-smoothstep(.0,.55,y)); c=mix(c2,c1,smoothstep(.75,.2,x+y*.35)); c=mix(c,c0,h); add=.45;
  } else {
    float d=length((p-vec2(extra,-.05))*vec2(1.2,1.)); a=smoothstep(.35,1.25,d); c=c3*.2;
  }
  a*=power; if(a<.004) discard;
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-add));
}`;

const CAP = 6144, LOOSE = 150, CUTS = 6;
function batch(scene, mat, name, order) {
  const geo = new T.BufferGeometry(), attr = (n, s) => { const q = new T.BufferAttribute(new Float32Array(CAP * s), s).setUsage(T.DynamicDrawUsage); geo.setAttribute(n, q); return q; };
  const pos = attr('position', 3), uv = attr('uv', 2), kind = attr('kind', 4), more = attr('more', 2), all = [pos, uv, kind, more], mesh = new T.Mesh(geo, mat); let n = 0;
  mesh.name = name; mesh.renderOrder = order; mesh.frustumCulled = false; mesh.userData.first = true; geo.setDrawRange(0, 0); scene.add(mesh);
  return { mesh, start() { n = 0; }, get count() { return n; },
    v(x, y, z, s, t, k, el, u, seed, a, e) { if (n >= CAP) return; pos.setXYZ(n, x, y, z); uv.setXY(n, s, t); kind.setXYZW(n, k, el, u, seed); more.setXY(n++, a, e); },
    finish() { n -= n % 3; mesh.visible = n > 0; geo.setDrawRange(0, n); if (n) for (const q of all) { q.clearUpdateRanges(); q.addUpdateRange(0, n * q.itemSize); q.needsUpdate = true; } },
    dispose() { mesh.removeFromParent(); geo.dispose(); } };
}

// The plane of a cut, turned a little to the lens when you would see it from its side: a line is no picture.
const F = V(), S = V(), N = V(), eye = V();
export function planeOf(way, yaw, at, camera, front = V(), side = V()) {
  eye.copy(camera.position).sub(at).normalize(); let best = -1;
  for (const less of [1, .62, .3, -.3]) { // first only turned, then lying flatter; only with the lens beside you on the sword side a little the other way
    for (const turn of [0, .18, -.18, .36, -.36, .54, -.54, .7, -.7]) {
      const y = yaw + turn, r = way.roll * less; F.set(sin(y), .2 * (eye.x * sin(yaw) + eye.z * cos(yaw)), cos(y)).normalize(); /* the far side a little lower */ S.set(cos(y) * cos(r), -sin(r), -sin(y) * cos(r)); N.crossVectors(S, F).normalize();
      const open = abs(N.dot(eye)); if (open > best + .03) { best = open; front.copy(F); side.copy(S); } if (open > .52) return open;
    }
    if (best > .36) break;
  }
  return best;
}

export function createLook({ scene, camera, floor = (x, z, y) => y }) {
  const paint = []; for (const e of EL) for (const c of PALETTE[e]) paint.push(new T.Color(c));
  const mat = new T.ShaderMaterial({ uniforms: { paint: { value: paint }, like: { value: -1 } }, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false,
    blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }); mat.forceSinglePass = true;
  const low_ = mat.clone(); low_.uniforms = mat.uniforms; low_.polygonOffset = true; low_.polygonOffsetFactor = -2; low_.polygonOffsetUnits = -2; low_.forceSinglePass = true;
  const flat = low_.clone(); flat.uniforms = mat.uniforms; flat.depthTest = false; flat.forceSinglePass = true;
  const under = batch(scene, low_, 'look-ground', 3.6), over = batch(scene, mat, 'look-air', 6.4), glass = batch(scene, flat, 'look-glass', 3.4);
  const cuts = Array.from({ length: CUTS }, () => ({ on: false, at: V(), front: V(), side: V() })), loose = Array.from({ length: LOOSE }, () => ({ left: 0, at: V(), v: V() }));
  const right = V(), up = V(), back = V(), UP = new T.Vector3(0, 1, 0), a = V(), b = V(), c = V(), d = V(), ax = V(), ay = V(), e = V();
  let nc = 0, nl = 0, struck = 0, low = false, reduced = false, step = 0, still = 0, dark = null, lined = null, age = 0, likes = null; // likes: whose shapes 'own' has
  const id = el => max(0, EL.indexOf(elementOf(el)));

  function quad(to, x, ex, ey, w, h, k, el, u, seed, power, e = 0, along = false) { // along: the shape runs from 0 to 1 in x
    const l = along ? 0 : -1, q = (s, t) => to.v(x.x + ex.x * w * s + ey.x * h * t, x.y + ex.y * w * s + ey.y * h * t, x.z + ex.z * w * s + ey.z * h * t, s, t, k, el, u, seed, power, e);
    q(l, -1); q(1, -1); q(1, 1); q(l, -1); q(1, 1); q(l, 1);
  }
  function put(kind, at, { el = 'physical', w = .2, h = w, turn = 0, u = 0, a: power = 1, seed = 0, flat: lies = false, along = null, stand = null, e = 0 } = {}) {
    const k = K[kind], i = typeof el === 'number' ? el : id(el);
    if (lies) { ax.set(cos(turn), 0, sin(turn)); ay.set(-sin(turn), 0, cos(turn)); quad(under, at, ax, ay, w, h, k, i, u, seed, power, e); return; }
    if (stand !== null) { ax.set(cos(stand), 0, sin(stand)); quad(over, at, ax, UP, w, h, k, i, u, seed, power); return; } // upright, whatever way you look
    if (along) { // a spark: its long side goes where it flies, its flat side looks at you
      ax.copy(along).normalize(); ay.crossVectors(ax, back); if (ay.lengthSq() < 1e-4) ay.copy(up); ay.normalize(); quad(over, at, ax, ay, w, h, k, i, u, seed, power, 0, true); return;
    }
    ax.copy(right).multiplyScalar(cos(turn)).addScaledVector(up, sin(turn)); ay.copy(up).multiplyScalar(cos(turn)).addScaledVector(right, -sin(turn)); quad(over, at, ax, ay, w, h, k, i, u, seed, power);
  }
  function throw_(kind, at, v, el, w, h, life, o = {}) { // one loose shape
    const m = loose[nl++ % LOOSE]; m.at.copy(at); if (v) m.v.copy(v); else m.v.set(0, 0, 0);
    m.kind = kind; m.el = id(el); m.w = w; m.h = h; m.left = m.life = life; m.g = o.g || 0; m.drag = o.drag || 0; m.turn = o.turn ?? random() * TAU; m.spin = o.spin || 0; m.grow = o.grow || 0; m.power = o.power ?? 1; m.flat = !!o.flat; m.along = !!o.along; m.wait = o.wait || 0; m.seed = random() * 40; m.sway = o.sway || 0; m.stand = o.stand ?? null;
    return m;
  }
  const few = n => reduced ? Math.ceil(n * .35) : low ? Math.ceil(n * .62) : n;

  // ---- a cut
  function slash({ at, yaw, way, el = 'physical', age: gone = 0, height = 1.02, hand = 'right', late = 0 }) {
    if (hand === 'left') way = leftOf(way);
    const s = cuts[nc++ % CUTS]; s.on = true; s.root = at; s.at.copy(at); s.at.y += height; s.height = height; s.way = way; s.el = id(el); s.t = gone - late; s.seed = random() * 40; s.stay = way.big ? .05 : .02;
    s.fit = clamp(s.at.distanceTo(camera.position) / camera.projectionMatrix.elements[0] * .9 / (way.r * 1.1), .6, 1); // on an upright phone a wide cut stays inside the picture
    planeOf(way, yaw, s.at, camera, s.front, s.side); return s;
  }
  function drawCut(s) {
    const { way: w } = s, grow = clamp(s.t / w.lead), out = 1 - (1 - grow) * (1 - grow), u = clamp((s.t - w.lead - s.stay) / w.fade); if (s.t < w.lead) { s.at.copy(s.root); s.at.y += s.height; } // it goes with you until it lands
    const head = w.from + (w.to - w.from) * (out + .05 * u), tail = w.from + (w.to - w.from) * .32 * smooth(u * 1.4), n = low ? 16 : 26, r = w.r * s.fit * (.93 + .07 * out + .07 * u), in_ = 1 - w.w, top = r * 1.1;
    const power = reduced ? .75 : 1; let px, py, pz, qx, qy, qz;
    for (let i = 0; i <= n; i++) {
      const x = i / n, t = tail + (head - tail) * x, cs = cos(t), sn = sin(t), X = s.front.x * cs + s.side.x * sn, Y = s.front.y * cs + s.side.y * sn, Z = s.front.z * cs + s.side.z * sn, i0 = r * in_, ox = s.at.x + X * i0, oy = s.at.y + Y * i0, oz = s.at.z + Z * i0, ux = s.at.x + X * top, uy = s.at.y + Y * top, uz = s.at.z + Z * top, k = (1.1 - in_) / w.w;
      if (i) { const x0 = (i - 1) / n, v = (X, Y, Z, x, y) => over.v(X, Y, Z, x, y, K.slash, s.el, u, s.seed, power, 0); v(px, py, pz, x0, 0); v(ox, oy, oz, x, 0); v(ux, uy, uz, x, k); v(px, py, pz, x0, 0); v(ux, uy, uz, x, k); v(qx, qy, qz, x0, k); }
      px = ox; py = oy; pz = oz; qx = ux; qy = uy; qz = uz;
    }
    s.t += still > 0 && s.t >= w.lead ? step * .12 : step; if (u >= 1) s.on = false;
  }

  // A thrust. The lens stands behind you, so a straight line would be a dot: it starts low beside you, rises to where the point is, and opens there in a fan.
  function thrust({ at, yaw, way, el = 'physical', hand = 'right', late = 0, height = 1.05 }) {
    const m = hand === 'left' ? 1 : -1, sx = cos(yaw), sz = -sin(yaw), r = way.r * (reduced ? .85 : 1), life = way.fade + way.lead, out = way.big ? .62 : .5; el = elementOf(el);
    e.set(at.x + sin(yaw) * r, at.y + height + .4, at.z + cos(yaw) * r); b.set(at.x + sx * out * m - sin(yaw) * .1, at.y + height - .4, at.z + sz * out * m - cos(yaw) * .1); d.copy(e).sub(b); const long = d.length(); d.multiplyScalar(1.6 / long);
    throw_('streak', b, d, el, long, way.w, life, { along: true, drag: 7, wait: late });
    for (let i = -1; i <= 1; i += 2) { a.copy(b); a.x += sx * way.w * .9 * i; a.z += sz * way.w * .9 * i; a.y += way.w * .5; throw_('streak', a, d, el, long * .8, way.w * .2, life * .85, { along: true, drag: 5, wait: late + .015, power: .85 }); }
    const n = way.big ? few(9) : few(5), size = way.w * (way.big ? 3 : 3.4); a.copy(e).sub(b).normalize();
    for (let i = 0; i < n; i++) { const g = (i + .5) / n * TAU + random() * .3; d.copy(right).multiplyScalar(cos(g)).addScaledVector(up, sin(g)).addScaledVector(a, .35).multiplyScalar(3.4); c.copy(e).addScaledVector(d, .03); throw_('streak', c, d, el, size * (.8 + random() * .5), .06 + way.w * .12, life * .75, { along: true, drag: 7, wait: late + .02 }); }
    if (way.big) throw_('ring', e, null, el, way.w * 1.7, way.w * 1.7, life, { grow: .9, wait: late + .03 });
  }
  // One blow of any weapon, as WAYS says it: an arc or a thrust, one hand or both.
  function strike(o) { const { way } = o, go = way.thrust ? thrust : slash; go({ ...o, hand: way.hand }); if (way.both !== undefined) go({ ...o, hand: 'left', late: way.both }); }

  // ---- what an element throws off: each its own shape, speed and weight
  function burst(el, at, { n = 6, r = .3, up: rise = 1, dir = null, size = 1, flat: over_ = false } = {}) {
    el = elementOf(el); n = few(n);
    for (let i = 0; i < n; i++) {
      const h = dir ? atan2(dir.x, dir.z) + (random() - .5) * 2.1 : i / n * TAU + random(), q = .6 + random() * .8, x = sin(h), z = cos(h), s = size * (.7 + random() * .6); b.set(at.x + x * r * random(), at.y + (random() - .5) * r, at.z + z * r * random());
      switch (el === 'own' && likes || el) {
        case 'fire': throw_('flame', b, a.set(x * 1.1 * q, (1.2 + random()) * rise, z * 1.1 * q), el, .15 * s, .27 * s, .3 + random() * .2, { turn: (random() - .5) * .7, drag: 2, grow: .3 }); if (i % 2) throw_('star', b, a.set(x * 2 * q, 2.4 * q * rise, z * 2 * q), el, .05 * s, .05 * s, .5, { g: -1, drag: 2.4 }); break;
        case 'water': throw_('drop', b, a.set(x * 2.4 * q, (2 + random() * 1.4) * rise, z * 2.4 * q), el, .065 * s, .085 * s, .5, { g: 11, turn: 0 }); break;
        case 'ice': throw_('shard', b, a.set(x * 3 * q, (1.5 + random()) * rise, z * 3 * q), el, .07 * s, .15 * s, .42, { g: 9, spin: (random() - .5) * 12 }); if (i % 3 === 0) throw_('mist', b, a.set(x * .6, .3, z * .6), el, .3 * s, .3 * s, .5, { grow: .6, drag: 2 }); break;
        case 'lightning': a.set(x, (random() - .3) * 1.3, z).normalize(); for (let j = 0, l = .24 * s; j < 3; j++) { throw_('streak', b, a, el, l, .035 * s, .1 + .05 * j, { along: true, wait: j * .016, drag: 30 }); b.addScaledVector(a, l * .8); a.x += (random() - .5) * 1.8; a.y += (random() - .5) * 1.8; a.z += (random() - .5) * 1.8; a.normalize(); } break;
        case 'wind': throw_('leaf', b, a.set(x * 2.8 * q, (.9 + random()) * rise, z * 2.8 * q), el, .07 * s, .12 * s, .55, { g: 1, drag: 2, spin: 9 * (random() - .5), sway: 1 }); break;
        case 'own': case 'light': throw_('leaf', b, a.set(x * 1.6 * q, (1.2 + random()) * rise, z * 1.6 * q), el, .075 * s, .12 * s, .6, { g: .6, drag: 2.2, spin: 5 * (random() - .5), sway: 1 }); if (i % 2) throw_('star', b, a.multiplyScalar(1.5), el, .09 * s, .09 * s, .4, { drag: 3 }); break;
        case 'shadow': throw_('ink', b, a.set(x * 1.3 * q, .9 * q * rise, z * 1.3 * q), el, .16 * s, .16 * s, .45, { drag: 2, grow: .3 }); break;
        case 'gravity': throw_('stone', b, a.set(x * 1.2 * q, 1.1 * q * rise, z * 1.2 * q), el, .07 * s, .07 * s, .6, { g: -1.4, drag: 1.5, spin: 3 }); break;
        case 'poison': throw_('drop', b, a.set(x * q, 1.2 * q * rise, z * q), el, .08 * s, .08 * s, .6, { g: -1.4, drag: 1.4, turn: 0 }); break;
        default: throw_('mist', b, a.set(x * 1.5 * q, .5 * q * rise, z * 1.5 * q), 'physical', .13 * s, .13 * s, .3, { drag: 4, grow: .7, power: .8 });
      }
    }
  }

  // ---- a blow lands
  const HIT = [{ star: .8, n: 5, long: .7, fast: 9, ring: 0, life: .075 }, { star: 1.1, n: 8, long: 1, fast: 11, ring: .28, life: .09 }, { star: 1.25, n: 13, long: 1.5, fast: 14, ring: .42, life: .11 }];
  function hit(at, dir, size = 0, el = 'physical', { roll = random() * TAU, scale = 1, across = 0 } = {}) {
    const q = HIT[clamp(size, 0, 2) | 0], k = scale * (reduced ? .7 : 1) * (struck++ ? .68 : 1); el = elementOf(el); // the first one is the one you meant, who stands beside it gets a smaller one
    at = c.copy(at).addScaledVector(d.copy(camera.position).sub(at).normalize(), .22 + .1 * size).clone(); // before the skin, never half in it
    throw_('star', at, null, el, q.star * k, q.star * k * .62, q.life, { turn: roll, grow: .25 }); if (size) throw_('glow', at, null, el, q.star * k * .8, q.star * k * .8, q.life * 1.3, { power: .45 });
    if (q.ring) throw_('ring', at, null, el, q.ring * k, q.ring * k, q.life * 2.2, { grow: 1.1, wait: .016 });
    const n = few(q.n); for (let i = 0; i < n; i++) { // in the direction of the blow and along the edge, no round flower
      const s = (random() - .5) * 1.5 + across * (i % 2 ? .9 : .5), h = atan2(dir.x, dir.z) + s; a.set(sin(h), (random() - .28) * 1.1, cos(h)).multiplyScalar(q.fast * (.6 + random() * .6)); b.copy(at).addScaledVector(a, .012);
      throw_('streak', b, a, el, q.long * k * (.5 + random() * .7), .028 + .012 * size, q.life * (1.7 + random()), { along: true, drag: 9, g: 5 });
    }
    if (el !== 'physical') burst(el, at, { n: 3 + size * 3, r: .2 * k, dir, size: .8 + size * .25 });
  }
  function ground(kind, at, r, el = 'physical', life = .7) {
    const y = floor(at.x, at.z, at.y); c.set(at.x, (Number.isFinite(y) && abs(y - at.y) < 1.5 ? y : at.y) + .045, at.z); const shock = kind === 'shock';
    throw_(shock ? 'ring' : kind, c, null, el, r * (shock ? .35 : 1), r * (shock ? .35 : 1), life, { flat: true, grow: shock ? 1.9 : 0, power: kind === 'glow' ? .55 : 1 });
  }
  // ---- what a burst spell needs: a drawing on the floor, light that stands up in it, mist that opens, glitter that stays
  const lie = (at, up_) => { const y = floor(at.x, at.z, at.y); return c.set(at.x, (Number.isFinite(y) && abs(y - at.y) < 1.5 ? y : at.y) + up_, at.z); };
  const drawing = (at, r, el = 'light', life = 2.5) => throw_('floor', lie(at, .05), null, el, r, r, life, { flat: true, turn: 0 });
  function column(at, r, h, el = 'light', life = .3) {
    const n = low || reduced ? 5 : 8, o = lie(at, h * .5).clone(); for (let i = 0; i < n; i++) { const g = (i + random() * .5) / n * TAU, k = .75 + random() * .5; b.set(o.x + cos(g) * r * .72, o.y - h * .5 * (1 - k), o.z + sin(g) * r * .72); throw_('sheet', b, null, el, r * 2.3 / n * 1.5, h * .5 * k, life * (.8 + random() * .4), { stand: g + PI / 2, grow: .12, power: reduced ? .5 : .9, wait: random() * .03 }); }
    throw_('glow', o, null, el, r * 1.5, r * 1.5, life, { power: reduced ? .3 : .7 });
  }
  function fog(at, r, el = 'physical', life = .5) { const o = lie(at, .16).clone(), n = few(9); for (let i = 0; i < n; i++) { const g = i / n * TAU + random() * .4; b.set(o.x + cos(g) * r * .35, o.y, o.z + sin(g) * r * .35); throw_('mist', b, a.set(cos(g), .12, sin(g)).multiplyScalar(r * 2.6), el, r * .26, r * .17, life * (.8 + random() * .4), { drag: 3.6, grow: .9, turn: 0 }); } }
  function glitter(at, r, el = 'light', { n = 10, life = 1.1 } = {}) { for (let i = 0, m = few(n); i < m; i++) { const g = random() * TAU, q = sqrt(random()) * r; b.set(at.x + cos(g) * q, at.y + .1 + random() * .5, at.z + sin(g) * q); throw_('star', b, a.set(0, .35 + random() * .5, 0), el, .1, .1, life * (.6 + random() * .6), { wait: random() * .35, turn: 0, sway: .4 }); } }
  function gather(at, el, k) { // comes to the hand from all sides and is brightest at the end
    const i = id(el), n = low ? 5 : 8, on = smooth(k * 3); put('glow', at, { el: i, w: .24 + .26 * k, a: .5 * on * k });
    for (let j = 0; j < n; j++) { const f = (age * 2.6 + j / n) % 1, h = j * 2.4 + age * 1.3, l = (1 - f) * (.75 - .2 * k) + .05; a.set(cos(h) * cos(j), sin(h), sin(h * 1.3 + j)).normalize(); b.copy(at).addScaledVector(a, l); a.negate(); put('streak', b, { el: i, w: .24 * (1 - f * .5), h: .022, a: on * f, along: a }); }
    put(['stone', 'flame', 'drop', 'shard', 'star', 'leaf', 'star', 'ink', 'stone', 'drop'][i], at, { el: i, w: .06 + .1 * k, h: (.06 + .1 * k) * (i === 1 || i === 3 ? 1.6 : 1), turn: i === 1 || i === 2 ? 0 : age * 5, u: .2, a: on, seed: age * 3 });
  }
  function release(at, dir, el, size = 1) {
    throw_('star', at, null, el, .62 * size, .4 * size, .12, { grow: .3 }); throw_('glow', at, null, el, 1.1 * size, 1.1 * size, .2, { power: .6 }); throw_('ring', at, null, el, .4 * size, .4 * size, .2, { grow: 1.2 }); burst(el, at, { n: 5 * size, dir, size });
    if (dir) for (let i = 0, n = few(5); i < n; i++) { a.copy(dir).normalize(); a.x += (random() - .5) * .5; a.y += (random() - .5) * .5; a.z += (random() - .5) * .5; a.multiplyScalar(9 * size); throw_('streak', at, a, el, .6 * size, .03, .16, { along: true, drag: 8 }); }
  }

  function start(dt, o = {}) {
    low = !!o.low; reduced = !!o.reduced; step = dt; age += dt; still = max(0, still - dt); struck = 0; under.start(); over.start(); glass.start();
    right.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1); back.setFromMatrixColumn(camera.matrixWorld, 2);
  }
  function finish() {
    for (const s of cuts) if (s.on) drawCut(s);
    for (const m of loose) {
      if (m.left <= 0) continue; if (m.wait > 0) { m.wait -= step; continue; }
      const u = 1 - m.left / m.life, s = 1 + m.grow * (1 - (1 - u) * (1 - u));
      if (m.along) put(m.kind, m.at, { el: m.el, w: m.w * (1 - .55 * u), h: m.h * (1 - .5 * u), u, a: m.power, seed: m.seed, along: d.copy(m.v).lengthSq() > 1e-6 ? d : up });
      else put(m.kind, m.at, { el: m.el, w: m.w * s, h: m.h * s, turn: m.turn, u, a: m.power, seed: m.seed, flat: m.flat, stand: m.stand, e: (m.life - m.left) / .15 });
      m.left -= step; m.at.addScaledVector(m.v, step); m.v.y -= m.g * step; if (m.drag) m.v.multiplyScalar(exp(-m.drag * step)); m.turn += m.spin * step; if (m.sway) m.at.addScaledVector(right, sin(age * 9 + m.seed) * .6 * step);
    }
    const full = (k, power, e = 0) => { for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) glass.v(x, y, .5, x, y, k, 7, 0, 0, power, e); };
    if (dark) { const u = dark.t / dark.life, k = dark.power * smooth(u * 6) * smooth((1 - u) * 2.5) * (reduced ? .6 : 1); a.copy(dark.at).project(camera); full(K.shade, k, clamp(a.x, -.6, .6)); if ((dark.t += step) >= dark.life) dark = null; }
    if (lined) { const u = lined.t / lined.life, n = low ? 18 : 30; for (let i = 0; i < n; i++) { const h = i / n * TAU + (Math.floor(age * 24) * 1.7 + i * 7.1) % .2, x = cos(h), y = sin(h), i0 = .62 + .24 * ((i * 37 % 11) / 11), w = .018, q = (l, s, t) => glass.v(x * l - y * w * s, y * l + x * w * s, .5, t, s, K.line, 6, u, i, lined.power, 0); q(i0, -1, 0); q(1.6, -1, 1); q(1.6, 1, 1); q(i0, -1, 0); q(1.6, 1, 1); q(i0, 1, 0); } if ((lined.t += step) >= lined.life) lined = null; }
    under.finish(); over.finish(); glass.finish();
  }
  return { own(ramp, as = null) { likes = as && elementOf(as) !== 'own' ? elementOf(as) : null; mat.uniforms.like.value = likes ? id(likes) : -1; [4, 3, 2, 1].forEach((k, i) => paint[EL.indexOf('own') * 4 + i].set(PALETTE.own[i] = ramp[k])); }, tint: null, /* the element of the cut that is on its way: its star and sparks take the same colour */ slash, thrust, strike, hit, burst, ground, floor: drawing, column, fog, glitter, gather, release, put, throw: throw_, start, finish, hold(s) { still = max(still, s); },
    dim(power, at, life = .8) { dark = { power, at: at.clone(), life, t: 0 }; }, lines(power = 1, life = .35) { if (!reduced) lined = { power, life, t: 0 }; },
    get busy() { return cuts.some(s => s.on) || loose.some(m => m.left > 0) || !!dark || !!lined; }, get size() { return over.count + under.count + glass.count; },
    waiting: look => [under, over, glass].some(q => look?.isWaiting?.(q.mesh)),
    clear() { for (const s of cuts) s.on = false; for (const m of loose) m.left = 0; dark = lined = null; still = 0; for (const q of [under, over, glass]) q.mesh.visible = false; },
    dispose() { for (const q of [under, over, glass]) q.dispose(); mat.dispose(); low_.dispose(); flat.dispose(); } };
}
