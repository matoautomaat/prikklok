// 53 BLUE RIVER, the long film: planets of a system of our own come to stand in one line, their light becomes one beam, it falls through the clouds and through
// you, you can hardly hold it, and it leaves by your hands: through the giant, out of the world and on into the galaxy. How a film is made: finale.js.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { wave, air, grain, fall } from './sound_wave.js'; import { keeper } from './finale_spare.js';
const { sin, cos, exp, min, max, abs, PI, pow } = Math, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const INK = [0x0a50d8, 0x3aa4ff, 0xe8fbff], SKY = 0x3aa4ff, PALE = 0xe8fbff;
//        orbit, size, where it begins, two colours, how banded, colour of its line, ring
const WORLDS = [[8, .8, 2.3, 0xd98a4a, 0x8a3f22, .3, 0xffc86a], [13, 1.25, -2.0, 0xf2dcae, 0xc98f52, .8, 0xffd98a], [19, 1.9, 1.35, 0x2f9fd8, 0xe9fbff, .2, 0x4fe0d0], [27.5, 3.1, -1.2, 0xe6c79a, 0x9a6f8f, 1, 0x3aa4ff, 1], [37, 2.3, 2.75, 0x6a7cf0, 0xb4e4ff, .6, 0x3a6cff]];
const LINE = 3.5, HIT = i => LINE + .12 + i * .2, HOME = V(74, 0, 0), HUB = V(420, 190, -210); // when they stand in line, when the light goes through each, our own world, the heart of the galaxy
const noise = `float h(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);} float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const seen = 'varying vec3 vN,vP,vW; void main(){vN=normalize(mat3(modelMatrix)*normal);vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const ball = (a, b, band, land = 0) => new T.ShaderMaterial({ uniforms: { a: { value: new T.Color(a) }, b: { value: new T.Color(b) }, band: { value: band }, land: { value: land }, sun: { value: V() }, hit: { value: 0 }, t: { value: 0 } }, toneMapped: false, vertexShader: seen,
  fragmentShader: `uniform vec3 a,b,sun;uniform float band,land,hit,t;varying vec3 vN,vP,vW;${noise} void main(){vec3 N=normalize(vN),E=normalize(cameraPosition-vW),L=normalize(sun-vW);float q=n(vP*3.+vec3(t*.1,0.,0.))+.5*n(vP*7.);float s=mix(q*.7,.5+.5*sin(vP.y*13.+q*2.6),band);vec3 c=mix(a,b,smoothstep(.25,.8,s));
  if(land>.5){float g=smoothstep(.78,.86,q);c=mix(c,vec3(.33,.62,.34),g);c=mix(c,vec3(1.),smoothstep(.72,.95,n(vP*4.3+vec3(9.,t*.12,3.))+.35*n(vP*11.))*.9);}
  float l=smoothstep(-.18,.75,dot(N,L)),r=pow(1.-max(dot(N,E),0.),3.);c*=.05+1.05*l;c+=mix(a,vec3(.45,.75,1.),.6)*r*(.25+.9*l);c+=vec3(.35,.7,1.)*hit*(.35+r*1.6);gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }` });
function heaven() { // the black with its stars, a pale river of them, and the galaxy with its arms: one picture round everything
  return new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, uniforms: { hub: { value: HUB.clone().sub(HOME).normalize() }, big: { value: 0 } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 hub;uniform float big;${noise} float star(vec3 p,float s,float k){vec3 q=p*s,i=floor(q);float r=h(i);vec3 f=fract(q)-.5-(vec3(h(i+3.),h(i+5.),h(i+7.))-.5)*.6;return step(k,r)*smoothstep(.16,.0,length(f))*(.4+.6*h(i+11.));}
    void main(){vec3 p=normalize(d);float m=exp(-pow(dot(p,normalize(vec3(.3,.8,.5)))*3.2,2.)),q=n(p*5.)*.6+n(p*13.)*.4;vec3 c=vec3(.004,.007,.02)+m*q*q*vec3(.07,.10,.24)+m*pow(n(p*3.+4.),3.)*vec3(.16,.05,.2);
    c+=star(p,70.,.93)*vec3(.95,.97,1.)+star(p,34.,.965)*vec3(.7,.85,1.)*1.3;
    if(big>0.){vec3 u=normalize(cross(hub,vec3(.2,1.,.1))),v=cross(u,hub);float x=dot(p,u)/.42,y=dot(p,v)/.17,z=step(0.,dot(p,hub));float r=length(vec2(x,y)),w=atan(y,x);float arm=.5+.5*cos(2.*w-7.5*r+.8);float g=exp(-r*r*2.4)*(.25+1.1*arm*arm)*(.55+.7*n(p*60.));c+=z*big*(g*mix(vec3(.95,.85,1.),vec3(.2,.5,1.),clamp(r*1.3,0.,1.))*.75+exp(-r*r*40.)*vec3(1.,.93,.8));}
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }` });
}
const BLOW = 7.55, OUT = 9.5, RISE = [-.35, .1, -.12, 1.25, .9, 0, -.16, 0, 0, .04, 0, .12, 1.25, .9], HOLD = [-1, 1.2, -.75, -.95, .2, -.72, .22, 0, .06, .24, -.1, -.62, -.72, .42], SHOOT = [-.3, 1.35, .03, .04, 1, .04, .36, 0, -.02, .27, .12, -.03, .02, 1];

