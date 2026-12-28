// 55 MIRROR SELF, the long film. In a fight three of you step out of the glass; here you see how deep that glass goes: you lay your palm against your own, mirrors as tall as the giant
// stand up round it with you in every one, the whole picture folds into a kaleidoscope, all of you strike in the same moment, and then the picture itself turns out to be a mirror, and breaks.
// How a film is made: finale.js. The glass, the reflections and the pieces: finale_glass.js.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { clamp, smooth, mix, noise } from './spell_kit.js';
import { createSelves, createTwin, createPanes, createPicture, createFold, createBreak, mirror, glassPaints } from './finale_glass.js'; import { keeper } from './finale_spare.js';
import { createFall } from './finale_fall.js';
import { wave, air, grain, fall } from './sound_wave.js';
import own from './sound_more_mirror.js';
const { sin, cos, PI, min, max, exp, abs, atan2 } = Math, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), EDGE = 0x7fb2dc, SILVER = 0xdcecfa, WHITE = 0xffffff;
export const TOUCH = .95, RING = 2.1, FOLD = 4, SWING = 5.8, STRIKE = 6.5, CLOSE = 7.6, CRACK = 8.4, BREAK = 8.95, LEAVE = 10.1, LONG = 11.2, TALL = 9.6, WIDE = 4.7, MANY = 7;
//            blade        right arm        chest          weight           left arm
const READY = [-.35, .5, -.35, .25, .7, -.2, .08, 0, 0, .05, .05, .3, .1, .7], PALM = [-.2, .6, -.6, -.1, .5, .12, .02, 0, 0, .03, .1, .04, .3, 1], HIGH = [-.9, .3, -.15, 1.35, .95, -.35, -.2, .03, 0, 0, .12, .5, .35, .7], CUT = [.9, -.5, .55, -.45, 1, .6, .45, .02, .06, .3, .16, -.5, -.3, .6], FIST = [-.3, .5, -.9, -.3, .5, -.2, .05, 0, 0, .02, .04, .12, .62, .55], REST = [-.5, .4, -.7, -.45, .5, .1, .02, 0, 0, .04, .04, -.3, -.45, .5];
const glass = (f, t, k) => t > 0 ? exp(-t * k) * min(1, t / .002) * (.55 * sin(TAU * f * t) + .3 * sin(TAU * f * 2.71 * t) * exp(-t * k) + .16 * sin(TAU * f * 5.2 * t) * exp(-t * k * 2)) : 0;
// how far each mirror is out of the ground, and how far each reflection has come out of it
export const open = (t, i) => smooth((t - RING - .12 - .11 * i) / .55) * (1 - smooth((t - CRACK) / .1));
export const out = t => t < SWING ? 0 : smooth((t - SWING) / .5) * .35 + .65 * smooth((t - STRIKE + .2) / .25);

