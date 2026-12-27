// ELOWEN, the longest nap: she floats asleep in a hundred years of night. Thorn branches hold her; one by one they let go, and each leaves a rose. Petal by petal the night turns into rose and dawn.
import { T, V, C, G, clamp, ease, out, into, mix, span, dice } from './stage.js';
import { rose, roseShape, stem, ribbon, petals } from './things.js';
const { sin, cos, PI, min, max, abs } = Math;
// her pattern: one great rose, ring over ring; every petal is night with small stars until its own moment comes
const pattern = `vec3 pattern( vec2 p ) { float r = length( p ), a = atan( p.x, p.y ); vec3 c = vec3( 0.022, 0.010, 0.060 ); float hot = 0.0;
  for ( int j = 8; j >= 0; j-- ) { float i = float( j ), n = 5.0 + mod( i, 3.0 ), R = 0.115 * pow( 1.44, i ), b = a + i * 2.17 + 0.05 * uTime * ( 0.35 + 0.08 * i ), s = b * n / 6.28318, id = mod( floor( s ), n ), f = fract( s ) - 0.5, rb = R * ( 0.76 + 0.34 * sqrt( max( 0.0, 1.0 - 3.4 * f * f ) ) + 0.06 * f ); if ( r > rb ) continue;
    float e = ( rb - r ) / R, own = h21( vec2( id + 3.0 * i, i * 7.3 ) ), at = 0.10 + 0.52 * own + 0.30 * i / 8.0, on = smoothstep( at - 0.05, at + 0.05, k * 1.10 ), sh = smoothstep( 0.0, 0.55, e );
    vec3 nt = mix( vec3( 0.150, 0.062, 0.270 ), vec3( 0.030, 0.012, 0.082 ), sh ) * ( 0.80 + 0.4 * own ) + vec3( 0.30, 0.13, 0.42 ) * smoothstep( 0.030, 0.0, e ) * 0.55, dw = mix( mix( vec3( 1.0, 0.70, 0.60 ), vec3( 0.95, 0.44, 0.52 ), own ), vec3( 0.62, 0.14, 0.32 ), sh * 0.92 ) + vec3( 0.35, 0.25, 0.18 ) * smoothstep( 0.05, 0.0, e );
    c = mix( nt, dw, on ); hot = on * ( 1.0 - on ) * 4.0; c += vec3( 1.0, 0.62, 0.55 ) * hot * 0.38; hot = 1.0 - on; }
  vec2 g = p * 15.0, ce = floor( g ), fr = fract( g ) - 0.5; float q = h21( ce ), tw = 0.6 + 0.4 * sin( uTime * ( 1.0 + 3.0 * q ) + q * 40.0 ); vec2 o = ( vec2( h21( ce + 3.1 ), h21( ce + 7.7 ) ) - 0.5 ) * 0.7; float d = length( fr - o ); c += vec3( 0.86, 0.80, 1.0 ) * step( 0.70, q ) * hot * tw * ( smoothstep( 0.065, 0.0, d ) + 0.22 * smoothstep( 0.22, 0.0, d ) ); return c; }\n`;
