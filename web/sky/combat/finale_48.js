// 48 TIDE DRAGON, the long film: THE SEA HANGS OVER US. One drop falls upwards from your blade, the sky takes it as water takes a drop, and turns into the under side of a sea.
// Something swims in it. The sea sags over the giant like one drop that will not fall, an eye opens in it, nothing sounds; then it tears and the whole sea comes down as a dragon.
// Afterwards the water lies still as glass and it swims on, only there, under your feet. How a film is made: finale.js.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { wave, air, grain, fall } from './sound_wave.js';
import { paint } from './own_paint.js'; import { keeper } from './finale_spare.js';
const { sin, cos, exp, min, max, abs, PI, pow, hypot } = Math, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = x => min(1, max(0, x)), mix = (a, b, k) => a + (b - a) * k, smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
// a character's own colour is light all through; a sea is dark. So only what shines of it takes that colour
const sea = q => q && [0x020a1e, 0x0a3478, 0x2f78d0, q[3], q[4]], skinOf = q => q && [0x061434, 0x1f57ac, 0x7fb0f0, q[3], q[4]], once = f => { let a, b = null; return q => q === a ? b : (a = q, b = f(q)); }, seaOf = once(sea), scaleOf = once(skinOf);
const DEEP = 0x0b5fc0, SEA = 0x2ab4f0, FOAM = 0xe8ffff;
const DROP = 1.75, LAND = 2.3, UNDER = 3.3, EYE = 4.75, HANG = 5.7, TEAR = 7.15, HIT = 8.0, OVER = 9.3, CALM = 9.75, LAST = 10.7; // the drop leaves · the sky takes it · under water · the eye · it hangs · it tears · it strikes · the wave is over you · still · the last drop
const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float net(vec2 p,float t){float a=n(p+vec2(t*.35,t*.2)),b=n(p*1.7+vec2(-t*.3,t*.4)+7.);return pow(1.-abs(a+b-1.),9.);}`;
const PTS = 16, CHAIN = `uniform vec3 body[${PTS}]; float swim(vec2 p){float d=99.;for(int i=0;i<${PTS - 1};i++){vec2 a=body[i].xy,b=body[i+1].xy,q=p-a,e=b-a;float u=clamp(dot(q,e)/max(dot(e,e),.0001),0.,1.);d=min(d,length(q-e*u)-mix(body[i].z,body[i+1].z,u));}return d;}`;
const over = { transparent: true, side: T.DoubleSide, depthWrite: false, toneMapped: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
const uni = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));

// ------------------------------------------------------------ the dragon: made of sea. A long body on a way, a head with a jaw, horns like coral, a frill, four fins like those of a ray
function tube(rings, n, put = p => p) { // rings: [z, y, half width, up, down]
  const P = [], I = []; for (const [z, y, w, up, dn = up] of rings) for (let j = 0; j < n; j++) { const t = j / n * TAU, c = cos(t); P.push(put(V(sin(t) * w, y + c * (c > 0 ? up : dn), z))); }
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; I.push(a, a + n, b, b, a + n, b + n); } return [P, I];
}
function shape(parts) { // parts: [points, index, which]   which: -1 skin, -2 eye, -3 bone and tooth, -4 the inside of the mouth
  const P = [], I = [], W = []; for (const [p, i, w] of parts) { const o = P.length; P.push(...p); I.push(...i.map(q => q + o)); for (let k = 0; k < p.length; k++) W.push(w); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P.flatMap(p => [p.x, p.y, p.z]), 3)); g.setAttribute('along', new T.Float32BufferAttribute(W, 1)); g.setAttribute('round', new T.Float32BufferAttribute(P.map(() => 0), 1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const branch = (from, to, r, bend, n = 6) => tube(Array.from({ length: 7 }, (_, i) => [i / 6, 0, r * (1 - i / 6 * .92), r * (1 - i / 6 * .92)]), n, p => { const u = p.z, d = to.clone().sub(from), s = V(0, 1, 0).cross(d).normalize(), q = d.clone().cross(s).normalize(); return from.clone().addScaledVector(d, u).addScaledVector(bend, sin(u * PI)).addScaledVector(s, p.x).addScaledVector(q, p.y); });
function skull() {
  const l = []; l.push([...tube([[-.75, 0, .5, .5], [-.45, .06, .6, .56], [-.1, .1, .66, .56, .4], [.22, .1, .58, .5, .3], [.5, .06, .42, .36, .22], [.8, .03, .34, .24, .17], [1.15, .02, .3, .2, .15], [1.5, .02, .31, .21, .15], [1.74, .01, .25, .19, .13], [1.88, 0, .1, .08, .07]], 14), -1]);
  const eye = new T.SphereGeometry(.12, 8, 6), ep = eye.attributes.position, ei = [...eye.index.array]; for (const s of [-1, 1]) {
    l.push([Array.from({ length: ep.count }, (_, i) => V(ep.getX(i) * .7 + s * .47, ep.getY(i) * .8 + .33, ep.getZ(i) * 1.35 + .42)), ei, -2]);
    l.push([...tube([[0, 0, .15, .1], [.3, .03, .13, .09], [.62, .1, .07, .05], [.85, .2, .01, .01]], 6, p => V(s * (.42 + p.x + p.z * .1), .5 + p.y, .62 - p.z)), -1]); // brow
    l.push([...tube([[0, 0, .1, .09], [.12, .03, .09, .08], [.26, 0, .03, .03]], 6, p => V(s * (.17 + p.x), .2 + p.y, 1.7 - p.z)), -1]); // nostril
    const r = V(s * .34, .52, -.15), m = V(s * .86, 1.22, -1.35); l.push([...branch(r, V(s * 1.02, 1.5, -2.35), .125, V(s * .2, .22, .1), 7), -3], [...branch(m, V(s * .75, 1.95, -1.55), .07, V(0, 0, .12), 5), -3], [...branch(V(s * .58, .95, -.72), V(s * 1.15, 1.42, -.72), .06, V(0, 0, -.1), 5), -3]); // horns like coral
    const rib = Array.from({ length: 6 }, (_, i) => { const a = -.95 + i * .42, o = 1.15 + .35 * sin(i / 5 * PI); return [V(s * .5, .12 + sin(a) * .3, -.25), V(s * (.62 + cos(a) * .55), .12 + sin(a) * o, -.35 - o * .75)]; }), P = [], I = []; // frill
    rib.forEach(([a, b], i) => { P.push(a, b); if (i) { const c = b.clone().add(rib[i - 1][1]).multiplyScalar(.5).lerp(a, .24); P.push(c); const o = P.length; I.push(o - 5 - (i > 1 ? 1 : 0) + (i > 1 ? 1 : 0), o - 4, o - 1, o - 5, o - 1, o - 3, o - 3, o - 1, o - 2); } }); l.push([P, I, -5]);
    for (let i = 0; i < 7; i++) { const z = .55 + i * .19, big = i === 5 ? 1.7 : i % 2 ? .8 : 1; l.push([...tube([[0, 0, .038 * big, .045 * big], [.2 * big, 0, .004, .004]], 4, p => V(s * (.29 - i * .008) + p.x, -.1 - p.z, z + p.y)), -3]); }
  }
  l.push([...tube([[-.2, -.12, .34, .04, .04], [.6, -.13, .27, .03], [1.6, -.1, .22, .02]], 8), -4]); return shape(l);
}
function jawbone() {
  const l = [[...tube([[-.1, 0, .4, .1, .2], [.35, -.03, .34, .07, .16], [.8, -.05, .26, .05, .13], [1.3, -.04, .23, .05, .12], [1.55, 0, .12, .04, .07], [1.62, .02, .03, .02, .02]], 12), -1], [...tube([[0, .07, .28, .04], [.7, .02, .17, .04], [1.25, .05, .1, .03], [1.42, .12, .02, .01]], 8), -4]];
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const big = i === 5 ? 1.5 : 1; l.push([...tube([[0, 0, .034 * big, .04 * big], [.19 * big, 0, .004, .004]], 4, p => V(s * (.27 - i * .022) + p.x, .02 + p.z, .4 + i * .19 + p.y)), -3]); } l.push([...branch(V(s * .3, -.1, .1), V(s * .5, -.42, -.7), .07, V(0, -.08, 0), 5), -3]); }
  return shape(l);
}
function ray() { // a fin: its root at 0, along +x, its tips swept back
  const P = [], I = [], W = [], n = 7; for (let i = 0; i < n; i++) { const u = i / (n - 1), a = .25 + u * 1.35, o = 2.5 - 1.1 * u; for (let j = 0; j < 4; j++) { const v = j / 3; P.push(V(cos(a) * o * v, .1 * sin(u * PI) * v * (i % 2 ? 1 : -.4), -.3 * u - sin(a) * o * v)); W.push(v); if (i && j) { const q = i * 4 + j; I.push(q, q - 1, q - 4, q - 1, q - 5, q - 4); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P.flatMap(p => [p.x, p.y, p.z]), 3)); g.setAttribute('along', new T.Float32BufferAttribute(P.map(() => -5), 1)); g.setAttribute('round', new T.Float32BufferAttribute(W, 1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const scales = () => new T.ShaderMaterial({ ...over, depthWrite: true, uniforms: uni({ k: 1, time: 0, hot: 0, light: V(0, 1, 0) }),
    vertexShader: 'attribute float along,round;varying vec3 vN,vP;varying vec2 vU;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;vU=vec2(along,round);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float k,time,hot;varying vec3 vN,vP;varying vec2 vU;${NOISE}
    void main(){vec3 N=normalize(vN),E=normalize(cameraPosition-vP);if(!gl_FrontFacing&&dot(N,E)<0.)N=-N;float f=pow(1.-abs(dot(N,E)),2.2),up=.5+.5*N.y;vec3 c;float a=k;
      float ca=net(vP.xz*.9+vP.y*.5,time*2.);vec3 deep=vec3(.004,.05,.17),sea=vec3(.015,.27,.62),foam=vec3(.8,1.,1.);
      if(vU.x<-4.5){float r=abs(fract(vU.y*3.)-.5)*2.;c=mix(sea,foam,f*.6+.3*ca+.35*smoothstep(.75,1.,vU.y))*(.6+.6*up);a*=.72+.28*vU.y;}
      else if(vU.x<-3.5){c=mix(vec3(.0,.05,.16),vec3(.1,.8,1.),hot);}
      else if(vU.x<-2.5){c=mix(vec3(.25,.55,.75),foam,up*.7+f*.5);}
      else if(vU.x<-1.5){c=mix(vec3(1.,.82,.3),vec3(1.),f*.3)*1.5;}
      else{float s=0.,belly=0.;if(vU.x>=0.){float row=vU.x*74.,q=fract(row),z=abs(fract(vU.y*9.+.5*floor(row))-.5)*2.;s=smoothstep(.2,.0,abs(q-(.2+.65*(1.-z*z))))*.8;belly=smoothstep(.32,.5,abs(vU.y-.0)>.5?1.-vU.y:vU.y);s*=1.-belly*.7;}
        else s=.5*smoothstep(.55,.9,n(vP.xz*0.+vN.xy*7.+vN.zz*5.));
        c=mix(deep,sea,up*.75+.25*ca)+foam*(f*.62+s*(.16+.4*up)+ca*.3*up)+belly*vec3(.05,.22,.3)*(.5+.5*sin(vU.x*148.));c+=vec3(.1,.5,.8)*pow(.5+.5*sin(vU.x*24.-time*7.),8.)*.35;if(vU.x>.86)a*=smoothstep(1.,.86,vU.x);}
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      gl_FragColor=vec4(gl_FragColor.rgb*a,a);}` });
function createSeaDragon(group) {
  const N = 60, M = 12, mat = scales(), own = paint(mat);
  const cnt = N * (M + 1) + N * 2, geo = new T.BufferGeometry(), pos = new T.BufferAttribute(new Float32Array(cnt * 3), 3), nor = new T.BufferAttribute(new Float32Array(cnt * 3), 3), al = new Float32Array(cnt), ro = new Float32Array(cnt), ix = [], fin = N * (M + 1);
  for (let i = 0; i < N; i++) { for (let j = 0; j <= M; j++) { const q = i * (M + 1) + j; al[q] = i / (N - 1); ro[q] = j / M; if (i + 1 < N && j < M) ix.push(q, q + M + 1, q + 1, q + 1, q + M + 1, q + M + 2); } const q = fin + i * 2; al[q] = al[q + 1] = -5; ro[q + 1] = 1; if (i + 1 < N) ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  geo.setAttribute('position', pos.setUsage(T.DynamicDrawUsage)); geo.setAttribute('normal', nor.setUsage(T.DynamicDrawUsage)); geo.setAttribute('along', new T.BufferAttribute(al, 1)); geo.setAttribute('round', new T.BufferAttribute(ro, 1)); geo.setIndex(ix);
  const rg = ray(), head = new T.Group(), body = new T.Mesh(geo, mat), top = new T.Mesh(skull(), mat), jaw = new T.Mesh(jawbone(), mat), rays = [0, 1, 2, 3].map(() => new T.Mesh(rg, mat)), all = [body, top, jaw, ...rays]; jaw.position.set(0, -.14, .02); head.add(top, jaw); group.add(body, head, ...rays);
  for (const m of all) { m.frustumCulled = false; m.renderOrder = 6; m.userData.always = true; m.layers.enable(21); }
  const spine = Array.from({ length: N }, () => V()), Y = V(0, 1, 0), c = V(), side = V(), up = V(), m4 = new T.Matrix4(), hair = Array.from({ length: 12 }, () => V()), a = V(), b = V(), last = V(1);
  return { mat, spine, head, jaw, own, hide() { for (const m of all) m.visible = false; },
    // way(u, out): where it is, u = 0 its neck, 1 the end of its tail. size: metres of half its thickness. open: its jaw
    pose(K, way, size, o = {}) { const { open = .2, k = 1, time = 0, hot = 0, dir = null, flap = 1, thin = false } = o; own.set(scaleOf(K.ramp)); mat.uniforms.k.value = k; mat.uniforms.time.value = time; mat.uniforms.hot.value = hot; for (const m of all) m.visible = k > .01; if (k <= .01) return;
      for (let i = 0; i < N; i++) way(i / (N - 1), spine[i]); let f = 0; last.set(1, 0, 0);
      for (let i = 0; i < N; i++) { const u = i / (N - 1), p = spine[i]; c.copy(spine[max(0, i - 1)]).sub(spine[min(N - 1, i + 1)]).normalize(); side.crossVectors(Y, c); if (side.lengthSq() < .02) side.copy(last); side.normalize(); if (i && side.dot(last) < 0) side.negate(); side.lerp(last, i ? .5 : 0).addScaledVector(c, -side.dot(c)).normalize(); last.copy(side); up.crossVectors(c, side);
        const r = size * (u < .06 ? .56 : 1) * (u < .3 ? mix(.6, 1.02, smooth((u - .03) / .27)) : 1.02 * pow(1 - (u - .3) / .7, .75) + .012);
        for (let j = 0; j <= M; j++) { const t = j / M * TAU, q = i * (M + 1) + j, x = sin(t), y = cos(t); nor.setXYZ(q, side.x * x + up.x * y, side.y * x + up.y * y, side.z * x + up.z * y); pos.setXYZ(q, p.x + nor.getX(q) * r, p.y + nor.getY(q) * r, p.z + nor.getZ(q) * r); }
        const q = fin + i * 2, h = r * .8 + size * (.5 + .45 * abs(sin(i * .95))) * (u < .06 ? u / .06 : 1) * (1 - u * .5); pos.setXYZ(q, p.x + up.x * r * .7, p.y + up.y * r * .7, p.z + up.z * r * .7); pos.setXYZ(q + 1, p.x + up.x * h - c.x * size * .7, p.y + up.y * h - c.y * size * .7, p.z + up.z * h - c.z * size * .7); nor.setXYZ(q, side.x, side.y, side.z); nor.setXYZ(q + 1, side.x, side.y, side.z);
        if (f < 2 && i === [11, 31][f]) { for (const s of [-1, 1]) { const m = rays[f * 2 + (s + 1) / 2], w = .35 * flap * sin(time * 3.2 - f * 1.4), g = size * [1.55, 1][f]; a.copy(side).multiplyScalar(s * cos(w)).addScaledVector(up, sin(w) - .12); b.crossVectors(c, a).normalize(); m4.makeBasis(a, b, c); m.quaternion.setFromRotationMatrix(m4); if (s < 0) { m4.makeBasis(a, b.negate(), c); } m.scale.set(g, g, g); m.position.copy(p).addScaledVector(side, s * r * .8); m.matrixAutoUpdate = false; m.matrix.copy(m4).scale(m.scale).setPosition(m.position); m.matrixWorldNeedsUpdate = true; } f++; } }
      pos.needsUpdate = nor.needsUpdate = true; c.copy(dir || a.copy(spine[0]).sub(spine[3])).normalize(); side.crossVectors(Y, c); if (side.lengthSq() < .02) side.set(1, 0, 0); side.normalize(); up.crossVectors(c, side); m4.makeBasis(side, up, c); head.quaternion.setFromRotationMatrix(m4); head.scale.setScalar(size * 1.25); head.position.copy(spine[0]).addScaledVector(c, size * .75); jaw.rotation.x = open; head.updateMatrixWorld(true);
      if (thin) return; const s = size * 1.25; for (const m of [-1, 1]) { // eyes, whiskers, mane
        a.set(m * .56, .34, .46).applyMatrix4(head.matrixWorld); K.style(0xffc84a, 0xffffff, .9 * k, .85).board('glow', a, .95 * s); K.style(0xffe8a0, 0xffffff, k, .9).board('dot', a, .36 * s);
        a.set(m * .26, .02, 1.62).applyMatrix4(head.matrixWorld); for (let j = 0; j < 12; j++) { const u = j / 11; hair[j].copy(a).addScaledVector(side, m * (.95 * sin(u * 2.1) + .2 * sin(time * 6 - j * .8) * u) * s).addScaledVector(up, (.5 * sin(u * 4 - time * 4 + m) * u) * s).addScaledVector(c, -u * u * 4.2 * s); } K.style(SEA, FOAM, .95 * k, .55).ribbon('line', hair, 12, u => .17 * (1 - u * .8) * s, u => 1 - u * .7); }
      for (let j = 0; j < 9; j++) { const q = (j / 8 - .5) * 3.9, x = sin(q), y = cos(q); a.copy(spine[0]).addScaledVector(side, x * .5 * size).addScaledVector(up, y * .5 * size); for (let i = 0; i < 6; i++) { const u = i / 5; hair[i].copy(a).addScaledVector(side, x * (.55 * u + .1 * sin(time * 7 + j - i)) * size).addScaledVector(up, y * (.6 * u + .12 * sin(time * 6 + j * 2 - i)) * size).addScaledVector(c, -u * (2.2 + .6 * sin(j * 5)) * size); } K.style(DEEP, FOAM, .85 * k, .4).ribbon('line', hair, 6, u => .6 * size * (1 - u * .85), u => 1 - u * u * .8); }
    }, dispose() { geo.dispose(); rg.dispose(); top.geometry.dispose(); jaw.geometry.dispose(); mat.dispose(); } };
}

// ------------------------------------------------------------ the sea overhead, the still water, the wall of the wave, the eye, the deep
const ceiling = () => new T.ShaderMaterial({ ...over, uniforms: uni({ time: 0, open: 0, hole: 0, sag: 0, rings: 0, shade: 0, here: V(), glow: 0, body: Array.from({ length: PTS }, () => V()) }),
  vertexShader: `uniform float time,sag,hole;uniform vec3 here;varying vec3 vP;varying float vS;${NOISE} void main(){vec4 w=modelMatrix*vec4(position,1.);vec2 q=w.xz-here.xz;float r=length(q),s=exp(-r*r*.021)*.62+exp(-r*r*.075)*.38;vS=s*sag;w.y-=s*sag*here.y;w.y+=(n(w.xz*.22+time*.5)-.5)*1.3+(n(w.xz*.6-time*.7)-.5)*.5;w.y+=hole*2.4*exp(-pow((r-4.)*.35,2.));vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `uniform float time,open,hole,rings,shade,glow;uniform vec3 here;varying vec3 vP;varying float vS;${NOISE}${CHAIN}
  void main(){vec2 q=vP.xz-here.xz;float r=length(q),edge=open*70.+(n(vP.xz*.5)-.5)*5.;if(r>edge)discard;vec3 E=normalize(cameraPosition-vP),N=normalize(cross(dFdx(vP),dFdy(vP)));if(N.y>0.)N=-N;
    float e=.35;vec2 g=vec2(n(vP.xz*.9+vec2(e,0.)+time*.6)-n(vP.xz*.9-vec2(e,0.)+time*.6),n(vP.xz*.9+vec2(0.,e)+time*.6)-n(vP.xz*.9-vec2(0.,e)+time*.6));N=normalize(N+vec3(g.x,0.,g.y)*.9);
    float f=pow(1.-abs(dot(N,E)),2.4),ca=net(vP.xz*.34+g*.5,time),fine=net(vP.xz*.95+g,time*1.4);vec3 c=mix(vec3(.004,.045,.16),vec3(.01,.2,.46),.5+.5*n(vP.xz*.12+time*.1));
    c+=vec3(.12,.55,.85)*(ca*.75+fine*.35);c+=vec3(.35,.8,1.)*f*.5;
    float d=swim(vP.xz+g*1.2);float in_=smoothstep(1.2,-.6,d)*shade;c=mix(c,vec3(.0,.012,.05)+vec3(.05,.35,.6)*fine*.25,in_*.9);c+=vec3(.15,.75,1.)*exp(-abs(d)*1.6)*shade*.5;
    float w=rings*26.;c+=vec3(.6,.95,1.)*(sin((r-w)*2.2)*.5+.5)*exp(-abs(r-w)*.35)*smoothstep(1.,.2,rings)*step(.001,rings)*1.1;
    c+=vec3(.2,.75,1.)*vS*(.25+f*1.1);c+=vec3(1.,.72,.25)*glow*exp(-r*r*.16)*.5;c+=vec3(.7,1.,1.)*smoothstep(3.,0.,edge-r)*.9;c+=vec3(.75,1.,1.)*hole*(exp(-pow((r-4.)*.55,2.))*1.3+.5*n(vP.xz*2.+time*6.)*exp(-r*.2));
    float a=mix(.97,.86,ca)*smoothstep(75.,45.,r)*(1.-smoothstep(4.,2.2,r)*hole);gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    gl_FragColor=vec4(gl_FragColor.rgb*a,a);}` });
const glass = () => new T.ShaderMaterial({ ...over, depthWrite: true, uniforms: uni({ time: 0, k: 0, ring: -1, here: V(), foe: V(), glow: 0, body: Array.from({ length: PTS }, () => V()) }), vertexShader: 'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `uniform float time,k,ring,glow;uniform vec3 here,foe;varying vec3 vP;${NOISE}${CHAIN} float star(vec2 p){vec2 i=floor(p),f=fract(p)-.5;float r=h(i);return step(.93,r)*smoothstep(.13,.0,length(f-(vec2(h(i+3.),h(i+7.))-.5)*.6));}
  void main(){vec3 E=normalize(vP-cameraPosition);vec2 q=vP.xz-here.xz,p=vP.xz-foe.xz;float r=length(q),e=length(p);
    float rip=sin(r*7.-time*5.)*exp(-r*.85)*.35+sin(e*4.-time*4.)*exp(-max(0.,e-2.)*.5)*.3;if(ring>=0.){float w=ring*7.;rip+=sin((r-w)*6.)*exp(-abs(r-w)*1.6)*exp(-ring*.9)*1.5;}
    vec2 g=vec2(n(vP.xz*.7+time*.25),n(vP.xz*.7+9.-time*.2))-.5;g=g*.05+rip*.09*normalize(q+.001);vec3 R=normalize(vec3(E.x+g.x,-E.y,E.z+g.y));
    float fr=pow(1.-clamp(-E.y,0.,1.),3.);vec2 sk=R.xz/(R.y+.25);vec3 c=mix(vec3(.003,.02,.07),vec3(.02,.12,.28),fr)+vec3(.05,.2,.4)*pow(n(sk*2.+3.),3.)*.7;c+=star(sk*16.)*vec3(.8,.95,1.)*.9+star(sk*31.+5.)*vec3(.6,.8,1.)*.5;
    vec2 un=vP.xz+E.xz/max(.18,-E.y)*2.2+g*7.;float d=swim(un);float in_=smoothstep(.25,-.2,d);float sc=.5+.5*sin(un.x*9.)*sin(un.y*9.);c=mix(c,vec3(.01,.2,.5)+vec3(.15,.6,.8)*(sc*.5+net(un*.8,time)),in_*glow*.92);c+=vec3(.12,.65,1.)*exp(-max(d,0.)*1.1)*glow*.6;
    float hd=length(un-body[0].xy);c+=vec3(1.,.8,.3)*exp(-hd*hd*1.3)*glow*.9;c+=vec3(.6,.95,1.)*max(0.,rip)*.55;
    float a=k*(.95-.12*smoothstep(1.6,.4,r))*smoothstep(44.,24.,r);gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    gl_FragColor=vec4(gl_FragColor.rgb*a,a);}` });
const wall = () => new T.ShaderMaterial({ ...over, uniforms: uni({ time: 0, k: 0, r: 1, tall: 1, lean: .4, y: 0, run: 1 }), vertexShader: `uniform float r,tall,lean,time;varying vec2 vU;varying vec3 vP;${NOISE} void main(){float a=uv.x*6.28318,h=uv.y;float w=.62+.75*n(vec2(sin(a)*3.+3.,cos(a)*3.+time*.8))+.3*n(vec2(sin(a)*9.+9.,cos(a)*9.-time*2.));float R=r+lean*tall*h*h*h*1.3-sin(h*3.1)*tall*.16;vec3 p=vec3(sin(a)*R,h*tall*w,cos(a)*R);vU=vec2(a,h);vec4 q=modelMatrix*vec4(p,1.);vP=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
  fragmentShader: `uniform float time,k,r,run;varying vec2 vU;varying vec3 vP;${NOISE} void main(){float x=vU.x*max(2.,r)*.9,h=vU.y;float s=n(vec2(x*1.1,h*2.6-time*3.*run)),t=n(vec2(x*3.1+4.,h*6.-time*7.*run));float foam=smoothstep(.55,1.1,s*.5+t*.45+h*h*.62);vec3 c=mix(vec3(.004,.09,.3),vec3(.02,.42,.78),h*.8+s*.3);c+=vec3(.2,.75,1.)*pow(s,3.)*.6;c=mix(c,vec3(.86,1.,1.),foam);
    float a=k*smoothstep(1.02,.82,h+t*.22-.08)*(.72+.28*foam)*smoothstep(0.,.05,h);gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    gl_FragColor=vec4(gl_FragColor.rgb*a,a);}` });
const water = () => new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, uniforms: uni({ time: 0 }), vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float time;varying vec3 d;${NOISE} void main(){vec3 p=normalize(d);float u=p.y*.5+.5;vec3 c=mix(vec3(.0,.006,.03),vec3(.004,.07,.2),smoothstep(.1,.62,u));c=mix(c,vec3(.03,.42,.7),pow(smoothstep(.5,1.,u),2.2));vec2 q=p.xz/(abs(p.y)+.25);if(p.y>0.)c+=vec3(.4,.9,1.)*net(q*3.2,time*1.2)*smoothstep(.12,.7,p.y)*.8;
    float a=atan(p.x,p.z);float s=pow(n(vec2(a*7.+time*.12,1.)),3.)*pow(n(vec2(a*17.-time*.2,4.)),1.5);c+=vec3(.1,.55,.8)*s*1.7*smoothstep(-.75,.55,p.y);gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }` });
const eyelid = () => new T.ShaderMaterial({ depthWrite: false, depthTest: false, toneMapped: false, uniforms: uni({ time: 0, open: 0, slit: 0, wide: 2 }), vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float time,open,slit,wide;varying vec2 u;${NOISE}
  vec3 cell(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(float(x),float(y)),q=o+.5+.36*(vec2(h(i+o),h(i+o+9.))-.5)-f;float d=dot(q,q);if(d<a){b=a;a=d;id=h(i+o+3.);}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b)-sqrt(a),id);}
  void main(){vec2 p=vec2(u.x*wide,u.y);p.y+=p.x*.1;float x=p.x/1.32,lid=(1.-x*x);float top=max(0.,lid)*.74*open,bot=-max(0.,lid)*.52*open;top*=1.+.16*x;float in_=step(abs(x),1.)*smoothstep(.0,.02,top-p.y)*smoothstep(.0,.02,p.y-bot);
    float gap=min(abs(p.y-top),abs(p.y-bot));if(abs(x)>1.)gap=length(vec2(abs(x)-1.,p.y));vec2 sp=p*vec2(5.,6.5)*(1.+.25*exp(-gap*2.));vec3 k=cell(sp+vec2(0.,-open*.7*sign(p.y)*exp(-gap*3.)));float light=.35+.65*smoothstep(-1.,1.,p.y+.35*n(p*2.)),ca=net(p*2.3,time*1.6);
    vec3 skin=mix(vec3(.003,.03,.11),vec3(.012,.2,.45),(1.-k.x)*light*(.6+.6*k.z));skin+=vec3(.25,.8,1.)*smoothstep(.75,.2,k.x)*light*.18;skin*=.18+.82*smoothstep(.02,.2,k.y);skin+=vec3(.2,.75,1.)*ca*.3*light;skin*=.35+.65*smoothstep(0.,.3,gap);skin+=vec3(.95,.7,.25)*exp(-gap*7.)*open*.4;
    vec2 q=p-vec2(.0,.06);float r=length(q),a=atan(q.y,q.x),R=.62;float fib=n(vec2(a*16.,r*5.))*.6+n(vec2(a*41.,r*9.+3.))*.4;vec3 iris=mix(vec3(1.,.8,.25),vec3(.06,.55,.75),smoothstep(.18,.6,r+fib*.12));iris*=.45+1.1*fib;iris+=vec3(1.,.95,.6)*exp(-abs(r-.3)*13.)*.45;iris*=smoothstep(R+.02,R-.1,r);iris+=vec3(.01,.05,.09)*step(R,r);
    float w=mix(.3,.075,slit);float pu=length(vec2(q.x/w,q.y/.56));iris=mix(vec3(.0,.004,.012),iris,smoothstep(.9,1.08,pu));iris+=vec3(1.,.85,.4)*exp(-abs(pu-1.)*8.)*.35;
    vec2 m=q-vec2(.0,-.12);float you=smoothstep(.016,.006,abs(m.x))*step(-.05,m.y)*step(m.y,.2);iris+=vec3(.65,1.,1.)*you*slit;iris+=vec3(.5,.9,1.)*exp(-dot(m-vec2(0.,.2),m-vec2(0.,.2))*500.)*slit*1.4; /* in it: you, with your blade up */
    float gl=smoothstep(.13,.09,length((q-vec2(-.24,.24))*vec2(1.,1.5)));iris=mix(iris,vec3(.92,1.,1.),gl*.9);iris*=.4+.6*smoothstep(.0,.3,top-p.y);vec3 c=mix(skin,iris,in_);c*=1.-.45*smoothstep(1.,2.3,length(p));gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }` });

