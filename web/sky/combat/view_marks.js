// The outline, arrows and advancing colour all use the same local metres as contains().
// Sample the ground only when a mark moves, and keep the rim independent of particle settings.
// look 0 is the big filled shape: only for who asked for clear signs (view_ground.js decides). The others are ground you believe:
//   6 the whole place of a giant's blow, filling up   1 a thin edge   2 cracks   3 the shadow of what falls   4 water, poison, a charged floor   5 the front that runs over the ground
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';

const vertexShader = `
varying vec2 point;
void main(){
  point=uv;
  gl_Position=projectionMatrix * modelViewMatrix * vec4(position,1.);
}`;
const fragmentShader = `
varying vec2 point;
uniform vec4 measure;   // radius, half-width, angle, inner
uniform vec3 ink;
uniform float time, fill;
uniform int shape, signet, side, look;
uniform vec4 how;       // strength, edge, how far it has grown, from where a lane fades (0: never)
uniform vec3 gap;       // the slices that stay free: middle of one, width, how many
float hash(float n){ return fract(sin(n*12.9898)*43758.5453); }
float zig(float x){ return abs(fract(x)-.5)*4.-1.; }
float band(float v,float w,float aa){ return 1.-smoothstep(w,w+aa,abs(v)); }
// How far to the nearest crack: long ones from the middle, each with one side branch, and short pieces across.
float cracks(float d,float t,float r,float grown,out float deep){
  float n=9., best=9.; deep=0.;
  for(int i=-1;i<2;i++){
    float c=floor(t/6.2831853*n)+float(i), k=mod(c+n,n), h=hash(k+3.);
    float at=(c+.5+(h-.5)*.7)*6.2831853/n, len=r*grown*(.72+.28*hash(k+9.));
    float bend=(.2*zig(d*.62+h*7.)+.1*zig(d*1.7+h*13.))/max(1.,d*.62)*min(1.,d); // broken, not grown: straight pieces with corners
    float off=atan(sin(t-at-bend),cos(t-at-bend));
    float thin=(1.-smoothstep(len*.2,len,d));
    float away=abs(off)*d-.055*thin;
    float from=len*(.35+.2*h), turn=(h>.5?1.:-1.)*.42*max(0.,d-from)/max(d,.1);
    float branch=abs(atan(sin(off-turn),cos(off-turn)))*d-.03*thin;
    if(d<len){ if(away<best){ best=away; deep=thin; } if(d>from&&d<len*.86&&branch<best){ best=branch; deep=thin*.8; } }
  }
  return best;
}
vec4 believable(float d,float edge,float u,float aa){
  float t=atan(point.x,point.y), r=measure.x, thin=.014+aa*.42, line=0., soft=0.; vec3 c=vec3(1.); float a=0.;
  // The edge: a light line with a dark one inside it, so it reads on grass, on snow, at night and without colour.
  float bright=band(edge-thin,thin,aa), dark=band(edge-thin*3.2,thin*1.25,aa);
  if(look==1){
    if(shape==1){ float side=measure.y-abs(point.x); bright=band(side-thin,thin,aa); dark=band(side-thin*3.2,thin*1.25,aa); }
    float far=how.w>0.?1.-smoothstep(how.w*.35,how.w,point.y):1.; if(shape==2) far*=smoothstep(.5,1.4,d);
    c=mix(vec3(.05,.03,.05),mix(ink,vec3(1.),.62),bright); a=max(bright*.95,dark*.55)*how.x*far; return vec4(c,a);
  }
  if(look==6){
    // RED: really red on grass, sand and snow: a red floor you can not miss, a front that runs outwards, a bright line where it ends.
    float v=shape==1?clamp(point.y/r,0.,1.):u, front=1.-smoothstep(0.,.05+aa/r,abs(v-how.z)), in6=1.-smoothstep(how.z-.02,how.z+.02,v), wide=.05+aa*.7;
    float rim=1.-smoothstep(wide,wide+aa+.03,edge), dim=smoothstep(wide*2.6+aa,wide+aa,edge);
    a=max(max(.4+.2*in6*(.55+.45*v),.62*front),max(rim*.95*how.y,dim*.4*how.y))*how.x; c=mix(ink,vec3(1.,.93,.8),max(rim*.18,front*.22)); c=mix(c,vec3(.16,.02,.01),clamp(dim-rim,0.,1.)*.6); return vec4(c,a);
  }
  if(look==2){
    float q=t*max(4.,r*2.6), nick=.42+.58*smoothstep(.25,.75,mix(hash(floor(q)),hash(floor(q)+1.),smoothstep(0.,1.,fract(q)))); bright*=nick; dark*=nick; // the edge crumbles, but stands exactly where it ends
    float deep, k=cracks(d,t,r,how.z,deep), open=1.-smoothstep(0.,.012+aa*.8,k), glow=exp(-max(0.,k)*7.)*fill*(.35+.65*deep)*step(k,8.);
    float dusty=smoothstep(r*how.z,r*how.z*.35,d);
    c=mix(vec3(.13,.09,.07),ink,clamp(signet==5?glow*1.4:0.,0.,1.)); a=.13*dusty+.86*open+(signet==5?.6*glow*(1.-open):0.);
    if(signet==5) c=mix(c,mix(ink,vec3(1.),.7),open*fill); else c=mix(c,vec3(.05,.035,.03),open);
  } else if(look==3){
    float core=r*(.34+.66*fill);
    a=.14+.4*(1.-smoothstep(core*.72,core,d))*(.45+.55*fill); c=vec3(.03,.035,.07);
  } else if(look==7){
    // Floor that burns or crackles: dark and hot veins that wander, a bright edge. It says: not here, now.
    vec2 g7=point*1.5; float w7=sin(g7.x*2.1+time*1.3+sin(g7.y*1.7-time))+sin(g7.y*2.3-time*1.1+sin(g7.x*1.9+time*.7)), vein=1.-smoothstep(.0,.55,abs(w7)), low=smoothstep(0.,.5,edge);
    c=mix(ink*.2,mix(ink,vec3(1.,.95,.8),vein*vein*.7),.3+.7*vein); a=(.42+.42*vein)*(.55+.45*low);
  } else if(look==4){
    float w=sin(d*9.-time*3.+sin(t*3.)*.8)*.5+.5, foam=smoothstep(.86,1.,w)*(.35+.65*u);
    a=(.3+.16*fill)*smoothstep(how.z,how.z-.12,u); c=mix(ink*.38,mix(ink,vec3(1.),.6),foam); a+=.32*foam*step(u,how.z);
  } else {
    float v=clamp((d-measure.w)/max(.01,r-measure.w),0.,1.), rag=.06*sin(t*23.+time*3.)+.04*sin(t*41.);
    float crest=smoothstep(.45,.93,v+rag); c=mix(ink*.45,mix(ink,vec3(1.),.72),crest); a=.16+.2*v+.5*crest;
  }
  a*=how.x; float e=max(bright*.95,dark*.6)*how.y;
  c=mix(c,mix(vec3(.04,.03,.05),mix(ink,vec3(1.),.66),bright),clamp(e*1.2,0.,1.)); a=max(a,e);
  return vec4(c,a);
}
void main(){
  float r=measure.x, halfW=measure.y, a=measure.z * .5;
  float d=length(point), x=abs(point.x), z=point.y, edge=r-d, u=d/r;
  if (shape==1) {
    edge=min(halfW-x,min(z,r-z));
    u=z/r;
  }
  if(shape==2) {
    float gap=a-abs(atan(point.x, point.y));
    edge=min(edge,d*sin(clamp(gap,-1.57,1.57)));
  }
  if(shape==3||shape==2&&measure.w>0.) edge=min(edge,d-measure.w); // MOOGUARD: a half circle that is free close to the body
  if(shape==4) edge=min(edge,length(point+vec2(0.,.62*r))-.9*r); // a crescent, its back towards the attacker
  float aa=clamp(fwidth(edge),.009,.095), width=.045+aa*.65;
  if(gap.y>0.&&d>1.){ // a slice of a blow along the ground that stays dry
    float each=6.2831853/max(1.,gap.z), way=atan(point.x,point.y)-gap.x, off=abs(way-each*floor(way/each+.5))-gap.y*.5;
    edge=min(edge,d*sin(clamp(off,-1.57,1.57)));
  }
  if(edge<0.) discard;
  if(look>0){ gl_FragColor=believable(d,edge,u,aa);
    #include <colorspace_fragment>
    return; }
  float rim=1.-smoothstep(width,width+aa,edge);
  float bevel=1.-smoothstep(width*2.,width*2.+aa,edge);
  float lead=(1.-smoothstep(0.,.04,abs(fill-u)))*step(.001,fill);
  float tint=1.-smoothstep(fill-.018,fill+.018,u);
  float line=0.;
  // Chevrons for a charge, chequered pools and ticks around a blast.
  if(signet==1) {
    float stripe=abs(fract((z+1.05*x)*.77-time*1.35)-.5);
    line=(1.-smoothstep(.06,.1,stripe))*step(x,halfW*.59);
  } else if(signet==2) {
    line=(1.-smoothstep(.06,.1,abs(fract((point.x+z)*1.65)-.5)))*.44;
  } else if(signet==3) {
    line=step(abs(sin(atan(point.x,point.y)*8.)),.10)*step(r-.32,d);
  } else if(signet==4){
    line=(1.-smoothstep(.008,.04,x))*step(abs(z-.5*r),.45*r);
  }
  float shine=max(line,max(lead*.66,rim));
  float alpha=mix(.15,.43,tint)+.52*bevel+.52*shine;
  vec3 c=mix(ink,ink*.09,bevel);
  c=mix(c,mix(ink,vec3(1.),.38),shine);
  if(side==1){ alpha*=.74; c=mix(c,vec3(.11,.97,.94),.2); }
  if(side==2){ alpha*=.68; }
  if(shape==4){ float w=.5+.5*sin(d/r*16.-time*5.); alpha=alpha*.8+.2*w; c=mix(c,vec3(.86,1.,1.),.35*w); }
  if(side==3){ alpha*=.94*max(0.,1.-fill); c=mix(c,vec3(1.),.58); }
  gl_FragColor=vec4(c,clamp(alpha,0.,1.));
  #include <colorspace_fragment>
}`;
export const LOOKS = { edge: 1, cracks: 2, shadow: 3, water: 4, front: 5, zone: 6, burn: 7 };
const turn = a => Math.atan2(Math.sin(a), Math.cos(a));
const kinds = { lane: 1, cone: 2, ring: 3, moon: 4 };
function stamp(scene, n) {
  const geo = new T.PlaneGeometry(1, 1, n, n), pos = geo.attributes.position, uv = geo.attributes.uv;
  const u = { shape: { value: 0 }, signet: { value: 0 }, ink: { value: new T.Color() }, fill: { value: 0 }, side: { value: 0 }, time: { value: 0 }, measure: { value: new T.Vector4() },
    look: { value: 0 }, how: { value: new T.Vector4(1, 1, 1, 0) }, gap: { value: new T.Vector3() } };
  const mat = new T.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, side: T.DoubleSide });
  mat.forceSinglePass = true;
  const mesh = new T.Mesh(geo, mat);
  mesh.name = 'combat-mark'; mesh.userData.first = true; // look.js: before the scenery that is still on its way
  mesh.frustumCulled = false; scene.add(mesh);
  return { mesh, u, pos, uv, n };
}

