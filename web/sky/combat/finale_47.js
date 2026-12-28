// 47 SKY HAND, the long film. In a fight something unseen lifts them and lets them drop; here you see at last whose hand that is: you open your palm, the giant is torn out of the
// ground with the earth still under it, above the clouds a hand as big as a hill rises, turns over and dives; it takes the giant, lifts it, and puts it back. Its print stays.
// How a film is made: finale.js. The hand itself: sky_hand.js.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { clamp, smooth, mix, noise } from './spell_kit.js';
import { createHand, ready, handPaint } from './sky_hand.js'; import { keeper } from './finale_spare.js';
import { createFall } from './finale_fall.js';
import { wave, air, grain, fall } from './sound_wave.js';
import own from './sound_more_great.js';
const { sin, cos, PI, min, max, exp, abs, floor, hypot } = Math, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), GOLD = 0xffb030, WARM = 0xffd27a, PALE = 0xfff4cc;
export const TEAR = 1.55, ABOVE = 3.05, TURN = 4.7, DIVE = 5.4, CLENCH = 6.95, GRIP = 7.5, SQUEEZE = 8.15, FALL = 8.89, HIT = 9.25, LONG = 11.8;
const OPEN = [-1.7, -.5, -1.5, -.4, .8, .28, -.16, .04, 0, 0, 0, .25, -.15, .85], LIFT = [-1.8, -.45, -1.55, -.35, .8, .1, -.26, .05, 0, 0, 0, .18, 1.32, 1], HOLD = [-1.2, .2, -1.1, .1, .7, .45, -.3, .1, 0, 0, 0, .5, 1.5, .8], DOWN = [-1.6, -.4, -.9, -.6, .8, -.5, .62, 0, -.03, .5, .1, .1, -.35, .3], REST = [-.8, .1, -.4, -.3, .5, -.25, .3, 0, 0, .26, .08, .25, -.3, .3];
// How high the giant hangs (1 = as high as it goes), and how far the hand is from it (1: still in the clouds).
export const high = t => t < TEAR ? 0 : t < FALL ? .62 * smooth((t - TEAR) / 1.3) + .04 * sin((t - TEAR) * 2.4) * smooth((t - 2.6) / .5) * (1 - smooth((t - GRIP + .3) / .3)) + .38 * smooth((t - GRIP - .25) / .8) : max(0, 1 - ((t - FALL) / (HIT - FALL)) ** 2);
export const reach = t => 1 - smooth((t - DIVE - .45) / (CLENCH - DIVE - .5)); // its shadow comes first
export const grip = t => t < DIVE ? 0 : mix(mix(.12 + .04 * sin(t * 3), .54, smooth((t - GRIP) / .2)) + .13 * smooth((t - SQUEEZE) / .08) * (1 - .5 * smooth((t - SQUEEZE - .3) / .2)), .03, smooth((t - HIT + .13) / .15));