//            blade        right arm      chest          weight          left arm
const REST = [-.2, 1.2, -.3, .75, .9, -.1, .02, 0, 0, .06, 0, .25, -.6, .5], SKY = [-.12, 1.5, -.2, 1.4, 1, -.06, -.2, .02, 0, .02, -.02, .35, -.35, .8], BRACE = [-.5, 1.1, -.45, .95, .85, -.25, .06, 0, .02, .2, -.06, .7, .3, .7], CUT = [.5, -.5, .4, -.38, 1, .5, .42, -.06, -.02, .28, .14, 1.4, -.35, .75], DOWN = [.35, -.95, .5, -.95, .85, .05, .06, 0, 0, .05, 0, .35, -1.05, .75];
// What the film paints with, each on its own (paint: in the colour of who casts it, so another program than without). Made unseen during the fight as well
const keep = keeper(), paints = () => { const g = new T.PlaneGeometry(1, 1), d = g.clone(); for (const n of ['along', 'round']) d.setAttribute(n, new T.BufferAttribute(new Float32Array(4), 1)); return [[d, scales()], [g, ceiling()], [g, glass()], [g, wall()], [g, water()], [g, eyelid()]].map(([q, m]) => { paint(m); return new T.Mesh(q, m); }); };
export default { id: 48, slow: [[7.91, 8.31, 0.56]], long: 11.4, late: TEAR, files: { roar: new URL('../assets/spell/dragon_roar.mp3', import.meta.url).href },
  sounds: {
    drop: () => wave(1.1, t => exp(-t * 7) * sin(TAU * (620 * t + 900 * t * t)) * min(1, t / .003) + .28 * exp(-t * 4) * sin(TAU * 1244 * t) + .2 * exp(-t * 3) * sin(TAU * 830 * t), .7, .2),
    deep: () => { const r = grain(481); return wave(4.6, (t, s) => { const u = min(1, t / 1.6) * min(1, (4.6 - t) / .5); s.p = (s.p || 0) + (41 + 5 * sin(t * 1.3)) / 32000; const w = max(0, sin(PI * clamp((t - 1.3) / 2.2))); s.q = (s.q || 0) + (150 + 95 * sin(PI * clamp((t - 1.3) / 2.2)) + 5 * sin(t * 31)) / 32000; return u * (.62 * sin(TAU * s.p) + .3 * sin(TAU * s.p * 2.01) + 1.5 * air(s, r, .035, .006)) + w * w * (.34 * sin(TAU * s.q) + .16 * sin(TAU * s.q * 2.02) + .09 * sin(TAU * s.q * 3.01)); }, .8, .3); },
    groan: () => { const r = grain(77); return wave(1.5, (t, s) => { const u = t / 1.5; s.p = (s.p || 0) + (58 - 20 * u) / 32000; return sin(PI * u) * (.6 * sin(TAU * s.p + 1.4 * sin(TAU * s.p * .5)) + 1.2 * air(s, r, .06, .02) * (.6 + .4 * sin(t * 40))); }, .5, .2); },
    tear: () => { const r = grain(31); return wave(1.0, (t, s) => air(s, r, .3 + .35 * t, .04) * (exp(-t * 9) * 1.5 + t * t * 1.4) + 1.1 * fall(210, 40, 12, t) * exp(-t * 6), .9, .06); },
    crash: () => { const r = grain(66), q = grain(67); return wave(3.4, (t, s) => 1.5 * fall(120, 27, 7, t) * exp(-t * 1.7) + 1.5 * air(s, r, .42 * exp(-t * 1.3) + .03, .02) * exp(-t * 1.15) * min(1, t / .01) + .8 * air(s.o ||= {}, q, .5, .2) * exp(-t * 2.2) * (.6 + .4 * sin(t * 23)), .97, .5); },
    still: () => wave(2.8, t => min(1, t / .5) * exp(-t * .9) * (.3 * sin(TAU * 293.7 * t) + .24 * sin(TAU * 440 * t) + .18 * sin(TAU * 587.3 * t + .5 * sin(t * 3)) + .1 * sin(TAU * 880 * t)), .34, .8),
  },
  shots: [
    { from: 0, to: DROP, on: 'me', hide: 'foe', dark: .35, hot: .1, ease: 'soft', keys: [[0, [1.6, .9, 3.4], [0, 1.2, 0], 46], [1.1, [1.3, .8, 3.3], [-.05, 1.6, 0], 48, .03], [DROP, [1.1, .6, 3.2], [-.05, 2.1, 0], 54, .05]] },
    { from: DROP, to: UNDER, on: 'me', hide: 'foe', dark: .6, hot: .3, ease: 'soft', keys: [[DROP, [.9, .35, -1.9], [0, 5, 2.4], 62], [2.5, [.7, .3, -2.1], [0, 6, 3.4], 66, -.04], [UNDER, [.5, .35, -2.5], [0, 5, 4.4], 68, -.1]] },
    { from: UNDER, to: EYE, on: 'space', ease: 'line', keys: [[UNDER, [-7, -3.4, 15], [4, 1.6, 0], 56, .1], [EYE, [-4.5, -1.4, 12], [-1.5, .6, 0], 54, -.03]] },
    { from: EYE, to: HANG, on: 'space', ease: 'out', keys: [[EYE, [0, 40, 3.1], [0, 40, 0], 40, -.05], [HANG, [0, 40, 2.5], [0, 40, 0], 38, 0]] },
    { from: HANG, to: TEAR, on: 'foe', dark: .75, hot: .3, ease: 'soft', keys: [[HANG, [8, 1.4, 18], [0, 7.4, 0], 58, .03], [TEAR, [6.6, 1.2, 15.5], [0, 7.8, 0], 56, 0]] },
    { from: TEAR, to: HIT, on: 'foe', dark: .7, hot: .4, ease: 'in', keys: [[TEAR, [11, 6.5, 12.5], [0, 11.5, 0], 62, -.1], [HIT, [12.5, 4.6, 15.5], [0, 6.6, 0], 66, .02]] },
    { from: HIT, to: 8.75, on: 'both', dark: .6, hot: .4, ease: 'out', keys: [[HIT, [9.5, 1.6, -.35], [0, 4, .8], 60, -.05], [8.75, [11, 2.6, -.5], [0, 4.2, .72], 62, 0]] },
    { from: 8.75, to: CALM, on: 'me', dark: .6, hot: .4, ease: 'line', keys: [[8.75, [1.5, 1.15, -3.6], [0, 1.9, 3], 60, .04], [CALM, [1.2, 1.3, -3.1], [0, 2.4, 3], 58, 0]] },
    { from: CALM, to: 11.4, on: 'me', hide: 'foe', dark: .8, hot: .25, ease: 'soft', keys: [[CALM, [2.1, 1.0, -3.1], [-.2, .9, 2.2], 52], [10.6, [2.9, 4.6, -4.6], [-.3, 0, 1.6], 54, .03], [11.4, [3, 5.6, -5], [-.3, 0, 1.3], 54, .05]] },
  ],
  pose(row, t, set, S) { const k = S.span; set(row, REST, k(0, .5)); set(row, SKY, k(.35, 1.1)); if (t < TEAR) row[2] += .012 * sin(t * 29) * k(1, 2); set(row, BRACE, k(HANG - .3, HANG + .2)); set(row, SKY, k(6.5, 7)); set(row, CUT, k(TEAR + .35, TEAR + .62)); set(row, DOWN, k(CALM - .2, CALM + .25)); },
  spare: space => keep.make(space, paints),
  make(S) {
    const early = keep.take(), K = S.kit, G = new T.Group(), F = S.foe, me = S.me.p, lite = S.low; G.name = 'spell-finale'; G.userData.first = true; K.scene.add(G); const add = (g, m, order = 5) => { const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; o.userData.always = true; o.visible = false; G.add(o); return o; };
    const old = K.scene.children.filter(o => /^spell-(dragon|double)/.test(o.name)).map(o => [o, o.layers.mask]); for (const [o] of old) o.layers.mask = 0; // the small one of the fight itself makes place
    const dragon = createSeaDragon(G), HIGH = max(10, 15 * F.k), top = F.p.y + HIGH, plane = new T.PlaneGeometry(150, 150, lite ? 46 : 64, lite ? 46 : 64).rotateX(-PI / 2), sky = add(plane, ceiling(), 4), flood = add(new T.CircleGeometry(46, 40).rotateX(-PI / 2), glass(), 3), ringG = new T.PlaneGeometry(1, 1, lite ? 56 : 84, 7), crown = add(ringG, wall(), 5), surge = add(ringG, wall(), 5), pillar = add(ringG, wall(), 5); const own = [sky, flood, crown, surge, pillar].map(m => paint(m.material));
    const deep = new T.Mesh(new T.SphereGeometry(300, 24, 16), water()), eye = new T.Mesh(new T.PlaneGeometry(1, 1), eyelid()); deep.frustumCulled = eye.frustumCulled = false; deep.renderOrder = -9; eye.renderOrder = 8; S.space.add(deep, eye); own.push(paint(deep.material));
    const eyeOwn = paint(eye.material); void eyeOwn; const a = V(), b = V(), c = V(), d = V(), tip = V(), grip = V(), pts = Array.from({ length: 65 }, () => V()), O = S.space.parent.position, fwd = V(sin(S.me.yaw), 0, cos(S.me.yaw)), sideV = V(); sky.position.set(F.p.x, top, F.p.z); sky.material.uniforms.here.value.set(F.p.x, HIGH * .42, F.p.z);
    const bodyOn = (u, f, r) => { const l = u.value; for (let i = 0; i < PTS; i++) { const q = i / (PTS - 1); f(q, c); l[i].set(c.x, c.z, r * (q < .1 ? 1.15 : mix(1, .12, pow(q, 1.4)))); } };
    const blade = () => { if (!K.blade(grip, tip)) { K.palm(grip, 'r'); tip.copy(grip); tip.y += .9; } };
    // the way it swims, falls and lands. s: metres on it, 0 = the breast of the giant
    const R = 2.3 * F.k + .8, DEPTH = 1.2 * F.k;
    function dive(s, o) { if (s < 0) { const h = -s, w = min(1, h / 9); return o.set(F.p.x + sin(h * .34) * 2.2 * w * F.k, F.p.y + 3.2 * F.k + h, F.p.z + cos(h * .34) * 2.2 * w * F.k); } const u = s / (R * 1.35), r = R * (.35 + .65 * smooth(u / 1.5)) * (1 + max(0, u - 5) * .25); return o.set(F.p.x + sin(u) * r, F.p.y + max(DEPTH * .8, 3.2 * F.k - s * .8) + .5 * sin(u * 1.4), F.p.z + cos(u) * r); }
    function clouds(p, n, w, up, size, col = DEEP) { for (let i = 0; i < n; i++) { const q = Math.random() * TAU, r = Math.random() * w; K.fly({ cell: Math.random() < .5 ? 'puff' : 'dot', at: a.set(p.x + sin(q) * r, p.y + Math.random() * up * .1, p.z + cos(q) * r), v: b.set(sin(q) * w * (1 + Math.random()), up * (.4 + Math.random()), cos(q) * w * (1 + Math.random())), life: .8 + Math.random() * .6, size: size * .5, to: size * 1.3, edge: col, core: FOAM, add: .25, alpha: .75, g: 9, cut: .35 }); } }
    function rain(up, n, wide = 7) { for (let i = 0; i < n; i++) { const q = Math.random() * TAU, r = .5 + Math.random() * wide; a.set(me.x + fwd.x * 3 + sin(q) * r, 0, me.z + fwd.z * 3 + cos(q) * r); a.y = up > 0 ? me.y + .1 : me.y + 5 + Math.random() * 3; K.fly({ cell: 'dot', at: a, v: b.set(0, up, 0), life: up > 0 ? 1.3 : .9, size: .1, to: .05, edge: SEA, core: 0xffffff, add: .7, long: .045 }); } }
    return { step(t, dt) {
      for (const o of own) o.set(seaOf(K.ramp)); const far = t >= UNDER && t < HANG; dragon.hide(); for (const m of [sky, flood, crown, surge, pillar]) m.visible = false; deep.visible = far && t < EYE; eye.visible = far && t >= EYE;
      if (S.at(.05)) S.play('drop', .25); if (S.at(DROP)) S.play('drop', .5); if (S.at(LAND)) { S.play('drop', .85); S.flash(.3, '#bff2ff'); } if (S.at(LAND + .15)) S.play('deep', .8); if (S.at(EYE + .1)) S.play('groan', .55); if (S.at(6.15)) S.play('drop', .3); if (S.at(TEAR)) { S.play('tear', .9); S.play('roar', .95); S.flash(.45, '#c8f6ff'); S.shake(.25); } if (S.at(HIT)) { S.play('crash', 1); S.flash(.85, '#e8fdff'); S.shake(.55); } if (S.at(CALM + .1)) S.play('still', .6); if (S.at(LAST)) S.play('drop', .5);

      if (far) { // under water
        if (t < EYE) { deep.position.copy(K.camera.position).sub(O); deep.material.uniforms.time.value = t; const go = (t - UNDER) / (EYE - UNDER);
          const P = (s, o) => { const q = s * .105; return S.to('space', 13 - s * .92 + 1.5 * sin(q * 2.1), 3.4 * sin(q * 1.5 + .6) - 1.2 + s * .02, -7 + 12.5 * smooth(s / 24) + 2.4 * sin(q * 2.6), o); }, head = 3 + 23 * go; dragon.pose(K, (u, o) => P(head - u * 27, o), 1.35, { open: .12 + .22 * S.span(4.2, 4.6), time: t * 1.6, hot: .4 });
          for (let i = 0; i < (lite ? 26 : 50); i++) { const q = i * 2.399, r = 3 + (i * 7.3) % 12, y = ((i * 1.93 + t * (1 + i % 3)) % 16) - 8; S.to('space', sin(q) * r - 2, y, cos(q) * r + 3, a); K.style(SEA, FOAM, .55, .7).board(i % 4 ? 'dot' : 'ring', a, .1 + .13 * (i % 4 === 0) + .05 * (i % 3)); } }
        else { const w = K.camera.aspect, u = eye.material.uniforms; S.to('space', 0, 40, 0, a); eye.position.copy(a).sub(O); eye.quaternion.copy(K.camera.quaternion); const hh = 3.4 * Math.tan(K.camera.fov * PI / 360) * 1.25 * (w < .85 ? 1.6 : 1); eye.scale.set(hh * 2 * max(w, .9), hh * 2, 1); u.wide.value = max(w, .9); u.time.value = t; const blink = 1 - .9 * max(0, 1 - abs(t - 5.42) / .06) * (S.reduced ? 0 : 1); u.open.value = S.span(EYE + .12, EYE + .5) * blink; u.slit.value = S.span(EYE + .55, EYE + .72); } return; }

      blade(); const wet = S.span(.5, 1.4) * (1 - S.span(CALM - .3, CALM)); K.style(SEA, FOAM, wet, .6).beam('line', grip, tip, .13, .22); S.glow(tip, .35 + .75 * wet + .08 * sin(t * 17), SEA, wet); K.light(0x4ad4ff, .7 * wet, tip, .1);
      if (t < UNDER) { // the drops go up
        if (t > .55) { for (let j = 0; j < 3; j++) { const m = 22; for (let i = 0; i < m; i++) { const u = i / (m - 1), q = j * TAU / 3 + u * 5 - t * 4, r = mix(1.35, .05, pow(u, .8)); pts[i].set(mix(me.x, tip.x, u) + sin(q) * r, mix(me.y + .1, tip.y, pow(u, 1.5)), mix(me.z, tip.z, u) + cos(q) * r); } K.style(DEEP, 0xc8faff, .85 * S.span(.55, 1.2), .4).ribbon('line', pts, m, u => .26 * sin(min(1, u + .05) * PI) + .03, u => sin(u * PI) ** .5); } }
        if (dt) rain(3.4 + t * 2, lite ? 2 : 4); S.wind(0, 1, -.2, .5 * S.span(.5, 1.5)); const y = me.y; K.style(DEEP, FOAM, .6 * S.span(.5, 1.3), .5).hoop('wave', me.x, y, me.z, 1.2, 1.75, { times: 6, from: t });
        const go = S.lin(DROP - .5, LAND), hang = S.span(DROP - .6, DROP - .1); if (t > DROP - .6 && t < LAND) { a.copy(tip); a.y += .25 * hang; const u = max(0, (t - DROP) / (LAND - DROP)); b.set(F.p.x, top - .5, F.p.z); a.lerp(b, u * u); S.glow(a, .32 + .9 * u, SEA, 1); K.style(FOAM, 0xffffff, 1, .9).board('dot', a, .24 + .3 * u); if (u > .02) { c.copy(a).lerp(tip, .12); K.style(SEA, FOAM, .8, .7).beam('streak', a, c, .25 + .4 * u, .03); } } void go; }
      if (t > LAND - .05 && t < CALM - .25) { // the sea overhead
        const u = sky.material.uniforms; sky.visible = true; u.time.value = t; u.open.value = pow(S.lin(LAND, UNDER + .2), .8) * 1.1; u.rings.value = t < HANG ? S.lin(LAND, LAND + 1.5) : S.lin(6.15, 7.4) * .6; u.sag.value = S.span(HANG - .6, 6.6) * (1 - S.span(TEAR, TEAR + .12)) * (1 + .03 * sin(t * 5)); u.hole.value = S.span(TEAR, TEAR + .15); u.glow.value = S.span(6.2, 6.5) * (1 - S.lin(TEAR, TEAR + .1));
        u.shade.value = S.span(LAND + .3, UNDER) * (1 - S.span(TEAR, TEAR + .2)); const turn = t * 1.15; bodyOn(u.body, (q, o) => { const w = turn - q * 3.3, r = (t < HANG ? 9 : mix(8, 3.6, S.span(HANG, 6.7))) * F.k + 2 * sin(q * 5); o.set(F.p.x + sin(w) * r, 0, F.p.z + cos(w) * r); }, 1.5 * F.k);
        if (t > HANG && t < TEAR) { const o = S.span(6.2, 6.42), y = top - HIGH * .42 * u.sag.value + .4; a.set(F.p.x, y, F.p.z); K.style(0xffb63a, 0xfff2c0, .8 * o, .85).board('glow', a, 3.4 * F.k * o); a.y -= .2; K.style(0xffd76a, 0xffffff, o, .9).board('glow', a, 1.9 * F.k, 1.1 * F.k * o); K.style(0x04101c, 0x04101c, o, 0).board('glow', a, .4 * F.k, 1.3 * F.k * o); F.tint(0x4ac8ff, .35 * o); K.style(SEA, FOAM, .35 * S.span(HANG, 6.6), .8).flat('glow', F.p.x, F.p.y, F.p.z, 5 * F.k);
          const q = S.lin(6.15, 6.75); if (q > 0 && q < 1) { b.set(F.p.x + 1.4 * F.k, mix(y, F.p.y, q * q), F.p.z); K.style(SEA, 0xffffff, 1, .9).board('dot', b, .3); } } }
      const head = -HIGH - 6 + (HIGH + 6) * pow(S.lin(TEAR, HIT), 1.7) * 1.02 + (t > HIT ? (t - HIT) * 15 : 0), big = 1.15 * F.k + .15; // it falls
      if (t >= TEAR && t < 9.2) dragon.pose(K, (u, o) => dive(head - u * 22 * F.k, o), big, { open: .3 + .5 * S.span(TEAR + .1, TEAR + .5) * (1 - S.span(HIT, HIT + .3)), time: t * 2.2, hot: 1, k: 1 - S.span(8.85, 9.2) });
      if (t >= TEAR && dt) { a.set(F.p.x, top - 2, F.p.z); for (let i = 0; i < (lite ? 3 : 7); i++) { const q = Math.random() * TAU, r = (2 + Math.random() * 3) * F.k; K.fly({ cell: 'dot', at: c.set(F.p.x + sin(q) * r, top - 1 - Math.random() * 5, F.p.z + cos(q) * r), v: d.set(0, -16 - Math.random() * 8, 0), life: .7, size: .2, to: .1, edge: SEA, core: FOAM, add: .6, long: .06 }); } }
      if (t >= HIT - .1 && t < CALM - .1) { // it strikes: a pillar, a crown, and a wall that runs out over you
        const p = t - HIT, w = pillar.material.uniforms, fallY = F.p.y; pillar.visible = true; pillar.position.set(F.p.x, fallY, F.p.z); w.time.value = -t; w.run.value = 1.6; w.r.value = (1.4 + 2.4 * S.span(HIT - .1, HIT + .25)) * F.k; w.tall.value = HIGH * 1.05; w.lean.value = .06; w.k.value = .6 * S.span(HIT - .1, HIT + .05) * (1 - S.span(8.7, 9.2));
        const o = crown.material.uniforms; crown.visible = p > 0; crown.position.copy(pillar.position); o.time.value = t; o.r.value = (1.8 + 5.4 * (1 - exp(-max(0, p) * 2.6))) * F.k; o.tall.value = max(.01, 6.4 * F.k * sin(PI * clamp(p / 1.25 + .04))); o.lean.value = .75; o.k.value = 1 - S.span(8.9, 9.3);
        const s = surge.material.uniforms, reach = S.dist + 9; surge.visible = p > .12; surge.position.copy(pillar.position); s.time.value = t * .8; s.r.value = 2 + reach * pow(S.lin(HIT + .1, CALM - .1), 1.15); s.tall.value = (2.2 + 1.7 * S.span(HIT, 9)) * (1 - .35 * S.span(9.1, CALM)); s.lean.value = .55; s.k.value = S.span(HIT + .1, HIT + .3);
        F.mood('daze'); F.push(1.1 * F.k * S.span(HIT, 8.6)); F.tint(0x9fe8ff, .8 * (1 - S.lin(HIT, 9.2))); if (S.at(HIT + .02)) clouds(F.p, lite ? 16 : 30, 3 * F.k, 12 * F.k, 2.2 * F.k); if (dt && t < 9) clouds(F.p, 1, 3 * F.k, 9, 1.6 * F.k); S.ring(F.chest(a), F.tall * (.3 + p * 1.7), F.tall * .08, SEA, exp(-max(0, p) * 2.4) * (p > 0)); S.wind(0, .3, -1.6, S.span(HIT, 9)); if (p > 0) S.shake(.05 * exp(-p)); if (t < 8.75) S.slow(p < .3 ? .55 : 1); }
      if (t > OVER - .15 && t < CALM + .5) S.flash(.92 * S.span(OVER - .1, OVER + .3) * (1 - S.span(CALM - .02, CALM + .5)), '#04204a');
      if (t > OVER - .02) F.gone = true; // the wave took it along
      if (t >= CALM - .25) { // still
        const u = flood.material.uniforms; flood.visible = true; flood.position.set(me.x, max(me.y, F.p.y) + .16, me.z); u.time.value = t; u.k.value = 1; u.here.value.copy(me); u.foe.value.copy(F.p); u.glow.value = .22 * S.span(10.1, 11); u.ring.value = t > LAST ? t - LAST : -1; const go = t * 1.05; sideV.set(fwd.z, 0, -fwd.x); bodyOn(u.body, (q, o) => { const w = go - q * 2.9, r = 3.1 + .5 * sin(q * 7 - t * 2); o.set(me.x + fwd.x * 1.7 + sin(w) * r, 0, me.z + fwd.z * 1.7 + cos(w) * r); }, .62);
        if (t > 10) dragon.pose(K, (q, o) => { const w = go - q * 3.6, r = 3.1 + .35 * sin(q * 7 - t * 2); o.set(me.x + fwd.x * 1.7 + sin(w) * r, flood.position.y - .1 + .3 * S.span(10, 10.8) * (1 - q * .8) + .1 * sin(q * 11 - t * 2.4), me.z + fwd.z * 1.7 + cos(w) * r); }, .3, { open: .12, time: t, k: S.span(10, 10.7), flap: .4 }); // it swims round you once more, its back out of the water
        F.mood('daze'); F.push(1.1 * F.k); F.tint(0x4a90c0, .3); if (dt && t < 10.4 && Math.random() < .5 * (1 - S.lin(CALM, 11))) rain(-7, 1); K.light(0x4ad4ff, .35 * S.span(10.1, 11), a.set(me.x, me.y - .3, me.z)); if (t > LAST - .45 && t < LAST) { const q = (t - LAST + .45) / .45; a.copy(tip).setY(mix(max(tip.y, me.y + .9), me.y + .16, q * q)); a.x = me.x + fwd.x * .4; a.z = me.z + fwd.z * .4; K.style(SEA, 0xffffff, 1, .9).board('dot', a, .16); } }
    }, dispose() { for (const [o, m] of old) o.layers.mask = m; dragon.dispose(); for (const m of [sky, flood, crown, surge, pillar]) { m.geometry.dispose(); m.material.dispose(); } G.removeFromParent(); early?.(); } };
  } };
