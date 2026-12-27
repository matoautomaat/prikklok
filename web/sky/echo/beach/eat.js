// Coral Beach: eating what you hold. The food loses a real piece with every bite; the hand brings it to the mouth, the head comes to it. The same for you and for a friend.
//   const E = createEating({ scene, mat, sound, camera, sunny })
//     const M = E.mouthful()   one eater: M.take('ice0', n) M.bite(calm) -> true when a bite began (calm: only when the last one is really over)  M.step(dt)  M.arm(c) in the body, after the pose  M.hold(c) before the picture  M.face M.food M.n M.left M.drop()
//     E.update(dt)   the crumbs, drops and sparkles of everybody, one drawing and only while there are any
// Words for friends: beach.ice0 whole, beach.ice0.3 after three bites, beach.lie.ice0.3 and beach.sit.ice0.3 while lying or sitting. sayOf / heardOf
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { hold } from '../dance_body.js';
const { sin, cos, min, max, sqrt, hypot, PI, random } = Math, TAU = PI * 2, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), soft = k => { k = clamp(k); return k * k * (3 - 2 * k); }, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const WORDS = { eat: ['Eat', '吃'], sit: ['Sit down', '坐下'], yum: ['Yum!', '真好吃！'], light: ['Light feet on the sand!', '踩沙滩更轻快啦！'] }; // here and not in places/: that file has a copy on the server, and eating is only of the page
const BIG = 1.5; // drawn larger than life, or you do not see it on a phone
export const FOODS = ['ice0', 'ice1', 'ice2', 'stick'], BITE = .95, AT = .36, WARM = 14, DRIP = 3.4; // a bite lasts BITE seconds, the teeth close at AT; after WARM seconds in the sun without a bite it drips, every DRIP seconds
export const stepsOf = k => (k === 'stick' ? 5 : 8); // two for each ball, the rim, the cone, the point, the last crunch; a skewer: its five pieces
export const crisp = (k, n) => k !== 'stick' && n > 4; // does bite n crunch
export const sayOf = (rest, k, n) => 'beach.' + (rest ? rest + (k ? '.' : '') : '') + (k ? k + (n ? '.' + n : '') : '');
export function heardOf(w) { const m = /^beach\.(?:(lie|sit)(?:\.|$))?(?:(ice[0-2]|stick)(?:\.([1-7]))?)?$/.exec(w || ''); return m && (m[1] || m[2]) ? { rest: m[1] || '', food: m[2] || '', n: m[2] ? min(+(m[3] || 0), stepsOf(m[2]) - 1) : 0 } : { rest: '', food: '', n: 0 }; }

// ---- the shapes. Up is y, the hand holds it at 0
const LOOK = [ // skin, inside, what lies over the top, the bits in it
  { ice: 0xf58ea8, in: 0xffd3dc, cap: 0xf58ea8, bit: 0xd2334f, top: 'berry' }, { ice: 0xffc546, in: 0xffe7a0, cap: 0xf08a1c, bit: 0xf08a1c, top: 'mango' }, { ice: 0xfffaf0, in: 0xffffff, cap: 0x7a4a2c, bit: 0xb98350, top: 'wafer' }];