const fbm = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float f(vec2 p){return n(p)*.55+n(p*2.1+3.)*.28+n(p*4.3+7.)*.17;}`;
const plain = 'varying vec3 vP;varying vec2 vU;void main(){vP=position;vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
function heaven() { // the evening above the clouds: a low sun, a high dark with the first stars
  return new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, vertexShader: plain, fragmentShader: `varying vec3 vP;${fbm} void main(){vec3 d=normalize(vP),s=normalize(vec3(-.42,.09,-.9));float y=d.y,a=max(dot(d,s),0.);vec3 c=mix(vec3(.62,.26,.13),vec3(.13,.07,.20),smoothstep(-.02,.24,y));c=mix(c,vec3(.018,.022,.075),smoothstep(.16,.62,y));
    c+=vec3(1.,.55,.2)*pow(a,14.)*.55+vec3(1.,.75,.4)*pow(a,120.)*.9+vec3(1.,.95,.8)*smoothstep(.9988,.9993,a);float w=f(vec2(atan(d.x,-d.z)*5.,y*26.));c+=vec3(.55,.25,.16)*smoothstep(.55,.8,w)*smoothstep(.3,.05,y)*.5;
    vec2 q=vec2(atan(d.x,-d.z)*60.,y*70.),i=floor(q);c+=step(.965,h(i))*smoothstep(.22,0.,length(fract(q)-.5))*smoothstep(.18,.5,y)*.9;gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }` });
}
function sea(low, hue) { // clouds from above: hills that roll, and swell where the hand comes through
  const g = new T.PlaneGeometry(230, 190, low ? 74 : 120, low ? 62 : 100).rotateX(-PI / 2); g.translate(0, 0, -45);
  return new T.Mesh(g, billows(hue));
}
const billows = hue => new T.ShaderMaterial({ toneMapped: false, uniforms: { hue, t: { value: 0 }, up: { value: 0 }, open: { value: 0 } }, vertexShader: `uniform float t,up,open;varying vec3 vW,vN;varying float vH;${fbm}
    float hill(vec2 p){float r=length(p),a=f(p*.075+vec2(t*.10,t*.05)),b=1.-abs(2.*n(p*.17-vec2(t*.13,0.))-1.);return (a*a*11.+b*2.6)*(1.-.55*open*exp(-r*r*.012))+up*8.*exp(-r*r*.012)-open*15.*exp(-r*r*.022)+up*1.6*sin(r*.55-t*5.)*exp(-r*.05);}
    void main(){vec3 p=position;float e=1.1,q=hill(p.xz);vN=normalize(vec3(q-hill(p.xz+vec2(e,0.)),e*.8,q-hill(p.xz+vec2(0.,e))));p.y+=q-6.;vH=q;vW=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform vec3 hue;uniform float open,up;varying vec3 vW,vN;varying float vH;${fbm} void main(){vec3 N=normalize(vN);float g=f(vW.xz*.55+vH*.2);N=normalize(N+vec3(g-.5,0.,n(vW.xz*.9+5.)-.5)*.7);float l=smoothstep(-.25,.9,dot(N,normalize(vec3(-.55,.42,-.45)))),r=length(vW.xz);vec3 c=mix(vec3(.10,.07,.17),vec3(.96,.55,.32),l);c=mix(c,vec3(1.,.86,.64),smoothstep(.72,1.,l)*.8);c*=.62+.075*clamp(vH,0.,7.);
    c+=hue*(up*.6+open*.35)*exp(-r*r*.009);float far=smoothstep(40.,135.,length(vW.xz-vec2(0.,30.)));c=mix(c,vec3(.60,.27,.15),far);gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }` });
const hole = hue => new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, toneMapped: false, uniforms: { hue, t: { value: 0 }, k: { value: 0 }, open: { value: 0 } }, vertexShader: plain, // the same clouds from below: they turn, and make way
  fragmentShader: `uniform vec3 hue;uniform float t,k,open;varying vec3 vP;${fbm} void main(){float r=length(vP.xy),a=atan(vP.y,vP.x)+2.2/(r+.35)+t*.25;vec2 q=vec2(cos(a),sin(a))*r;float w=f(q*4.2+3.)*.7+f(q*9.)*.3,edge=.04+.24*open;float x=r-edge-(w-.5)*.2;float full=smoothstep(0.,.10,x)*smoothstep(1.,.45,r+(w-.5)*.35);vec3 c=mix(vec3(.035,.03,.06),vec3(.30,.19,.17),w*w*1.4);c+=mix(hue,vec3(1.,.7,.4),.45)*exp(-max(x,0.)*13.)*(.35+1.1*w)*open+vec3(1.,.9,.6)*exp(-max(x,0.)*45.)*open;float in_=(1.-smoothstep(0.,.10,x))*open*(.55-.35*r/edge);c=mix(vec3(1.,.72,.34),c,smoothstep(0.,.10,x));gl_FragColor=vec4(c,k*max(full,in_));
  #include <colorspace_fragment>
  }` });
const STONE = `varying vec3 vN;varying float vY;`, stone = hue => new T.ShaderMaterial({ toneMapped: false, uniforms: { sun: { value: V(.4, .8, .3) }, heat: { value: 0 }, hue }, vertexShader: `${STONE}void main(){mat4 m=modelMatrix;
    #ifdef USE_INSTANCING
    m=m*instanceMatrix;
    #endif
    vN=mat3(m)*normal;vY=position.y;gl_Position=projectionMatrix*viewMatrix*m*vec4(position,1.);}`, fragmentShader: `${STONE}uniform vec3 sun,hue;uniform float heat;void main(){vec3 N=normalize(vN);float l=smoothstep(-.4,1.,dot(N,normalize(sun)));vec3 c=mix(vec3(.05,.04,.055),vec3(.40,.31,.22),l);c+=hue*heat*(.12+.5*smoothstep(.2,-1.,N.y));gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }` });
const broken = () => { const g = new T.ConeGeometry(1, 1, 11, 3).rotateX(PI).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = noise(Math.round(x * 40) * 1.3 + Math.round(y * 40) * 7.1 + Math.round(z * 40) * 3.7), k = 1 + (q - .5) * .5; p.setXYZ(i, x * k, y > .49 ? 0 : (y - .5) * (.75 + q * .6), z * k); } g.computeVertexNormals(); return g; };
const PRINT = `float seg(vec2 p,vec2 a,vec2 b,float r,float s){vec2 u=b-a,v=p-a;float k=clamp(dot(v,u)/dot(u,u),0.,1.);return length(v-u*k)-mix(r,s,k);}
  float hand(vec2 p){float d=seg(p,vec2(-.14,.22),vec2(-.24,.86),.3,.22);d=min(d,seg(p,vec2(.14,.22),vec2(.24,.95),.3,.22));d=min(d,seg(p,vec2(.4,1.2),vec2(.5,2.1),.14,.115));d=min(d,seg(p,vec2(.13,1.3),vec2(.15,2.35),.145,.115));d=min(d,seg(p,vec2(-.14,1.24),vec2(-.24,2.2),.14,.11));d=min(d,seg(p,vec2(-.39,1.05),vec2(-.6,1.82),.12,.1));d=min(d,seg(p,vec2(.36,.45),vec2(.98,1.2),.2,.12));return d;}`;
const print = hue => new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { hue, k: { value: 0 }, heat: { value: 0 }, t: { value: 0 }, big: { value: 1 } }, vertexShader: plain,
  fragmentShader: `uniform vec3 hue;uniform float k,heat,t,big;varying vec3 vP;varying vec2 vU;${fbm}${PRINT} void main(){vec2 p=((vU-.5)*3.6)/big+vec2(.1,1.1);float w=f(p*5.),d=hand(p)+(w-.5)*.05,in_=smoothstep(.03,-.05,d),crack=smoothstep(.045,0.,abs(n(p*3.2)-.5))*smoothstep(1.0,.1,d)*smoothstep(1.7,1.1,length((vU-.5)*3.6)),r=length(p-vec2(0.,.68));
  float line=smoothstep(.05,0.,abs(d));float sign=smoothstep(.03,.01,abs(r-.3))+smoothstep(.02,.006,abs(r-.22));vec3 fire=hue*(line*1.25+in_*(.32+.5*w)+crack*.8+in_*sign*.9)+vec3(1.,.9,.65)*line*heat*.8;float dark=in_*.72+crack*.35;gl_FragColor=vec4(fire*heat,1.);
  #include <colorspace_fragment>
  float a=k*max(dark,min(1.,line+crack)*heat*.5);gl_FragColor=vec4(gl_FragColor.rgb*k,a);}` });

// A tall picture is taken from 1.35 times as far off (finale.js), above the clouds 1.6 times: that is among the trees, and inside a cloud. Here the lens stays where it is, and on the island sees wider.
let aspect = 2; const close = shots => shots.map(s => s.on === 'me' || s.from > CLENCH ? s : { ...s, get keys() { return aspect > .85 ? s.keys : s.keys.map(([t, e, l, fov, roll]) => [t, e.map((x, i) => l[i] + (x - l[i]) / (s.on === 'space' ? 1.6 : 1.35)), l, s.on === 'space' ? fov : min(74, fov * 1.17), roll]); } });
// What the film paints with, made unseen during the fight as well
const keep = keeper(), paints = () => { const g = new T.PlaneGeometry(1, 1), hue = { value: new T.Color() }; return [new T.Mesh(g, heaven()), new T.Mesh(g, billows(hue)), new T.Mesh(g, hole(hue)), new T.Mesh(g, stone(hue)), new T.InstancedMesh(g, stone(hue), 1), new T.Mesh(g, print(hue)), handPaint()]; };
export default { id: 47, slow: [[8.15, 8.24, 0.16], [9.18, 9.25, 0.5]], long: LONG, late: DIVE,
  sounds: { ...own.make[47],
    tear: () => { const r = grain(4701); return wave(1.7, (t, s) => { const u = min(1, t / 1.2), z = air(s, r, .12 + .2 * u, .02); return (z * (1.1 + 1.6 * (abs(sin(t * 31) * sin(t * 7.3)) > .55 ? 1 : 0)) + .5 * sin(TAU * (38 + 16 * u) * t)) * min(1, t / .12) * exp(-max(0, t - 1) * 5); }, .8, .1); },
    choir: () => wave(2.9, t => { const e = min(1, t / 1.3) * min(1, (2.9 - t) / .7); let o = 0; for (const [f, k] of [[110, .5], [164.8, .4], [220, .42], [277.2, .3], [329.6, .26], [440, .16]]) o += k * sin(TAU * f * t + .9 * sin(TAU * 5.1 * t + f)) * (.8 + .2 * sin(t * 3 + f)); return o * e; }, .55, .1),
    dive: () => { const r = grain(4703); return wave(1.5, (t, s) => air(s, r, .06 + .5 * (t / 1.5) ** 2, .015) * (.15 + (t / 1.5) ** 2) * 2 + .3 * sin(TAU * (160 - 70 * t) * t) * t / 1.5, .75, .12); },
    close: () => { const r = grain(4704); return wave(.8, (t, s) => 1.1 * fall(150, 42, 16, t) * exp(-t * 5) + .8 * air(s, r, .4 * exp(-t * 6) + .03, .03) * exp(-t * 6) + .25 * sin(TAU * 196 * t) * exp(-t * 4), .85, .05); } },
  shots: close([
    { from: 0, to: TEAR, on: 'me', dark: .45, hot: 0, ease: 'soft', keys: [[0, [1.9, .6, 3.1], [0, 1.2, 0], 44], [TEAR, [1.2, .55, 2.5], [0, 2.05, 0], 42, -.03]] },
    { from: TEAR, to: ABOVE, on: 'foe', dark: .55, ease: 'out', keys: [[TEAR, [6.5, 1.1, 9.5], [0, 4.2, 0], 56, .03], [ABOVE, [8, .9, 11.5], [0, 7.2, 0], 54, -.02]] },
    { from: ABOVE, to: DIVE, on: 'space', ease: 'soft', keys: [[ABOVE, [-9, 7, 37], [0, 5.5, 0], 50, .04], [TURN, [5, 5.5, 33], [0, 13, 0], 52, 0], [DIVE, [8, 11, 34], [0, 8, 0], 54, -.03]] },
    { from: DIVE, to: CLENCH, on: 'foe', dark: .62, ease: 'soft', keys: [[DIVE, [7, 8.5, 17], [0, 4.5, 0], 60, .04], [DIVE + .6, [7.5, 7, 19], [0, 7.5, -1], 62, .02], [CLENCH, [8.5, 2.6, 20], [0, 10.5, -1], 64, 0]] },
    { from: CLENCH, to: GRIP - .03, on: 'me', dark: .6, ease: 'in', keys: [[CLENCH, [2.3, 1.75, 1.7], [0, 2.3, .15], 40], [GRIP - .03, [1.9, 1.85, 1.35], [-.05, 2.4, .2], 36, .05]] },
    { from: GRIP - .03, to: FALL, on: 'foe', dark: .62, ease: 'out', keys: [[GRIP - .03, [6.5, 6.5, 16.5], [0, 9.2, 0], 58, -.04], [SQUEEZE, [6, 7.4, 15.5], [0, 9.8, 0], 56, 0], [FALL, [9, 4, 18], [0, 10, 0], 58, 0]] },
    { from: FALL, to: LONG, on: 'foe', dark: .55, ease: 'soft', keys: [[FALL, [10.5, 2.5, 16], [0, 7.4, 0], 56, 0], [HIT, [10.5, 2.7, 16], [0, 4.2, 0], 58, .02], [HIT + .85, [9.5, 6, 16], [0, 1.8, 0], 54, 0], [LONG, [6, 12.5, 14.5], [0, .8, 1.5], 52, 0]] },
  ]),
  pose(row, t, set, S) { const k = S.span; set(row, OPEN, k(.15, .8)); set(row, LIFT, k(TEAR - .35, TEAR + .15)); row[4] += .02 * sin(t * 23) * k(TEAR, TEAR + .3); row[13] += .03 * sin(t * 23); set(row, HOLD, k(GRIP - .28, GRIP)); set(row, DOWN, k(FALL - .04, FALL + .16)); set(row, REST, k(HIT + .6, HIT + 1.3)); },
  spare: space => keep.make(space, paints),
  make(S) {
    const early = keep.take(); aspect = S.w.camera.aspect; const near0 = S.w.camera.near;
    const f = S.foe, u = f.k, K = S.kit, tall = f.tall, world = S.w.scene, size = 8.4 * u, B = K.beast?.(f.e), a = V(), b = V(), c = V(), d = V(), p = V(), n = V(), tips = V(), O = S.to('foe', 0, 0, 0, V()), side = V(), front = V(), body = B?.root, turned = body ? [body.rotation.x, body.rotation.z] : null;
    // how much air there is above it (a cave): it hangs lower there, and there are no clouds
    let roof = 99; { const ray = new T.Raycaster(), all = []; ray.far = 40; world.traverseVisible(o => { if (o.isMesh && !o.isSkinnedMesh && !o.userData.first) all.push(o); }); for (const [x, z] of [[0, 0], [4, 0], [-4, 0], [0, 5]]) { ray.set(S.to('foe', x, 5 / u, z, V()), V(0, 1, 0)); const h = ray.intersectObjects(all, false)[0]; if (h) roof = min(roof, h.distance + 5); } }
    const top = clamp(roof - tall * 1.05, .8 * u, 6 * u), ceiling = 21 * u, open = roof > ceiling;
    K.as?.(47); const hue = new T.Color(K.dye ? K.dye(0xffb84a) : 0xffb84a); // everybody's hand has the colour of who opens it
    const hand = createHand(), sky = new T.Mesh(new T.SphereGeometry(400, 20, 14), heaven()), clouds = sea(S.low, { value: hue }), lid = new T.Mesh(new T.PlaneGeometry(2, 2), hole({ value: hue })), rock = stone({ value: hue }), clod = new T.Mesh(broken(), rock), bits = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0).toNonIndexed(), rock, S.low ? 22 : 36), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler();
    sky.frustumCulled = clouds.frustumCulled = bits.frustumCulled = false; sky.renderOrder = -9; S.space.add(sky, clouds); hand.mesh.layers.enableAll(); hand.look.hue.copy(hue);
    const grid = new T.PlaneGeometry(1, 1, 22, 22), mark = new T.Mesh(grid, print({ value: hue })); mark.frustumCulled = false; mark.renderOrder = 6; { const at = grid.attributes.position, uv = grid.attributes.uv; for (let i = 0; i < at.count; i++) { const x = (uv.getX(i) - .5) * 3.6, y = (uv.getY(i) - .5) * 3.6; S.to('foe', -x * 6.75, 0, y * 6.75 + .6, a); at.setXYZ(i, a.x, S.ground(a.x, a.z) + .06, a.z); } }
    lid.rotation.x = -PI / 2; lid.scale.setScalar(27 * u); lid.position.copy(O); lid.position.y += ceiling; lid.renderOrder = 5; lid.frustumCulled = false; clod.scale.set(2.9 * u, 2.6 * u, 2.9 * u);
    const round = [V(1), V(0, 0, 1)], mine = [hand.mesh, lid, clod, bits, mark]; for (const m of mine) { m.userData.first = true; m.frustumCulled = false; /* so that echo/quiet.js lets it stand */ world.add(m); }
    S.to('foe', 1, 0, 0, side).sub(O).normalize(); S.to('foe', 0, 0, 1, front).sub(O).normalize(); const dir = (x, y, z, out) => out.copy(side).multiplyScalar(x).addScaledVector(front, z).setY(y).normalize(), sun = rock.uniforms.sun.value;
    const lift = t => high(t) * top, fallen = createFall(S), tip = V(), pn = V();
    function stones(t) { // what was loose comes up too; it falls when the hand falls
      const n = bits.count, h = high(min(t, FALL)), back = t > FALL ? max(0, 1 - ((t - FALL) / .5) ** 2) : 1; for (let i = 0; i < n; i++) { const q = i * 2.399 + t * (.18 + .2 * noise(i)), r = (2.6 + 4.6 * noise(i + 5)) * u, y = max(0, h * (.35 + 1.1 * noise(i + 9)) - .1 * noise(i + 3)) * top * back, z = (.13 + .3 * noise(i + 2) ** 2) * u * (y > .02 ? 1 : 0); a.set(O.x + sin(q) * r, 0, O.z + cos(q) * r); a.y = S.ground(a.x, a.z) + y; M.compose(a, Q.setFromEuler(E.set(t * (noise(i) - .3) * 2, i, t * (noise(i + 1) - .5) * 2)), b.setScalar(z)); bits.setMatrixAt(i, M); } bits.instanceMatrix.needsUpdate = true; bits.visible = t > TEAR && back > 0; }
    return { step(t, dt) {
      { const lens = S.w.camera, n = t >= DIVE && (t < CLENCH || t >= GRIP - .03) ? clamp((lens.position.y - S.ground(lens.position.x, lens.position.z)) * 1.3, near0, t < CLENCH ? 4.5 : 6.5) : near0; if (lens.near !== n) { lens.near = n; lens.updateProjectionMatrix?.(); } } // the bare trees right before the lens: not there at all, instead of grey and thin
      aspect = S.w.camera.aspect; const above = t >= ABOVE && t < DIVE, L = hand.look, up = lift(t), lite = S.low;
      for (const [at, name, loud] of [[.1, 'rise', .6], [TEAR, 'tear', .8], [ABOVE, 'choir', .75], [TURN, 'dive', .8], [GRIP, 'close', .9], [GRIP + .25, 'rise', .5], [HIT, 'slam', 1]]) if (S.at(at)) S.play(name, loud);
      sky.visible = clouds.visible = above; for (const m of [lid, clod]) m.visible = false; mark.visible = t > HIT; stones(t);

      // ---- your part: you rise a little, and carry it in one palm
      const fly = smooth((t - .45) / 1) * (1 - smooth((t - HIT - .5) / .8)), me = S.me.p; if (K.you?.root) K.you.root.position.y += .85 * fly * (1 + .04 * sin(t * 3)); K.you?.root?.updateMatrixWorld?.(true);
      if (!above) { S.me.hand(a, 'l'); const s = t < FALL ? S.span(.3, 1.2) : max(0, 1 - (t - FALL) * 3); S.glow(a, (.3 + .22 * S.span(CLENCH, GRIP)) * s, GOLD, s * .9); K.style(GOLD, 0xffffff, s, .7).board('star', a, (.62 + .05 * sin(t * 24)) * s, undefined, t * .7); K.light(WARM, .7 * s, a, .2);
        if (fly > .01) { c.set(me.x, me.y + .05, me.z); d.set(me.x, me.y + .85 * fly + .5, me.z); K.style(GOLD, PALE, .45 * fly, .6).beam('shaft', c, d, 1.7, .8); for (let i = 0; i < 3; i++) { const q = (t * .9 + i / 3) % 1; K.style(GOLD, PALE, .8 * fly * sin(q * PI), .6).hoop('line', me.x, me.y + q * 1.1, me.z, .55 + .35 * q, .7 + .35 * q, { times: 2, from: t * 5 + i, arc: 4.6 }); } S.wind(.2 * sin(t * 4), 1, -.3, .8 * fly); }
        if (dt && t < FALL && !S.reduced) for (let i = 0; i < (lite ? 1 : 2); i++) { const q = Math.random() * TAU, r = .6 + Math.random() * 1.3; K.fly({ cell: 'dot', at: b.set(me.x + sin(q) * r, me.y + .1, me.z + cos(q) * r), v: c.set(0, 1.4 + Math.random() * 2, 0), life: .9, size: .08, to: .01, edge: GOLD, core: 0xffffff, add: .9 }); } }

      // ---- the giant
      if (body) { body.position.y += up; const rock_ = high(t) * (t < GRIP ? 1 : .35); body.rotation.x = turned[0] + .13 * sin(t * 1.9) * rock_; body.rotation.z = turned[1] + .16 * sin(t * 1.4 + 1) * rock_; body.updateMatrixWorld(true); }
      if (t > TEAR && !above) f.mood(t < TEAR + .35 ? 'hit' : 'daze'); fallen.hang = t > TEAR && t < HIT ? (.35 + .65 * S.span(GRIP, GRIP + .2)) * (1 - .8 * S.span(SQUEEZE, SQUEEZE + .1)) : 0; fallen.down = S.lin(HIT - .13, HIT); fallen.crush = t < HIT - .1 ? .45 * S.span(SQUEEZE, SQUEEZE + .08) * (1 - S.span(SQUEEZE + .25, SQUEEZE + .5)) : mix(1, .8, S.span(HIT + .9, HIT + 1.7)); // pressed flat, and he stays there
      if (t > TEAR - .5 && t < ABOVE) { const q = S.lin(TEAR - .5, TEAR), s = 1 - S.span(TEAR + .9, ABOVE); K.style(GOLD, PALE, .9 * q * s, .6).hoop('wave', O.x, O.y, O.z, 2.7 * u * q, 3.7 * u * q, { times: 6, from: t * .6 }); K.style(GOLD, PALE, .8 * q * s, .6).hoop('line', O.x, O.y, O.z, 4.4 * u * q, 4.7 * u * q, { times: 3, from: -t }); }
      if (S.at(TEAR)) { S.shake(.22 * u); S.dust(O, 18, 3.4 * u); S.flash(.25, '#ffe9b8'); } if (dt && t > TEAR && t < TEAR + 1.1 && Math.random() < .5) S.dust(O, 3, 2.6 * u);
      if (t > TEAR && t < SQUEEZE && !above) { clod.visible = true; clod.position.copy(O); clod.position.y += up + .12 * u; clod.rotation.y = 1; dir(.5, .8, .5, sun); rock.uniforms.heat.value = .25 + .5 * S.span(DIVE, CLENCH); for (let i = 0; i < 2; i++) S.ring(a.set(O.x, O.y + up + tall * (.12 + .5 * i) + .3 * u * sin(t * 2 + i * 2), O.z), (3.5 + .2 * sin(t * 3 + i)) * u, .22 * u, GOLD, .75 * (1 - S.span(GRIP - .1, GRIP + .2)), round);
        if (dt && !S.reduced && Math.random() < .5) { const q = Math.random() * TAU; K.fly({ cell: 'puff', at: a.set(O.x + sin(q) * 2 * u, O.y + up - .5 * u, O.z + cos(q) * 2 * u), v: b.set(0, -.5, 0), g: 5, life: .8, size: .3 * u, to: .7 * u, edge: 0x8a7458, core: 0xd8c4a0, add: 0, alpha: .4 }); } }

      // ---- above the clouds
      if (above) { const rise = S.span(ABOVE + .15, TURN - .2), turn = PI * S.span(TURN - .1, DIVE - .12), fallen = S.lin(TURN + .2, DIVE) ** 2, s = 6.4; O.y && (clouds.material.uniforms.t.value = t); clouds.material.uniforms.up.value = S.span(ABOVE, ABOVE + .7) * (1 - .7 * S.span(TURN - .6, TURN + .3)); clouds.material.uniforms.open.value = S.span(TURN + .25, DIVE);
        S.to('space', 0, mix(-15, 11.5, rise) + 7 * sin(turn * .5) * (1 - fallen) - 30 * fallen, 0, p); n.set(.12 * sin(t), -sin(turn), cos(turn)); tips.set(-.1, cos(turn), sin(turn)); hand.curl(mix(.62, .06, S.span(3.75, 4.5)) + .12 * sin(turn), mix(.6, 0, S.span(3.8, 4.5)), S.span(3.9, 4.6)); hand.wrist(-.16 * sin(turn) + .06 * sin(t * 2)); hand.place(p, n, tips, s); L.sun.set(-.75, .45, .38); L.melt = 0; L.dim = .95; L.glow = S.span(4.15, 4.6); hand.step(t); hand.mesh.visible = true;
        S.to('space', 0, 1.5, 0, a); K.style(WARM, 0xffffff, .5 * clouds.material.uniforms.up.value, .7).board('glow', a, 30, 14); if (L.glow > 0 && turn < 1.2) { b.copy(p).addScaledVector(n, 1.6); K.style(GOLD, 0xffffff, L.glow * .55, .8).board('glow', b, 11); }
        if (S.at(4.45)) S.flash(.22, '#ffe2a0'); if (dt && !S.reduced) for (let i = 0; i < (lite ? 1 : 3); i++) { const q = Math.random() * TAU; K.fly({ cell: 'puff', at: a.set(space(S).x + sin(q) * 5, space(S).y + 1.5, space(S).z + cos(q) * 5), v: b.set(sin(q) * 5, 5 + Math.random() * 6, cos(q) * 5), g: 7, life: 1.1, size: 2, to: 5, edge: 0xfff2e6, core: 0xffffff, add: .1, alpha: .3, drag: 1 }); }
        if (t > DIVE - .1) S.flash(.7 * S.lin(DIVE - .1, DIVE), '#ffeccc'); return; }
      // ---- and down here
      const far = reach(t), held = S.span(GRIP, GRIP + .25), gone = S.span(HIT + .12, HIT + .95); hand.mesh.visible = false;
      if (open && t > ABOVE) { const k = S.span(DIVE - .1, DIVE + .2) * (1 - S.span(HIT + .3, HIT + 1.6)); lid.visible = k > .01; const q = lid.material.uniforms; q.t.value = t; q.k.value = k * .95; q.open.value = S.span(DIVE - .2, DIVE + .5) * (1 - .8 * S.span(HIT, HIT + 1.2)); if (lid.visible) { a.copy(O); a.y += ceiling; b.copy(O); b.y += up; a.y += 5 * u; b.y -= 1.5 * u; a.addScaledVector(front, -6 * u); b.addScaledVector(front, -6 * u); /* behind the hand */ K.style(GOLD, PALE, .3 * q.open.value * (1 - S.span(HIT, HIT + .8)), .7).beam('line', b, a, 17 * u, 10 * u, 0, 1, 0, 1); } }
      if (t >= DIVE && gone < 1) {
        const flat = S.span(HIT - .13, HIT + .02), lean = mix(.55, .02, flat); dir(.1 * far, -lean, 1, tips); dir(0, -1, -lean, n); S.to('foe', 0, mix(up / u + 7.1, 1.1, flat), mix(-1.6, -3.2, flat), p); p.addScaledVector(tips, -far * 13 * u); p.y += 7 * u * far; /* from above and behind him: the fingers come down before his chest */ hand.curl(grip(t), mix(mix(.05, .55, S.span(GRIP, GRIP + .22)), 0, flat), 1 - .45 * held * (1 - flat)); hand.wrist(.1 * sin(t * 2.2) * far - .12 * S.span(FALL, HIT)); hand.place(p, n, tips, size * (1 + .55 * far)); dir(.55, .7, .55, L.sun); L.melt = max(gone, .25 * far * (open ? 0 : 1)); L.dim = .62; L.glow = .5 + .5 * held; hand.step(t);
        if (t < GRIP) { b.copy(p).addScaledVector(n, .4 * size); K.style(GOLD, 0xffffff, .35, .8).board('glow', b, size * 1.3); } }
      if (S.at(SQUEEZE)) { S.flash(.55, '#fff0cc'); S.shake(.3 * u); S.to('foe', 0, up / u + 3.6, 1.5, a); S.sparks(a, lite ? 10 : 22, 8 * u, GOLD, .7, .2 * u); a.copy(O); a.y += up; S.dust(a, 14, 2.6 * u); } if (t > SQUEEZE && t < SQUEEZE + .09) S.slow(.16); /* one breath */ if (t >= DIVE && t < HIT) { const m = mark.material.uniforms, k = S.span(DIVE, DIVE + .35) * (1 - .55 * S.span(DIVE + .8, GRIP)); mark.visible = true; m.k.value = k; m.heat.value = 0; m.big.value = 1.25 + .9 * far; S.dark(.62 + .3 * S.span(DIVE, DIVE + .4) * (1 - S.span(CLENCH, GRIP))); } /* its shadow, before you see it */
      if (S.at(GRIP)) { S.shake(.25 * u); S.flash(.4, '#ffe9b8'); } if (t > GRIP && t < HIT) { f.tint(WARM, .55 * (1 - S.lin(GRIP, GRIP + .9)) + .15); if (t < GRIP + .6) { S.to('foe', 0, up / u + 3.6, 1.5, a); const q = S.lin(GRIP, GRIP + .6); S.ring(a, (2 + 9 * q) * u, .5 * u * (1 - q), WARM, 1 - q); } }
      if (t > FALL && t < HIT) { for (let i = 0; i < 7; i++) { const q = i * 2.399, r = (2.5 + 3.5 * noise(i)) * u; a.set(O.x + sin(q) * r, O.y + up + tall * .4, O.z + cos(q) * r); b.copy(a); b.y += 9 * u; K.style(GOLD, PALE, .6, .7).beam('streak', a, b, .7 * u, .15 * u); } S.slow(t > HIT - .07 ? .5 : 1); }
      if (S.at(HIT)) { S.flash(.95, '#fff0cc'); S.shake(.55 * u); S.dust(O, 22, 4.6 * u); S.dust(O, 14, 2.4 * u); if (dt) { a.copy(O); a.y += .6 * u; S.sparks(a, lite ? 14 : 30, 10 * u, GOLD, .9, .22 * u); } }
      if (t > HIT) { const q = t - HIT, m = mark.material.uniforms; m.big.value = 1; m.k.value = min(1, q * 8); m.heat.value = .5 + .8 * exp(-q * 1.1); m.t.value = t;
        for (let i = 0; i < 3; i++) { const w = q * 1.5 - i * .16; if (w <= 0 || w >= 1) continue; const r = 16 * u * (1 - (1 - w) ** 2); K.style(GOLD, PALE, (1 - w) * .95, .6).hoop('wave', O.x, O.y, O.z, r * .82, r, { times: 9, h0: .05, h1: 1.8 * u * (1 - w) }); }
        const s = exp(-q * 2); K.style(GOLD, PALE, .9 * s, .6).hoop('streak', O.x, O.y, O.z, 2.4 * u, 3.6 * u, { times: 16, h0: .1, h1: 7 * u * min(1, q * 7) * (1 - .3 * q) }); f.tint(WARM, .8 * s); 
        if (dt && !S.reduced && q < 1.6) for (let i = 0; i < (lite ? 2 : 5); i++) { const w = Math.random() * TAU, r = Math.random() * 4.5 * u; K.fly({ cell: Math.random() < .4 ? 'star' : 'leafy', at: a.set(O.x + sin(w) * r, O.y + (1 + Math.random() * 12 * (1 - q * .4)) * u, O.z + cos(w) * r - 1), v: b.set(sin(w) * .8, 1.4 + Math.random() * 2, cos(w) * .8), life: 1.3, size: .3 * u, to: .04, edge: GOLD, core: PALE, add: .8, spin: 4, drag: .5 }); } }
    }, dispose() { if (S.w.camera.near !== near0) { S.w.camera.near = near0; S.w.camera.updateProjectionMatrix?.(); } fallen.dispose(); for (const m of mine) { m.removeFromParent(); if (m !== hand.mesh) m.geometry.dispose(); } bits.dispose(); lid.material.dispose(); mark.material.dispose(); rock.dispose(); hand.dispose(); if (body) { body.rotation.x = turned[0]; body.rotation.z = turned[1]; } early?.(); } };
  } };
const space = S => S.space.parent.position;
if (typeof window !== 'undefined') setTimeout(ready, 200); // the hand is made in small bites while you still fight
