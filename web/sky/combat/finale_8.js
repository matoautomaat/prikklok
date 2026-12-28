// 8 METEOR RAIN, the long film: his fist strikes the ground and a flame goes up to call; high above the world a dark rock hears it, cracks open and glows; it falls and the air sets it on fire;
// small ones come first, one by one, round the giant; he pulls his arm down, one breath without a sound; the great one lands. A glowing bowl, ash like snow. How a film is made: finale.js.
// The rocks are those of the fight (view_spell_meteor.js), here one is big enough to see its skin.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { clamp, mix, noise, smooth } from './spell_kit.js';
import { createFire } from './view_fire.js';
import { createAir } from './spell_sky.js';
import { rockShape, vertexShader, fragmentShader } from './view_spell_meteor.js';
import { wave, air, grain, fall } from './sound_wave.js';
import { keeper } from './finale_spare.js';
const { sin, cos, exp, min, max, abs, PI } = Math, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const RED = 0x9c1206, FIRE = 0xe8420c, HOT = 0xffb044, PALE = 0xfff0c0, CRUST = 0x2a1410;
const FIST = .62, UP = 1.5, WAKE = 2.2, AIR = 3.5, SKY = 4.75, SMALL = [5.72, 5.95, 6.16, 6.36, 6.54, 6.7, 6.86, 7], HUSH = 7.2, BIG = 8.1, CALM = 9.35, OVER = 10.9, DROP = .62; // DROP: how long a small one is seen falling
const KNEE = [-1.5, .1, -1.35, -.5, .75, -.42, .92, -.05, .02, .43, .08, .12, -1.32, 1], CALLS = [0, .6, -.32, 1.42, 1, -.14, -.1, .02, 0, .12, -.03, .75, -.72, .62], DOWN = [0, -.6, .22, -.92, 1, .5, .56, -.05, -.02, .36, .16, 1.15, .1, .85], REST = [0, -.3, .1, -.72, .9, .3, .34, 0, 0, .26, .08, .7, -.4, .6];

const grit = `float h(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);} float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const night = () => new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;${grit} float star(vec3 p,float s,float k){vec3 q=p*s,i=floor(q),f=fract(q)-.5;return step(k,h(i))*smoothstep(.17,0.,length(f-(vec3(h(i+3.),h(i+5.),h(i+7.))-.5)*.6))*(.4+.6*h(i+11.));}
  void main(){vec3 p=normalize(d);float m=exp(-pow(dot(p,normalize(vec3(.5,.7,-.4)))*2.8,2.));vec3 c=vec3(.006,.004,.014)+m*pow(n(p*4.),2.)*vec3(.16,.05,.09);c+=star(p,62.,.94)*vec3(1.,.93,.86)+star(p,30.,.97)*vec3(1.,.8,.66)*1.3;gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }` });
