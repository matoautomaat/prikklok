// The picture of 55 Mirror Self. Three tall round mirrors of light open round you, a reflection steps out of each while the glass breaks, and they fight on
// beside you: figure() is one of them, made three times. It looks exactly like you: the same person, clothes, weapon and shield (people.js, view_carry.js), solid, in the same light, moved by the same hands
// (view_pose.js) on a small pretend fight, with the same spells in the same colours. Only while it steps out and when it falls apart
// in light lies a sheen of glass over it. Which of the four are you? Under the copy lies a thin ring of light; it blinks when its time is nearly over.
// Is the fight over before their time is, then they walk on with you (mirror_walk.js, kit.walk) and stand in the next one from where they were.
// The rules: rt_does_mirror.js; they live in F.hero.mirror.all. Everything is made while you still walk, one figure after the other.
import { SkinnedMesh, ShaderMaterial, Matrix4, Sphere, DetachedBindMode, CustomBlending, OneFactor, OneMinusSrcAlphaFactor } from '../../vendor/three-0.188.0/three-wok.min.js';
import { cell, clamp, smooth, mix, noise } from './spell_kit.js';
import { createPose } from './view_pose.js';
import { armory } from './view_carry.js';
import { regalia } from './view_regalia.js';
import { wornOn } from './view_worn.js'; // WORN
import { POSE } from './spell_pose.js';
import { lightOf } from './rt_wand.js';
import { HUE, whip } from './view_wand.js';
import { COPIES, doors } from './rt_does_mirror.js';
const { sin, cos, exp, min, max, PI, hypot, atan2 } = Math, TAU = PI * 2;
const RING = 0xffe9b0, EDGE = 0x7fb2dc, SILVER = 0xdcecfa, WHITE = 0xffffff, DEEP = 0x4d78b5, TALL = 1.12, WIDE = .66, SHARDS = 22, SHEEN = .5, FALL = .5;
cell('mirror', 16, 16, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); });
const set = (row, l, k) => { for (let i = 0; i < 14; i++) if (l[i] !== null) row[i + 1] = mix(row[i + 1], l[i], k); };
//            blade        right arm        chest          weight           left arm
const DRAW = [null, null, -.5, -.1, .4, -.35, .05, 0, 0, .02, null, -.4, .25, .35], TOUCH = [null, null, -.7, -.35, .5, .5, -.04, 0, 0, null, null, 1.35, .3, 1];
POSE[55] = (row, a, t) => { const u = clamp(t / max(.01, a.contact)); set(row, DRAW, smooth(u / .16) * (1 - smooth((u - .16) / .12))); set(row, TOUCH, smooth((u - .16) / .12) * (1 - smooth((t - a.contact) / .22))); }; // the open left hand strikes the air beside you, and stays there until it steps out

// In the glass it is low on one knee, looks up, and stands with the weapon ready before it steps out. t: 0..1
const LOW = [.35, -.55, .1, -.35, .55, .15, .5, .05, 0, .46, .06, .35, -.5, .7], READY = [-.35, .5, -.35, .25, .7, -.2, .08, 0, 0, .05, .05, .3, .1, .7];
POSE.glass = (row, a, t) => { const u = clamp(t), up = smooth((u - .3) / .45); set(row, LOW, 1 - up); set(row, READY, up); };

