// Glass for the long film of 55 Mirror Self (finale_55.js), all of it made here, no file to load:
//   createSelves(you, most)     many of you in one stroke: they hang on your own bones, so every one of them does exactly what you do. at(n, matrix, k), step(), hue, real, melt
//   createTwin(you)             one reflection with your real clothes and weapon. show(matrix | null)
//   createPanes(most)           tall mirrors with a round top: set(n, matrix, wide, high, open), ripple. What is behind the glass (up to `back` metres) stands in front of its dark
//   createPicture(w)            the last picture on the screen as a texture: take() in the picture that you want, stop() after it, has, map
//   createFold(P) createBreak(P, seed)   that picture folded by three mirrors, and that picture in pieces
// A copy of the screen needs no new programs on the graphics card. The best quality (light that spills) draws to a texture of its own, there the picture is drawn once more.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { whole } from '../look.js';
const { sin, cos, PI, min, max, abs, hypot } = Math, TAU = PI * 2, none = new T.Matrix4(), rnd = i => { const v = sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const val = o => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value }]));
const bones = g => { const o = new T.InstancedBufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(whole(g)); return o; };
const own = (m, ...keep) => { const g = m.geometry; for (const k of Object.keys(g.attributes)) if (!keep.includes(k)) g.deleteAttribute(k); g.setIndex(null); g.dispose(); m.material.dispose(); m.removeFromParent(); }; // what you wear yourself is never thrown away with it
const always = (m, order = 0) => { m.frustumCulled = false; m.renderOrder = order; m.layers.enableAll(); m.userData.first = true; m.userData.always = true; m.matrixAutoUpdate = false; return m; }; // frustumCulled: so echo/quiet.js lets it stand

const BODY = `#include <common>
#include <skinning_pars_vertex>
attribute vec4 m0,m1,m2,m3;attribute float aK;varying vec3 vN,vP;varying vec2 vU;varying float vK;
void main(){
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  mat4 M=mat4(m0,m1,m2,m3);vec4 w=M*(modelMatrix*vec4(transformed,1.));vP=w.xyz;vN=mat3(M)*(mat3(modelMatrix)*objectNormal);vK=aK;
  #ifdef PICTURE
  vU=uv;
  #else
  vU=vec2(0.);
  #endif
  gl_Position=projectionMatrix*viewMatrix*w;}`;
