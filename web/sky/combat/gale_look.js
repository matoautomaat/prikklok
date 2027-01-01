// What Heart of the Gale (67) is painted with, in a fight (view_gale.js) as in its film (finale_67.js): wind you can see by what it carries.
//   dome()           a shell of pale air: clear in the middle, bright at its edge, fine lines of wind over it          .set(x, y, z, radius, k)
//   drift(kind, n)   many small things in one stroke: 'leaf' lies about, is breathed in round you, flies off and comes down again · 'drop' water, the same · 'stone' trembles, is thrown, falls and lies still
//                    · 'chip' what breaks off a giant: nothing until the wind is there, then away from you       .lay(ground, reach) gives each its place · .near(radius, tall) for chips
//   wall()           the dust that runs over the ground with the edge of the dome                                    .set(x, y, z, radius, high, k)
//   ribbons(n)       long strokes of wind: in, turning round you, and out again
// Everything is worked out on the graphics card from a few numbers, so it is the same at every frame rate and nothing is made while it plays:
//   wide 0..1 how far out the leaves are carried
//   g 0..1 how far you have breathed in · b seconds since it burst (below 0: not yet) · t seconds · k how much there is of it · at the ground under your feet · front metres a second of the edge.
// The light is that of the land (look.U), so at night the leaves are dark too. Only original shapes; no picture is fetched.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { noise } from './spell_kit.js';
const { sin, cos, PI, max } = Math, TAU = PI * 2, C = h => new T.Color(h), val = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));
export const JADE = 0x8fdcc0, PALE = 0xf2fff8, DEEP = 0x2f8f78, DUST = 0xcdbf9f;
const day = L => ({ skS: L?.skyless ? { value: C('#fff') } : L?.sunCol || { value: C('#fff1d8') }, skU: L?.up || { value: C('#acd0ff') }, skD: L?.down || { value: C('#aab890') }, skW: L?.sunDir || { value: new T.Vector3(.4, .7, .4).normalize() } });
const LIGHT = 'uniform vec3 skS,skU,skD,skW;vec3 lit(vec3 c,vec3 N){return c*(mix(skD,skU,N.y*.5+.5)*.62+skS*max(0.,dot(N,skW))*.85);}';
const RND = `float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const END = '\n#include <colorspace_fragment>\n}';
const thing = (geo, mat, order = 0) => { const m = new T.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; m.userData.first = true; m.castShadow = m.receiveShadow = false; return m; };
const part = (mesh, more) => ({ mesh, U: mesh.material.uniforms, ...more, dispose() { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); } });

// ------------------------------------------------------------ the dome
const domePaint = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, uniforms: val({ t: 0, k: 0, thin: 1, hue: C(JADE), deep: C(DEEP) }),
  vertexShader: 'varying vec3 vP,vN,vW;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `varying vec3 vP,vN,vW;uniform float t,k,thin;uniform vec3 hue,deep;${RND}void main(){vec3 E=normalize(cameraPosition-vW);float f=1.-abs(dot(normalize(vN),E)),w=vP.y*3.-t*2.2;vec3 q=vec3(vP.x*cos(w*.35)-vP.z*sin(w*.35),vP.y,vP.x*sin(w*.35)+vP.z*cos(w*.35));
    float n=n3(q*vec3(2.2,7.,2.2)+vec3(0.,-t*1.6,0.)),m=n3(q*vec3(5.,19.,5.)+vec3(3.,-t*3.,1.)),line=smoothstep(.60,.78,n*.62+m*.38),edge=pow(f,2.6),foot=exp(-max(vP.y,0.)*7.)*.35;
    float a=k*clamp(edge*(.75+.35*n)+line*(.10+.34*f)*thin+foot*(.4+.6*n)+.035,0.,.96);vec3 c=mix(mix(deep,hue,clamp(.35+f+line*.4,0.,1.)),vec3(.95,1.,.975),clamp(edge*.95+line*.55*f+foot*.5,0.,1.));gl_FragColor=vec4(c,a);${END}` });
export function dome(low) { const m = thing(new T.SphereGeometry(1, low ? 36 : 56, low ? 20 : 30), domePaint(), 6); m.visible = false; return part(m, { set(x, y, z, r, k, t) { m.visible = k > .01 && r > .01; m.position.set(x, y, z); m.scale.setScalar(max(.01, r)); m.material.uniforms.k.value = k; m.material.uniforms.t.value = t; } }); }

// ------------------------------------------------------------ the wall of dust
const wallPaint = L => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, uniforms: { ...val({ t: 0, k: 0, r: 1, high: 1, hue: C(DUST) }), ...day(L) },
  vertexShader: `uniform float t,r,high;varying vec2 vU;varying vec3 vP;${RND}void main(){float a=position.x,h=position.y,w=n3(vec3(sin(a)*3.,cos(a)*3.,t*.9));vU=vec2(a,h);float R=r+(h*h*.55-h*.35)*high+(w-.5)*high*.5;vP=vec3(sin(a)*R,h*high*(.55+.9*w)-.12,cos(a)*R);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`,
  fragmentShader: `uniform float t,k;uniform vec3 hue;varying vec2 vU;varying vec3 vP;${RND}${LIGHT}void main(){float n=n3(vP*vec3(.9,1.3,.9)+vec3(0.,-t*1.1,0.))*.6+n3(vP*vec3(2.3,2.9,2.3)+vec3(t*.7,-t*2.,0.))*.4,a=smoothstep(.22,.68,n+.30-vU.y*.62)*smoothstep(1.,.55,vU.y)*smoothstep(0.,.10,vU.y);vec3 c=lit(hue,normalize(vec3(n-.5,.8,.3)))*(.75+.6*n);gl_FragColor=vec4(c,a*k*.82);${END}` });
export function wall(low, L) { const A = low ? 40 : 64, g = new T.BufferGeometry(), p = [], ix = []; for (let i = 0; i <= A; i++) for (let j = 0; j < 4; j++) p.push(i / A * TAU, j / 3, 0); for (let i = 0; i < A; i++) for (let j = 0; j < 3; j++) { const q = i * 4 + j; ix.push(q, q + 4, q + 1, q + 1, q + 4, q + 5); } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  const m = thing(g, wallPaint(L), 4); m.visible = false; return part(m, { set(x, y, z, r, high, k, t) { m.visible = k > .01; m.position.set(x, y, z); const U = m.material.uniforms; U.r.value = r; U.high.value = high; U.k.value = k; U.t.value = t; } }); }

// ------------------------------------------------------------ strokes of wind
const ribbonPaint = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, uniforms: val({ t: 0, g: 0, b: -1, k: 0, far: 9, hue: C(JADE), at: new T.Vector3(), low: 1.15 }),
  vertexShader: `attribute vec4 A;uniform float t,g,b,far,low;uniform vec3 at;varying vec3 vK;
    vec3 way(float u){float s=A.x,z=A.y;if(b<0.){float q=fract(t*(.34+.22*z)+s)*1.35-u*.38;float e=clamp(q,0.,1.),r=mix(far*(.55+.45*z),.34,e*(2.-e)),a=s*6.283+z*9.+e*e*4.6;return at+vec3(sin(a)*r,mix(.25+2.6*z*z,low,e*e)+.25*sin(e*7.+s*9.),cos(a)*r);}
      float q=clamp(b*(1.5+.8*z)-u*.42,0.,1.35),r=.5+far*1.25*q,a=s*6.283+z*9.+q*.55;return at+vec3(sin(a)*r,low*(1.-.5*q)+z*2.6*q*(1.15-.5*q),cos(a)*r);}
    void main(){float u=position.x;vec3 p=way(u),d=way(u-.03)-p;vec4 v=viewMatrix*vec4(p,1.);vec3 D=(viewMatrix*vec4(d,0.)).xyz,S=normalize(cross(D,v.xyz)+vec3(1e-5));float q=b<0.?fract(t*(.34+.22*A.y)+A.x)*1.35-u*.38:clamp(b*(1.5+.8*A.y)-u*.42,0.,1.35);float on=b<0.?smoothstep(0.,.18,q)*smoothstep(1.,.82,q)*g:smoothstep(0.,.05,q)*smoothstep(1.3,.55,q);vK=vec3(u,position.y,on);v.xyz+=S*position.y*(.035+.05*A.y)*(b<0.?1.:1.7);gl_Position=projectionMatrix*v;}`,
  fragmentShader: `uniform float k;uniform vec3 hue;varying vec3 vK;void main(){float e=1.-abs(vK.y),a=smoothstep(0.,.55,e)*smoothstep(1.,.25,vK.x)*smoothstep(0.,.06,vK.x)*vK.z*k;gl_FragColor=vec4(mix(hue,vec3(1.),e*.75),a*.85);${END}` });
export function ribbons(n) { const g = new T.InstancedBufferGeometry(), S = 20, p = [], ix = []; for (let i = 0; i <= S; i++) p.push(i / S, -1, 0, i / S, 1, 0); for (let i = 0; i < S; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.instanceCount = n;
  g.setAttribute('A', new T.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => noise(i * 1.37 + 5)), 4)); const m = thing(g, ribbonPaint(), 5); m.visible = false; return part(m); }

// ------------------------------------------------------------ leaves, drops, stones
const WAY = {
  leaf: `float q=smoothstep(s*.45,s*.45+.55,g);r=mix(A.y,.5+1.1*s2,q*q*(1.6-.6*q));a=A.x+q*q*(3.2+2.*s)+t*g*(.5+.5*s2)*q;p.y=mix(A.z+.05,.45+1.5*s2,q)+.9*sin(q*3.14)*s+.06*sin(t*2.+s*40.)*q;turn=q*(5.+6.*s)+t*1.4*q;
    if(c>0.){float e=1.-exp(-c*1.9);r+=wide*B.y*e/1.9;a+=e*(s-.5)*.5;float up=p.y+(3.+6.5*s2)*(1.-exp(-c*1.5))/1.5-(.55+.5*s)*max(0.,c-.35)*min(1.,c);up+=.16*sin(c*3.1+s*30.);float lie=B.x+.05;float air=smoothstep(0.,.5,up-lie);p.y=max(up,lie);turn+=(1.-exp(-c*.9))*14.*(s+.3);tip=air;}`,
  drop: `float q=smoothstep(s*.4,s*.4+.6,g);r=mix(A.y,1.9+.9*s2,q);a=A.x+q*1.6;p.y=mix(A.z-.1,.35+2.1*s,q)+.04*sin(t*1.7+s*50.)*q;big=q;if(c>0.){r+=B.y*(1.-exp(-c*2.4))/2.4;p.y+=(1.5+4.*s2)*c-4.2*c*c*step(0.,c);if(p.y<B.x)big=0.;}`,
  stone: `r=A.y*(1.-.12*g*s);a=A.x;float up=g*g*(.10+.75*s*s);p.y=A.z+.02+up+.03*sin(t*31.+s*60.)*g;turn=g*g*(s-.5)*2.5;if(c>0.){float v=2.2+6.5*s2,y0=p.y,T0=(v+sqrt(v*v+19.6*max(0.,y0-B.x)))/9.8,e=min(c,T0);r+=B.y*.85*(1.-exp(-e*.8))/.8;p.y=max(B.x,y0+v*e-4.9*e*e);turn+=e*(5.+7.*s);}`,
  chip: `big=step(0.,c);r=0.;a=0.;vec3 from=vec3(sin(A.x)*A.y,A.z,cos(A.x)*A.y);float v=1.5+5.5*s2,T0=(v+sqrt(v*v+19.6*max(0.,A.z-B.x)))/9.8,e=clamp(c,0.,T0);vec3 side=normalize(from*vec3(1.,0.,1.)+vec3(1e-4));p=from+(way*(1.+4.*s)+side*(2.5+6.*s2))*e*.7*B.y;p.y=max(B.x+.02,A.z+v*e-4.9*e*e);turn=e*(4.+8.*s);`,
};
const SHAPE = { // a small thing of its own each: no more corners than it needs
  leaf() { const p = [], W = [0, .30, .36, .22, 0], Y = [-.5, -.22, .08, .34, .56], Z = [.06, 0, -.02, .02, .10]; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const a = [0, Y[i], Z[i]], b = [s * W[i], Y[i], Z[i] + W[i] * .35], c = [0, Y[i + 1], Z[i + 1]], d = [s * W[i + 1], Y[i + 1], Z[i + 1] + W[i + 1] * .35]; if (i) p.push(...a, ...b, ...d); if (i < 3) p.push(...a, ...d, ...c); else p.push(...a, ...b, ...c); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; },
  drop: () => new T.OctahedronGeometry(.5, 1),
  stone() { const g = new T.IcosahedronGeometry(.5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = .72 + .5 * noise(Math.round(p.getX(i) * 50) * 1.3 + Math.round(p.getY(i) * 50) * 7.1 + Math.round(p.getZ(i) * 50) * 3.7); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .8, p.getZ(i) * k); } g.computeVertexNormals(); return g; } };
SHAPE.chip = () => { const g = new T.BoxGeometry(1, .34, .8).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = noise(Math.sign(x) * 3 + Math.sign(y) * 5 + Math.sign(z) * 11 + 20); p.setXYZ(i, x * (.55 + .6 * q), y * (.7 + .5 * q), z * (.5 + .7 * noise(q * 9))); } g.computeVertexNormals(); return g; };
const HUES = { leaf: [0x6fae4e, 0xa8c85a, 0xd9a441, 0x4f9a6b, 0xe8d9a0], drop: [0xd8f6ff, 0xb4e8f4, 0xffffff], stone: [0x8b8475, 0x6f6a62, 0xa59c88], chip: [0x9a958b, 0x6b6862, 0xc4bdae] }, BIG = { leaf: .17, drop: .042, stone: .24, chip: .42 };
const driftPaint = (kind, L) => new T.ShaderMaterial({ side: kind === 'leaf' ? T.DoubleSide : T.FrontSide, toneMapped: false, uniforms: { ...val({ t: 0, g: 0, b: -1, k: 1, front: 36, size: BIG[kind], wide: 1, at: new T.Vector3(), way: new T.Vector3(0, 0, 1), dirt: 0 }), ...day(L) },
  vertexShader: `attribute vec4 A,B;attribute vec3 hue;uniform float t,g,b,k,front,size,wide;uniform vec3 at,way;varying vec3 vN,vC,vE;mat3 rot(vec3 u,float a){float c=cos(a),s=sin(a);vec3 o=u*(1.-c);return mat3(o.x*u+vec3(c,u.z*s,-u.y*s),o.y*u+vec3(-u.z*s,c,u.x*s),o.z*u+vec3(u.y*s,-u.x*s,c));}
    void main(){float s=A.w,s2=B.w,r=0.,a=0.,turn=0.,tip=1.,big=1.,c=b<0.?-1.:b-${kind === 'chip' ? '.05*s' : 'mix(A.y,.9,g)/front'};vec3 p=vec3(0.);${WAY[kind]}${kind === 'chip' ? '' : 'p.x=sin(a)*r;p.z=cos(a)*r;'}
      vec3 u=normalize(vec3(s-.5,s2-.4,fract(s*7.31)-.5)+1e-3);mat3 R=rot(u,turn+s*6.283);${kind === 'leaf' ? 'if(g<.02&&b<0.)R=rot(vec3(0.,1.,0.),s*6.283)*rot(vec3(1.,0.,0.),1.45);else if(tip<1.)R=rot(vec3(0.,1.,0.),s*6.283+turn*tip)*rot(vec3(1.,0.,0.),mix(1.45,1.45+turn*.3,tip));' : ''}
      vec3 o=position*size*B.z*big*k${kind === 'drop' ? '*(c>0.?vec3(.7,1.9,.7):vec3(1.))' : ''};vec4 w=vec4(at+p+${kind === 'drop' ? 'o' : 'R*o'},1.);vN=${kind === 'drop' ? 'normal' : 'R*normal'};vC=hue;vE=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `varying vec3 vN,vC,vE;${LIGHT}void main(){vec3 N=normalize(vN),E=normalize(vE);${kind === 'leaf' ? 'if(dot(N,E)<0.)N=-N;' : ''}vec3 c=lit(vC,N);${kind === 'drop' ? 'float f=1.-max(0.,dot(N,E));c=c*.75+skU*f*.5+vec3(1.)*pow(max(0.,dot(N,normalize(skW+E))),24.)*.9;' : ''}gl_FragColor=vec4(c,1.);${END}` });
export function drift(kind, n, L, hues = HUES[kind]) {
  const geo = SHAPE[kind](), g = new T.InstancedBufferGeometry(); for (const k in geo.attributes) if (k !== 'uv') g.setAttribute(k, geo.attributes[k]); g.index = geo.index; g.instanceCount = n; const A = new Float32Array(n * 4), B = new Float32Array(n * 4), H = new Float32Array(n * 3), c = C(0), r = (i, q) => noise(i * 3.17 + q * 17.3 + kind.length * 5);
  for (let i = 0; i < n; i++) { A[i * 4] = i * 2.39996 + r(i, 1) * .6; A[i * 4 + 1] = .9 + 8 * Math.sqrt(r(i, 2)); A[i * 4 + 3] = r(i, 3); B[i * 4 + 1] = 8 + 15 * r(i, 4); B[i * 4 + 2] = .6 + .9 * r(i, 5) ** 2; B[i * 4 + 3] = r(i, 6); c.set(hues[Math.floor(r(i, 7) * hues.length) % hues.length]).multiplyScalar(.85 + .3 * r(i, 8)).toArray(H, i * 3); }
  const a = new T.InstancedBufferAttribute(A, 4), b = new T.InstancedBufferAttribute(B, 4); g.setAttribute('A', a); g.setAttribute('B', b); g.setAttribute('hue', new T.InstancedBufferAttribute(H, 3)); const m = thing(g, driftPaint(kind, L)); m.visible = false;
  return part(m, {
    // ground(dx, dz) -> how much higher or lower the floor is there than under your feet. What would come down where there is no floor comes down beside you
    lay(ground = () => 0, reach = 9) { const y = (x, z) => { const q = ground(x, z); return Number.isFinite(q) ? max(-3, Math.min(3, q)) : 0; }, drag = { leaf: 1.9, drop: 2.4, stone: 1 }[kind]; for (let i = 0; i < n; i++) { const w = A[i * 4], R = A[i * 4 + 1] = .9 + (reach - .9) * Math.sqrt(r(i, 2)), end = (kind === 'stone' ? R : 1) + B[i * 4 + 1] * .9 / drag; A[i * 4 + 2] = y(sin(w) * R, cos(w) * R); B[i * 4] = y(sin(w) * end, cos(w) * end); } a.needsUpdate = b.needsUpdate = true; },
    dye(l = HUES[kind]) { for (let i = 0; i < n; i++) c.set(l[i % l.length]).multiplyScalar(1.5 + .6 * r(i, 8)).toArray(H, i * 3); g.attributes.hue.needsUpdate = true; },
    near(radius, tall, big = 1) { for (let i = 0; i < n; i++) { A[i * 4] = r(i, 1) * TAU; A[i * 4 + 1] = radius * (.45 + .55 * r(i, 2)); A[i * 4 + 2] = tall * (.15 + .8 * r(i, 9)); B[i * 4] = 0; B[i * 4 + 1] = .7 + .6 * r(i, 4); B[i * 4 + 2] = (.35 + 1.1 * r(i, 5) ** 2) * big; } a.needsUpdate = b.needsUpdate = true; },
  });
}
// what a giant is made of, as it flies off it (the colours of finale_pieces.js, here in short): stone, bark, shell or plates
export const CRUST = { krakel: [0x5f7f78, 0x3c4f52, 0x9fb5a4], holle: [0x7f8ba6, 0x39415a, 0xcfd8ea], skerrok: [0x6d7a6a, 0x3f4a48, 0xb9b59a], empress: [0x2a2836, 0x3f8f74, 0xcfc6b4], uninvited: [0x8b8496, 0x5b4a63, 0xc9c3d6], ashyoke: [0x4a4446, 0x8d3b2c, 0xa08a6a], knell: [0x7a6238, 0x4a3b28, 0xc79a52], ozmarel: [0xd9c79a, 0x8a5a34, 0xefe2c0], vhorrak: [0x7b4a34, 0x3a2a26, 0xb9774a] };
// Stand-ins that carry the same paint, made unseen before the film (finale_spare.js)
export const galePaints = L => { const g = new T.PlaneGeometry(1, 1); return [new T.Mesh(g, domePaint()), new T.Mesh(g, wallPaint(L)), new T.Mesh(g, ribbonPaint()), ...['leaf', 'drop', 'stone', 'chip'].map(k => new T.Mesh(g, driftPaint(k, L)))]; };