let aspect = 2; const back = shots => shots.map(s => s.on !== 'foe' ? s : { ...s, get keys() { return aspect > .85 ? s.keys : s.keys.map(([t, e, l, fov, roll]) => [t, e.map((x, i) => l[i] + (x - l[i]) * (i === 1 ? 1.2 : 1.42)), l, fov, roll]); } }); // a tall picture: further back, or he hides everybody round him
const keep = keeper(); // its paint is made unseen during the fight as well
export default { id: 55, slow: [[6.38, 6.54, .4]], long: LONG, late: 0, /* it always comes at a blow of one of the three (rt_finale.js): the whole film then */
  sounds: { ...own.make[55],
    rise: () => { const r = grain(5501); return wave(1.9, (t, s) => { let o = 0; for (let i = 0; i < 7; i++) o += .3 * glass([392, 466.2, 523.3, 587.3, 698.5, 784, 932.3][i], t - .1 - i * .11, 2.2); return o + .5 * air(s, r, .25, .04) * min(1, t / .2) * exp(-t * 1.4) + .35 * sin(TAU * (52 + 14 * t) * t) * min(1, t / .1) * exp(-t * 1.5); }, .75, .1); },
    fold: () => { const r = grain(5502); return wave(2, (t, s) => { const u = t / 2, e = min(1, t / .25) * min(1, (2 - t) / .15); let o = 0; for (const [f, k] of [[261.6, .4], [392, .35], [587.3, .3], [880, .2], [1318.5, .14]]) o += k * sin(TAU * f * (1 + .06 * u * u) * t + 1.6 * u * sin(TAU * 6.2 * t + f)); return e * (o * (.45 + .55 * u) + .6 * air(s, r, .1 + .7 * u, .05) * u * u); }, .6, .08); },
    strike: () => { const r = grain(5503); return wave(1.3, (t, s) => { let o = 1.2 * fall(170, 40, 14, max(0, t - .3)) * (t > .3 ? exp(-(t - .3) * 5) : 0); const z = air(s, r, .7, .22); for (let i = 0; i < 7; i++) { const q = t - i * .05; if (q > 0) o += .55 * z * min(1, q / .02) * exp(-q * 22) + .22 * glass(1175 + 140 * i, q, 9); } return o; }, .9, .08); },
    shatter: () => { const r = grain(5504), at = Array.from({ length: 34 }, (_, i) => .03 + i * .042 + .04 * abs(r())), f = at.map(() => 1100 + 3000 * abs(r())); return wave(2.2, (t, s) => 1.5 * air(s, r, .95, .25) * min(1, t / .002) * exp(-t * 11) + .9 * fall(120, 38, 10, t) * exp(-t * 6) + .5 * glass(740, t, 5) + at.reduce((o, q, i) => o + .34 * exp(-q * .7) * glass(f[i], t - q, 11), 0), .9, .12); } },
  shots: back([
    { from: 0, to: RING, on: 'me', dark: .4, ease: 'soft', keys: [[0, [2.1, 1.55, -1.9], [.1, 1.25, .7], 46, .03], [TOUCH, [1.6, 1.5, -1.3], [.05, 1.3, .8], 42, 0], [RING, [1.05, 1.45, -.95], [-.1, 1.36, 1.1], 40, -.03]] },
    { from: RING, to: FOLD, on: 'foe', dark: .55, hot: .15, ease: 'soft', keys: [[RING, [5.5, .9, 11], [0, 3.2, 0], 60, .04], [FOLD, [7.5, 3.4, 14.5], [0, 4.6, 0], 62, 0]] },
    { from: FOLD, to: SWING, on: 'space', ease: 'line', keys: [[FOLD, [0, 0, 20], [0, 0, 0], 50], [SWING, [0, 0, 20], [0, 0, 0], 50]] },
    { from: SWING, to: CLOSE, on: 'foe', dark: .6, hot: .2, ease: 'soft', keys: [[SWING, [6, 7.5, 13.5], [0, 4.2, 0], 60, -.05], [STRIKE, [4.6, 5.2, 11.5], [0, 4.4, 0], 60, 0], [CLOSE, [6.4, 3.6, 13.5], [0, 4.2, 0], 60, .03]] },
    { from: CLOSE, to: CRACK, on: 'me', dark: .5, ease: 'in', keys: [[CLOSE, [.95, 1.3, 1.75], [0, 1.12, 0], 40], [CRACK, [.65, 1.34, 1.35], [-.02, 1.2, 0], 38, -.03]] },
    { from: CRACK, to: LONG, on: 'me', dark: .35, ease: 'soft', keys: [[CRACK, [1.6, 1.5, -3.9], [.2, 1.35, 3], 58], [LEAVE, [2, 2, -4.6], [.2, 1.25, 3], 58], [LONG, [2.5, 3, -5.6], [.2, 1, 3], 58]] },
  ]),
  pose(row, t, set, S) { const k = S.span; set(row, READY, k(0, .3)); set(row, PALM, k(.35, TOUCH) * (1 - k(RING - .05, RING + .3))); set(row, HIGH, k(SWING - .1, STRIKE - .18)); set(row, CUT, smooth((t - STRIKE + .1) / .16)); set(row, FIST, k(CLOSE - .1, CLOSE + .25)); row[13] += .02 * sin(t * 40) * k(CRACK - .4, CRACK); set(row, REST, k(CRACK + .1, BREAK + .5)); },
  spare: space => keep.make(space, glassPaints),
  make(S) {
    const early = keep.take(), f = S.foe, u = f.k, K = S.kit, w = S.w, scene = w.scene, you = K.you, a = V(), b = V(), c = V(), d = V(), n = V(), M = new T.Matrix4(), N = new T.Matrix4(), Q = new T.Quaternion(), O = S.to('foe', 0, 0, 0, V()), Y = V(0, 1, 0), me = S.me.p, ahead = V(sin(S.me.yaw), 0, cos(S.me.yaw)), side = V(ahead.z, 0, -ahead.x);
    K.as?.(55); const hue = new T.Color(K.dye ? K.dye(0x8fc4f4) : 0x8fc4f4), selves = createSelves(scene, you, 12), twin = createTwin(scene, you), panes = createPanes(scene, MANY), picture = createPicture(w), folded = createFold(picture, w), broken = createBreak(picture, w, 3); scene.add(folded.m, broken.m); const fallen = createFall(S), signs = new Map(); aspect = w.camera.aspect;
    for (const l of [selves.look.hue, panes.look.hue]) l.value.copy(hue); for (const m of [folded.m, broken.m]) m.material.uniforms.hue.value.copy(hue);
    // under a roof the mirrors stay lower
    let roof = 99; { const ray = new T.Raycaster(), all = []; ray.far = 40; scene.traverseVisible(o => { if (o.isMesh && !o.isSkinnedMesh && !o.userData.first) all.push(o); }); for (const [x, z] of [[0, 0], [5, -5], [-5, -5]]) { ray.set(S.to('foe', x, 4, z, V()), Y); const h = ray.intersectObjects(all, false)[0]; if (h) roof = min(roof, h.distance / u + 4); } }
    const high = clamp(roof - .4, 5, TALL), wide = WIDE * high / TALL, bones = you.root, foot = V(), size = high * .74 * u / 1.72;
    const spin = (i, way) => { const l = 7.5 * way; return (30 + 180 + (i - (MANY - 1) / 2) * 41) * PI / 180 + 0 * l; }; // round the giant, open on the side where the lens stands
    // you, put down somewhere else: at p, looking along yaw, so many times your size, as you are or as in a mirror
    const place = (p, yaw, s, turned) => { foot.copy(bones ? bones.position : me); M.makeTranslation(p.x, p.y, p.z).multiply(N.makeRotationY(yaw)).multiply(N.makeScale(turned ? -s : s, s, s)).multiply(N.makeRotationY(-S.me.yaw)).multiply(N.makeTranslation(-foot.x, -foot.y, -foot.z)); return M; };
    const stand = i => { const g = spin(i, 1); return [sin(g), cos(g)]; };
    function ring(t) { // the tall mirrors and who is in them
      const o = out(t); for (let i = 0; i < MANY; i++) { const k = open(t, i); if (k <= 0) continue; const [x, z] = stand(i), R = 7.8; S.to('foe', x * R, 0, z * R, a); a.y = S.ground(a.x, a.z) - .05; const yaw = atan2(O.x - a.x, O.z - a.z); Q.setFromAxisAngle(Y, yaw); M.compose(a, Q, b.set(u, u, u)); panes.at(M, wide, high, k);
        const seen = smooth((t - RING - .5 - .11 * i) / .45); if (seen > 0) { S.to('foe', x * (R + 1.5 - 3.1 * o), 0, z * (R + 1.5 - 3.1 * o), b); b.y = a.y + .05 + .25 * u * o; selves.at(place(b, yaw, size, i % 2 === 1), seen); } }
    }
    return { step(t, dt) {
      const lite = S.low, still = S.reduced; twin.show(null); folded.m.visible = broken.m.visible = false; panes.look.rip.value.z = -9; panes.look.k.value = 1; panes.look.back.value = 2.2; selves.look.real.value = 0; you.root?.updateMatrixWorld?.(true);
      for (let i = 0; i < 3; i++) { const q = w.people?.list?.get?.('mirror' + (i ? i + 1 : '')); if (q?.root) { q.root.visible = false; w.shadow?.(1 + i, 0, 0, 0, false); } } // the three of the fight wait outside the picture
      if (t < RING || t >= CLOSE && t < CRACK) f.gone = true; aspect = w.camera.aspect; // and so does the giant, as long as there is only you
      if (!f.gone) { const B = K.beast?.(f.e)?.root; if (B) { const g = S.ground(B.position.x, B.position.z); if (B.position.y > g) { B.position.y = g; B.updateMatrixWorld(true); } } } fallen.land = 1; // he died in the middle of a jump: here he stands
      for (const m of scene.children) if (m.name === 'combat-mark' && m.layers.mask) { signs.set(m, m.layers.mask); m.layers.mask = 0; } // the signs on the ground that he still gave
      for (const [at, name, loud] of [[.12, 'open', .6], [TOUCH, 'step', .7], [RING, 'rise', .8], [FOLD, 'fold', .75], [STRIKE - .08, 'strike', .95], [CRACK - .34, 'step', .6], [CRACK, 'crack', .8], [BREAK, 'shatter', 1]]) if (S.at(at)) S.play(name, loud);

      if (t < RING) { // ---- palm to palm
        const far = .74, k = smooth((t - .1) / .5); a.copy(me).addScaledVector(ahead, far); a.y = S.ground(a.x, a.z); n.copy(ahead).negate(); Q.setFromAxisAngle(Y, S.me.yaw + PI); M.compose(a, Q, b.set(1, 1, 1)); panes.look.back.value = 9; panes.at(M, 2.5, 3, k);
        S.me.hand(c, 'l'); const x = b.copy(c).sub(a).dot(side), touch = S.lin(TOUCH - .05, TOUCH + .1); panes.look.rip.value.set(-x, c.y - a.y, t > TOUCH ? (t - TOUCH) * 1.0 : -9);
        mirror(a, n, M); if (k > .55) twin.show(M); // the first is you, in all your colours; deeper in the glass it goes on without end
        for (let i = 1; i <= 4; i++) { const q = smooth((t - TOUCH - .12 * i) / .35), way = i % 2; if (q <= 0) continue; b.copy(me).addScaledVector(ahead, 1.48 + i * 1.5).addScaledVector(side, -.25 * i); b.y = a.y; selves.at(place(b, S.me.yaw + (way ? 0 : PI), 1, !way), q); }
        if (touch > 0) { d.copy(c).addScaledVector(ahead, .04); const q = 1 - S.lin(TOUCH, RING); S.glow(d, .35 + .5 * q, EDGE, touch * (.35 + .65 * q)); K.style(SILVER, WHITE, touch * q, .8).board('star', d, .9 * q + .2, undefined, t); K.light(0xbfe0ff, .8 * touch, d, .2); if (S.at(TOUCH)) { S.flash(.22, '#e6f4ff'); S.sparks(d, lite ? 8 : 18, 2.4, EDGE, .7, .07); } S.wind(0, .3, -1, .6 * q * touch); }
        if (t > RING - .12) S.flash(.7 * S.lin(RING - .12, RING), '#eaf6ff');
      }
      if (t >= RING && t < FOLD) { // ---- the giant in the middle of them
        ring(t); for (let i = 0; i < MANY; i++) if (S.at(RING + .12 + .11 * i)) { const [x, z] = stand(i); S.dust(S.to('foe', x * 7.8, 0, z * 7.8, a), 6, 1.8 * u, 0xc8d4e0); S.shake(.05 * u); }
        const q = S.lin(RING, FOLD); K.style(EDGE, SILVER, .8 * sin(q * PI), .6).hoop('line', O.x, O.y, O.z, 6.9 * u, 7.15 * u, { times: 4, from: t * .4 }); if (t > 3.1) f.mood('hit'); f.tint(0xbfe0ff, .25 * S.span(3, 3.6)); if (t > FOLD - .45) picture.take();
      }
      if (t >= FOLD && t < SWING || t >= CLOSE) picture.stop();
      if (t >= FOLD && t < SWING) { // ---- the kaleidoscope: it begins as the picture that you were looking at
        const q = S.lin(FOLD, SWING), e = q * q * (3 - 2 * q); folded.set({ t, zoom: mix(.5, 2.7, smooth(q * 1.25)), turn: 1.9 * e * (still ? .4 : 1), k: smooth(q * 4) }); folded.m.material.uniforms.mid.value.set(.5 + .05 * sin(t * 1.7) * q, .5 + .07 * sin(t * 1.3 + 1) * q); const o = S.to('space', 0, 0, 0, b);
        for (let i = 0; i < 6; i++) { const g = i / 6 * TAU + 1.5 * e + .5, near = smooth((q - .12 - .02 * i) / .7), r = 4.6 - 1.2 * near, s = 1.15 + .5 * near; M.makeTranslation(o.x, o.y, o.z - 26 + 33 * near ** 1.6).multiply(N.makeRotationZ(g)).multiply(N.makeTranslation(0, r, 0)).multiply(N.makeRotationZ(PI)).multiply(N.makeScale(i % 2 ? -s : s, s, s)).multiply(N.makeRotationY(-S.me.yaw)); foot.copy(bones ? bones.position : me); M.multiply(N.makeTranslation(-foot.x, -foot.y - .9, -foot.z)); selves.at(M, min(1, near * 5)); }
        if (t > SWING - .14) S.flash(.75 * S.lin(SWING - .14, SWING), '#eaf6ff');
      }
      if (t >= SWING && t < CLOSE) { // ---- all of you, in one moment
        ring(t); f.mood(t < STRIKE ? 'stand' : t < STRIKE + .35 ? 'hit' : 'daze'); S.to('foe', 0, 3.7, 0, c); if (t > STRIKE - .12 && t < STRIKE + .04) S.slow(.4);
        for (let i = 0; i < MANY; i++) { const s = STRIKE - .02 + .045 * i, q = (t - s) / .5; if (q <= 0 || q >= 1) continue; const [x, z] = stand(i), l = smooth(q * 4), r = 7.2, up = (noise(i * 3) - .5) * 4.5; S.to('foe', x * r, 3.7 + up, z * r, a); S.to('foe', -x * r * .9, 3.7 - up, -z * r * .9, b); b.lerpVectors(a, b, l); a.lerpVectors(a, b, smooth((q - .3) / .7)); S.beam(a, b, .42 * u * (1 - q), 1 - q * q, [EDGE, SILVER, WHITE]); if (S.at(s)) { S.sparks(c, lite ? 5 : 12, 7 * u, EDGE, .6, .2 * u); f.tint(WHITE, .8); S.shake(.12 * u); } }
        if (S.at(STRIKE)) S.flash(.45, '#eaf6ff'); if (S.at(STRIKE + .3)) { S.flash(.6, '#ffffff'); S.shake(.4 * u); S.dust(O, 16, 3.6 * u, 0xc8d4e0); } const h = t - STRIKE - .3; fallen.hang = .8 * S.span(STRIKE, STRIKE + .12) * (1 - S.span(STRIKE + .45, STRIKE + .7)); fallen.down = .62 * S.span(STRIKE + .4, CLOSE); if (h > 0) { f.push(.7 * u * smooth(h / .3)); f.tint(0xd8ecff, .8 * exp(-h * 2)); if (h < .7) { S.ring(c, (1.5 + 11 * smooth(h / .7)) * u, .5 * u * (1 - h / .7), EDGE, 1 - h / .7); K.style(SILVER, WHITE, 1 - h / .7, .9).board('star', c, 7 * u * (1 - h / .9), undefined, .4); } }
        if (t > CLOSE - .4) picture.take();
      }
      if (t >= CLOSE && t < CRACK) { // ---- you close your hand on it
        S.me.hand(a, 'l'); const q = S.lin(CLOSE, CRACK - .3); S.glow(a, .5 * (1 - q) + .12, EDGE, .9); K.light(0xbfe0ff, .7, a, .2); for (let i = 0; i < 3; i++) { const v = (t * 1.6 + i / 3) % 1; S.ring(a, .7 * (1 - v), .035, EDGE, v * (1 - q * .6)); } if (S.at(CRACK - .34)) { S.sparks(a, lite ? 8 : 16, 2.6, EDGE, .6, .06); S.flash(.2, '#e6f4ff'); }
      }
      if (t >= CRACK) { // ---- the picture was a mirror too
        f.push(.7 * u); f.mood('daze'); fallen.down = 1; fallen.crush = .15; if (t < BREAK + 1.55) broken.set(S.lin(CRACK, CRACK + .5) ** .7, max(0, t - BREAK) * (still ? .8 : 1.15)); if (S.at(CRACK)) S.shake(.05); if (S.at(BREAK)) { S.flash(.4, '#ffffff'); S.shake(.25); }
        selves.look.real.value = .94; for (let i = 0; i < 3; i++) { const x = [1.25, -1.25, 2.5][i], z = [-.15, -.15, .15][i]; b.copy(me).addScaledVector(side, x).addScaledVector(ahead, z); b.y = S.ground(b.x, b.z); selves.at(place(b, S.me.yaw, 1, i % 2 === 0), 1); K.style(SILVER, WHITE, .6, .8).hoop('line', b.x, b.y, b.z, .43, .5, { fine: 2 }); // the ring that says: not you
          const q = (t - LEAVE - .14 * i) / .6; if (q > 0 && q < 1) { c.copy(b); c.y += 2 * q; K.style(EDGE, WHITE, sin(q * PI), .8).hoop('line', c.x, c.y, c.z, .5, .6, { h0: 2 * q, h1: 2 * q + .05 }); if (dt && !still) S.sparks(c, 1, 1.2, SILVER, .7, .06); } }
      }
      panes.step(t); selves.step(t);
    }, dispose() { fallen.dispose(); for (const [m, k] of signs) m.layers.mask = k; for (const q of [selves, twin, panes, picture, folded, broken]) q.dispose(); early?.(); } };
  } };