const belt = () => new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, toneMapped: false, uniforms: { hit: { value: 0 } }, vertexShader: 'varying float r;void main(){r=length(position.xy);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float r;uniform float hit;void main(){float s=(r-1.35)/.9,k=.45+.55*sin(s*38.)*sin(s*11.+1.);k*=smoothstep(0.,.06,s)*smoothstep(1.,.9,s)*(1.-.8*smoothstep(.04,.0,abs(s-.62)));gl_FragColor=vec4(mix(vec3(.93,.8,.62),vec3(.6,.85,1.),hit),k*.85);}' }); // the ring round one of them
// What the film paints with, made unseen during the fight as well
const keep = keeper(), paints = () => { const g = new T.PlaneGeometry(1, 1); return [heaven(), ball(0, 0, 0), belt()].map(m => new T.Mesh(g, m)); };
export default { id: 53, lead: .2, slow: [[7.3, 7.65, .6]], long: 11.4, late: 7.35, files: { river: new URL('../assets/spell/river.mp3', import.meta.url).href },
  sounds: {
    deep: () => { const r = grain(77); return wave(4.4, (t, s) => { const u = min(1, t / 2.2), z = air(s, r, .02, .004); s.p = (s.p || 0) + (49 + 24 * u * u) / 32000; return (.55 * sin(TAU * s.p) + .3 * sin(TAU * s.p * 1.498) + .22 * sin(TAU * s.p * 4 + sin(t * 3)) * u + z * 1.4) * u * (t > 3.7 ? exp(-(t - 3.7) * 7) : 1); }, .8, .3); },
    chime: () => wave(1.5, t => exp(-t * 3.2) * (.5 * sin(TAU * 587 * t) + .34 * sin(TAU * 1175 * t) * exp(-t * 2) + .2 * sin(TAU * 1621 * t) * exp(-t * 5)) + .6 * fall(120, 44, 14, t) * exp(-t * 7), .75, .1),
    plunge: () => { const r = grain(12); return wave(1.5, (t, s) => air(s, r, .1 + .4 * min(1, t), .02) * pow(min(1, t / .75), 2) * (t > .75 ? exp(-(t - .75) * 5) : 1) + (t > .72 ? 1.2 * fall(150, 34, 7, t - .72) * exp(-(t - .72) * 4) : 0), .9, .1); },
    strain: () => { const r = grain(5); return wave(1.8, (t, s) => { const z = air(s, r, .5, .1), u = t / 1.8; s.p = (s.p || 0) + (62 + 90 * u * u) / 32000; return (.5 * sin(TAU * s.p) + .3 * sin(TAU * s.p * 2.01)) * (.4 + u) + z * (abs(sin(t * 47) * sin(t * 13.7)) > .72 ? 1.5 : .25) * (.3 + u); }, .8, .02); },
  },
  shots: [
    { from: 0, to: 1.25, on: 'me', dark: .75, hot: .1, ease: 'out', keys: [[0, [1.7, .55, 2.6], [0, 1.25, 0], 44], [1.25, [.9, .35, 1.7], [0, 1.75, 0], 40, .05]] },
    { from: 1.25, to: LINE, on: 'space', keys: [[1.25, [6, 66, 9], [4, 0, 0], 52, .35], [2.5, [2, 40, 34], [8, 0, 0], 50, .12], [LINE, [-9, 9, 31], [19, 0, 0], 50, 0]] },
    { from: LINE, to: 4.8, on: 'space', ease: 'line', keys: [[LINE, [10, 2.2, 7.5], [19, .1, 0], 50, -.08], [4.05, [23, 2.6, 8.5], [28, .2, 0], 54, -.03], [4.8, [40, 3.4, 9.5], [60, 0, 0], 52, .05]] },
    { from: 4.8, to: 5.55, on: 'space', ease: 'in', keys: [[4.8, [26, 5, 8], [74, 0, 0], 56, .12], [5.55, [61, 2.4, 4.4], [74, 0, 0], 62, .4]] },
    { from: 5.55, to: 6.15, on: 'me', dark: .8, hot: .5, ease: 'in', keys: [[5.55, [4.2, 33, -5.2], [0, 2, .6], 58, .35], [6.15, [2.7, 5.6, -3.9], [0, 1, .4], 58, .06]] },
    { from: 6.15, to: BLOW - .02, on: 'me', dark: .85, hot: .6, ease: 'line', keys: [[6.15, [2.3, .7, 2.6], [0, 1.1, .1], 44], [6.9, [1.8, .5, 2.2], [0, .88, .2], 42, .04], [BLOW - .02, [1.5, .55, 1.95], [0, .85, .22], 40, .08]] },
    { from: BLOW - .02, to: 8.45, on: 'both', dark: .85, hot: .7, ease: 'out', keys: [[BLOW - .02, [3.4, 1.2, -.42], [0, 1.9, .5], 58, -.06], [8.45, [6.6, 2.4, -.75], [0, 2.9, .62], 60, -.02]] },
    { from: 8.45, to: OUT, on: 'foe', dark: .8, hot: .6, ease: 'line', keys: [[8.45, [9.6, 1.6, 5.4], [0, 3.6, .4], 54, .04], [OUT, [11, 2.2, 7.2], [0, 3.7, -.4], 54, .02]] },
    { from: OUT, to: 11.4, on: 'space', ease: 'soft', keys: [[OUT, [68, 4, 15], [77, 3, -2], 50, .1], [10.3, [62, 1, 27], [88, 8, -8], 52, 0], [11.4, [54, -4, 44], [112, 24, -26], 56, -.05]] },
  ],
  pose(row, t, set, S) {
    const k = S.span; set(row, RISE, k(.1, .8)); if (t > 5.6) { const u = k(6.0, 6.5); set(row, HOLD, u); const q = k(6.2, BLOW) * (1 - k(BLOW - .05, BLOW + .1)); row[4] += .05 * q * sin(t * 61); row[13] += .06 * q * sin(t * 67 + 1); row[6] += .035 * q * sin(t * 43); row[7] += .02 * q * sin(t * 57); row[10] = max(row[10], .1 + .2 * q); }
    const o = k(BLOW - .08, BLOW + .06); set(row, SHOOT, o); if (o > .9) { row[7] += .016 * sin(t * 71); row[4] += .02 * sin(t * 63); row[13] += .02 * sin(t * 59); }
  },
  spare: space => keep.make(space, paints),
  make(S) {
    const early = keep.take(), g = S.space, K = S.kit, round = new T.SphereGeometry(1, 30, 20), sky = new T.Mesh(new T.SphereGeometry(900, 24, 16), heaven()); sky.frustumCulled = false; sky.renderOrder = -9; g.add(sky);
    const planets = WORLDS.map(([r, s, , a, b, band, , ring]) => { const m = new T.Mesh(round, ball(a, b, band)); m.scale.setScalar(s); g.add(m); if (ring) { const q = new T.Mesh(new T.RingGeometry(1.35, 2.25, 56, 1), belt()); q.rotation.set(1.25, .35, 0); m.add(q); m.ring = q; } return m; });
    const home = new T.Mesh(round, ball(0x1f78c8, 0x58c4e8, .15, 1)); home.scale.setScalar(5); home.position.copy(HOME); g.add(home); const O = g.position, SUNP = V();
    const a = V(), b = V(), c = V(), d = V(), hand = V(), hand2 = V(), pts = Array.from({ length: 65 }, () => V()), at = (x, y, z, o) => S.to('space', x, y, z, o), where = (i, t) => WORLDS[i][2] * (1 - S.span(1.1, LINE - .08)) ;
    const turnBack = V(), turns = [V(1), V(0, 0, 1)];
    function orbits(t) { // every world draws its own line, and the lines wind round the beam afterwards
      const melt = S.span(4.55, 5.35), n = S.low ? 40 : 64;
      WORLDS.forEach(([r, , , , , , line], i) => { const now = where(i, t), long = TAU * .94 * S.span(1.25 + i * .06, 2.7 + i * .08), k = (1 - S.lin(5.2, 5.55)) * .95; if (k <= 0 || long < .02) return;
        for (let j = 0; j < n; j++) { const u = j / (n - 1), w = now - long * u * Math.sign(WORLDS[i][2]) * -1; at(cos(w) * r, 0, sin(w) * r, a); const x = r + (u * 60 - 8) , q = w * 2.2 + i * 1.256, h = (1.1 + i * .42) * (1 - .55 * S.span(4.9, 5.5)); at(x, sin(q) * h, cos(q) * h, b); pts[j].copy(a).lerp(b, melt); }
        K.style(line, 0xffffff, k, .55); const fat = S.dist2 > 30 ? .5 : .22; K.ribbon('line', pts, n, u => fat * (1.5 - u * .9), u => 1 - u * .82); });
    }
    function sun(t) { at(0, 0, 0, SUNP); const s = 1 + .04 * sin(t * 9), go = S.span(LINE + .05, 4.3); K.style(0xffb45a, 0xfff6e0, .55, .9).board('glow', SUNP, 17 * s); K.style(0xffe3a8, 0xffffff, 1, .9).board('glow', SUNP, 7.5 * s); K.style(0xffffff, 0xffffff, 1, 1).board('dot', SUNP, 4.2); K.style(0xfff0d0, 0xffffff, .8, .9).board('star', SUNP, 15 * (1 + go), undefined, .2); }
    function great(from, to, wide, k = 1) { S.beam(from, to, wide, k, INK); }
    function overflow(t, k) { // what will not stay inside you: arcs from the ball over your arms and to the ground, drops of light
      S.me.chest(b); for (let i = 0; i < (S.low ? 4 : 7); i++) { const q = Math.floor(t * 13 + i * .37) * 2.4 + i * 1.7, r = .35 + .75 * abs(sin(q * 3.1)); c.set(b.x + sin(q) * r, b.y + .55 * sin(q * 1.7) + .1, b.z + cos(q) * r); S.bolt(i % 2 ? hand : b, c, .035 + .03 * k, i, k * .95, [SKY, 0xffffff], .5); }
      if (S.reduced) return; for (let i = 0; i < 2; i++) { const q = Math.floor(t * 9 + i * .5) * 1.9 + i * 3; c.set(S.me.p.x + sin(q) * (1.2 + i), 0, S.me.p.z + cos(q) * (1.2 + i)); c.y = S.ground(c.x, c.z) + .05; S.bolt(hand, c, .05 * k, 20 + i, k * .8, [SKY, 0xffffff], .34); }
    }
    return { step(t, dt) {
      const lite = S.low, out = t >= OUT; sky.position.copy(turnBack.copy(K.camera.position).sub(O)); sky.material.uniforms.big.value = out ? S.span(OUT, 10.4) : 0; at(0, 0, 0, SUNP); S.dist2 = K.camera.position.distanceTo(SUNP);
      planets.forEach((m, i) => { const [r] = WORLDS[i], w = where(i, t), u = m.material.uniforms, p = t - HIT(i); m.position.set(cos(w) * r, 0, sin(w) * r); m.rotation.y = t * .35 + i; u.sun.value.copy(SUNP); u.t.value = t; u.hit.value = p < 0 || out ? 0 : .25 + 1.1 * exp(-p * 4); if (m.ring) m.ring.material.uniforms.hit.value = min(1, u.hit.value); m.visible = !out; });
      home.material.uniforms.sun.value.copy(SUNP); if (out) at(30, 40, 60, home.material.uniforms.sun.value); home.material.uniforms.t.value = t; home.rotation.y = t * .1 + 2;
      if (S.at(.05)) S.play('deep', .7); for (let i = 0; i < 5; i++) if (S.at(HIT(i))) { S.play('chime', .3 + i * .07); S.flash(.16 + i * .03, PALE); S.shake(.05); } if (S.at(5.35)) S.play('plunge', .8); if (S.at(6.15)) { S.play('strain', .6); S.flash(.75, '#eafaff'); S.shake(.22); } if (S.at(BLOW)) { S.play('river', .95); S.flash(.8, '#f2fcff'); S.shake(.3); }

      if (t < 1.25) { // the first thread
        S.me.hand(hand, 'l'); S.me.hand(hand2, 'r'); a.copy(hand).add(hand2).multiplyScalar(.5); a.y += .22; const k = S.span(.3, 1.1); S.glow(a, .35 + .7 * k, SKY, k); great(a, b.set(a.x, a.y + 40, a.z), .035 + .05 * k, k * .8); S.wind(0, 1, -.2, .5 * k); K.light(SKY, .75 * k, a, .4);
        if (dt) for (let i = 0; i < (lite ? 1 : 3); i++) { const q = Math.random() * TAU, r = 1.2 + Math.random(); K.fly({ cell: 'dot', at: c.set(S.me.p.x + sin(q) * r, S.me.p.y + .1, S.me.p.z + cos(q) * r), v: d.set(-sin(q) * .5, 2 + Math.random() * 2, -cos(q) * .5), life: .8, size: .07, to: .01, edge: SKY, core: 0xffffff, add: .9, long: .04 }); } return; }
      if (t < 5.55) { orbits(t); sun(t);
        planets.forEach((m, i) => { const p = t - HIT(i), k = t < LINE ? .8 : 1; at(m.position.x, m.position.y, m.position.z, a); const s = WORLDS[i][1]; if (t < LINE) { K.style(WORLDS[i][6], 0xffffff, .6 * k, .85).board('glow', a, s * 4.2); } if (p > 0 && p < .8) { const e = exp(-p * 4); K.style(SKY, 0xffffff, e, .9).board('star', a, s * (5 + p * 14), undefined, .3); S.ring(a, s * (1.3 + p * 9), s * .3 * e + .04, SKY, e); } });
        if (t > LINE) { const q = S.lin(LINE + .02, 4.75), end = q < 1 ? 74 * q * q * .35 + 74 * q * .65 : 74, w = .3 + .5 * S.lin(LINE, 4.8) + .9 * S.span(4.75, 5.5); great(SUNP, at(min(end, 69.2), 0, 0, b), w); S.glow(b, 2.4 + 5 * S.span(4.7, 5), SKY, 1); if (dt && !S.reduced) for (let i = 0; i < (lite ? 2 : 6); i++) { const x = Math.random() * end, z = Math.random() * TAU; K.fly({ cell: 'dot', at: at(x, sin(z) * w, cos(z) * w, a), v: d.set(22, sin(z) * 2.5, cos(z) * 2.5), life: .45, size: .16, to: .02, edge: SKY, core: 0xffffff, add: .9, long: .05 }); } }
        return; }
      if (out) { // out of the world again, on to the galaxy
        const go = S.lin(OUT + .05, 11.2), n = d.copy(HUB).sub(HOME).normalize(), e = 5 + 470 * pow(go, 1.7) + 26 * go; at(HOME.x + n.x * 4.7, HOME.y + n.y * 4.7, HOME.z + n.z * 4.7, a); at(HOME.x + n.x * e, HOME.y + n.y * e, HOME.z + n.z * e, b); great(a, b, 2.1); S.glow(a, 6 * exp(-(t - OUT) * 1.2) + 3, SKY, 1); S.ring(a, 1 + (t - OUT) * 13, .7, SKY, exp(-(t - OUT) * 2.2)); S.glow(b, 3 + go * 14, SKY, 1);
        for (let s = 0; s < 3; s++) { const m = lite ? 28 : 48; for (let j = 0; j < m; j++) { const u = j / (m - 1), l = mixed(5, min(e, 130), u), q = l * .16 - t * 7 + s * 2.094, h = 1.1 + u * 1.6; c.copy(n).multiplyScalar(l).add(HOME); at(c.x + sin(q) * h * .8, c.y + cos(q) * h, c.z + sin(q) * h * .6, pts[j]); } K.style([0xffd98a, 0x4fe0d0, 0x3a6cff][s], 0xffffff, .8, .6).ribbon('line', pts, m, () => .42, u => 1 - u); }
        if (S.at(OUT + .02)) { S.flash(.5, PALE); S.play('chime', .5); } if (t > 11) S.dark(0); return; }

      // on the island: it falls through you
      S.me.hand(hand, 'l'); S.me.hand(hand2, 'r'); hand.add(hand2).multiplyScalar(.5); S.me.chest(b); const fallen = S.lin(5.3, 5.98), hold = S.span(6.15, BLOW);
      if (t < BLOW + .5) { const k = 1 - S.span(BLOW, BLOW + .5), w = (.7 + .25 * sin(t * 31)) * (t < 6.15 ? 1.5 : .8) * (1 - .3 * hold); a.set(S.me.p.x, S.me.p.y + 70, S.me.p.z); c.copy(a).lerp(b, min(1, fallen * 1.02)); great(a, c, w, k); if (t < 6.2) { S.glow(c, 5, SKY, 1); turns[0].set(1, 0, 0); turns[1].set(0, 0, 1); for (let i = 0; i < 3; i++) S.ring(d.set(S.me.p.x, S.me.p.y + 26 - i * 9, S.me.p.z), 1 + max(0, fallen * 1.6 - i * .3) * 7, .7, PALE, max(0, .8 - fallen * .6), turns); } }
      if (t >= 6.1) { const g0 = S.me.p, u = (t * 1.5) % 1; if (t < OUT) for (let i = 0; i < 2; i++) { const q = (u + i * .5) % 1; K.style(SKY, PALE, (1 - q) * .8, .7).hoop('line', g0.x, g0.y, g0.z, .5 + q * 3, .75 + q * 3.3, { times: 1 }); } S.wind(sin(t * 5) * .4, 1.3, -1, 1); K.light(SKY, .8, hand, .08);
        if (S.at(6.15)) S.dust(g0, 16, 2.6, 0xb8d4e8); if (dt && !S.reduced) for (let i = 0; i < (lite ? 2 : 5); i++) { const q = Math.random() * TAU, r = .5 + Math.random() * 1.6; K.fly({ cell: Math.random() < .3 ? 'star' : 'dot', at: a.set(g0.x + sin(q) * r, g0.y + .1, g0.z + cos(q) * r), v: d.set(sin(q) * .4, 2.5 + Math.random() * 3.5, cos(q) * .4), life: .7, size: .1, to: .02, edge: SKY, core: 0xffffff, add: .9 }); } }
      if (t >= 6.15 && t < BLOW + .1) { const s = .34 + .42 * hold + .09 * sin(t * 53) * hold; S.glow(hand, s * 1.7, SKY, .9); K.style(SKY, 0xffffff, .9, .9).board('star', hand, s * 1.7, undefined, t * 6); overflow(t, .45 + .55 * hold); S.shake(.012 + .03 * hold); if (dt) S.sparks(hand, lite ? 1 : 3, 3.5, SKY, .45, .09); S.slow(t > 7.3 ? .6 : 1); }
      if (t >= BLOW) { // and it goes
        const f = S.foe, go = S.lin(BLOW, BLOW + .22), wide = min(3.2, .9 + f.tall * .3) * (.75 + .25 * S.span(BLOW, 8.3)) * (1 + .06 * sin(t * 47)); f.chest(b); d.copy(b).sub(hand); const far = d.length(); d.normalize(); a.copy(hand).addScaledVector(d, .25); c.copy(hand).addScaledVector(d, (far + 45 * S.span(BLOW + .25, 8.6)) * go);
        great(a, c, wide); S.glow(a, wide * .95, SKY, .9); K.style(SKY, 0xffffff, .8, .9).board('star', a, wide * 1.25, undefined, t * 4); overflow(t, .8); S.shake(.035);
        for (let s = 0; s < 3; s++) { const m = lite ? 22 : 40; for (let j = 0; j < m; j++) { const u = j / (m - 1), q = u * 15 - t * 22 + s * 2.094, h = wide * (.62 + .1 * sin(u * 9 + t * 13)) * min(1, u * 6 + .15); pts[j].copy(a).addScaledVector(d, far * go * u); pts[j].x += sin(q) * h * d.z; pts[j].z -= sin(q) * h * d.x; pts[j].y += cos(q) * h; } K.style([0xffd98a, 0x4fe0d0, SKY][s], 0xffffff, .85, .65).ribbon('line', pts, m, () => .16 + wide * .05); }
        for (let i = 0; i < (lite ? 2 : 4); i++) { pts[0].copy(a).addScaledVector(d, far * abs(sin(Math.floor(t * 11 + i * .3) * 2.7 + i))); pts[1].copy(pts[0]); pts[1].x += sin(t * 9 + i * 2) * wide * 1.4; pts[1].y += cos(t * 7 + i) * wide * 1.3; pts[1].z += cos(t * 11 + i) * wide * 1.4; S.bolt(pts[0], pts[1], .1, 40 + i, .9, [SKY, 0xffffff], .5); }
        if (go >= 1) { const h = t - BLOW - .22, beat = .7 + .3 * sin(t * 39); f.mood('daze'); f.push(min(2.6, f.tall * .4) * S.span(BLOW + .22, 9.1)); f.tint(0xbfeaff, .95 * beat); S.glow(b, f.tall * .75 * beat, SKY, .8); K.style(SKY, 0xffffff, .85, .9).board('star', b, f.tall * (.8 + .2 * beat), undefined, t * 3); S.ring(b, f.tall * (.3 + h * 1.6), f.tall * .07, SKY, exp(-h * 2.6)); if (S.at(BLOW + .24)) { S.flash(.6, '#eafaff'); S.shake(.4); S.dust(f.p, 16, f.tall * .5); } if (dt) { S.sparks(b, lite ? 2 : 6, 8, SKY, .6, .2); if (Math.random() < .3) S.dust(f.p, 2, f.tall * .45); } for (let i = 0; i < (lite ? 3 : 5); i++) { const q = Math.floor(t * 12 + i * .4) * 2.4 + i; pts[2].set(b.x + sin(q) * f.tall * .4, b.y + cos(q * 1.3) * f.tall * .4, b.z + cos(q) * f.tall * .4); S.bolt(b, pts[2], .09, 60 + i, .9, [SKY, 0xffffff], .45); } }
        if (t > OUT - .18) S.flash(.8 * S.lin(OUT - .18, OUT), '#f2fcff'); }
    }, dispose() { round.dispose(); early?.(); } };
  } };
const mixed = (a, b, u) => a + (b - a) * u;
