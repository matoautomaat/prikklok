// 37 Sovereign's Verdict: your arms go up and a court of swords of light stands behind you, like a fan. They rise into a darkening sky and stand
// still, point down, above everybody they have chosen, under one great seal. A breath of silence. Then they all fall in one beat: a pillar of light,
// a ring over the ground, cracks full of light, and what is left goes up slowly in small pieces. The swords stand behind who they hit, seen from
// the lens: you keep seeing the animal. All moments are those of rt_spells.js (`pulse`: who, `peak`: the blow).
import { paint } from './own_paint.js';
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { clamp, mix, noise, smooth } from './spell_kit.js';
import { createAir, warned } from './spell_sky.js';
import { cell } from './spell_kit.js';
import './view_spell_2_marks.js';
const { sin, cos, min, max, PI, hypot, random } = Math, TAU = PI * 2, GOLD = 0xe89a1c, SUN = 0xffd46a, PALE = 0xfff3cc, WHITE = 0xffffff, DEEP = 0x5a3408;
export const COURT = [0, 3, 4, 6, 8]; // so many swords a rank, as many as the rules let you hit
const HIT = .8, STILL = .56, DROP = .075, STAND = .34; // seconds from the cast: the blow, everything stands still; how long the fall takes, how long they stand in the ground