const SHINE = `uniform sampler2D map;uniform vec3 hue,sun;uniform float real,t;varying vec3 vN,vP;varying vec2 vU;varying float vK;
float h(vec3 p){return fract(sin(dot(floor(p),vec3(127.1,311.7,74.7)))*43758.5453);}
void main(){
  float a=vK,z=h(vP*9.+vec3(.0,.0,floor(a*0.)));if(z>a*1.02)discard;float edge=smoothstep(.12,0.,a-z)*step(a,.98);
  vec3 v=normalize(cameraPosition-vP),n=normalize(vN);if(dot(n,v)<0.)n=-n;
  #ifdef PICTURE
  vec3 c=texture2D(map,vU).rgb;
  #else
  vec3 c=vec3(.42,.46,.52);
  #endif
  float l=smoothstep(-.35,.95,dot(n,sun)),rim=pow(1.-max(dot(n,v),0.),2.4);c*=mix(.34,1.05,l);float g=dot(c,vec3(.3,.6,.1));
  vec3 cold=mix(vec3(g),c,.72)*.62+hue*.05;c=mix(cold,c,real);
  float band=smoothstep(.88,1.,sin(vP.y*1.7+n.x*2.4+n.z*1.6-t*2.6));c+=mix(hue,vec3(1.),.25)*(rim*mix(.62,.18,real)+band*.16*(1.-real))+mix(hue,vec3(1.),.6)*edge;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// Everything on a person that is not a line round it or the soft far figure: [mesh, does it bend]
export function worn(you) { const l = []; you.root?.traverseVisible?.(o => { if (o.isMesh && o !== you.away && !/veil|edge|line|outline/.test(o.name) && !o.isInstancedMesh && !Object.values(you).some(m => m?.userData?.edge === o) && o.material?.side !== T.BackSide && !(o.material?.isShaderMaterial && o.material.transparent)) l.push(o); }); return l; }
const self = (look, map, picture) => new T.ShaderMaterial({ uniforms: { ...look, map: { value: map } }, defines: picture ? { PICTURE: 1 } : {}, vertexShader: BODY, fragmentShader: SHINE, side: T.DoubleSide });
export function createSelves(scene, you, most = 12) {
  const attr = { m0: 4, m1: 4, m2: 4, m3: 4, aK: 1 }, parts = [], shared = {}, look = val({ hue: new T.Color(0x9cc8f0), sun: new T.Vector3(.4, .8, .4).normalize(), real: 0, t: 0 });
  for (const k in attr) { shared[k] = new T.InstancedBufferAttribute(new Float32Array(most * attr[k]), attr[k]); shared[k].setUsage(T.DynamicDrawUsage); }
  const add = (src, bent) => { const map = src.material?.map || null, g = bones(src.geometry); for (const k in attr) g.setAttribute(k, shared[k]); g.instanceCount = 0; const mat = self(look, map, map && src.geometry.attributes.uv); const m = always(bent ? new T.SkinnedMesh(g, mat) : new T.Mesh(g, mat)); if (bent) { m.bindMode = T.DetachedBindMode; m.bind(you.skeleton, none); m.boundingSphere = new T.Sphere(); } m.name = 'mirror-selves'; m.visible = false; scene.add(m); parts.push({ m, src, bent }); };
  if (you.away?.geometry && you.skeleton) { add(you.away, true); for (const o of worn(you).filter(o => !o.isSkinnedMesh && o !== you.umb && !o.morphTargetInfluences).sort((a, b) => b.geometry.attributes.position.count - a.geometry.attributes.position.count).slice(0, 2)) add(o, false); }
  let n = 0; return { look, get parts() { return parts.length; },
    at(M, k = 1) { if (n >= most || k <= .01) return; const e = M.elements; for (let c = 0; c < 4; c++) shared['m' + c].array.set([e[c * 4], e[c * 4 + 1], e[c * 4 + 2], e[c * 4 + 3]], n * 4); shared.aK.array[n++] = k; },
    step(t) { look.t.value = t; for (const k in shared) shared[k].needsUpdate = true; for (const { m, src, bent } of parts) { m.visible = n > 0; m.geometry.instanceCount = n; if (!bent) { m.matrix.copy(src.matrixWorld); m.matrixWorldNeedsUpdate = true; } } n = 0; },
    dispose() { for (const { m } of parts) own(m, ...Object.keys(attr)); parts.length = 0; } };
}
export function createTwin(scene, you) {
  const list = worn(you).slice(0, 9).map(src => { const m = always(src.isSkinnedMesh ? new T.SkinnedMesh(src.geometry, src.material) : new T.Mesh(src.geometry, src.material)); if (src.isSkinnedMesh) { m.bindMode = T.DetachedBindMode; m.bind(src.skeleton, none); m.boundingSphere = new T.Sphere(); } if (src.morphTargetInfluences) m.morphTargetInfluences = src.morphTargetInfluences; m.visible = false; m.name = 'mirror-twin'; scene.add(m); return { m, src }; });
  return { show(M) { for (const { m, src } of list) { m.visible = !!M; if (!M) continue; m.material = src.material; if (src.isSkinnedMesh) m.matrix.copy(M); else m.matrix.multiplyMatrices(M, src.matrixWorld); m.matrixWorldNeedsUpdate = true; } }, dispose() { for (const { m } of list) m.removeFromParent(); list.length = 0; } };
}
// The mirror image in a flat glass through p that looks along n.
export function mirror(p, n, out = new T.Matrix4()) { const d = 2 * p.dot(n), { x, y, z } = n; return out.set(1 - 2 * x * x, -2 * x * y, -2 * x * z, d * x, -2 * x * y, 1 - 2 * y * y, -2 * y * z, d * y, -2 * x * z, -2 * y * z, 1 - 2 * z * z, d * z, 0, 0, 0, 1); }

const ARCH = `varying vec2 vQ;varying vec3 vS;varying float vI;float arch(vec2 p){float w=vS.x*.5,y=vS.y-w;return p.y<y?abs(p.x)-w:length(p-vec2(0.,y))-w;}`;
const GLASS = back => `attribute vec4 m0,m1,m2,m3;attribute vec3 aS;varying vec2 vQ;varying vec3 vS;varying float vI;uniform float back;void main(){vS=aS;vQ=vec2(position.x*(aS.x+.6),position.y*(aS.y+.4)-.02);vI=float(gl_InstanceID);vec4 v=viewMatrix*(mat4(m0,m1,m2,m3)*vec4(vQ,0.,1.));gl_Position=projectionMatrix*v;${back ? 'vec4 f=projectionMatrix*vec4(v.xyz*(1.+back/max(.1,length(v.xyz))),1.);gl_Position.z=f.z/f.w*gl_Position.w;' : ''}}`;
export function createPanes(scene, most = 8) {
  const attr = { m0: 4, m1: 4, m2: 4, m3: 4, aS: 3 }, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1).translate(0, .5, 0); g.setAttribute('position', q.attributes.position); g.setIndex(q.index); for (const k in attr) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(most * attr[k]), attr[k]).setUsage(T.DynamicDrawUsage)); g.instanceCount = 0;
  const look = val({ hue: new T.Color(0x9cc8f0), t: 0, back: 3, k: 1, rip: new T.Vector3(0, 1.3, -9) }), mat = (back, frag, more) => new T.ShaderMaterial({ uniforms: look, vertexShader: GLASS(back), fragmentShader: `uniform vec3 hue,rip;uniform float t,k;${ARCH}${frag}`, side: T.DoubleSide, transparent: true, depthWrite: false, toneMapped: false, ...more });
  const dark = always(new T.Mesh(g, mat(true, `void main(){float d=arch(vQ);if(d>0.||vQ.y<0.||vQ.y>vS.z*vS.y*1.02)discard;float y=vQ.y/vS.y,w=.5+.5*sin(vQ.x*2.2/vS.x+y*5.+t*.8+vI)*sin(y*9.-t*.5+vI*2.);vec3 c=mix(vec3(.20,.27,.36),vec3(.035,.055,.10),smoothstep(0.,.75,y));c+=hue*(.05+.10*w)*(1.-y*.6)+hue*.35*smoothstep(-.35,0.,d/vS.x*3.);gl_FragColor=vec4(c,k*smoothstep(0.,.05,vS.z));
    #include <colorspace_fragment>
    }`)), 2), sheen = always(new T.Mesh(g, mat(false, `void main(){float d=arch(vQ),s=vS.x,e=abs(d)/s*(s<3.?2.6:1.3),top=vS.z*vS.y;if(vQ.y<0.||vQ.y>top*1.02||d>.12*s)discard;float line=smoothstep(.022,.006,e)+.4*exp(-e*22.),in_=step(d,0.);float a=vQ.x*.8+vQ.y*.55,m=mod(a/s-t*.55-vI*.37,3.2),run=in_*(smoothstep(.16,.0,abs(m-.4))*.30+smoothstep(.05,.0,abs(m-.68))*.35);
    float r=length(vQ-rip.xy),q=rip.z,ring=in_*step(0.,q)*exp(-q*1.8)*(smoothstep(.10,0.,abs(r-q*2.2))+.7*smoothstep(.07,0.,abs(r-q*1.5))+.5*smoothstep(.05,0.,abs(r-q*.9)));float grow=smoothstep(.10*s,0.,abs(vQ.y-top))*step(vS.z,.99)*step(d,.02*s);
    vec3 c=mix(hue,vec3(1.),.45)*(line+run)+vec3(.85,.95,1.)*(ring+grow*1.4);gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    float o=min(1.,line+run*.7+ring+grow)*k;gl_FragColor=vec4(gl_FragColor.rgb*k,o*.5);}`, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })), 5); let n = 0;
  for (const m of [dark, sheen]) { m.visible = false; m.name = 'mirror-pane'; scene.add(m); }
  return { look, at(M, wide, high, open) { if (n >= most || open <= .001) return; const e = M.elements; for (let c = 0; c < 4; c++) g.attributes['m' + c].array.set([e[c * 4], e[c * 4 + 1], e[c * 4 + 2], e[c * 4 + 3]], n * 4); g.attributes.aS.array.set([wide, high, open], n * 3); n++; },
    step(t) { look.t.value = t; for (const k in attr) g.attributes[k].needsUpdate = true; dark.visible = sheen.visible = n > 0; g.instanceCount = n; n = 0; }, dispose() { q.dispose(); g.dispose(); for (const m of [dark, sheen]) { m.material.dispose(); m.removeFromParent(); } } };
}

export function createPicture(w) {
  const size = new T.Vector2(), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(9), 3)); let map = null, rt = null, post = null, want = false;
  const P = { raw: true, has: false, map: { value: null }, take() { const R = w.renderer; if (!R) return; if (post && R.render && !P.busy) { R.getDrawingBufferSize(size); rt ||= new T.WebGLRenderTarget(size.x, size.y, { type: T.HalfFloatType, generateMipmaps: false }); if (rt.width !== size.x || rt.height !== size.y) rt.setSize(size.x, size.y); const was = R.getRenderTarget(); P.busy = true; try { R.setRenderTarget(rt); R.render(w.scene, w.camera); } finally { R.setRenderTarget(was); P.busy = false; } P.raw = false; P.has = true; P.map.value = rt.texture; } else want = true; }, stop() { want = false; },
    dispose() { eye.removeFromParent(); g.dispose(); eye.material.dispose(); map?.dispose(); rt?.dispose(); P.map.value = null; P.has = false; } };
  const eye = always(new T.Mesh(g, new T.ShaderMaterial({ colorWrite: false, depthWrite: false, depthTest: false, transparent: true })), 99); eye.name = 'mirror-eye'; // the last thing drawn: after it the picture is complete
  eye.onAfterRender = (R, _, lens) => { if (P.busy || !(lens.layers.mask & 1)) return; /* now and then only the far-away layer is drawn on its own: a black picture */ post = !!R.getRenderTarget(); if (!want || post) return; want = false; R.getDrawingBufferSize(size); if (!map || map.image.width !== size.x || map.image.height !== size.y) { map?.dispose(); map = new T.FramebufferTexture(size.x, size.y); map.minFilter = map.magFilter = T.LinearFilter; } R.copyFramebufferToTexture(map); P.raw = P.has = true; P.map.value = map; };
  w.scene.add(eye); return P;
}
const END = `if(raw<.5){
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
const flat = (P, more, vertexShader, fragmentShader) => new T.ShaderMaterial({ uniforms: { map: P.map, raw: { value: 1 }, has: { value: 0 }, wide: { value: 2 }, hue: { value: new T.Color(0x9cc8f0) }, ...val(more) }, vertexShader, fragmentShader: `uniform sampler2D map;uniform float raw,has,wide;uniform vec3 hue;${fragmentShader}`, transparent: true, depthTest: false, depthWrite: false });
const tell = (m, P, w) => { const u = m.material.uniforms; u.raw.value = P.raw ? 1 : 0; u.has.value = P.has ? 1 : 0; u.wide.value = w.camera.aspect; return u; };
// Three mirrors in a triangle, as in the toy: whatever lies outside is folded back until it is inside. zoom .5: only the picture itself.
export function createFold(P, w) {
  const m = always(new T.Mesh(new T.PlaneGeometry(2, 2), flat(P, { t: 0, zoom: .5, turn: 0, k: 1, mid: new T.Vector2(.5, .5) }, 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,.0,1.);}', `varying vec2 v;uniform float t,zoom,turn,k;uniform vec2 mid;
  void main(){vec2 p=v*vec2(wide,1.)*zoom;float c=cos(turn),s=sin(turn),R=.62,odd=0.,near=9.;p=mat2(c,s,-s,c)*p;
    for(int i=0;i<9;i++){float a=float(i)*2.0943951+1.5707963;vec2 n=vec2(cos(a),sin(a));float d=dot(p,n)-R;if(d>0.){p-=2.*d*n;odd+=1.;}}
    for(int i=0;i<3;i++){float a=float(i)*2.0943951+1.5707963;near=min(near,abs(dot(p,vec2(cos(a),sin(a)))-R));}
    vec2 q=mat2(c,-s,s,c)*p;vec2 uv=mid+q/vec2(wide,1.)*.5;uv=1.-abs(1.-mod(uv,2.));vec3 o=mix(mix(vec3(.05,.09,.16),vec3(.5,.7,.9),.5+.5*sin(q.x*9.+t)*sin(q.y*7.-t)),texture2D(map,uv).rgb,has);
    float l=length(v*vec2(wide,1.));o*=1.-.10*mod(odd,2.);o=mix(o,o*(hue*.7+.55),.35*k);o+=mix(hue,vec3(1.),.5)*(smoothstep(.012*zoom,.002*zoom,near)*.55+.16*exp(-near*14.))*k;o+=vec3(1.,.98,.94)*exp(-l*4.5)*.55*k;gl_FragColor=vec4(o,1.);${END}}`)), -8); m.material.transparent = false; /* before everything that flies in front of it */ m.name = 'mirror-fold'; m.visible = false;
  return { m, set(o) { const u = tell(m, P, w); for (const k in o) u[k].value = o[k]; m.visible = true; }, dispose() { m.geometry.dispose(); m.material.dispose(); m.removeFromParent(); } };
}
// The picture is a sheet of glass before the lens. A blow at `hit` (x, y: -1..1) runs through it, and then the pieces come loose, those near the blow first.
export function pieces(seed = 1, hit = [.12, .02]) {
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); /* cut a hollow one along the side that stays inside */
  const rings = [0, .13, .32, .62, 1.05, 1.7, 3.4], M = 13, pos = [], mid = [], edge = [], row = [], pt = (r, s) => { const j = ((s % M) + M) % M, a = (j + .5 * (r % 2) + (r && r < 6 ? (rnd(seed + r * 31 + j) - .5) * .75 : 0)) / M * TAU, l = rings[r] * (r && r < 6 ? .8 + .4 * rnd(seed + r * 17 + j * 3) : 1); return [hit[0] + cos(a) * l, hit[1] + sin(a) * l]; };
  const put = c => { const x = c.reduce((s, q) => s + q[0], 0) / c.length, y = c.reduce((s, q) => s + q[1], 0) / c.length, z = rnd(seed + x * 7 + y * 13); for (let i = 0; i < c.length; i++) { const a = c[i], b = c[(i + 1) % c.length], h = abs((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / (hypot(b[0] - a[0], b[1] - a[1]) || 1); pos.push(...a, 0, ...b, 0, x, y, 0); edge.push(0, 0, h); for (let k = 0; k < 3; k++) mid.push(x, y, z); } row.push([x, y]); };
  for (let r = 0; r < 6; r++) for (let s = 0; s < M; s++) { const a = pt(r, s), b = pt(r, s + 1), c = pt(r + 1, s + 1), d = pt(r + 1, s); if (!r) put([a, c, d]); else if (turn(a, b, d) * turn(b, c, d) > 0 && (rnd(seed + r * 5 + s) < .5 || turn(a, b, c) * turn(a, c, d) < 0)) { put([a, b, d]); put([b, c, d]); } else { put([a, b, c]); put([a, c, d]); } } return { pos, mid, edge, count: row.length };
}
export function createBreak(P, w, seed = 1, hit = [.12, .02]) {
  const p = pieces(seed, hit), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p.pos, 3)); g.setAttribute('aM', new T.Float32BufferAttribute(p.mid, 3)); g.setAttribute('aE', new T.Float32BufferAttribute(p.edge, 1));
  const m = always(new T.Mesh(g, flat(P, { crack: 0, fly: 0, hit: new T.Vector2(...hit) }, `attribute vec3 aM;attribute float aE;uniform float wide,crack,fly;uniform vec2 hit;varying vec2 vU,vA;varying float vE,vL,vF;
    mat3 rot(vec3 a,float r){float c=cos(r),s=sin(r);return mat3(c+a.x*a.x*(1.-c),a.y*a.x*(1.-c)+a.z*s,a.z*a.x*(1.-c)-a.y*s,a.x*a.y*(1.-c)-a.z*s,c+a.y*a.y*(1.-c),a.z*a.y*(1.-c)+a.x*s,a.x*a.z*(1.-c)+a.y*s,a.y*a.z*(1.-c)-a.x*s,c+a.z*a.z*(1.-c));}
    void main(){vec2 c=aM.xy,d=c-hit;float r=length(d),q=max(0.,fly-r*.13-aM.z*.10),z=aM.z;vec3 ax=normalize(vec3(sin(z*40.),cos(z*57.),.5*sin(z*91.)));float a=q*(2.+5.*fract(z*7.3));vec3 l=rot(ax,a)*vec3(position.xy-c,0.);vA=position.xy;vE=aE;vF=q;float sh=smoothstep(r,r+.1,crack*4.);
      vL=.5+.5*sin(z*50.+a*2.);vec2 u=position.xy+sh*(vec2(fract(z*13.),fract(z*29.))-.5)*.05;vU=u/vec2(wide,1.)*.5+.5;vec3 o=vec3(c,0.)+l+vec3(d*q*(.5+z*.9),0.)+vec3(0.,q*.5-q*q*2.3,q*(.25+1.1*fract(z*3.7)));float e=1.7/max(.2,1.7-o.z);gl_Position=vec4(o.xy/vec2(wide,1.)*e,0.,1.);}`,
  `uniform float crack,fly;uniform vec2 hit;varying vec2 vU,vA;varying float vE,vL,vF;void main(){float r=length(vA-hit),on=smoothstep(0.,.06,crack*4.-r);vec2 uv=clamp(vU,.002,.998);vec3 o=mix(mix(vec3(.10,.17,.28),vec3(.6,.75,.9),vL),texture2D(map,uv).rgb,has);if(gl_FrontFacing)o=mix(o,hue*.6+.25,.55);
    o*=mix(1.,.80+.42*vL,on);float line=smoothstep(.008,.002,vE),soft=exp(-vE*60.);o+=on*(vec3(.95,.99,1.)*line*.9+mix(hue,vec3(1.),.4)*soft*.28);o+=vec3(1.)*pow(vL,14.)*min(1.,vF*5.)*.2;gl_FragColor=vec4(o,smoothstep(1.5,1.1,vF));${END}}`)), 98); m.material.side = T.DoubleSide; m.name = 'mirror-break'; m.visible = false;
  return { m, count: p.count, set(crack, fly) { const u = tell(m, P, w); u.crack.value = crack; u.fly.value = fly; m.visible = true; }, dispose() { g.dispose(); m.material.dispose(); m.removeFromParent(); } };
}
// All the paint of the film on its own, for the film that makes it ready during the fight (finale_55.js, finale_spare.js). You bend and have a picture; what you carry has neither, and not everything of it has normals: that decides which program it is
export function glassPaints() {
  const l = [], scene = { add: (...m) => l.push(...m) }, w = { scene }, A = { position: 3, normal: 3, uv: 2, skinIndex: 4, skinWeight: 4, m0: 4, m1: 4, m2: 4, m3: 4, aK: 1 }, shape = (...no) => { const g = new T.BufferGeometry(); for (const k in A) if (!no.includes(k)) g.setAttribute(k, new T.BufferAttribute(new Float32Array(A[k] * 3), A[k])); return g; };
  const P = createPicture(w); createPanes(scene, 1); l.push(createFold(P, w).m, createBreak(P, w).m, new T.SkinnedMesh(shape(), self({}, null, true)), new T.Mesh(shape('uv', 'skinIndex', 'skinWeight'), self({}, null, false)), new T.Mesh(shape('normal', 'uv', 'skinIndex', 'skinWeight'), self({}, null, false))); return l;
}