export function createMarks(scene, floor) {
  // The world compiles new materials gradually. Queue a full first volley while exploring.
  const stamps = Array.from({ length: 3 }, () => stamp(scene, 14));
  for (const k of stamps) k.mesh.visible = false;
  let count = 0;
  // o: { look, power, edge, grown, fade, glow }: how the ground shows it. Without it: the big shape.
  function paint(s, t, side = 0, color = 0xff1332, progress = s?.progress || 0, o = null) {
    if (!s || !(s.range > 0) || !Number.isFinite(s.x + s.z)) return;
    const k = stamps[count] ||= stamp(scene, 14); count++;
    const { mesh, u, pos, uv, n } = k;
    const { x, z, y = s.source?.y || 0, yaw = 0, range: r, width = 1, angle = 0, inner = 0 } = s;
    const mode = kinds[s.kind] || 0;
    u.look.value = o ? LOOKS[o.look] : 0; if (o) u.how.value.set(o.power ?? 1, o.edge ?? 1, o.grown ?? 1, o.fade || 0);
    u.gap.value.set(s.gap ? turn(s.gap.yaw - yaw) : 0, s.gap?.angle || 0, s.gap?.n || 1); // a disc is laid out along the world, not along its own yaw
    mesh.visible = true; mesh.renderOrder = side ? 4 : 5;
    u.shape.value = mode; u.time.value = t; u.ink.value.set(color);
    u.signet.value = o?.glow ? 5 : s.move === 'charge' ? 1 : s.move === 'pool' ? 2 : mode === 0 ? 3 : mode === 1 ? 4 : 0;
    u.fill.value = progress; u.side.value = side; u.measure.value.set(r, width / 2, angle, inner);
    if (k.x === x && k.z === z && k.y === y && k.yaw === yaw && k.r === r && k.width === width && k.mode === mode && k.angle === angle) return;
    Object.assign(k, { x, z, y, yaw, r, width, mode, angle });
    const sx = Math.sin(yaw), sz = Math.cos(yaw), narrow = mode === 2 && angle < Math.PI;
    const wet = s.source?.boss === 'croaker' && s.source.home ? s.source.home.y + .42 : -Infinity; // PEARL CROAKER: on its water, not on the bottom of its pool
    const span = mode === 1 ? width : 2 * r * (narrow ? Math.sin(angle / 2) : 1);
    // Sampling from the origin's level stops a warning jumping to a bridge far above it.
    for (let j = 0, i = 0; j <= n; j++) for (let l = 0; l <= n; l++, i++) {
      const px = (l / n - .5) * span, pz = (mode === 1 || narrow ? j / n : j * 2 / n - 1) * r;
      const X = x + px * sz + pz * sx, Z = z - px * sx + pz * sz;
      const h = floor(X, Z, y + Math.hypot(px, pz) * .32);
      pos.setXYZ(i, X, (Number.isFinite(h) && h > y - 3.5 && !(r > 13 && h > y + 1.6) /* PERIL: a great one never climbs the rocks round the place */ ? Math.max(h, wet) : Math.max(y, wet)) + .073, Z);
      uv.setXY(i, px, pz);
    }
    pos.needsUpdate = uv.needsUpdate = true;
  }
  return {
    paint, waiting: look => stamps.some(k => look?.isWaiting?.(k.mesh)),
    start() { count = 0; },
    finish() { for (let i = count; i < stamps.length; i++) stamps[i].mesh.visible = false; },
    dispose() { for (const { mesh } of stamps) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); } stamps.length = 0; },
  };
}