// The seal: two thin rings, eight rays that point inwards, a small ring and a balance in the middle.
cell('v_seal', 192, 192, (g, w) => {
  const c = w / 2; g.translate(c, c); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round'; const ring = (r, l) => { g.lineWidth = l; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }; ring(c * .93, 4); ring(c * .8, 2); ring(c * .4, 2.5);
  for (let i = 0; i < 8; i++) { g.save(); g.rotate(i / 8 * TAU); g.beginPath(); const l = i % 2 ? .52 : .44; g.moveTo(-c * .05, -c * .8); g.lineTo(c * .05, -c * .8); g.lineTo(0, -c * l); g.fill(); g.restore(); } for (let i = 0; i < 24; i++) { g.save(); g.rotate((i + .5) / 24 * TAU); g.fillRect(-1, -c * .9, 2, c * .06); g.restore(); }
  g.lineWidth = 3; g.beginPath(); g.moveTo(0, -c * .26); g.lineTo(0, c * .24); g.moveTo(-c * .2, -c * .16); g.lineTo(c * .2, -c * .16); g.moveTo(-c * .1, c * .25); g.lineTo(c * .1, c * .25); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.arc(s * c * .2, -c * .02, c * .09, 0, PI); g.fill(); }
});
const vertexShader = `
attribute vec3 light; varying vec3 vN; varying vec3 vE; varying float vY; varying vec3 vL; varying float vX;
void main(){ vY = position.y; vX = position.x; vL = light; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); vE = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
// light: how much there is of it, how far it has formed (0 the point .. 1 the pommel), how white it is
const fragmentShader = `
varying vec3 vN; varying vec3 vE; varying float vY; varying vec3 vL; varying float vX;
void main(){
  float here = vL.y * 1.15 - vY; if (here < 0. || vL.x < .01) discard;
  float rim = 1. - abs(dot(normalize(vN), normalize(vE))), born = smoothstep(.12, .0, here) * step(vL.y, .99), rune = smoothstep(.013, .005, abs(vX)) * smoothstep(.06, .16, vY) * step(vY, .66);
  float half_ = mix(.05, .056, vY), rim2 = smoothstep(.55, .95, abs(vX) / half_) * step(vY, .72), side = .5 + .5 * sign(vX) * sign(vN.z + .0001);
  vec3 c = mix(vec3(.72, .2, .008), vec3(1., .47, .05), side * .7 + rim * .3); c = mix(c, vec3(1., .86, .42), clamp(rim2 + rune + vL.z * .55, 0., 1.)); c = mix(c, vec3(1.), clamp(born + rune * .5 + rim2 * .4, 0., 1.));
  gl_FragColor = vec4(c, vL.x * clamp(.9 + .1 * rim + born + rune, 0., 1.));
  #include <colorspace_fragment>
}`;
// The sword, one long, point at 0: a blade with a ridge, a guard like a crescent, a grip and a round pommel.
function swordShape() {
  const p = [], tri = (...v) => p.push(...v.flat()), quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const cut = [[0, .004], [.1, .05], [.45, .042], [.72, .056]]; // height, half width
  for (let i = 1; i < cut.length; i++) { const [y0, w0] = cut[i - 1], [y1, w1] = cut[i], t0 = w0 * .36, t1 = w1 * .36; for (const s of [1, -1]) for (const z of [1, -1]) { const a = [0, y0, t0 * z], b = [w0 * s, y0, 0], c = [w1 * s, y1, 0], d = [0, y1, t1 * z]; s * z > 0 ? quad(a, b, c, d) : quad(a, d, c, b); } }
  const bar = (x0, y0, x1, y1, h0, h1, z0, z1) => { for (const z of [1, -1]) { const a = [x0, y0 - h0, z0 * z], b = [x1, y1 - h1, z1 * z], c = [x1, y1 + h1, z1 * z], d = [x0, y0 + h0, z0 * z]; z > 0 ? quad(a, b, c, d) : quad(a, d, c, b); } quad([x0, y0 + h0, z0], [x1, y1 + h1, z1], [x1, y1 + h1, -z1], [x0, y0 + h0, -z0]); quad([x0, y0 - h0, -z0], [x1, y1 - h1, -z1], [x1, y1 - h1, z1], [x0, y0 - h0, z0]); };
  bar(0, .735, .1, .73, .024, .02, .03, .024); bar(-.1, .73, 0, .735, .02, .024, .024, .03); bar(.1, .73, .185, .685, .02, .006, .024, .008); bar(-.185, .685, -.1, .73, .006, .02, .008, .024);
  bar(-.016, .83, .016, .83, .085, .085, .016, .016); for (let i = 0; i < 6; i++) { const u = i / 6 * TAU, v = (i + 1) / 6 * TAU, y = .945; for (const z of [1, -1]) { const a = [0, y, .022 * z], b = [sin(u) * .04, y + cos(u) * .04, 0], c = [sin(v) * .04, y + cos(v) * .04, 0]; z > 0 ? tri(a, c, b) : tri(a, b, c); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}

export default kit => {
  const V = kit.V, a = V(), b = V(), c = V(), d = V(), at = V(), tmp = V(), air = createAir(kit), MOST = 20;
  const geo = swordShape(), light = new T.InstancedBufferAttribute(new Float32Array(MOST * 3), 3).setUsage(T.DynamicDrawUsage); geo.setAttribute('light', light);
  const mat = new T.ShaderMaterial({ vertexShader, fragmentShader, transparent: true, depthWrite: false, side: T.DoubleSide }), own = paint(mat), mesh = new T.InstancedMesh(geo, mat, MOST); mesh.name = 'spell-swords'; mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 40; /* after the marks: they do not write how deep they are, so the dark air would lie over them */ mesh.userData.first = true; kit.scene.add(mesh);
  const M = new T.Matrix4(), Q = new T.Quaternion(), R = new T.Quaternion(), S = V(), X = V(), Y = V(), Z = V(); let n = 0, warm = 0, calm = 1, cast = null; const marks = [];
  // p: where the point is. up: from the point to the pommel. flat: the side that shows.
  const sword = (p, up, face, l, k, form = 1, white = 0) => { if (n >= MOST || k < .01) return; Y.copy(up).normalize(); X.crossVectors(Y, face).normalize(); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z); Q.setFromRotationMatrix(M); M.compose(p, Q, S.set(l * 1.25, l, l * 1.25)); mesh.setMatrixAt(n, M); light.setXYZ(n++, k, form, white); };
  const disc = (name, x, y, z, r, turn) => { const s = sin(turn) * r, q = cos(turn) * r; kit.quad(name, a.set(x - q - s, y, z - s + q), b.set(x + q - s, y, z + s + q), c.set(x + q + s, y, z + s - q), d.set(x - q + s, y, z - s - q)); }; // lies in the air
  const near = (F, o) => F.enemies.filter(e => e.hp > 0 && hypot(e.x - o.x, e.z - o.z) <= o.r).sort((p, q) => hypot(p.x - o.x, p.z - o.z) - hypot(q.x - o.x, q.z - o.z)).slice(0, COURT[o.rank] || 3);
  const long = (e, i) => e.boss ? min(6, 3.4 + kit.tall(e) * .5) : min(3.6, 1.45 + kit.tall(e) * .5) * (i ? 1 : 1.15);
  const foot = (out, e, back) => { out.copy(kit.back).setY(0).normalize().multiplyScalar(-back).add(tmp.set(e.x, 0, e.z)); out.y = kit.ground(out.x, out.z, e.y || 0); return out; }; // a little behind it

  function court(o, mine, out) { // the fan behind you: every sword draws itself from its point, then they go up together
    const l = COURT[o.rank] || 3, p = kit.p, yaw = p.yaw || 0, fx = sin(yaw), fz = cos(yaw); Z.set(fx, 0, fz); const face = V().copy(Z), side = V().set(fz, 0, -fx), go = smooth(clamp(out / .26)); if (go >= 1) return;
    for (let i = 0; i < l; i++) {
      const u = l > 1 ? i / (l - 1) * 2 - 1 : 0, form = smooth(clamp((mine - .06 - Math.abs(u) * .16) / .34)), t = u * .86; if (form <= 0) continue;
      at.set(p.x, p.y + 1.02 + .04 * sin(mine * 5 + i), p.z).addScaledVector(face, -.55); Y.copy(side).multiplyScalar(sin(t)).setY(cos(t)); // standing out from your back, points outwards
      const len = 1.42 - .3 * Math.abs(u), up = V().copy(Y).negate(); at.addScaledVector(Y, .5 + len); at.y += go * go * 9; up.lerp(b.set(0, 1, 0), go).normalize(); sword(at, up, face, len, 1 - go, form, .25 * (1 - form) + go);
    }
    const k = smooth(clamp(mine / .4)) * (1 - go); at.set(p.x, p.y + 1.25, p.z).addScaledVector(face, -.72); a.copy(side).multiplyScalar(1.25); b.set(0, 1.25, 0); // a wheel of light behind them
    c.copy(at).sub(a).sub(b); d.copy(at).add(a).sub(b); const e = V().copy(at).add(a).add(b), f = V().copy(at).sub(a).add(b); kit.style(GOLD, PALE, .8 * k, .55, .5 * (1 - smooth(mine / .5))).quad('v_seal', c, d, e, f);
    kit.style(GOLD, SUN, .5 * k, .8).board('glow', at, 3.4); kit.light(0xffd27a, 1.1 * k, a.set(p.x, p.y + 1, p.z).addScaledVector(face, .8), .15 * k);
    for (const s of ['l', 'r']) { kit.palm(a, s); kit.style(GOLD, PALE, k, .7).board('star', a, .55 * k, undefined, mine * 2); }
  }
  function above(o, t) { // they stand over who they have chosen; then they fall
    const come = 1 - (1 - clamp((t - .16) / (STILL - .16))) ** 3, fall = clamp((t - HIT + DROP) / DROP) ** 2, hush = smooth(clamp((t - STILL) / .06)) * (1 - fall); if (t < .16) return;
    o.list.forEach((e, i) => {
      const l = long(e, i), tall = kit.tall(e), back = .25 + kit.broad(e) * .55; foot(at, e, back); const gy = at.y, hang = tall * .9 + .2 + (1 - come) * 6; at.y = mix(gy + hang, gy - l * .2, fall); a.copy(kit.back).setY(0).normalize();
      const k = smooth(clamp(come * 1.6)); sword(at, b.set(0, 1, 0), a, l, .96 * k, 1, .12 * hush + fall); const y = at.y + l * .74;
      if (fall < .5) { const r = l * .42; kit.style(GOLD, PALE, .9 * k, .5).beam('line', c.set(at.x, at.y, at.z), d.set(at.x, gy, at.z), .03, .1, 0, 1, .2, .9); // the thread to the ground
        const x = at.x, z = at.z, yy = y + .1; kit.style(GOLD, PALE, .85 * k, .5); disc('v_seal', x, yy, z, r * (1.5 - .5 * come), t * 1.6 + i); kit.style(GOLD, SUN, .3 * k, .8).board('glow', at.set(x, yy, z), l * .8); }
      const g = kit.broad(e) * 1.2 + .5; kit.style(DEEP, DEEP, .5 * k, 0).flat('glow', e.x, gy, e.z, g * 1.35, 0, .045); kit.style(GOLD, PALE, .95 * k, .4).hoop('line', e.x, gy, e.z, g * (1.9 - .9 * come) - .07, g * (1.9 - .9 * come) + .05, { times: 1, fine: .8 });
      if (hush > 0) kit.style(WHITE, WHITE, hush, .7).board('star', at.set(e.x, y, e.z).addScaledVector(kit.back, .2), l * .32 * hush, undefined, .4); // one glint: the breath before
      if (fall > 0) kit.style(SUN, WHITE, .8, .5).beam('streak', c.set(e.x, at.y, e.z), d.set(e.x, gy + hang + l, e.z), l * .3, l * .1);
    });
    kit.light(0xffd98a, .7 * come * (1 - .4 * hush), a.set(o.x, o.y + 2.4, o.z));
  }
  function strike(o, ids) {
    let first = true; for (const id of ids) {
      const e = kit.byId(id); if (!e) continue; const w = kit.broad(e), l = long(e, first ? 0 : 1), y = kit.ground(e.x, e.z, e.y || 0), r = 1.15 + w * 1.15 + o.rank * .1; marks.push({ e, x: e.x, y, z: e.z, w, l, r, t: 0, i: marks.length + (kit.F?.frame || 0) % 9, tall: kit.tall(e), first, p: V().copy(foot(at, e, .25 + w * .55)) }); a.set(e.x, y + .15, e.z);
      for (let i = 0, m = kit.low ? 7 : 14; i < m; i++) { const h = i * 2.399 + random(), v = 2 + random() * 2.6; kit.fly({ at: a, v: b.set(sin(h) * v, 1.6 + random() * 3, cos(h) * v), life: .4 + random() * .3, size: .08, edge: GOLD, core: WHITE, add: .5, g: 9, long: .05 }); }
      for (let i = 0; i < (kit.low ? 4 : 7); i++) { const h = i / 5 * TAU; kit.fly({ cell: 'puff', at: a, v: b.set(sin(h) * 2.6, .4, cos(h) * 2.6), life: .6, size: .35, to: 1.1, drag: 3, edge: 0xc9a56a, core: PALE, alpha: .45, add: .1, cut: .6 }); }
      first = false;
    }
    if (ids.length && !kit.reduced) kit.cam?.kick?.(18 + min(2, ids.length * .5));
  }
  function mark(o) {
    const { t, x, y, z, r, l } = o, flash = 1 - clamp(t / .11), pillar = t < .1 ? 1 : 1 - smooth((t - .1) / .42), late = clamp(t / 1.5), seen = (1 - smooth((late - .5) / .5)) * calm, out = 1 - (1 - min(1, t / .36)) ** 3, up = o.y + 14;
    // the pillar stands behind it, so that the animal is dark and clear in front of the light
    if (pillar > 0) { a.set(o.p.x, y - .1, o.p.z); b.set(o.p.x, up, o.p.z); const w = (o.w + .55) * .8 * (.4 + .6 * pillar); kit.style(GOLD, SUN, .8 * pillar, .45).beam('shaft', b, a, w * 1.9, w * 3, 0, 1, 0, 1); kit.style(SUN, WHITE, .9 * pillar, .4, .3 * (1 - pillar)).beam('shaft', b, a, w * .9, w * 1.5, 0, 1, 0, 1); if (flash > 0) kit.style(WHITE, WHITE, flash, .5).beam('line', b, a, w * .7, w * 1.1, 0, 1, 0, 1); kit.light(0xffe0a0, 1.3 * pillar, c.set(x, y + 1.2, z), .25 * flash); }
    const stay = 1 - smooth((t - STAND) / .3); if (stay > 0) sword(at.set(o.p.x, o.p.y - l * .2 + (1 - stay) * .5, o.p.z), b.set(0, 1, 0), a.copy(kit.back).setY(0).normalize(), l, stay * .9, 1, flash + (1 - stay) * .8);
    kit.style(DEEP, DEEP, .55 * seen, 0).flat('glow', x, y, z, r * 1.15, 0, .05); kit.style(GOLD, PALE, seen, .45, late * .55).flat('b_web', x, y, z, r * min(1, .5 + t * 8), o.i, .065); kit.style(GOLD, SUN, .7 * seen * (1 - late), .7).flat('glow', x, y, z, r * .85, 0, .07);
    if (t < .5) { const w = 1 - t / .5; kit.style(GOLD, PALE, w, .5).hoop('wave', x, y, z, max(.05, r * (.25 + 1.2 * out) - .5), r * (.25 + 1.2 * out), { times: 5, h0: .05, h1: .5 * w }); kit.style(SUN, WHITE, w, .5).hoop('line', x, y, z, r * 1.3 * out - .06, r * 1.3 * out + .06, { times: 1, fine: .8 }); }
    if (flash > 0) { kit.style(SUN, WHITE, flash, .7).board('star', a.set(x, y + o.tall * .5, z).addScaledVector(kit.back, .3), r * 1.1, undefined, .3); }
    kit.tint(o.e, 0xffe6a8, t < .08 ? .55 : .4 * pillar);
    // pieces of the sword and of the ground go up, slowly, each at its own pace
    const m = kit.low ? 9 : 18; for (let i = 0; i < m; i++) { const q = noise(i * 3 + o.i), u = clamp((t - .16 - .4 * noise(i + o.i)) / (1.05 + .3 * q)); if (u <= 0 || u >= 1) continue; const h = i * 2.399 + o.i, v = r * (.3 + .75 * noise(i * 7 + 1)); a.set(x + sin(h) * v + .12 * sin(u * 5 + i), y + .1 + (1 - (1 - u) ** 1.6) * (1.3 + 1.7 * q), z + cos(h) * v); const k = smooth(u / .12) * (1 - u) ** .7; kit.style(GOLD, PALE, k, .5).board('shard', a, .1 + .13 * q, .2 + .22 * q, h + u * (q - .5) * 5); if (i % 3 === 0) kit.style(GOLD, SUN, .5 * k, .8).board('glow', a, .55); }
  }
  return {
    ids: [37],
    event(ev, F) {
      if (ev.stage === 'wind') { cast = { t0: F.t, t: 0, mine: 0, out: 0, dark: 0, act: F.hero.action, x: ev.at.x, y: ev.at.y, z: ev.at.z, r: ev.reach, rank: ev.rank, on: true, off: 0, list: [], hit: false }; cast.list = near(F, cast); return; } if (!cast) return;
      if (ev.stage === 'pulse') cast.list = ev.targets.map(kit.byId).filter(Boolean);
      if (ev.stage === 'peak') { cast.hit = true; strike(cast, ev.targets); }
      if (ev.stage === 'break') cast.on = false;
    },
    step(F, dt) {
      n = 0; calm += ((warned(F) ? .3 : 1) - calm) * min(1, dt * 9);
      if (cast) {
        const o = cast, act = F.hero.action === o.act ? o.act : null, real = F.t - o.t0, held = act && !o.hit && act.t > real + .04; // the lens in front of you holds the rules: only your body goes on, and the court behind you
        o.t = held ? real : max(real, min(o.t + dt, real + 1 / 60)); o.mine = max(o.mine, held ? act.t : o.t * 2.4); if (!held && o.t > .05) o.out += dt; if (!o.on) o.off += dt / .25;
        const gone = o.t > HIT ? smooth((o.t - HIT - .25) / .7) : 0, k = (o.dark = max(o.dark, smooth(o.mine / .5))) * (1 - gone) * (1 - smooth(o.off)); if (o.off >= 1 || o.t > HIT + 1 || !act && !o.hit && o.t > HIT + .1) cast = null;
        air(k, 0xe0a040, 0x0a1030, o.x, o.y, o.z, min(3.2, o.r * .5), calm);
        if (o.on) { court(o, o.mine, o.out); if (!held && !o.hit) above(o, o.t); if (!held && !o.hit) { const g = min(1, o.t / .4) * o.r; kit.style(GOLD, PALE, .7 * (1 - smooth((o.t - .5) / .25)), .45).hoop('line', o.x, o.y, o.z, max(.05, g - .07), g + .07, { times: 1, fine: .8 }); } } // how far it reaches
      }
      for (let i = marks.length; i--;) { const o = marks[i]; o.t += dt; if (o.t > 1.75) marks.splice(i, 1); else mark(o); }
      own.set(kit.ramp); mesh.count = n; mesh.visible = n > 0; if (n) mesh.instanceMatrix.needsUpdate = light.needsUpdate = true; else if (warm < 40 && F.stats.skills?.includes(37)) { warm++; M.makeScale(0, 0, 0); mesh.setMatrixAt(0, M); mesh.count = 1; mesh.visible = true; } // its paint is made ready before you use it
    },
    clear() { cast = null; marks.length = 0; mesh.visible = false; mesh.count = 0; },
    dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); mesh.dispose(); },
  };
};