const sum = (...l) => { let a = 0; return l.map(([id, s]) => [id, a = +(a + s).toFixed(3)]); };
export const TIMES = sum(['sleep', 2.4], ['free', 2.6], ['hand', 1.6], ['arm', 1.3], ['hair', 2.3], ['eyes', 1.7], ['turn', 3.5], ['dress', 2.0], ['shoe', 1.5], ['empty', 2.2], ['wings', 1.8], ['whole', 4.4]);
const along = (a, m, b, k) => { const l = a.distanceTo(m), n = l + m.distanceTo(b), d = clamp(k) * n; return d < l ? a.clone().lerp(m, d / l) : m.clone().lerp(b, (d - l) / (n - l)); };
const breathe = t => sin(t * 1.5) * .012;
const POSE = {
  sleep(P, g, t, { hand }) { hand(g, 0, .02, 1.02, .16, 'limp', .5); hand(g, 1, .04, .97, .15, 'limp', .5); g[G.hr] = .16; g[G.hp] = .10; g[G.lean] = -.04; },
  lie(P, g, t, { hand }) { hand(g, 0, -.16, .84 + breathe(t), -.10, 'limp', .5); hand(g, 1, -.12, .90 - breathe(t), .10, 'limp', .5); g[G.hp] = -.22; g[G.hr] = .14; g[G.lean] = -.10; },
  handR: k => (P, g, t, { hand }) => { hand(g, 0, -.37 - .03 * k, 1.17 + .15 * k, .17 - .03 * k, 'wave', .2); hand(g, 1, -.10, .90, .04, 'limp', .5); g[G.hp] = .10; g[G.hy] = -.30 * k; g[G.R + 3] += .12 * sin(t * 2); },
  armL: k => (P, g, t, { hand }) => { hand(g, 1, -.38 - .02 * k, 1.20 + .16 * k, .15, 'wave', .2); hand(g, 0, -.30 , 1.10, .16, 'wave', .3); g[G.hp] = .06; g[G.hy] = .34 * k; },
  hair: k => (P, g, t, { hand }) => { hand(g, 0, -.20, 1.00, .10, 'limp', .4); hand(g, 1, -.20, 1.00, .08, 'limp', .4); g[G.hp] = -.10 - .10 * k; g[G.hr] = .10 - .16 * k; g[G.hy] = .30 - .4 * k; },
  still(P, g, t, { hand }) { hand(g, 0, -.10, .92, .10, 'limp', .4); hand(g, 1, -.10, .92, .10, 'limp', .4); },
  turn: k => (P, g, t, { hand }) => { const o = ease(k * 1.3); hand(g, 0, -.18 - .12 * o, .92 + .44 * o, .06, 'open', .2); hand(g, 1, -.18 - .12 * o, .90 + .30 * o, .04, 'open', .2); g[G.hp] = -.10 * o; g[G.lean] = -.06; },
  show(P, g, t, { hand }) { hand(g, 0, -.24, .90, .10, 'open', .2); hand(g, 1, -.24, .92, .10, 'open', .2); g[G.hp] = -.04; },
  last(P, g, t, { hand }) { hand(g, 0, -.02, 1.02, .165, 'shy', .3); hand(g, 1, -.30, .98, .10, 'open', .2); g[G.hr] = .07; g[G.hy] = 0; },
};
const all = f => ({ armR: f, armL: f, hair: f, top: f, skirt: f, shoe: f });
export default {
  id: 'elowen', height: 1.69, pattern, TIMES,
  tint: { gown: '#a5a0b2', ash: '#d8cfc4', edge: '#ffe9d6', shape: '#f59db2', dark: '#12071f', halo: '#ffb4c0', dusk: '#8e5fae' },
  make(S) {
    const X = {}, R = dice(17), shape = roseShape(), light = roseShape([[3, .02], [5, .35], [6, .9]], 3, 3); const RED = [['#e0607e', '#8e2850'], ['#f0a0a8', '#b04a70'], ['#c23a66', '#6a1a48'], ['#f6c4b2', '#cf6a80']];
    // the branch at her cheek, and those that hold her while she floats
    X.cheek = stem(S, [[.62, 1.02, .02], [.42, 1.17, .20], [.25, 1.24, .28], [.155, 1.335, .20], [.112, 1.425, .125]], { r: .017, thorns: 13, seed: 2 }); X.bud = rose(S, { color: '#e0607e', shade: '#7a2050', shape: roseShape(undefined, 8, 7) });
    X.hold = []; for (let i = 0; i < 7; i++) { const x = -.72 + i * .235, a = i % 2 ? 1 : -1, w = .17 + .11 * (i < 4 ? i / 3 : 1), p = []; p.push([x + a * .25, -1.5, a * .9]); p.push([x + a * .10, -.75, a * .55]); for (let j = 0; j <= 7; j++) { const b = -PI * .75 + j / 7 * PI * 1.75; p.push([x + .10 * j / 7 - .05, .02 + cos(b + PI) * -w * 1.02 - .02, sin(b) * w * 1.25 * a]); } const s = stem(S, p, { r: .024, thorns: 22, seed: i + 5 }); s.rose = rose(S, { color: RED[i % 4][0], shade: RED[i % 4][1], shape: light }); X.hold.push(s); }
    X.ribbon = ribbon(S, { color: '#ff9fb0', shade: '#c0406e', edge: '#fff0dc', wide: .062 }); X.crown = [0, 1, 2, 3, 4].map(i => rose(S, { color: RED[i % 4][0], shade: RED[i % 4][1], shape })); X.petals = petals(S, 46); X.near = petals(S, 9, { seed: 31 });
    X.halo = S.halo('#ff9fb4'); X.halo2 = S.halo('#ffd8b0'); X.tip = S.halo('#fff0dc', 45); X.tip2 = S.halo('#ffc2c8', 44); X.gleam = [S.halo('#e8fbff', 46), S.halo('#e8fbff', 46)];
    // sparks: along an arm, round her, falling as dust, and gathering into the outline of her wings
    X.arm = S.sparks({ n: 170, star: .8, way: 'vec4 way( vec4 q, float t ) { float s = q.x, l = k - s * 0.9; if ( l < 0.0 || l > 0.75 ) return vec4( 0.0 ); vec3 p = ( s < 0.5 ? mix( a1, a3, s * 2.0 ) : mix( a3, a2, s * 2.0 - 1.0 ) ) + ( vec3( q.y, q.z, q.w ) - 0.5 ) * ( 0.05 + 0.34 * l ) + vec3( 0.0, 0.10 * l, 0.0 ); return vec4( p, ( 0.006 + 0.016 * q.w ) * ( 1.0 - l / 0.75 ) ); }' });
    X.air = S.sparks({ n: 260, seed: 8, star: 1, way: 'vec4 way( vec4 q, float t ) { float a = q.x * 6.283 + t * ( 0.15 + 0.3 * q.y ), r = 0.35 + 1.5 * q.z; return vec4( sin( a ) * r, mod( q.w * 3.4 + t * ( 0.10 + 0.14 * q.y ), 3.4 ) - 0.6, cos( a ) * r, 0.008 + 0.020 * q.y * q.y ); }' });
    X.wing = S.sparks({ n: 1500, seed: 12, star: 1, way: `vec2 wing( float s, float low ) { float a = s * 3.14159; return low > 0.5 ? vec2( 0.10 + 0.62 * sin( a ) * ( 1.0 - 0.25 * s ), 0.95 - 0.92 * s + 0.24 * sin( a * 2.0 ) * 0.6 ) : vec2( 0.08 + 1.10 * pow( sin( a * 0.94 ), 0.85 ) * ( 0.72 + 0.45 * s ), 1.02 + 1.02 * s - 0.10 * sin( a * 3.0 ) ); }
      vec4 way( vec4 q, float t ) { float low = step( 0.66, q.x ), sd = q.y < 0.5 ? -1.0 : 1.0, s = fract( q.x * 37.0 ), f = q.z < 0.55 ? 1.0 : sqrt( ( q.z - 0.55 ) / 0.45 ); vec2 w = wing( s, low ); vec2 heart = vec2( 0.06, 1.06 ); w = mix( heart, w, f ); vec3 b = vec3( w.x * sd, w.y, -0.16 + 0.10 * w.x );
        float an = q.w * 6.283 + t * 0.7, g = smoothstep( 0.55 * q.w * 0.6, 0.55 * q.w * 0.6 + 0.45, k ); vec3 a = vec3( sin( an ) * ( 0.5 + 2.2 * q.z ), 0.95 + 1.1 * cos( an * 1.3 + q.y * 9.0 ), cos( an ) * 0.9 ); vec3 p = mix( a, b, g * g * ( 3.0 - 2.0 * g ) ) + 0.012 * vec3( sin( t * 3.0 + q.y * 50.0 ), cos( t * 2.6 + q.x * 60.0 ), 0.0 ); return vec4( p, ( 0.010 + 0.022 * q.y * q.w ) * ( 0.8 + 0.5 * g ) ); }` });
    X.drift = (n, spread, k = 1) => { X.petals.step(S.t, (q, t, i, o) => { const a = q[0] * 6.28 + t * .25 * (q[1] - .3), r = .5 + spread * q[2], y = 2.5 - ((q[3] * 3.2 + t * (.16 + .16 * q[1])) % 3.2); o.p.set(sin(a) * r, y, cos(a) * r - .3); o.r = [t * (.7 + q[1]) + q[0] * 9, t * .5 + q[2] * 9, t * .6 * q[3]]; o.s = i < n ? .045 + .035 * q[1] : 0; o.s *= k; }); };
    X.show = o => { o.visible = true; };
    X.after = () => {}; return X;
  },
  shots: (() => { const L = [
    { // 1 her face, asleep; the branch lies at her cheek and its bud begins to open
      cam: k => ({ at: [.34 - .10 * k, 1.50, 2.05], look: [.035, 1.475, .02], fov: 13.4 - 1.2 * k, roll: .05 }),
      step(S, k, t) { const X = S.X; S.pose = POSE.sleep; S.back.k.value = 0; S.back.mid.value.set(-.5, .1); S.back.zoom.value = 1.15 + .06 * k; S.X.cheek.grow(1, .0); X.bud.put(X.cheek.tip(1), .034, ease((k - .35) * 1.4) * .75, [-.5, .3, .5]); X.halo.put(-.05, 1.5, -.7, 1.7, .10); X.air.visible = true; X.air.u.t.value = t; X.air.u.amt.value = .7; S.fig.back = .35; X.tip.put(...X.cheek.tip(1).toArray(), .28, .55 * ease((k - .4) * 1.6)); } },
    { // 2 far: she floats, the branches let go
      cam: k => ({ at: [.10 + .15 * k, 1.42, 4.9], look: [0, .98 + .04 * k, 0], fov: 21 - 1.5 * k, roll: -.03 }),
      step(S, k, t) { const X = S.X; S.pose = POSE.lie; S.yaw = 0; S.tilt.set(-PI / 2 + .10 + .20 * ease(k), 0, 0); S.spin = 0; S.tilt.order = 'YXZ'; S.tilt.y = -PI / 2 - .28; S.at.set(0, .05 + .05 * sin(t) + .10 * k, 0); S.back.k.value = .06 + .16 * ease(k); S.back.zoom.value = 1.05; S.back.mid.value.set(0, .02);
        X.hold.forEach((s, i) => { const at = [.12, .56, .30, .74, .20, .64, .44][i], o = ease((k - at) / .30), b = ease((k - at + .10) / .24); s.position.set(0, .98 + .06 * k, 0); s.grow(1 - .72 * o, .9 * min(1, o * 6)); const p = s.tip(1).add(s.position); if (o > 0) { p.y += .16 * o; p.z += .1 * o; } s.rose.put(p, .070 * b * (1 + .15 * o), b, [.5, i, .3]); }); X.drift(16, 1.1); X.halo.put(0, 1, -1.1, 4.4, .28 + .2 * k); X.air.visible = true; X.air.u.t.value = t + 5; S.fig.back = .55; } },
    { // 3 her right hand: light gathers at the fingertips and runs up the arm
      sweep: 0.3, cam: k => ({ at: [-.95 + .10 * k, 1.36, 2.0], look: [-.27, 1.27 + .05 * k, .10], fov: 15.5, roll: .06 }),
      step(S, k, t) { const X = S.X; S.pose = POSE.handR(ease(k)); S.fig.front.armR = ease((k - .16) / .72); S.back.k.value = .24 + .04 * k; S.back.zoom.value = 1.9; S.back.mid.value.set(-.3, .25); S.back.spin.value = .5; X.halo.put(-.4, 1.2, -.7, 1.7, .16); S.glow = k; },
      after(S, k) { const X = S.X, a = S.bone('fir', -.04, -.05, 0), m = S.bone('far'), b = S.bone('uar'), f = S.fig.front.armR, p = along(a, m, b, f); X.arm.u.a3.value.copy(m); X.tip.put(p.x, p.y, p.z + .06, .26 * (1 + .08 * sin(S.t * 20)) * ease(k * 6) , 1.0 * (1 - ease((k - .82) / .18))); X.tip2.put(p.x, p.y, p.z + .05, 0.55, .30 * (1 - ease((k - .82) / .18))); X.arm.visible = true; X.arm.u.a1.value.copy(a); X.arm.u.a2.value.copy(b); X.arm.u.k.value = f * 1.25; X.arm.u.t.value = S.t; } },
    { // 4 her left arm, from the other side; petals go with the light
      sweep: 3.4, cam: k => ({ at: [1.0 - .10 * k, 1.20, 2.0], look: [.24, 1.28 + .05 * k, .05], fov: 16, roll: -.08 }),
      step(S, k, t) { const X = S.X; S.pose = POSE.armL(ease(k)); S.fig.front.armR = 1; S.fig.front.armL = ease((k - .08) / .74); S.back.k.value = .32 + .05 * k; S.back.zoom.value = 1.8; S.back.mid.value.set(.4, -.2); S.back.spin.value = -.6; X.halo.put(.4, 1.2, -.7, 1.7, .16); X.drift(20, .5); },
      after(S, k) { const X = S.X, a = S.bone('fil', .05, -.05, 0), m = S.bone('fal'), b = S.bone('ual'), f = S.fig.front.armL, p = along(a, m, b, f); X.arm.u.a3.value.copy(m); X.tip.put(p.x, p.y, p.z + .06, .26, 1.0 * (1 - ease((k - .82) / .18))); X.tip2.put(p.x, p.y, p.z + .05, .55, .30 * (1 - ease((k - .82) / .18))); X.arm.visible = true; X.arm.u.a1.value.copy(a); X.arm.u.a2.value.copy(b); X.arm.u.k.value = f * 1.25; X.arm.u.t.value = S.t + 3; } },
    { // 5 her hair takes its colour and winds itself; roses are set in it
      cam: k => ({ at: [.95 - .45 * k, 1.62, 1.75], look: [.03, 1.44 + .03 * k, 0], fov: 18.5 - 2 * k, roll: .06 }),
      step(S, k, t) { const X = S.X; S.pose = POSE.hair(ease(k)); Object.assign(S.fig.front, { armR: 1, armL: 1, hair: ease(k / .74) }); S.back.k.value = .42 + .08 * k; S.back.zoom.value = 1.5; S.back.spin.value = 1.2; S.back.mid.value.set(.3, .1); X.halo.put(0, 1.5, -.7, 1.8, .22); X.drift(18, .5); X.air.visible = true; X.air.u.t.value = S.t; },
      after(S, k, t) { const X = S.X, y = 1.70 - .78 * S.fig.front.hair, p = S.bone('head'); const n = 5; X.crown.forEach((r, i) => { const b = ease((k - .34 - i * .07) / .26), side = i < 2 ? -1 : 1, j = i < 2 ? i : i - 2, to = S.bone('head', side * (.074 + .010 * j), .175 - .038 * j, .068 - .022 * j), from = to.clone().add(V(side * (.25 + .05 * i), .22 - .06 * i, .25)); const q = from.lerp(to, b); q.x += .05 * sin(b * 6 + i) * (1 - b); r.put(q, .026 * ease(b * 3), ease(b * 1.4) * .85, [.75, i, -side * .85]); }); X.tip.put(p.x + .05 * sin(k * 9), y, .16, .5, .8 * (1 - ease((k - .7) / .1))); } },
    { // 6 her eyes: half the picture; they open and shine
      cam: k => ({ at: [.02, 1.40, 2.3], look: [.003, 1.482, .02], fov: 6.6 - .5 * k, roll: 0 }),
      step(S, k, t) { const X = S.X; S.pose = POSE.still; S.face = k > .30 ? 'open' : 'shut'; Object.assign(S.fig.front, { armR: 1, armL: 1, hair: 1 }); S.back.k.value = .55 + .05 * k; S.back.zoom.value = 2.6; X.halo.put(0, 1.5, -.6, 1.2, .2); X.drift(0, 1); },
      after(S, k) { const X = S.X, g = ease((k - .40) / .16) * (1 - .55 * ease((k - .66) / .3)); [[-.028, 1.499], [.040, 1.499]].forEach(([x, y], i) => { const p = S.bone('head', x, y - S.rest[S.I.head][1], .115); X.gleam[i].put(p.x, p.y, p.z, .030 * g + .001, .8 * g); }); } },
    { // 7 the one long shot: a dark shape with a border of light turns, one ribbon winds round her from the feet up
      sweep: 0.2, cam: k => ({ at: [.5 * sin(k * .8), .98 + .14 * k, 5.6 - .5 * k], look: [0, .90 + .03 * k, 0], fov: 20.5, roll: 0 }),
      step(S, k, t) { const X = S.X; S.pose = POSE.turn(k); S.yaw = -.5 + ease(k) * PI * 2.08; S.at.y = .06 + .05 * sin(t * 1.6); const l = ease((k - .72) / .24); Object.assign(S.fig.front, all(1)); S.fig.front.skirt = S.fig.front.top = S.fig.front.shoe = 0; S.fig.dark = 1 - l; S.fig.light = l * .94; S.fig.back = 1.0; S.fig.band = 0; S.back.k.value = .56 + .40 * ease((k - .5) * 2); S.back.zoom.value = 1.15 + .08 * k; S.back.lit.value = .04 + .80 * ease((k - .66) / .34); X.ribbon.position.y = S.at.y; X.ribbon.show(max(0, ease(k * 1.05) - .72), ease(k * 1.15), .02); X.halo.put(0, 1, -1, 3.2, .42); X.halo2.put(0, 1, -.6, 2.4, .18 + .55 * l); X.drift(30, 1.3); X.air.visible = true; X.air.u.t.value = S.t; } },
    { // 8 the shape of light becomes cloth, from the waist down; close on the hem
      cam: k => ({ at: [.55 - .5 * k, .72 - .22 * k, 3.1], look: [.0, .84 - .42 * ease(k), 0], fov: 21, roll: -.07 + .05 * k }),
      step(S, k, t) { const X = S.X; S.pose = POSE.show; S.yaw = -.35 + .75 * out(k); const f = ease((k - .10) / .66); Object.assign(S.fig.front, { armR: 1, armL: 1, hair: 1, top: f * 1.2, skirt: f, shoe: 0 }); S.fig.cloth = 1; S.fig.back = .5; S.back.k.value = .96; S.back.zoom.value = 1.5; S.back.mid.value.set(0, .35); X.halo.put(0, .8, -.8, 3, .4); X.drift(20, .8);
        X.near.step(t, (q, tt, i, o) => { const a = i / 9 * 6.28 + tt * 1.5, l = clamp(f * 1.4 - .1 * q[0]); o.p.set(sin(a) * (.24 + .26 * l), 1.0 - .82 * l + .1 * q[1], cos(a) * (.24 + .26 * l)); o.r = [tt * 3 + q[0] * 6, a, tt * 2]; o.s = .07 * sin(PI * clamp(l)); }); } },
    { // 9 her shoes; the first step in the air: a rose of light opens under it
      sweep: 1.8, cam: k => ({ at: [.85, .30, 2.5], look: [.02, .20, .02], fov: 12.5, roll: .05 }),
      step(S, k, t) { const X = S.X; S.aloft = true; S.pose = (P, g, tt, o) => { POSE.show(P, g, tt, o); g[G.kL] = .32 * (1 - ease((k - .25) / .4)); }; S.yaw = .35; S.at.y = .05 * (1 - ease((k - .2) / .4)); Object.assign(S.fig.front, all(1)); S.fig.front.shoe = ease((k - .06) / .5); S.fig.cloth = 1; S.fig.back = .5; S.back.k.value = 1; S.back.zoom.value = 1.7; S.back.mid.value.set(-.4, .5); X.halo.put(0, .1, -.6, 1.6, .4); X.drift(18, .6); const b = ease((k - .42) / .5); X.bud.put([.03, -.17, .08], .42 * b, .5 + .5 * b, .6); X.tip.put(.03, .02, .12, .9 * b, .55 * b * (1 - .6 * k)); } },
    { // 10 nobody: only sparks and petals; they gather into her wings
      cam: k => ({ at: [0, 1.08, 6.0 - .3 * k], look: [0, 1.06, 0], fov: 22 }),
      step(S, k, t) { const X = S.X; S.P.show(false); S.gone = true; S.back.k.value = 1; S.back.lit.value = .02; S.back.zoom.value = 1.2 + .1 * k; X.wing.visible = true; X.wing.u.t.value = t; X.wing.u.k.value = k * 1.02; X.wing.u.amt.value = 1; X.halo.put(0, 1.1, -1, 3.8, .22 + .3 * k); X.drift(22, 1.4); } },
    { // 11 she appears inside them
      cam: k => ({ at: [0, 1.10, 5.7 - .3 * k], look: [0, 1.02, 0], fov: 22 }),
      step(S, k, t) { const X = S.X; S.pose = POSE.show; S.face = k > .75 ? 'open' : 'shut'; Object.assign(S.fig.front, all(1)); S.fig.light = 1 - ease((k - .35) / .5); S.P.show(true).fade(ease(k / .3)); S.fig.back = .7; S.at.y = .10; S.back.k.value = 1; S.back.lit.value = .02 + .30 * ease(k); S.back.zoom.value = 1.3; X.wing.visible = true; X.wing.u.t.value = t + 2.2; X.wing.u.k.value = 1.02; X.halo.put(0, 1.1, -1, 4, .5); X.halo2.put(0, 1.1, -.5, 2.8, .8 * (1 - .7 * k)); X.drift(26, 1.4); } },
    { // 12 whole: she rises, turns once, comes down, looks at you
      sweep: 2.6, cam: k => { const e = ease(k / .55); const z = ease((k - .5) / .5); return { at: [0, 1.10 + .10 * e, 5.4 - .1 * e - .3 * z], look: [0, .98 - .06 * e + .02 * z, 0], fov: 22 }; },
      step(S, k, t) { const X = S.X, u = clamp(t / 2.3); S.pose = u < .92 ? POSE.show : POSE.last; S.face = 'open'; Object.assign(S.fig.front, all(1)); S.yaw = (ease(u) - 1) * PI * 2; S.at.y = .10 + .22 * sin(PI * ease(u)) - .10 * ease(u); S.aloft = u < .96; S.eye = u > .8 ? [0, 1.3, 5] : null; S.fig.back = .45; S.back.k.value = 1; S.back.zoom.value = 1.3; S.back.lit.value = .32 + .60 * ease(t / 1.6); X.wing.visible = true; X.wing.u.t.value = t + 4; X.wing.u.k.value = 1.02; X.wing.u.amt.value = .8; X.halo.put(0, 1.1, -1, 4, .42); X.drift(30, 1.5); } },
  ]; return L.map((s, i) => ({ id: TIMES[i][0], to: TIMES[i][1], ...s })); })(),
};