const world = () => new T.ShaderMaterial({ toneMapped: false, uniforms: { sun: { value: V(-.86, .02, -.5).normalize() }, call: { value: V(0, 1, 0) }, red: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec3 vN,vW;void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `varying vec3 vN,vW;uniform vec3 sun,call;uniform float red,t;${grit} void main(){vec3 N=normalize(vN),E=normalize(cameraPosition-vW);float a=n(N*7.)*.6+n(N*17.)*.4,k=n(N*9.+vec3(t*.05,3.,0.))*.6+n(N*26.)*.4,l=smoothstep(-.06,.5,dot(N,sun)),r=pow(1.-max(dot(N,E),0.),2.6);
  vec3 c=mix(vec3(.02,.09,.2),vec3(.1,.17,.08),smoothstep(.5,.56,a));c=mix(c,vec3(.62,.68,.76),smoothstep(.5,.74,k)*.85);c*=.05+1.05*l;c+=vec3(.25,.45,.95)*r*(.16+.9*l);float q=max(0.,dot(N,call));c+=red*(vec3(1.,.2,.03)*pow(q,900.)*1.6+vec3(.6,.07,.01)*pow(q,120.)*.5);gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }` });

const stone = () => new T.ShaderMaterial({ vertexShader, fragmentShader }), keep = keeper(), GREAT = low => (low ? 11 : 18); let boulder = null; // the great rock itself takes ten milliseconds: it is made by itself, and waits. The paint of the film is made unseen during the fight: spare
export default { id: 8, slow: [[7.2, 8.1, 0.72]], long: OVER, late: HUSH - .2, files: { small: new URL('../assets/spell/meteor_small.mp3', import.meta.url).href, big: new URL('../assets/spell/meteor_big.mp3', import.meta.url).href },
  sounds: {
    fist: () => { const r = grain(181); return wave(1.1, (t, s) => 1.1 * fall(140, 38, 16, t) * exp(-t * 5) + .7 * air(s, r, .22, .03) * exp(-t * 9) + (r() > .996 ? .5 : 0) * r() * exp(-t * 3), .9, .1); },
    call: () => { const r = grain(182); return wave(1, (t, s) => air(s, r, .08 + .4 * min(1, t * 1.4), .03) * sin(PI * min(1, t)) ** .7 * 1.3, .55, .1); }, // the flame that goes up
    deep: () => { const r = grain(183); return wave(1.9, (t, s) => { const u = min(1, t / .75); s.p = (s.p || 0) + (38 + 9 * sin(t * 2.1)) / 32000; const crack = t > .7 ? exp(-(t - .7) * 5) : 0; return (.6 * sin(TAU * s.p) + .3 * sin(TAU * s.p * 1.51)) * u + 1.3 * air(s, r, .03, .006) * u + crack * (.7 * fall(210, 46, 18, max(0, t - .7)) + (r() > .985 ? 1.1 : 0) * r()); }, .8, .2); }, // the rock, and how it cracks open
    roar: () => { const r = grain(184); return wave(2.3, (t, s) => { const u = min(1, t / 1.2); s.w = (s.w || 0) + (r() - (s.w || 0)) * .003; return air(s, r, .05 + .2 * u, .01) * (.3 + u) * (1 + 7 * s.w) * (t > 1.7 ? exp(-(t - 1.7) * 5) : 1) + .3 * u * sin(TAU * 41 * t + 2 * sin(TAU * 2.7 * t)); }, .8, .2); },
    comes: () => { const r = grain(185); return wave(.95, (t, s) => { const u = t / .95; return air(s, r, .03 + .3 * u * u, .01) * (.12 + u * u * 1.2) + .3 * u * u * sin(TAU * (150 - 70 * u) * t); }, .7, .01); },
    ash: () => { const r = grain(186); return wave(1.7, (t, s) => .5 * air(s, r, .04, .008) * exp(-t * 1.2) + (r() > .9985 ? .7 : 0) * r() * exp(-t * .7), .4, .4); },
  },
  shots: [
    { from: 0, to: UP, on: 'me', dark: .5, ease: 'out', keys: [[0, [1.5, 1.1, 2.6], [0, .85, 0], 46], [FIST, [1.15, .4, 2.1], [0, .6, .2], 44], [UP, [1.7, .3, 3.5], [0, 1.75, 0], 56, .05]] },
    { from: UP, to: AIR - .1, on: 'space', ease: 'line', keys: [[UP, [-15, 5, 17], [1, -3, 0], 50, .1], [WAKE, [-12, 3.6, 14.5], [0, -1.2, 0], 47, .07], [AIR - .1, [-8, 2.6, 11], [0, -.8, 0], 44, 0]] },
    { from: AIR - .1, to: SKY, on: 'space', ease: 'in', keys: [[AIR - .1, [10, 5.5, 13], [.6, -2.4, -1], 52, -.1], [SKY, [7, 8.5, 9.5], [.4, -3.4, -1], 60, -.26]] },
    { from: SKY, to: SMALL[0] - .32, on: 'me', ease: 'line', keys: [[SKY, [1.5, .5, -3.4], [-.3, 3.2, 4], 60], [SMALL[0] - .32, [1.2, .4, -3], [-.3, 3.6, 4], 58]] },
    { from: SMALL[0] - .32, to: HUSH, on: 'foe', ease: 'line', keys: [[SMALL[0] - .32, [9.6, 1.7, 8.8], [0, 4, 0], 54], [HUSH, [7.6, 2.6, 11], [0, 4, 0], 54]] },
    { from: HUSH, to: BIG, on: 'foe', ease: 'in', keys: [[HUSH, [2.2, .8, 13], [1.6, 7.6, 0], 62, .03], [BIG, [2.6, .7, 14], [1, 6.2, 0], 62]] },
    { from: BIG, to: CALM, on: 'foe', ease: 'out', keys: [[BIG, [9, 3.2, 12], [0, 4, 0], 54], [CALM, [11.5, 5.5, 14.5], [0, 3.4, 0], 54]] },
    { from: CALM, to: OVER, on: 'foe', ease: 'out', keys: [[CALM, [4.5, 11.5, 11.5], [0, 1.4, .6], 52], [OVER, [3.4, 14, 12.5], [0, 1.2, .8], 52]] },
  ],
  pose(row, t, set, S) {
    const k = S.span, on = k(.05, .38) * (1 - k(SKY + .1, SKY + .5)); set(row, KNEE, on); row[13] = mix(row[13], .7, on * (1 - S.lin(FIST - .1, FIST))); // down on one knee, then the fist
    set(row, CALLS, k(SKY + .1, SKY + .55)); if (t > SKY + .5 && t < BIG) row[4] += .02 * sin(t * 37); set(row, DOWN, k(BIG - .32, BIG - .08)); set(row, REST, k(CALM - .3, CALM + .4));
  },
  spare(space, body, low) { if (!boulder) { const fine = GREAT(low); boulder = [fine, rockShape(fine)]; return null; /* the paint in a next moment */ } const off = keep.make(space, () => { const g = new T.PlaneGeometry(1, 1), rock = new T.InstancedMesh(rockShape(1), stone(), 1); rock.geometry.setAttribute('heat', new T.InstancedBufferAttribute(new Float32Array(1), 1)); return [rock, new T.Mesh(g, night()), new T.Mesh(g, world())]; }); return () => { off(); boulder = null; }; },
  make(S) {
    const early = keep.take(), K = S.kit, g = S.space, fire = createFire(K), red = createAir(K), a = V(), b = V(), c = V(), d = V(), hand = V(), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), size = V(), gone = [], own = o => (gone.push(o), o);
    const skin = own(stone()), MOST = 26;
    const heap = (fine, most, home) => { const geo = own(boulder?.[0] === fine ? boulder[1] : rockShape(fine)), heat = new T.InstancedBufferAttribute(new Float32Array(most), 1).setUsage(T.DynamicDrawUsage); geo.setAttribute('heat', heat); const m = own(new T.InstancedMesh(geo, skin, most)); m.name = 'spell-rocks'; m.frustumCulled = false; m.count = 0; home.add(m);
      return { m, begin() { m.count = 0; }, put(p, r, hot, t, i) { if (m.count >= most || r < .01) return; M.compose(p, Q.setFromEuler(E.set(t + i, t * .64 + i * 2, i * 1.3)), size.setScalar(r)); m.setMatrixAt(m.count, M); heat.setX(m.count++, hot); }, end() { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = heat.needsUpdate = true; } }; };
    const rocks = heap(3, MOST, K.scene), great = heap(GREAT(S.low), 1, g), kin = heap(2, 14, g); rocks.m.userData.first = true;
    const ball = own(new T.SphereGeometry(1, 56, 36)), sky = new T.Mesh(ball, own(night())), earth = new T.Mesh(ball, own(world())); sky.scale.setScalar(900); sky.frustumCulled = false; sky.renderOrder = -9; earth.scale.setScalar(120); g.add(sky, earth);
    const f = S.foe, k = f.k, R = 2.9 * k, tall = S.w.camera.aspect < .85, from = S.to('foe', tall ? .3 : .8, 1, tall ? -.12 : -.35, V()).sub(f.p).normalize(), aim = V().copy(f.p).setY(f.p.y + f.tall * .5), CALL = V(.12, 1, .1).normalize(); earth.material.uniforms.call.value.copy(CALL);
    const small = SMALL.map((at, i) => { const x = (i % 2 ? 1 : -1) * (1.9 + 2.1 * noise(i + 4)), p = S.to('foe', x, 0, 2.6 * noise(i * 3 + 1) - .7, V()); p.y = S.ground(p.x, p.z); return { at, i, p, r: (.5 + .24 * noise(i + 9)) * k }; });
    const bits = Array.from({ length: 12 }, (_, i) => { const an = i * 2.399, v = (3 + 3.4 * noise(i)) * k; return { v: V(sin(an) * v, (6 + 4 * noise(i + 5)) * k, cos(an) * v), r: (.18 + .34 * noise(i + 2)) * k, i }; });

    // A burning rock at p that comes out of `way`: a red tail, an orange one, torn tongues, a white hot side where it meets the air.
    function burning(p, r, way, t, i, power = 1) {
      const pulse = .92 + .08 * sin(t * 60 + i); a.copy(p).addScaledVector(way, -r * .9); K.style(RED, FIRE, .95 * power, .35).beam('streak', a, b.copy(p).addScaledVector(way, r * 11), r * 4.6 * pulse, r * 1.2); K.style(0xf4650f, HOT, power, .5).beam('streak', a, b.copy(p).addScaledVector(way, r * 7.4), r * 3.1 * pulse, r * .7);
      for (let j = 0, l = S.low ? 6 : 11; j < l; j++) { const v = (t * 2.6 + noise(j + i)) % 1, q = j * 2.4; c.copy(p).addScaledVector(K.right, sin(q) * r * .8).addScaledVector(K.up, cos(q) * r * .8).addScaledVector(way, v * r * 1.6); fire.tongue(j + i, c, r * 1.5, v, .95 * power, way); }
      K.style(FIRE, 0xff9a3c, .5 * power, .8).board('glow', p, r * 7.5); b.copy(p).addScaledVector(way, -r * .6); K.style(0xff7a1c, PALE, .6 * pulse * power, .75).board('glow', b, r * 2.9);
    }
    // Where one struck: cracks that glow and go out, a rim, a wave over the ground.
    function bowl(p, r, q, i, big) {
      const cool = clamp(q / (big ? 4.2 : 1.7)), seen = 1 - smooth((cool - .6) / .4), out = 1 - (1 - min(1, q / .5)) ** 3, hot = cool > .4 ? 0x8c1e0a : 0xe04a0c;
      K.style(CRUST, CRUST, .75 * seen, 0).flat('glow', p.x, p.y, p.z, r * 1.15, 0, .055); K.style(hot, cool > .4 ? 0xe06a2c : PALE, seen, cool > .4 ? .25 : .45, cool * .45).flat('b_web', p.x, p.y, p.z, r * 1.1 * min(1, .45 + q * 7), i, .065); K.style(hot, HOT, .7 * (1 - cool) ** 1.5, .6).flat('glow', p.x, p.y, p.z, r * .85, 0, .07);
      K.style(0x3a231a, 0x8a6048, .85 * seen, 0, .1).hoop('wave', p.x, p.y, p.z, r * .8, r * 1.06, { times: 3, h0: .03, h1: (big ? .3 : .16) * k, from: i });
      if (q < .5) { const w = 1 - q / .5, e = r * (.3 + (big ? 2.2 : 1.1) * out); K.style(FIRE, PALE, w, .5).hoop('wave', p.x, p.y, p.z, max(.05, e - (big ? 1.2 : .35) * k), e, { times: big ? 6 : 3, h0: .05, h1: (big ? 1.5 : .3) * k * w }); }
      if (q < .15) { const w = 1 - q / .15; K.style(HOT, 0xffffff, w, .7).board('star', a.set(p.x, p.y + r * .3, p.z), r * (big ? 2.6 : 1.9)); }
    }
    const puffs = (p, n, r) => { for (let i = 0; i < n; i++) { const an = i * 2.399; K.fly({ cell: 'puff', at: a.set(p.x + sin(an) * r * .4, p.y + .25 * k, p.z + cos(an) * r * .4), v: b.set(sin(an) * r * 1.5, (.5 + noise(i)) * k, cos(an) * r * 1.5), life: .9 + noise(i) * .7, size: r * .32, to: r * .8, edge: 0x3c2a24, core: 0x9a7460, add: 0, alpha: .42, cut: .7, drag: 2.4 }); } };

    function above(t, dt) { // the rock over the world
      const O = g.parent.position /* S.space hangs in it */, wake = smooth((t - WAKE) / .9), go = max(0, t - AIR + .35), sink = go * go * 5, turn = t * .16; sky.position.copy(K.camera.position).sub(O); earth.position.set(-6, -150 + sink * 1.3, -26); const U = earth.material.uniforms; U.t.value = t; U.red.value = S.span(UP, UP + .35) * (.75 + .25 * sin(t * 23));
      const mid = a.set(0, 0, 0).add(O).clone(), way = V(.25, 1, .2).normalize(), burn = S.span(AIR - .1, AIR + .75); great.begin(); kin.begin(); great.put(V(), 4.2, wake * .8, turn, 0);
      for (let i = 0; i < 12; i++) { const an = i * 2.399, r = 7 + 9 * noise(i + 3); d.set(sin(an) * r, (noise(i) - .35) * 9 + sin(t * .5 + i) * .3, cos(an) * r); kin.put(d, .35 + .75 * noise(i + 7), wake * smooth((t - WAKE - .15 - i * .05) / .5), t * .5, i); if (burn > .02 && i % 2) burning(c.copy(d).add(O).clone(), .35 + .75 * noise(i + 7), way, t, i, burn); }
      const tip = S.lin(UP, WAKE), e = earth.position; b.copy(CALL).multiplyScalar(120).add(e).add(O); if (t < WAKE + .5) { const w = 1 - S.span(WAKE + .05, WAKE + .5); c.copy(b).lerp(mid, tip); S.beam(b, c, .32, w, [RED, FIRE, PALE]); S.glow(c, 2.2, HOT, w); } // the call comes up
      if (t > WAKE && t < WAKE + .8) { const q = (t - WAKE) / .8; S.ring(mid, 4.4 + q * 9, .5 * (1 - q) + .05, FIRE, 1 - q); K.style(FIRE, HOT, .7 * (1 - q), .8).board('glow', mid, 17); } if (wake > 0) K.style(RED, FIRE, .45 * wake, .8).board('glow', mid, 15);
      if (burn > .01) { burning(mid, 4.2, way, t, 0, burn); if (dt && !S.reduced) for (let i = 0; i < (S.low ? 2 : 5); i++) { const an = Math.random() * TAU; K.fly({ cell: 'dot', at: a.set(mid.x + sin(an) * 4, mid.y, mid.z + cos(an) * 4), v: b.copy(way).multiplyScalar(26), life: .5, size: .22, to: .02, edge: FIRE, core: PALE, add: .9, long: .05 }); } S.shake(.05 + .2 * burn); }
      great.end(); kin.end();
    }
    function below(t, dt) { // on the island
      rocks.begin(); const deep = S.span(.3, 1.2) * (1 - .75 * S.span(CALM - .2, OVER - .1)); red(deep * .5, 0xa8240c, 0x260a0c, f.p.x, f.p.y, f.p.z, 9 * k, 1); S.dark(.55 * deep);
      if (t < UP) { S.me.hand(hand, 'l'); const gy = S.me.p.y, q = t - FIST; if (q > 0) { const w = exp(-q * .8); a.set(hand.x, S.ground(hand.x, hand.z), hand.z).clone(); const p = a.clone();
        K.style(FIRE, PALE, w, .5).flat('b_web', p.x, p.y, p.z, 1.5 * min(1, .3 + q * 5), 0, .06); K.style(FIRE, HOT, .75 * w, .7).flat('glow', p.x, p.y, p.z, 2.2); for (let i = 0; i < (S.low ? 7 : 12); i++) { const an = i * 2.399, u = (t * 2.4 + noise(i)) % 1; b.set(p.x + sin(an) * .75, gy, p.z + cos(an) * .75); fire.tongue(i, b, .42, u, .9 * w); } K.light(0xff5a1c, 1, b.set(p.x, gy + .15, p.z), .3);
        const s = S.lin(FIST + .12, UP - .05); if (s > 0) { c.set(p.x, gy + .4 + 34 * s ** 1.6, p.z); d.set(p.x, gy - .3, p.z); const e = 1 - .75 * S.span(UP - .35, UP); S.beam(d, c, .2 * e, e, [RED, FIRE, PALE]); for (let i = 0; i < (S.low ? 7 : 12); i++) { const u = (t * 1.9 + i * .37) % 1, h = .3 + u * 3.6; if (gy + h > c.y) continue; b.set(p.x + sin(i * 2.4 + t * 6) * .3, gy + h, p.z + cos(i * 2.4 + t * 6) * .3); fire.tongue(i + 20, b, .42, u, e * .8); } S.wind(0, 1.2, -.4, e); K.style(HOT, 0xffffff, 1, .7).board('star', c, 1.8); } if (dt) S.sparks(p, S.low ? 1 : 3, 3.5, FIRE, .6, .08); } }
      if (S.at(FIST)) { S.shake(.16); S.flash(.25, '#ffd9a0'); S.dust(hand, 10, 1.2, 0x8a6a50); }
      for (const o of small) { // one by one, round the giant
        const u = (o.at - t) / DROP, q = t - o.at; if (u > 0 && u < 1) { d.copy(o.p).addScaledVector(from, u * 24 * k); burning(d.clone(), o.r, from, t, o.i); rocks.put(d, o.r, 1, t * 5, o.i); K.style(0x140605, 0x140605, .6 * (1 - u), 0).flat('glow', o.p.x, o.p.y, o.p.z, o.r * 2.6); }
        if (S.at(o.at)) { S.shake(.1); puffs(o.p, S.low ? 3 : 6, o.r * 3); fire.embers(a.set(o.p.x, o.p.y + .2, o.p.z), S.low ? 6 : 12, 3 * k, 5 * k, o.r); S.play('small', .55 + .05 * (o.i % 4)); f.tint(0xff6a20, .5); } if (q >= 0 && q < 1.7) { bowl(o.p, o.r * 2.8, q, o.i); if (q < .6) { fire.burn(o.p, o.r * 1.5, o.r * 2.6 * (1 - q), S.low ? 5 : 8, 1 - q / .6, null, o.i); K.style(FIRE, HOT, .8 * (1 - q / .6), .8).board('glow', a.set(o.p.x, o.p.y + o.r, o.p.z), o.r * 9); } rocks.put(d.set(o.p.x, o.p.y + o.r * .2, o.p.z), o.r * .95, max(0, 1 - q * .7), .4, o.i); } }
      const left = BIG - t; if (t > SKY && left > 0) { const far = left * 30 * k + R * .55; d.copy(aim).addScaledVector(from, far); burning(d.clone(), R, from, t, 3); rocks.put(d, R, 1, t * 1.6, 0); K.light(0xff6a24, clamp(1.2 - left * .4), b.copy(f.p).setY(f.p.y + f.tall), .1); K.style(0x140605, 0x140605, .75 * S.span(HUSH, BIG), 0).flat('glow', f.p.x, f.p.y, f.p.z, R * mix(3.4, 2, S.lin(HUSH, BIG))); }
      if (t > SMALL[0]) f.mood(t < HUSH ? 'hit' : t < BIG ? 'stand' : 'daze'); if (t > HUSH && t < BIG) S.slow(.72);
      const q = t - BIG; if (q >= 0) {
        if (S.at(BIG)) { S.flash(1, '#fff2d8'); S.shake(.6); puffs(f.p, S.low ? 10 : 18, R * 1.7); fire.embers(a.copy(f.p).setY(f.p.y + 1), S.low ? 22 : 44, 7 * k, 10 * k, R); } S.shake(.22 * exp(-q * 3)); f.push(min(2.2, f.tall * .32) * S.span(BIG, BIG + .45)); f.tint(0xff7a2a, .95 * exp(-q * 1.1)); bowl(f.p, R * 1.7, q, 5, true);
        if (q < 1.15) { // fire stands up in a ring and a pillar goes to the sky
          const n = S.low ? 14 : 24, w = 1 - q / 1.15, e = R * (1 + 1.7 * (1 - (1 - min(1, q / .6)) ** 2)); for (let i = 0; i < n; i++) { const an = i / n * TAU, u = clamp(q / (.75 + .4 * noise(i))); if (u >= 1) continue; a.set(f.p.x + sin(an) * e, f.p.y, f.p.z + cos(an) * e); a.y = S.ground(a.x, a.z); fire.tongue(i, a.clone(), (2.2 + 2.2 * noise(i + 9)) * k, u, 1); }
          b.copy(f.p); c.copy(f.p).setY(f.p.y + (6 + 26 * min(1, q * 2)) * k); S.beam(b, c, R * (1.1 - .5 * q), w, [RED, FIRE, PALE]); K.style(RED, FIRE, .8 * w, .8).board('glow', a.copy(f.p).setY(f.p.y + R), R * (7 + 5 * q)); K.style(HOT, PALE, w ** 3, .85).board('glow', a, R * 5); K.light(0xff6a24, 1.3 * w, a.copy(f.p).setY(f.p.y + 2 * k), .2 * w); }
        for (const o of bits) { d.copy(f.p); d.addScaledVector(o.v, min(q, 1.5) * .8); d.y = max(S.ground(d.x, d.z) + o.r * .4, f.p.y + f.tall * .3 + o.v.y * q - 8.5 * k * q * q); rocks.put(d, o.r, max(0, 1 - q * .45), min(q, 1.3) * 4, o.i); }
        if (dt && t > BIG + .4) for (let i = 0; i < (S.low ? 1 : 3); i++) { const an = Math.random() * TAU, r = Math.random() * 6 * k; K.fly({ cell: 'dot', at: a.set(f.p.x + sin(an) * r, f.p.y + (4 + Math.random() * 5) * k, f.p.z + cos(an) * r), v: b.set(.3, -1.1 * k, .2), life: 1.6, size: .09 * k, to: .03, edge: i % 2 ? 0x6a5a54 : FIRE, core: i % 2 ? 0xc0b0a6 : PALE, add: i % 2 ? 0 : .8, swirl: 2 }); } } // ash comes down like snow
      rocks.end();
    }
    return { step(t, dt) {
      for (const [when, name, loud] of [[FIST, 'fist', .9], [FIST + .1, 'call', .7], [UP, 'deep', .8], [AIR - .15, 'roar', .85], [BIG - .95, 'comes', .6], [BIG, 'big', 1], [BIG + .7, 'ash', .6]]) if (S.at(when)) S.play(name, loud);
      const up = t >= UP && t < SKY; if (up) { rocks.begin(); rocks.end(); if (S.at(WAKE)) { S.flash(.35, '#ff9a50'); S.shake(.2); } if (t > SKY - .22) S.flash(.9 * S.lin(SKY - .22, SKY), '#ffb060'); above(t, dt); } else below(t, dt);
    }, dispose() { rocks.m.removeFromParent(); for (const o of gone) o.dispose(); early?.(); } };
  } };