const shell = `#include <common>
#include <skinning_pars_vertex>
varying vec3 vN; varying vec3 vP; varying float vH; uniform float foot;
void main(){
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  transformed += normalize(objectNormal) * .012;
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.); vP = w.xyz; vH = w.y - foot; vN = normalize(mat3(modelMatrix) * objectNormal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const polish = `uniform float k, t, burst; varying vec3 vN; varying vec3 vP; varying float vH;
void main(){
  vec3 n = normalize(vN), v = normalize(cameraPosition - vP); float d = clamp(dot(n, v), 0., 1.), rim = pow(1. - d, 2.1);
  float band = sin(vH * 5.2 + n.x * 2.6 + n.z * 1.7 - t * 1.7), shine = smoothstep(.86, 1., band);
  float sweep = smoothstep(.09, 0., abs(vH - mod(t * .8, 3.4) + n.y * .12));
  vec3 cool = mix(vec3(.34, .56, .82), vec3(.93, .98, 1.), clamp(rim * 1.3 + shine, 0., 1.));
  gl_FragColor = vec4(cool, 1.);
  #include <colorspace_fragment>
  float a = clamp(rim * .85 + shine * .26 + sweep * .4 + .13 + burst, 0., 1.) * k;
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * .62);
}`;

export default { ids: [55], make(kit) {
  const all = Array.from({ length: COPIES }, (_, n) => figure(kit, n)); let time = 0;
  return {
    event(ev, F) { all[ev.copy || 0]?.event(ev, F); },
    step(F, dt, H) { time = F.stats.skills?.includes(55) ? time + 1 : 0; const now = H.mirror || H.action?.skill === 55; all.forEach((q, n) => q.step(F, dt, H, now || time > n * 20)); }, // a third of a second between making one and the next: no hitch
    get busy() { return all.some(q => q.busy); }, after(dt) { all.forEach(q => q.after(dt)); }, // no fight
    clear() { for (const q of all) q.clear(); }, dispose() { for (const q of all) q.dispose(); },
  };
} };
function figure(kit, n) {
  const { V, style } = kit, people = kit.w?.people, a = V(), b = V(), c = V(), d = V(), X = V(), at = V(), rows = Array.from({ length: 26 }, V);
  const GROUND = { look: 'grass' }, body = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, ground: GROUND, dead: 0 };
  let me = null, cast = null, coat = null, pose = null, gear = null, suit = null, worn = null, extra = {}, puppet = null, of = null, clock = 0, sum = '', glass = [], inside = null, left = 0, told = [], sheen = 0, mirror = null, held = null, held0 = '', shade = false, roam = false, slip = 0, calm = 0, enters = 0;

  // ---- the figure
  function drop() { cast?.dispose(); gear?.dispose(); suit?.dispose(); worn?.dispose(); if (coat) { coat.removeFromParent(); coat.material.dispose(); } if (me) people.remove(me.id); me = cast = coat = pose = gear = suit = worn = null; sum = held0 = ''; }
  function ready() { // same person and clothes as you are now
    const L = kit.you?.look; if (!people?.make || !L) return false; const now = JSON.stringify([kit.you.who, L]);
    if (me && sum === now) return true;
    if (me) { people.dress(me, L); sum = now; return true; }
    sum = now; me = people.make('mirror' + (n ? n + 1 : ''), L, { me: true }); /* me: the same fine pictures as you */ me.root.visible = false; me.busy = true;
    pose = createPose(); gear = armory(me);
    cast = kit.again({ you: me, cam: null, input: null, copy: true }); cast.warm();
    return true;
  }
  function polishOn() {
    for (const m of [me.body, me.hair, me.head, me.umb]) { const e = m?.userData.edge; if (e?.layers.mask) e.layers.mask = 0; } // SPEED: it shines at its rim, four more drawings for a dark line are not needed
    if (coat && coat.skeleton !== me.skeleton) { coat.removeFromParent(); coat.material.dispose(); coat = null; }
    if (!coat && me.away?.geometry && me.skeleton) { coat = new SkinnedMesh(me.away.geometry, new ShaderMaterial({ uniforms: { k: { value: 0 }, t: { value: 0 }, burst: { value: 0 }, foot: { value: 0 } }, vertexShader: shell, fragmentShader: polish, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, toneMapped: false })); coat.name = 'mirror-glass'; coat.bindMode = DetachedBindMode; coat.bind(me.skeleton, new Matrix4()); coat.frustumCulled = false; coat.boundingSphere = new Sphere(); coat.renderOrder = 6; coat.userData.first = true; coat.visible = false; kit.scene.add(coat); }
    if (coat && coat.geometry !== me.away.geometry) coat.geometry = me.away.geometry;
  }
  function show(F, dt, x, y, z, yaw, P, k = 0, burst = 0, whole = true, legs = body) { // draws it once. P: the pretend fight it moves by. k, burst: the sheen of glass over it. whole: false, only the sheen
    me.root.visible = true; Object.assign(extra, { x, y, z, yaw, still: true }); pose.pose(P, extra, dt, { stats: kit.stats || {}, alpha: 1, reduced: kit.reduced });
    people.pose(me, legs, x, y, z, yaw, dt, clock, extra); const seen = me.model?.visible !== false && hypot(kit.camera.position.x - x, kit.camera.position.y - y - 1, kit.camera.position.z - z) > (legs === body ? .8 : 1.7); whole &&= !kit.w?.look?.isWaiting?.(me.root); /* never half a person while its paint is still being made */ me.root.visible = seen && whole; foot(seen && whole, x, y, z);
    const m = gear.update(P, { stats: kit.stats || {} }, clock); if (kit.stats?.form) (suit ||= regalia({ scene: kit.scene }, me, () => null)).show(null, clock, kit.stats); else if (suit) { suit.dispose(); suit = null; } (worn ||= wornOn(me)).show(kit.stats);
    if (coat) { coat.visible = seen && k > .01; const u = coat.material.uniforms; u.k.value = k; u.t.value = clock; u.burst.value = burst; u.foot.value = y; }
    return m;
  }
  function foot(on, x, y, z) { if (on || shade) kit.w?.shadow?.(1 + n, x, y, z, on); shade = on; } // the same soft shade on the ground as under you (0)
  function hide() { if (me) me.root.visible = false; if (coat) coat.visible = false; foot(false, body.x, body.y, body.z); }

  // ---- the glass
  // A tall oval that looks at the lens' side of you: (at) its middle, X its width. u: how far it is open.
  function pane(u, cracks, k) {
    const w = WIDE * smooth(u * 1.5), h = TALL * smooth(u * 1.15), n = kit.low ? 18 : 25, on = (t, q, out) => out.copy(at).addScaledVector(X, cos(t) * w * q).setY(at.y + sin(t) * h * q);
    style(DEEP, SILVER, .62 * k, .3); for (let i = 0; i < n; i += 2) kit.quad('mirror', at, on(i / n * TAU, .98, a), on((i + 1) / n * TAU, .98, b), on((i + 2) / n * TAU, .98, c), .5, .5, 1, 1, .5, .5);
    for (let i = 0; i <= n; i++) on(i / n * TAU, 1, rows[i]);
    style(EDGE, WHITE, k, .55).ribbon('line', rows, n + 1, () => .13); style(SILVER, WHITE, .5 * k, .8); for (let i = 0; i <= n; i++) on(i / n * TAU, 1.07, rows[i]); kit.ribbon('line', rows, n + 1, () => .05);
    for (let i = 0; i < 3; i++) { const q = (clock * .5 + i * .37) % 1.6 - .3; if (q < 0 || q > 1) continue; const s = sqrtOf(1 - (2 * q - 1) ** 2); a.copy(at).addScaledVector(X, (2 * q - 1) * w - .1 * s); a.y -= h * s * .8; b.copy(at).addScaledVector(X, (2 * q - 1) * w + .16 * s); b.y += h * s * .8; style(SILVER, WHITE, .6 * k * s, .8).beam('streak', a, b, .1 + .06 * i); } // light that runs over it
    if (cracks > 0) for (let i = 0; i < 9; i++) { const t = i / 9 * TAU + noise(i) * .5; on(t, .42, b); /* the face in the middle stays free */ for (let j = 2; j < 4; j++) { on(t + (noise(i * 7 + j) - .5) * .5, min(1, cracks * 1.1) * j / 3, a); style(EDGE, WHITE, k, .9).beam('line', b, a, .035); b.copy(a); } }
  }
  const sqrtOf = v => Math.sqrt(max(0, v));
  function shatter(x, y, z, n, wide, strong) { // pieces fall, turning, and lie still a moment before they are gone
    for (let i = 0; i < n; i++) { const t = noise(i * 3 + clock) * TAU, q = sqrtOf(noise(i * 5 + 1)), r = .14 + .22 * noise(i + 9); a.set(x, y, z).addScaledVector(X, cos(t) * q * wide); a.y += sin(t) * q * TALL * .9;
      b.copy(X).multiplyScalar(cos(t) * 1.5 * strong).add(c.set(kit.back.x, 0, kit.back.z).multiplyScalar(.4 + 1.4 * noise(i + 4))); b.y = .6 + 1.6 * noise(i + 2); glass.push({ p: a.clone(), v: b.clone(), r, t: noise(i) * TAU, s: (noise(i + 6) - .5) * 13, f: 2 + 5 * noise(i + 8), left: .85 + .5 * noise(i + 3), floor: kit.ground(x, z, y - 1) + .04 }); }
    if (glass.length > 60) glass.splice(0, glass.length - 60);
  }
  function pieces(dt) {
    for (const g of glass) {
      g.left -= dt; g.v.y -= 7.5 * dt; g.p.addScaledVector(g.v, dt); if (g.p.y < g.floor) { g.p.y = g.floor; g.v.multiplyScalar(.3); g.v.y = 0; g.s *= .5; } g.t += g.s * dt;
      const k = min(1, g.left * 2.6), flat = Math.abs(cos(clock * g.f + g.t)), l = g.r * (.25 + .75 * flat); if (k <= 0) continue;
      a.copy(kit.right).multiplyScalar(cos(g.t) * g.r).addScaledVector(kit.up, sin(g.t) * g.r); b.copy(kit.right).multiplyScalar(-sin(g.t) * l * .6).addScaledVector(kit.up, cos(g.t) * l * .6);
      style(EDGE, SILVER, (.45 + .5 * flat) * k, .35 + .5 * flat); kit.quad('mirror', c.copy(g.p).add(a), d.copy(g.p).add(b), rows[0].copy(g.p).sub(a), rows[1].copy(g.p).addScaledVector(b, -.7), .5, .5, 1, 1, .5, .5);
      style(WHITE, WHITE, k * flat, .9).beam('line', c, d, .02);
    }
    glass = glass.filter(g => g.left > 0);
  }
  const across = () => X.set(kit.right.x, 0, kit.right.z).normalize(); // the glass always looks at you, the player

  return {
    event(ev, F) {
      const s = ev.stage, m = F.hero.mirror?.all[n];
      if (s === 'start' && ev.again) return; // it was with you already
      if (s === 'start') { across(); const g = kit.ground(ev.at.x, ev.at.z, ev.at.y); shatter(ev.at.x, g + TALL + .05, ev.at.z, kit.low ? 14 : SHARDS, WIDE, 1); sheen = SHEEN; body.x = ev.at.x; body.y = ev.at.y; body.z = ev.at.z; body.yaw = ev.yaw; if (m) of = null; }
      if (s === 'end') { across(); left = FALL; shatter(body.x, body.y + .95, body.z, kit.low ? 12 : 18, .35, .7); }
      if (s === 'land' && ev.from) { across(); shatter(ev.from.x, ev.from.y + .95, ev.from.z, 6, .3, .5); sheen = SHEEN * .7; body.x = ev.at.x; body.y = ev.at.y; body.z = ev.at.z; }
      if (s === 'pulse' && ev.both && ev.targets.length && m?.foe) { const e = m.foe, big = e.boss ? 1.7 : 1, dx = (m.p.x + F.player.x) / 2 - e.x + kit.back.x * .3, dz = (m.p.z + F.player.z) / 2 - e.z + kit.back.z * .3, l = hypot(dx, dz) || 1, near = e.boss ? 2.5 : .45; // between the two of you, on the side you see
        const gx = e.x + dx / l * near, gz = e.z + dz / l * near, g = kit.ground(e.x, e.z, e.y) + .05; // you and it in the same moment: only dust, no light
        for (let i = 0; i < (kit.low ? 4 : 7); i++) { const t = noise(i + F.frame % 31) * TAU; kit.fly({ cell: 'puff', at: d.set(gx + sin(t) * .3, g + .12, gz + cos(t) * .3), v: c.set(sin(t) * 2.3 * big, .35, cos(t) * 2.3 * big), life: .55, size: .25, to: .95 * big, edge: 0x8fa0b0, core: 0xe6edf2, add: 0, alpha: .4, cut: .7, drag: 2.5 }); } }
    },
    step(F, dt, H, may) {
      clock += dt; const mine = F.stats.skills?.includes(55) && (may || !!me); if (kit.walk?.on) { after(dt, F); return; } if (!mine && !H.mirror?.all[n] && !glass.length && left <= 0 && !roam) { if (me) drop(); return; }
      if (mine && ready()) { polishOn(); const arms = [kit.stats?.family, kit.stats?.tint, kit.stats?.shield, kit.stats?.shieldTint].join(); if (arms !== held0 && me.bones) { held0 = arms; gear.update(blank(F, null), { stats: kit.stats || {} }, clock); } } // (what it holds is made before you see it)
      left = max(0, left - dt); sheen = max(0, sheen - dt);
      if (roam) { roam = false; if (me) me.busy = true; extra.anim = null; if (H.mirror?.all[n] && me) slip = 1; else gone(); }
      const A = H.action, m = H.mirror?.all[n], opening = A?.skill === 55 && !A.paid;
      if (opening) { // before it steps out: seen in the glass, coming nearer
        const u = clamp(A.t / A.contact), q = mirror?.a === A ? mirror : (mirror = { a: A, ...doors(F, A.yaw)[n] }), g = kit.ground(q.x, q.z, q.y), o = smooth((u - .2) / .25); across(); const come = smooth((u - .42) / .3); at.set(q.x - kit.back.x * .5 * come, g + TALL + .06, q.z - kit.back.z * .5 * come); // it comes to stand before the glass, nothing over its face
        if (u > .2) pane((u - .2) / .28, clamp((u - .84) / .16), 1); style(EDGE, WHITE, .5 * o, .5).flat('glow', q.x, g, q.z, .9);
        if (!n && u > .16 && u < .42) { const k = 1 - Math.abs(u - .28) / .14; kit.hand(a); style(SILVER, WHITE, k, .9).board('star', a, .7 * k); style(EDGE, WHITE, .8 * k, .6).board('ring', a, .3 + (u - .16) * 4); }
        const seen = smooth((u - .42) / .2); if (me && u > .42) { Object.assign(body, { x: q.x, y: g, z: q.z, vx: 0, vz: 0 }); inside = Object.assign(inside || {}, A, { skill: 'glass', t: (u - .42) / .5 }); puppet = blank(F, inside); show(F, dt, q.x - kit.back.x * .28 * (1 - come), g, q.z - kit.back.z * .28 * (1 - come), A.yaw, puppet, 1, 1 - .75 * seen); } else hide();
        if (!n) kit.light(0xbfe0ff, .5 * o, at); pieces(dt); return;
      }
      if (m && !m.gone && me) {
        const p = m.p, k = 1 - exp(-(slip > 0 ? 9 : 28) * dt), far = hypot(p.x - body.x, p.z - body.z) > (slip > 0 ? 9 : 2.2); slip = max(0, slip - dt * 2); if (far) { body.x = p.x; body.z = p.z; body.y = p.y; }
        const ox = body.x, oz = body.z; body.x = mix(body.x, p.x, k); body.y = mix(body.y, p.y, k); body.z = mix(body.z, p.z, k); const turn = atan2(sin(p.yaw - body.yaw), cos(p.yaw - body.yaw)); body.yaw += turn * (1 - exp(-18 * dt));
        if (dt > 0) { body.vx = mix(body.vx, m.h.action ? 0 : (body.x - ox) / dt, .3); body.vz = mix(body.vz, m.h.action ? 0 : (body.z - oz) / dt, .3); } body.vy = 0; body.ground = p.ground && !m.h.hover ? GROUND : null;
        if (of !== m) { of = m; puppet = blank(F, null); } Object.assign(puppet, { hero: m.h, player: m.p, target: m.foe, primary: m.foe || F.primary, fields: m.fields, aids: m.aids, t: F.t, frame: F.frame, result: null });
        const soon = m.until - F.t, w = held = show(F, dt, body.x, body.y, body.z, body.yaw, puppet, sheen / SHEEN, .6 * sheen / SHEEN);
        if (w && !m.h.rage) arms(m, w, F);
        style(RING, WHITE, soon < 1.5 ? .35 + .35 * sin(clock * 20) : .7, .8).hoop('line', body.x, body.y, body.z, .43, .5, { fine: 2 }); // which of the four is not you
      } else if (left > 0 && me) { const u = 1 - left / FALL; show(F, dt, body.x, body.y, body.z, body.yaw, F && blank(F, null), smooth((1 - u) / .55), smooth(u / .35), u < .4); } else hide(); // it turns to light, and the light goes out
      if (cast) { told.length = 0; for (const e of kit.events) if (e.type === 'mirror' && e.copy === n && e.what === 'spell') told.push(e.ev); cast.draw(m && puppet ? puppet : null, dt, told, { low: kit.low, reduced: true, weapon: m ? held : null, stats: kit.stats }); }
      pieces(dt);
    },
    get busy() { return !!kit.walk?.on || roam || left > 0 || glass.length > 0; }, after,
    clear() { if (kit.walk?.on || roam) return; glass = []; left = sheen = 0; of = mirror = null; hide(); cast?.draw(null, 0, [], {}); },
    dispose() { drop(); },
  };
  // Between two fights: it walks with you, its weapon where yours is.
  function gone() { across(); left = FALL; shatter(body.x, body.y + .95, body.z, kit.low ? 12 : 18, .35, .7); if (!n) kit.hear?.(55, 'gone', .5); }
  function after(dt, F = null) {
    const W = kit.walk, q = W?.all[n]; if (F === null) clock += dt; if (W?.on) {
      if (!roam) { roam = true; enters = me?.root.visible ? 0 : 4; calm = me && puppet?.hero.action ? .5 : 0; if (puppet) puppet.result = 'win'; } // the blow it was making comes to rest first
      if (!me && clock < n * .3 || !ready()) return pieces(dt); polishOn(); left = 0; sheen = max(0, sheen - dt); calm = max(0, calm - dt); if (cast) cast.draw(null, dt, [], {});
      if (W.hidden || q.none) { hide(); return pieces(dt); } if (q.fresh) enters = 1;
      body.x = q.x; body.y = q.y; body.z = q.z; body.yaw = q.yaw; body.vx = q.p.vx; body.vz = q.p.vz; me.busy = false; extra.anim = q.anim; if (hypot(q.p.vx, q.p.vz) > 1 || !q.p.ground) calm = 0;
      show(F, dt, q.x, q.y, q.z, q.yaw, calm > 0 ? puppet : null, sheen / SHEEN, .6 * sheen / SHEEN, true, q.p);
      if (!me.root.visible) enters &&= 4; else if (enters && !--enters) { across(); sheen = SHEEN; shatter(q.x, q.y + TALL, q.z, kit.low ? 8 : 12, WIDE, .7); if (!n) kit.hear?.(55, 'step', .28); } // it steps out as soon as it can be seen (its paint is asked for in the first picture)
      if (q.p.ground && me.root.visible && !enters) style(RING, WHITE, W.left < 1.5 ? .35 + .35 * sin(clock * 20) : .7, .8).hoop('line', q.x, q.y, q.z, .43, .5, { fine: 2 });
    } else {
      if (roam) { roam = false; gone(); } if (me) me.busy = true; extra.anim = null; left = max(0, left - dt);
      if (left > 0 && me) { const u = 1 - left / FALL; show(F, dt, body.x, body.y, body.z, body.yaw, null, smooth((1 - u) / .55), smooth(u / .35), u < .4); } else hide();
    }
    pieces(dt);
  }
  function blank(F, act) { return { hero: { action: act, dodge: 0, hover: 0, hidden: 0, prime: {}, hp: 1, max: 1 }, player: body, target: F.target, primary: F.primary, enemies: F.enemies, companions: [], fields: [], aids: [], warnings: [], events: [], stats: F.stats, floor: F.floor, visible: F.visible, result: null, t: F.t, frame: F.frame }; }
  // What your hands make in the air (view.js), for its hands: the cut of the blade, the string of the bow, the light round a staff or a book.
  function arms(m, w, F) {
    const A = m.h.action, S = kit.stats || {}, fam = S.family, swing = A?.kind === 'swing', ink = kit.ink, fire = S.perk === 'infernal'; w.updateWorldMatrix(true, false);
    if (!['bow', 'staff', 'book', 'wand'].includes(fam)) {
      a.set(0, .13, 0).applyMatrix4(w.matrixWorld); b.set(0, w.userData.length || 1, 0).applyMatrix4(w.matrixWorld); if (fire) { ink.stroke(a, b, .16 + .038 * sin(clock * 20), 0xff6a1c, .72); ink.stroke(a, b, .05, 0xffe08a); }
      return; // an ordinary blow leaves no light in the air, theirs no more than yours (view.js)
    }
    a.set(0, fam === 'staff' ? 1.02 : fam === 'wand' ? .62 : 0, 0).applyMatrix4(w.matrixWorld);
    if (fam === 'wand') { const u = swing && m.foe ? (A.t - A.contact + .11) / .11 : -1; if (u > 0 && u < 1.9) { kit.chest(b, m.foe); whip(ink, a, b, A.combo || 1, A.yaw, u, u > 1 ? 1 - (u - 1) / .9 : 1, HUE[lightOf(S)] || HUE.light, kit.low); } return; }
    if (fam === 'bow') { if (w.parent !== me.bones.hand_r) return; c.set(0, 0, -.19).applyMatrix4(w.matrixWorld); if (swing) { me.bones.hand_l.getWorldPosition(d); c.lerp(d, min(1, min(1, A.t / A.contact * 1.51) * max(0, 1 - max(0, A.t - A.contact) / .037))); } for (const q of [-1, 1]) { b.set(0, .71 * q, -.19).applyMatrix4(w.matrixWorld); ink.stroke(b, c, .014, 0xffecb5); } }
    else if (swing) { const hue = fam === 'staff' ? 0x8fdcff : 0x8b4be0; ink.loop(a, .02, .25, .099, hue, 1, clock * 10, 4.85, .09); ink.loop(a, .02, .31, .068, 0xffe08a, .86, -clock * 9, 3.61, -.08); }
    if (!swing || !m.foe) return; const u = (A.t - A.contact) / .14; if (u < 0 || u > 1) return; const hue = fam === 'staff' ? 0x8fdcff : fam === 'book' ? 0x8b4be0 : 0xffecb5; // and what flies to the animal
    kit.chest(b, m.foe); c.lerpVectors(a, b, min(1, u + .2)); a.lerpVectors(a, b, max(0, u - .25)); style(hue, WHITE, 1 - u * .5, .7).beam('streak', c, a, .12);
  }
}
