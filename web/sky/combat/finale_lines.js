// What the long film of 60 Hot Lines (finale_60.js) is made of. Three things to draw, everything moves on the graphics card.
//   createStrokes(lines, wide, C)     strokes of a burning dry brush. lines: [[Vector3, ...], ...] the way of each     set(i, seen, heat, k): how far it is drawn, 0 coal .. 1 white, how strong
//   createCuts(planes, C)   a giant cut along flat planes, clean and glowing inside: he slides apart and burns away to ash     planes: [[normal, a point in it], ...]
//     work(body, k, floor)   one bite of the work each time, true when it is ready: do it while nobody looks at him       hot(i, k): how the seam of a plane glows
//     look.go: seconds since he came apart, or -1 · look.burn 0..1.4: how much is ash already · look.day 0..1: night or daylight on him       mesh, ash: put them in a scene
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
const { sin, cos, min, max, floor: whole, PI } = Math, V = () => new T.Vector3(), rnd = i => { const v = sin(i * 91.7 + 3.1) * 43758.5453; return v - whole(v); };
const NOISE = 'float h3(vec3 p){p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z);}';
const free = (m, order) => { m.frustumCulled = false; m.renderOrder = order; m.userData.first = m.userData.always = true; return m; };
export const MOST = 48; // pieces
const ROUND = 2.1; // so much wider than the stroke is what is drawn: the hot air round it