const WAFFLE = 0xe2a058, DARK = 0xb8743a, H = .19, R0 = .056, LOW = { y: H * .5 + .036, r: .070 }, UP = { y: H * .5 + .125, r: .060 }, PIECES = [0xa8552f, 0xe0503a, 0xc46f38, 0x6fae48, 0xa8552f], GAP = .066;
const NIB = { 1: [[.026, .046, -.034, .052]], 3: [[-.050, .052, -.012, .066]], 2: null }; // where the teeth went in: x y z from the middle of the ball, and how big
function sheet() {
  const P = [], K = [], I = [], c = new THREE.Color();
  return {
    grid(nu, nv, at) { const o = P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [x, y, z, col] = at(i / nu, j / nv, i, j); P.push(x, y, z); c.set(col); K.push(c.r, c.g, c.b); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, d = a + nu + 1; I.push(a, d, a + 1, a + 1, d, d + 1); } },
    // a ball that is not quite round; what lies in a bite goes back to where the teeth were
    ball(x, y, z, r, col, { flat = 1, nibs = [], inside = col, cap = null, nu = 14, nv = 10, wave = .035 } = {}) {
      this.grid(nu, nv, (u, v) => { const a = u * TAU, b = v * PI, dy = cos(b), s = sin(b), dx = s * sin(a), dz = s * cos(a), q = r * (1 + wave * sin(a * 5 + b * 4) * s); let l = q, hit = false;
        for (const [bx, by, bz, br] of nibs) { const h = dx * bx + dy * by + dz * bz, w = h * h - (bx * bx + by * by + bz * bz - br * br); if (w > 0) { const near = h - sqrt(w), far = h + sqrt(w); if (far > l * .98 && near < l) { l = max(.004, near); hit = true; } } }
        return [x + dx * l, y + dy * l * flat, z + dz * l, hit ? inside : cap && dy > .34 + .16 * sin(a * 4) ? cap : col]; }); },
    done() { const g = new THREE.BufferGeometry(); g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); return g; },
  };
}
export function shapeOf(k, n = 0) { // the food after n bites, or null when there is nothing left
  const M = sheet(); if (n >= stepsOf(k)) return null;
  if (k === 'stick') { M.grid(4, 1, (u, v) => [.007 * sin(-u * TAU), -.12 + v * .45, .007 * cos(u * TAU), 0xe8cf9c]); for (let i = 0; i < 5 - n; i++) { const a = i * .7; M.grid(12, 8, (u, v) => { const s = sin(v * PI), w = u * TAU, p = q => Math.sign(q) * Math.abs(q) ** .55, x = p(sin(w)) * s ** .5 * .040, z = p(cos(w)) * s ** .5 * .040, y = p(cos(v * PI)) * .029; return [x * cos(a) + z * sin(a), .03 + i * GAP + y, z * cos(a) - x * sin(a), PIECES[i]]; }); } return M.done(); }
  const L = LOOK[+k.slice(3)], tall = n < 5 ? 1 : n === 5 ? .94 : n === 6 ? .62 : .34, rim = a => H * (tall - (n === 5 ? .34 * soft(.5 + 1.1 * cos(a - 2.5)) : 0) - (n > 4 ? .035 * (1 + sin(a * 4 + n)) : 0)), wide = y => .006 + (R0 - .006) * y / H;
  M.grid(16, 7, (u, v, i, j) => { const a = u * TAU, y = rim(a) * v, r = wide(y) * (n < 5 && j > 5 ? 1.10 : 1); return [sin(-a) * r, y - H * .5, cos(a) * r, (i + j) % 2 ? WAFFLE : DARK]; }); // the waffle
  if (n >= 5) M.grid(16, 2, (u, v) => { const a = u * TAU, y = rim(a), r = wide(y) * (1 - v) * .93; return [sin(-a) * r, y - H * .5 - .016 * soft(v * 1.4), cos(a) * r, v ? L.in : WAFFLE]; });
  if (n < 4) M.ball(0, LOW.y, 0, LOW.r, L.ice, { flat: .9, nibs: n === 3 ? NIB[3] : [], inside: L.in, cap: n < 3 ? null : L.ice }); else if (n === 4) M.ball(0, H * .5 - .008, 0, .055, L.in, { flat: .5, wave: .08 });
  if (n < 2) { M.ball(0, UP.y, 0, UP.r, L.ice, { nibs: n ? NIB[1] : [], inside: L.in, cap: L.cap });
    if (!n && L.top === 'berry') { M.ball(.012, UP.y + .066, .004, .026, 0xd8263f, { flat: 1.15, nu: 8, nv: 6, wave: .06 }); M.ball(.012, UP.y + .094, .004, .015, 0x5da23c, { flat: .3, nu: 5, nv: 3, wave: .4 }); }
    if (!n && L.top === 'mango') for (const [x, z] of [[.02, .012], [-.02, .006], [.002, -.02]]) M.ball(x, UP.y + .058, z, .017, 0xffa22a, { nu: 5, nv: 4, wave: 0 });
    if (L.top === 'wafer') M.grid(6, 1, (u, v) => { const a = -u * TAU; return [.030 + v * .034 + sin(a) * .010, UP.y + .028 + v * .10, .022 + cos(a) * .010, u * 6 % 2 < 1 ? 0xd9a05c : 0xb8743a]; }); }
  if (n < 4) for (let i = 0; i < 9; i++) { const up = i < 4; if (up && n > 1) continue; const a = i * 2.4 + .5, e = up ? -.05 + .1 * (i % 2) : -.1 + .22 * (i % 3), Q = up ? UP : LOW, s = sqrt(1 - e * e), x = sin(a) * s * Q.r, y = e * Q.r, z = cos(a) * s * Q.r, b = n === (up ? 1 : 3) && NIB[n][0]; if (b && hypot(x - b[0], y - b[1], z - b[2]) < b[3] + .012) continue; M.ball(x, Q.y + y * .95, z, .0085, L.bit, { nu: 4, nv: 3, wave: 0 }); }
  return M.done();
}
export const topOf = (k, n) => (k === 'stick' ? .03 + (4 - min(n, 4)) * GAP + .01 : n < 1 ? UP.y + .03 : n < 2 ? UP.y : n < 3 ? LOW.y + .03 : n < 4 ? LOW.y : n < 5 ? H * .5 : n < 6 ? H * .38 : n < 7 ? H * .08 : -H * .2); // how far from the hand the teeth go in
export const near = t => soft(t / .30) * (1 - soft((t - .56) / (BITE - .56))); // 0 at the chest .. 1 at the mouth

