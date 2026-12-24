// The outline, arrows and advancing colour all use the same local metres as contains().
// Sample the ground only when a mark moves, and keep the rim independent of particle settings.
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
uniform int shape, signet, side;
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
  if(shape==3) edge=min(edge,d-measure.w);
  if(shape==4) edge=min(edge,length(point+vec2(0.,.62*r))-.9*r); // a crescent, its back towards the attacker
  float aa=clamp(fwidth(edge),.009,.095), width=.045+aa*.65;
  if(edge<0.) discard;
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
const kinds = { lane: 1, cone: 2, ring: 3, moon: 4 };
function stamp(scene, n) {
  const geo = new T.PlaneGeometry(1, 1, n, n), pos = geo.attributes.position, uv = geo.attributes.uv;
  const u = { shape: { value: 0 }, signet: { value: 0 }, ink: { value: new T.Color() }, fill: { value: 0 }, side: { value: 0 }, time: { value: 0 }, measure: { value: new T.Vector4() } };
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
  function paint(s, t, side = 0, color = 0xff1332, progress = s?.progress || 0) {
    if (!s || !(s.range > 0) || !Number.isFinite(s.x + s.z)) return;
    const k = stamps[count] ||= stamp(scene, 14); count++;
    const { mesh, u, pos, uv, n } = k;
    const { x, z, y = s.source?.y || 0, yaw = 0, range: r, width = 1, angle = 0, inner = 0 } = s;
    const mode = kinds[s.kind] || 0;
    mesh.visible = true; mesh.renderOrder = side ? 4 : 5;
    u.shape.value = mode; u.time.value = t; u.ink.value.set(color);
    u.signet.value = s.move === 'charge' ? 1 : s.move === 'pool' ? 2 : mode === 0 ? 3 : mode === 1 ? 4 : 0;
    u.fill.value = progress; u.side.value = side; u.measure.value.set(r, width / 2, angle, inner);
    if (k.x === x && k.z === z && k.y === y && k.yaw === yaw && k.r === r && k.width === width && k.mode === mode && k.angle === angle) return;
    Object.assign(k, { x, z, y, yaw, r, width, mode, angle });
    const sx = Math.sin(yaw), sz = Math.cos(yaw), narrow = mode === 2 && angle < Math.PI;
    const span = mode === 1 ? width : 2 * r * (narrow ? Math.sin(angle / 2) : 1);
    // Sampling from the origin's level stops a warning jumping to a bridge far above it.
    for (let j = 0, i = 0; j <= n; j++) for (let l = 0; l <= n; l++, i++) {
      const px = (l / n - .5) * span, pz = (mode === 1 || narrow ? j / n : j * 2 / n - 1) * r;
      const X = x + px * sz + pz * sx, Z = z - px * sx + pz * sz;
      const h = floor(X, Z, y + Math.hypot(px, pz) * .32);
      pos.setXYZ(i, X, (Number.isFinite(h) && h > y - 3.5 ? h : y) + .073, Z);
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