export function createStrokes(lines, wide, C, flat = false, pull = 0) { // pull: they lie this far before what they are written on
  const n = lines.length, P = 34, at = [], way = [], info = [], idx = [], a = V(), b = V(), look = Array.from({ length: n }, () => new T.Vector4(0, 0, 0, 0));
  lines.forEach((l, i) => { const curve = new T.CatmullRomCurve3(l), from = at.length / 3; for (let j = 0; j < P; j++) { const u = j / (P - 1); curve.getPoint(u, a); curve.getTangent(u, b); for (const s of [-1, 1]) { at.push(a.x, a.y, a.z); way.push(b.x, b.y, b.z); info.push(u, s, i); } if (j) { const q = from + j * 2; idx.push(q - 2, q - 1, q, q - 1, q + 1, q); } } });
  const g = new T.BufferGeometry(); for (const [k, l] of [['position', at], ['way', way], ['info', info]]) g.setAttribute(k, new T.Float32BufferAttribute(l, 3)); g.setIndex(idx);
  const m = new T.ShaderMaterial({ uniforms: { look: { value: look }, time: { value: 0 }, wide: { value: wide }, pull: { value: pull }, edge: { value: C.edge }, hot: { value: C.hot }, white: { value: C.white } }, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec3 way,info;uniform vec4 look[${n}];uniform float wide,pull,time;varying vec3 vI;varying vec4 vL;void main(){vI=vec3(info.x,info.y*${ROUND},info.z);vL=look[int(info.z+.5)];float u=info.x,w=(.03+.97*pow(smoothstep(0.,.34,u),.8))*(1.-.8*smoothstep(.45,1.,u));vec3 s=normalize(cross(way,${flat ? 'vec3(0.,1.,0.)' : 'cameraPosition-position'}));
      float air=(sin(u*37.-time*8.+info.z*2.)+.6*sin(u*23.+time*5.3+info.z*5.))*(.015+.045*vL.y);vec3 p=position+s*(info.y*${ROUND}*w*(1.+.5*vL.w)+air)*wide;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(pull>0.){vec4 q=projectionMatrix*viewMatrix*vec4(p+normalize(cameraPosition-p)*pull,1.);gl_Position.z=q.z/q.w*gl_Position.w;}}`,
    // hairs of unequal width that wander, run dry and skip over the grain of the paper; the heat goes from coal over your colour to white; round it the glow of hot air, licking up
    fragmentShader: `uniform vec3 edge,hot,white;uniform float time;varying vec3 vI;varying vec4 vL;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){float u=vI.x,v=vI.y,z=vI.z*17.3;if(vL.z<.004||u>vL.x)discard;float a=abs(v),in_=1.-a,dry=smoothstep(.3,1.,u);
      float x=v+.16*(n(vec2(u*5.+z,v*1.5))-.5);x+=.12*sin(x*4.1+z);float hair=.5*n(vec2(x*7.+z,u*1.7))+.32*n(vec2(x*19.+z,u*3.1+z))+.18*n(vec2(x*47.+z,u*7.3)),paper=.6*n(vec2(v*9.+z,u*83.))+.4*n(vec2(v*21.,u*190.+z)),ink=hair*.74+paper*.26;
      float body=smoothstep(0.,.14,in_-.34*hair*(.35+dry))*smoothstep(-.05,.13,ink-.2-.36*dry);float head=smoothstep(.16,0.,vL.x-u)*step(vL.x,.995),heat=clamp(vL.y+head,0.,1.);
      float vein=n(vec2(x*5.+z,u*19.-time*.5)),beat=.75+.25*sin(time*2.6+vein*9.+z),temp=heat*.72+(ink-.45)*.8+.24*smoothstep(.1,.9,in_)+.42*smoothstep(.55,.85,vein)*beat;
      vec3 c=mix(edge*.05,edge*.85,smoothstep(.02,.32,temp));c=mix(c,mix(edge,hot,.8)*1.05,smoothstep(.3,.58,temp));c=mix(c,white,smoothstep(.58,.92,temp));
      float lick=n(vec2(u*21.+z,v*1.7-sign(v)*time*2.2)),halo=pow(clamp(1.-(a-.35)/${(ROUND - .35).toFixed(2)},0.,1.),2.2)*(.45+.9*lick)*smoothstep(0.,.08,u)*smoothstep(1.,.75,u);
      float o=body*vL.z,l=halo*(.16+.62*heat)*vL.z;gl_FragColor=vec4(c*o+mix(edge,hot,.35*heat*in_)*l*(1.-.6*o),o*.94);
      #include <colorspace_fragment>
    }` });
  const mesh = free(new T.Mesh(g, m), 7); mesh.name = 'combat-finale-strokes'; return { mesh, time(t) { m.uniforms.time.value = t; }, set(i, seen, heat, k, big = 0) { look[i].set(seen, heat, k, big); mesh.visible = look.some(q => q.z > .004); }, dispose() { mesh.removeFromParent(); g.dispose(); m.dispose(); } };
}

// ------------------------------------------------------------ cutting
// l: triangles, each point 9 numbers (place, normal, uv, paint); of: which side of the planes each triangle lies on. Those that a plane goes through become three.
export function slice(l, of, nx, ny, nz, d, bit) {
  const out = [], side = [], at = (a, b, u) => { for (let k = 0; k < 9; k++) out.push(l[a + k] + (l[b + k] - l[a + k]) * u); }, put = a => { for (let k = 0; k < 9; k++) out.push(l[a + k]); };
  for (let i = 0, t = 0; i < l.length; i += 27, t++) {
    const p = [i, i + 9, i + 18], e = p.map(a => l[a] * nx + l[a + 1] * ny + l[a + 2] * nz - d), up = e.map(x => x >= 0), n = up[0] + up[1] + up[2];
    if (n === 0 || n === 3) { put(p[0]); put(p[1]); put(p[2]); side.push(of[t] | (n ? bit : 0)); continue; }
    const one = n === 1, j = up.indexOf(one), A = p[j], B = p[(j + 1) % 3], C = p[(j + 2) % 3], u = e[j] / (e[j] - e[(j + 1) % 3]), v = e[j] / (e[j] - e[(j + 2) % 3]); // A stands alone
    put(A); at(A, B, u); at(A, C, v); side.push(of[t] | (one ? bit : 0)); const rest = of[t] | (one ? 0 : bit); at(A, B, u); put(B); put(C); at(A, B, u); put(C); at(A, C, v); side.push(rest, rest);
  }
  return [out, side];
}
// the pieces: everything on the same side of all planes. The smallest go with their nearest neighbour.
export function sort(l, of) {
  const all = new Map(); for (let t = 0; t < of.length; t++) { let c = all.get(of[t]); if (!c) all.set(of[t], c = { key: of[t], n: 0, x: 0, y: 0, z: 0, r: 0 }); c.n++; for (let j = 0; j < 3; j++) { c.x += l[t * 27 + j * 9] / 3; c.y += l[t * 27 + j * 9 + 1] / 3; c.z += l[t * 27 + j * 9 + 2] / 3; } }
  const list = [...all.values()].sort((a, b) => b.n - a.n); for (const c of list) { c.x /= c.n; c.y /= c.n; c.z /= c.n; } const big = list.filter((c, i) => i < MOST && (c.n >= 24 || i < 4)), id = new Map(big.map((c, i) => [c.key, i]));
  for (const c of list) if (!id.has(c.key)) { let best = 0, far = 1e9; big.forEach((b, i) => { const d = (b.x - c.x) ** 2 + (b.y - c.y) ** 2 + (b.z - c.z) ** 2; if (d < far) { far = d; best = i; } }); id.set(c.key, best); }
  return { big, of: of.map(k => id.get(k)) };
}
export function createCuts(planes, C) {
  const pc = Array.from({ length: MOST }, () => new T.Vector4()), po = Array.from({ length: MOST }, () => new T.Vector4()), pl = planes.map(([n, p]) => new T.Vector4(n.x, n.y, n.z, n.dot(p))), heat = new Float32Array(planes.length), num = planes.length;
  const look = { go: -1, burn: 0, day: 0 }, U = { map: { value: null }, pc: { value: pc }, po: { value: po }, pl: { value: pl }, heat: { value: heat }, go: { value: -1 }, burn: { value: 0 }, day: { value: 0 }, k: { value: 1 }, low: { value: 0 }, edge: { value: C.edge }, hot: { value: C.hot }, white: { value: C.white } };
  const FIELD = `float cutAt(vec3 q,out float g){float d=99.;g=0.;for(int i=0;i<${num};i++){float e=abs(dot(pl[i].xyz,q)-pl[i].w)/k;d=min(d,e);g=max(g,heat[i]*(smoothstep(.16,.03,e)+.35*smoothstep(.9,0.,e)));}return d;}`;
  const mat = new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, toneMapped: false, vertexShader: `attribute vec2 which;uniform vec4 pc[${MOST}],po[${MOST}];uniform float go,k,low;varying vec3 vQ,vN,vP;varying vec2 vU;varying vec2 vW;
    vec3 turn(vec3 v,vec3 a,float r){return v*cos(r)+cross(a,v)*sin(r)+a*dot(a,v)*(1.-cos(r));}
    void main(){int i=int(which.x+.5);vec4 c=pc[i],o=po[i];float t=max(0.,go-o.w*.18),s=1.-exp(-t*2.6),f=max(0.,t-.3-.35*o.w);vec3 x=normalize(vec3(fract(o.w*7.3)-.5,.35,fract(o.w*13.7)-.5));float r=(o.w-.5)*(.5*s+.9*f);
      vec3 p=c.xyz+turn(position-c.xyz,x,r)+o.xyz*k*(2.*s+.9*t)-vec3(0.,k*3.2*f*f,0.);p.y=max(p.y,low+.04+.02*fract(o.w*31.)+.1*max(0.,position.y-c.y));vQ=position;vN=turn(normal,x,r);vP=p;vU=uv;vW=vec2(which.y,o.w);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform sampler2D map;uniform vec4 pl[${num}];uniform float heat[${num}],burn,day,k,go;uniform vec3 edge,hot,white;varying vec3 vQ,vN,vP;varying vec2 vU,vW;${NOISE}${FIELD}
    void main(){vec3 q=vQ/k;float g,d=cutAt(vQ,g),n=n3(q*2.1)*.62+n3(q*6.3)*.38,left=d*.3+n*.62+vW.y*.22-burn;if(burn>0.&&left<0.)discard;
      vec3 N=normalize(vN),E=normalize(cameraPosition-vP);if(dot(N,E)<0.)N=-N;float sun=max(0.,dot(N,normalize(vec3(.4,.8,.45)))),rim=pow(1.-max(0.,dot(N,E)),3.);vec3 c;
      if(!gl_FrontFacing){float v=n3(q*5.+vec3(0.,go*.3,0.));c=mix(edge*.5,mix(hot,white,v*v),smoothstep(.2,.8,v)*exp(-max(0.,go)*.55));}
      else{vec3 s=texture2D(map,vU).rgb,cold=vec3(.012,.01,.016)+edge*rim*.35,lit=s*(.22+.3*N.y+.55*sun)*.5+rim*.06;c=mix(cold,lit,day);c=mix(c,c*.25,smoothstep(.5,.1,left)*step(.001,burn));}
      c=mix(c,mix(hot,white,smoothstep(.55,1.,g)),clamp(g,0.,1.));if(burn>0.){float e=smoothstep(.1,.02,left);c=mix(c,mix(edge,hot,smoothstep(.05,.01,left)),e);}
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` });
  const mesh = free(new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(new Float32Array(9), 3)), mat), 4.5); mesh.name = 'combat-finale-cuts'; mesh.visible = false;
  // the ash: where he was, a flake comes loose at the moment that the fire is there, glows, and goes up on the warm air
  const ashMat = new T.ShaderMaterial({ uniforms: { ...U, high: { value: 800 } }, transparent: true, depthWrite: false, toneMapped: false, vertexShader: `uniform vec4 pl[${num}];uniform float heat[${num}],burn,go,k,low,high;attribute vec3 seed;varying float vA;varying vec3 vS;${NOISE}${FIELD}
    void main(){float g,d=cutAt(position,g);float born=.25+(d*.3+seed.x*.7)*1.5,t=go-born;vec3 p=position;vS=seed;float life=2.1+2.6*seed.y;vA=t<0.||t>life?0.:min(1.,t*5.)*(1.-t/life);
      p+=k*vec3(sin(t*1.7+seed.z*40.)*.35*t+(seed.y-.5)*1.4*t,1.15*t*(.5+seed.x)-.12*t*t,cos(t*1.3+seed.x*50.)*.35*t+(seed.z-.5)*1.4*t);p.y=max(p.y,low+.05);vS.x=exp(-max(0.,t)*1.5);vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=vA<=0.?0.:clamp(k*(.1+.16*seed.z)*high/-v.z,1.5,16.);}`,
    fragmentShader: 'uniform vec3 edge,hot,white;varying float vA;varying vec3 vS;void main(){vec2 q=gl_PointCoord-.5;float c=cos(vS.z*6.3),s=sin(vS.z*6.3);q=vec2(q.x*c-q.y*s,(q.x*s+q.y*c)*(1.4+vS.y));if(vA<=.01||length(q)>.48)discard;gl_FragColor=vec4(mix(vec3(.05,.045,.05),mix(edge,white,vS.x*vS.x),smoothstep(.12,.5,vS.x)),min(1.,vA*1.6));\n#include <colorspace_fragment>\n}' });
  const ash = free(new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(new Float32Array(3), 3)), ashMat), 8); ash.name = 'combat-finale-ash'; ash.visible = false;
  let job = null, ready = false; const G = { mesh, ash, look, pieces: 0, triangles: 0, get ready() { return ready; }, hot(i, k) { heat[i] = k; },
    work(body, k, floor, low) { if (ready) return true; job ||= bites(body, k, floor, low); ready = !!job.next().done; return ready; },
    step(high = 800) { U.go.value = look.go; U.burn.value = look.burn; U.day.value = look.day; ashMat.uniforms.high.value = high; mesh.visible = ready && look.burn < 1.5; ash.visible = ready && look.go > .2; },
    dispose() { for (const m of [mesh, ash]) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } } }; return G;
  function* bites(body, k, floor, low) {
    const { mesh: m, form, frame } = body, A = form.geometry.attributes, I = form.geometry.index.array, [from, count] = form.ranges[0], M = frame.boneMatrices, W = m.matrixWorld, m4 = new T.Matrix4(), B = Array.from({ length: M.length / 16 }, (_, i) => new T.Matrix4().multiplyMatrices(W, m4.fromArray(M, i * 16))), p = V(), q = V(), s = V(), u = V(), n = A.position.count, at = new Float32Array(n * 9), had = new Uint8Array(n), used = [];
    for (let i = from; i < from + count; i++) if (!had[I[i]]) { had[I[i]] = 1; used.push(I[i]); }
    for (let c = 0; c < used.length; c++) { const i = used[c]; q.set(0, 0, 0); s.set(0, 0, 0); let sum = 0; for (let j = 0; j < 4; j++) { const w = A.skinWeight.getComponent(i, j); if (w < .002) continue; const b = B[A.skinIndex.getComponent(i, j)]; q.addScaledVector(p.fromBufferAttribute(A.position, i).applyMatrix4(b), w); s.addScaledVector(u.fromBufferAttribute(A.normal, i).transformDirection(b), w); sum += w; } q.multiplyScalar(1 / (sum || 1)); s.normalize(); at.set([q.x, q.y, q.z, s.x, s.y, s.z, A.uv.getX(i), A.uv.getY(i), A.mat?.getX(i) || 0], i * 9); if (c % 2500 === 2499) yield; }
    let l = new Float32Array(count * 9), of = new Int32Array(count / 3); for (let i = 0; i < count; i++) l.set(at.subarray(I[from + i] * 9, I[from + i] * 9 + 9), i * 9); yield;
    for (let i = 0; i < num; i++) { [l, of] = slice(l, of, pl[i].x, pl[i].y, pl[i].z, pl[i].w, 1 << i); yield; }
    const S = sort(l, of); yield; const mid = V(); for (const c of S.big) mid.add(p.set(c.x, c.y, c.z)); mid.multiplyScalar(1 / S.big.length);
    S.big.forEach((c, i) => { q.set(0, 0, 0); pl.forEach((w, j) => { const d = c.x * w.x + c.y * w.y + c.z * w.z - w.w; q.x += w.x * Math.sign(d) * .25; q.y += w.y * Math.sign(d) * .25; q.z += w.z * Math.sign(d) * .1; }); q.addScaledVector(s.set(c.x, c.y, c.z).sub(mid).multiplyScalar(1 / k), .22); q.multiplyScalar(min(1, 1.1 / (q.length() || 1))); pc[i].set(c.x, c.y, c.z, 1); po[i].set(q.x, q.y, q.z, rnd(i + 1)); });
    const N = l.length / 9, P = new Float32Array(N * 3), Q = new Float32Array(N * 3), uv = new Float32Array(N * 2), wh = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const o = i * 9; P[i * 3] = l[o]; P[i * 3 + 1] = l[o + 1]; P[i * 3 + 2] = l[o + 2]; Q[i * 3] = l[o + 3]; Q[i * 3 + 1] = l[o + 4]; Q[i * 3 + 2] = l[o + 5]; uv[i * 2] = l[o + 6]; uv[i * 2 + 1] = l[o + 7]; wh[i * 2] = S.of[whole(i / 3)]; wh[i * 2 + 1] = l[o + 8]; }
    const g = new T.BufferGeometry(); for (const [name, size, a] of [['position', 3, P], ['normal', 3, Q], ['uv', 2, uv], ['which', 2, wh]]) g.setAttribute(name, new T.BufferAttribute(a, size)); mesh.geometry.dispose(); mesh.geometry = g; U.map.value = form.picture; U.k.value = k; U.low.value = floor; G.pieces = S.big.length; G.triangles = N / 3; yield;
    const many = low ? 360 : 700, a = new Float32Array(many * 3), r = new Float32Array(many * 3); for (let i = 0; i < many; i++) { const j = whole(rnd(i * 3 + 7) * N); a.set([P[j * 3], P[j * 3 + 1], P[j * 3 + 2]], i * 3); r.set([rnd(i + .3), rnd(i * 1.7 + 9), rnd(i * 2.3 + 4)], i * 3); } const h = new T.BufferGeometry(); h.setAttribute('position', new T.BufferAttribute(a, 3)); h.setAttribute('seed', new T.BufferAttribute(r, 3)); ash.geometry.dispose(); ash.geometry = h;
  }
}