export function createEating({ scene, mat, sound = () => {}, camera = null, sunny = () => true }) {
  const shapes = new Map(), eaters = new Set(), get = (k, n) => { const i = k + n; if (!shapes.has(i)) shapes.set(i, shapeOf(k, n)); return shapes.get(i); };
  // small bits: what falls off, what drips, and the cool sparkle at the end
  const N = 40, bit = new THREE.OctahedronGeometry(1, 0), paint = new THREE.MeshBasicMaterial({ color: 0xffffff }), bits = new THREE.InstancedMesh(bit, paint, N), o = new THREE.Object3D(), tint = new THREE.Color(), list = Array.from({ length: N }, () => ({ life: 0 })); let next = 0; bits.name = 'beach-crumbs'; bits.userData.always = true; bits.frustumCulled = false; bits.visible = false; for (let i = 0; i < N; i++) bits.setColorAt(i, tint.set(0xffffff)); scene.add(bits);
  const fling = (p, col, size, v, life, g = 5, thin = 1) => { const i = next++ % N; Object.assign(list[i], { x: p.x, y: p.y, z: p.z, v, life, all: life, g, size, thin, a: random() * 6 }); bits.setColorAt(i, tint.set(col)); bits.instanceColor.needsUpdate = true; };
  const heart = new THREE.Shape(); heart.moveTo(0, -1); heart.bezierCurveTo(-1.7, .1, -.9, 1.25, 0, .45); heart.bezierCurveTo(.9, 1.25, 1.7, .1, 0, -1); const heartG = new THREE.ShapeGeometry(heart, 5), red = new THREE.MeshBasicMaterial({ color: 0xff6f91, side: THREE.DoubleSide }), hearts = new THREE.InstancedMesh(heartG, red, 6), loves = []; hearts.name = 'beach-hearts'; hearts.userData.always = true; hearts.frustumCulled = false; hearts.visible = false; hearts.count = 0; scene.add(hearts);
  const love = p => { for (let i = 0; i < 5; i++) { if (loves.length > 5) loves.shift(); loves.push({ x: p.x + (i - 2) * .11, y: p.y + .22 + .05 * (i % 2), z: p.z + (i % 2 ? .1 : -.1), t: -i * .16, a: i * 1.7 }); } };
  const crumbs = (p, k, n) => { const L = k === 'stick' ? null : LOOK[+k.slice(3)], cols = !L ? [PIECES[max(0, 4 - n)], 0xe8cf9c] : n > 4 ? [WAFFLE, DARK] : [L.ice, L.in]; for (let i = 0; i < 5; i++) fling(p, cols[i % 2], .012 + random() * .010, [(random() - .5) * .8, .3 + random() * .6, (random() - .5) * .8], .6 + random() * .25); };
  const a = V(), b = V(), d = V(), m0 = V(), q = new THREE.Quaternion(), Yq = new THREE.Quaternion(), Y = V(0, 1, 0), X = V(1);
  function mouthful({ loud = 1, done = () => {}, bitten = () => {} } = {}) {
    const mesh = new THREE.Mesh(undefined, mat); mesh.name = 'beach-cone'; mesh.userData.always = true; mesh.frustumCulled = false; mesh.visible = false; let food = '', n = 0, t = 9, shut = true, dry = 0, drop_ = 0, shine = 0, glow = 0, after = 0, age = 0, last = null, far = 0, idle = 0, up = 0; const at = V();
    const show = () => { const g = food && get(food, n); if (g) mesh.geometry = g; };
    const M = {
      mesh, get food() { return food; }, get n() { return n; }, get left() { return food ? 1 - n / stepsOf(food) : 0; }, get biting() { return t < BITE; }, get on() { return !!food || t < BITE; },
      get face() { return t < AT + .04 ? 'hup' : t < BITE + .9 || after > 0 ? (t < BITE && sin(t * 26) > .2 ? 'smile' : 'happy') : ''; },
      take(k, at_ = 0) { food = k; n = at_; t = 9; shut = true; dry = age = after = shine = 0; show(); scene.add(mesh); },
      drop() { food = ''; t = 9; shut = true; mesh.visible = false; mesh.removeFromParent(); },
      bite(calm = false) { if (!food || t < BITE * (calm ? 1.05 : .72)) return false; up = M.k || 0; t = 0; shut = false; dry = 0; return true; },
      step(dt, c = null) {
        t += dt; age += dt; idle = 0; if (food) { const w = topOf(food, n) * BIG + .03; far = age < .1 ? w : far + (w - far) * min(1, dt * 5); } if (after > 0) after -= dt;
        if (!shut && t >= AT) { shut = true; crumbs(last = m0.copy(at), food, n); n++; sound(food === 'stick' ? 'munch' : crisp(food, n) ? 'crunch' : 'lick', { vol: loud, pitch: .94 + random() * .12, at: [at.x, at.y, at.z] }); bitten(n);
          if (n >= stepsOf(food)) { const k = food; food = ''; mesh.visible = false; mesh.removeFromParent(); after = 2.4; shine = 2; love(at); sound('yum', { vol: loud, at: [at.x, at.y, at.z] }); done(k); } else show(); }
        if (food && food !== 'stick' && n < 5 && sunny()) { dry += dt; if (dry > WARM && (drop_ += dt) > DRIP) { drop_ = 0; a.copy(mesh.position); a.y -= .02; a.x += (random() - .5) * .06; a.z += (random() - .5) * .06; fling(a, LOOK[+food.slice(3)].ice, .020, [0, -.1, 0], .8, 3.2, 1.5); } }
        if (shine > 0) { shine -= dt; glow += dt; while (glow > .06) { glow -= .06; const r = random() * TAU, w = .34 + random() * .22; a.set(at.x + sin(r) * w, at.y - .75 + random() * .95, at.z + cos(r) * w); fling(a, random() < .4 ? 0xe9fbff : 0x7fd4ff, .028 + random() * .018, [sin(r) * .12, .35, cos(r) * .12], .75, -.1, 1.7); } }
      },
      // the arm (and the head that comes to it), over whatever the body does
      arm(c, still = 1) {
        const B = c.bones, k = t < BITE ? max(near(t), t < .30 ? up * (1 - t) : 0) : 0, chew = t > AT && t < BITE + .5 ? .035 * sin(t * 24) : 0; if (k || chew) { B.neck?.quaternion.multiply(q.setFromAxisAngle(X, .10 * k)); B.head.quaternion.multiply(q.setFromAxisAngle(X, .16 * k + chew)); }
        const root = B.hips.parent; B.head.getWorldPosition(a); B.head.getWorldQuaternion(q); at.copy(d.set(0, .055, .135).applyQuaternion(q).add(a)); if (!food && !k) return; // at: the mouth, in the world
        root.worldToLocal(b.copy(at)); B.chest.getWorldPosition(a); root.worldToLocal(a); B.chest.getWorldQuaternion(q); const flat = d.copy(Y).applyQuaternion(q).y < .5; if (flat) d.set(-.30, .62, .62); else d.set(-.40, -.74, .54); d.normalize(); // lying down the hand comes from above
        const gx = b.x + d.x * far, gy = b.y + d.y * far, gz = b.z + d.z * far, rx = a.x - (flat ? .17 : .25), ry = a.y + (flat ? .33 : -.12) + .008 * sin(age * 1.7), rz = a.z + (flat ? .10 : .30);
        hold(c, 'r', [rx + (gx - rx) * k, ry + (gy - ry) * k, rz + (gz - rz) * k], clamp(age * 4) * still * (food ? 1 : soft((BITE - t) / .35))); M.k = k;
      },
      // the food in the hand: upright, and with its top to the mouth when it goes there
      hold(c, yaw) { if (!food) return; const k = M.k || 0; c.bones.hand_r.getWorldPosition(a); d.copy(at).sub(a).normalize(); b.copy(Y).addScaledVector(d, k * 2.4).normalize(); a.x += sin(yaw) * .035 * (1 - k); a.z += cos(yaw) * .035 * (1 - k); mesh.position.copy(a); mesh.quaternion.setFromUnitVectors(Y, b).multiply(Yq.setFromAxisAngle(Y, yaw)); mesh.scale.setScalar(BIG * clamp(age * 5, .3, 1)); mesh.visible = c.root.visible !== false; },
      rest(dt) { if ((idle += dt) > .4) mesh.visible = false; }, // somebody who went away
      dispose() { M.drop(); eaters.delete(M); },
    };
    eaters.add(M); return M;
  }
  return {
    mouthful, bits, hearts, get many() { return list.filter(b => b.life > 0).length; },
    update(dt) { for (const e of eaters) e.rest(dt); let on = false; list.forEach((b, i) => { if (!(b.life > 0)) { if (b.was) { o.scale.setScalar(0); o.updateMatrix(); bits.setMatrixAt(i, o.matrix); b.was = false; bits.instanceMatrix.needsUpdate = true; } return; } on = b.was = true; b.life -= dt; b.v[1] -= b.g * dt; b.x += b.v[0] * dt; b.y += b.v[1] * dt; b.z += b.v[2] * dt; const s = b.size * min(1, b.life / b.all * 2.5); o.position.set(b.x, b.y, b.z); o.rotation.set(0, b.a + b.life * 5, 0); o.scale.set(s, s * b.thin, s); o.updateMatrix(); bits.setMatrixAt(i, o.matrix); bits.instanceMatrix.needsUpdate = true; }); bits.visible = on;
      for (const h of loves) h.t += dt; while (loves.length && loves[0].t > 1.7) loves.shift(); hearts.visible = loves.length > 0; hearts.count = loves.length; loves.forEach((h, i) => { const u = clamp(h.t / 1.7); o.position.set(h.x + .05 * sin(h.a + u * 6), h.y + .62 * u, h.z); if (camera) o.quaternion.copy(camera.quaternion); o.scale.setScalar(.062 * soft(u * 6) * (1 - soft((u - .75) * 4)) + 1e-4); o.updateMatrix(); hearts.setMatrixAt(i, o.matrix); }); if (loves.length) hearts.instanceMatrix.needsUpdate = true; },
    dispose() { for (const e of [...eaters]) e.dispose(); bits.removeFromParent(); bits.dispose(); hearts.removeFromParent(); hearts.dispose(); heartG.dispose(); red.dispose(); bit.dispose(); paint.dispose(); for (const g of shapes.values()) g?.dispose(); shapes.clear(); },
  };
}

// The lens while you eat: standing or sitting it comes near, so that you see the bites on a phone, and it goes back when you walk (away), some seconds after the last bite, or when the food is gone.
// Only the distance and a little of the height; turning the view stays with the player.   N.step(dt, { biting, food, sit, away }, now)   now: how far the lens is (cam.now.dist)   N.view: for cam.view, or null
// The spring of the lens (camera.js, LENS) is calm: about two seconds. Here it has to be there within 1.2 s, so it gets a goal a little further on, exactly so much that it moves like a spring of the speed QUICK.
const LENS = 2.6, QUICK = 5.5, NEAR = 2.7;
export function createNear() {
  const V = { dist: NEAR, look: 0 }; let close = 0, back = 0, x = 0, v = 0, far = 0;
  return { get view() { return close > 0 || back > 0 ? V : null; },
    step(dt, { biting, food, sit, away }, now) {
      const was = close > 0, on = was || back > 0; close = biting ? 5 : max(0, close - dt); if (!food) close = min(close, 1.6); if (away) close = 0;
      if (close > 0) back = 0; else if (was) back = 1.2; else back = max(0, back - dt);
      if (close > 0 && !on) { x = far = now; v = 0; } if (close > 0 || back > 0) { const to = close > 0 ? min(NEAR, far) : far, e = Math.exp(-QUICK * dt), d = x - to, b = v + QUICK * d; x = to + (d + b * dt) * e; v = (v - b * QUICK * dt) * e; const a = QUICK * QUICK * (to - x) - 2 * QUICK * v; V.dist = x + 2 * v / LENS + a / (LENS * LENS); }
      V.look += ((close > 0 ? sit ? -.75 : -.12 : 0) - V.look) * (1 - Math.exp(-6 * dt)); // who sits has his face lower
    } };
}
