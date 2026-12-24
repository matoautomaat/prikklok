// Special silhouettes. Bolts, cast fields, snow and the meteor shower share the ink batch.
// The reflection sphere uses its rim instead of opacity to leave the character readable.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { INK } from './view_ink.js';
import { disposeMesh } from './view_gear.js';

const { sin, cos, min, max, PI } = Math, TAU = 2 * PI, V = () => new T.Vector3();
const a = V(), b = V(), c = V(), d = V(), top = V(), point = V();
const voidLight = 0xc98bff, moon = 0xe7fbff, gold = 0xffc45d;
function shield() {
  const mat = new T.ShaderMaterial({
    uniforms: { tint: { value: new T.Color() }, charge: { value: 1 }, wave: { value: 0 } },
    vertexShader: `
      varying float facing;
      varying vec3 local;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        facing=clamp(dot(normalMatrix*normal,normalize(-p.xyz)),0.,1.);
        local=normal;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying float facing;
      varying vec3 local;
      uniform vec3 tint;
      uniform float charge, wave;
      void main(){
        float rim=pow(1.-facing,2.);
        float pulse=max(0.,1.-abs(local.y-wave*2.+1.)*7.)*wave;
        float energy=charge+.087*step(.90,abs(cos(atan(local.x,local.z)*9.)));
        gl_FragColor=vec4(mix(tint,vec3(1.),rim),(.077+.92*rim+.47*pulse)*(.5+.5*energy));
        #include <colorspace_fragment>
      }`, transparent: true, depthWrite: false,
  });
  const shell = new T.Mesh(new T.SphereGeometry(1, 24, 16), mat);
  shell.name = 'combat-aegis'; shell.renderOrder = 7; shell.visible = false;
  return shell;
}

function double(you, scene) {
  // Detached bind mode lets a second silhouette use the live skeleton in world space,
  // with no texture requests, animation controllers, enemy state or cloned attacks.
  const mat = new T.MeshBasicMaterial({ color: 0x9062f9, transparent: true, opacity: .43, depthWrite: false });
  const m = new T.SkinnedMesh(you.away.geometry, mat);
  m.name = 'combat-echo'; m.bindMode = T.DetachedBindMode; m.bind(you.skeleton, new T.Matrix4());
  m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
  return m;
}

export function magicView(scene, you, ink) {
  const shell = shield(), ghosts = [];
  let wave = 0, fading = 0, smoke = 0;
  scene.add(shell);
  function spark(q, element, width, time) {
    const t = time * 11 + q.x * 17;
    ink.speck(q, d.set(sin(t), 1.7 + cos(t), cos(t)), INK[element], .29, width);
  }
  function gem(q, w, h, color, alpha = 1) {
    a.set(q.x, q.y - h, q.z); b.set(q.x, q.y + h, q.z);
    c.set(q.x, q.y, q.z);
    ink.stroke(c, b, w, color, alpha, .01); ink.stroke(c, a, w, color, alpha, .01);
    ink.stroke(c, b, w * .26, moon, alpha * .9, .06);
  }
  function strike(e, t, k) {
    const s = e.shape, col = INK[e.element], y = e.y + .09;
    if (e.type === 'arc' || e.type === 'hit' && e.element === 'lightning') {
      if (e.element !== 'lightning') return;
      smoke = .46;
    }
    if (e.type === 'swing' && e.echo) ink.loop(e, .78, 1.71, .49, voidLight, k, e.shape.yaw - 1.2, 2.45, .23);
    if (e.type === 'death') {
      const amount = e.element === 'gravity' ? 1 - k : k;
      for (let i = 0; i < 7; i++) {
        const angle = i * 2.396, r = (1 - amount) * 1.4;
        point.set(e.x + r * cos(angle), y + k * (1.14 + sin(i) * .7), e.z + r * sin(angle));
        gem(point, .143 * k, .31 * k, col || moon, k);
      }
    }
    if (!s || e.type !== 'impact') return;
    if (e.skill === 12 || e.skill === 31) {
      const x = sin(s.yaw), z = cos(s.yaw);
      point.set(s.x, y + .93, s.z);
      top.set(s.x + s.range * x, y + .8, s.z + s.range * z);
      ink.stroke(point, top, .44, col, k, .01); ink.stroke(point, top, .12, moon, k, .13);
    }
    if (e.skill === 10 || e.skill === 37 || e.skill === 5 || s.move === 'meteor') {
      point.set(e.x, y, e.z); top.set(e.x, y + (e.skill === 10 ? 2.42 : 7.5), e.z);
      ink.stroke(point, top, .67 * k, col, k, .21); ink.stroke(point, top, .26 * k, moon, k);
      for (let i = 0; i < 6; i++) {
        const r = s.range * .83;
        top.set(e.x + r * sin(i), y + .06, e.z + r * cos(i));
        ink.stroke(point, top, .07, col, k, .13);
      }
    }
    if (s.move === 'tail') ink.loop(s, .49, s.range * .88, .37, col, k, s.yaw - s.angle / 2, s.angle, .12);
    if (s.kind === 'disc') ink.loop(s, .14, s.range * (1 - k * k), .19, col, k);
  }
  function drawField(s, p, t, low) {
    const { skill, element, range: r, progress: u = 0 } = s, col = INK[element] || moon;
    if (s.move === 'meteor' || skill === 8 && !s.period) {
      const z = max(0, 1 - u), dx = sin(s.x * 2 + s.z * 3);
      point.set(s.x + 2.5 * dx * z, s.y + .13 + 7 * z, s.z + z * 1.21);
      top.copy(point); top.y += 1.24; top.x += dx * .52; top.z += .5;
      ink.stroke(point, top, .38, col, .78, .02);
      gem(point, .59, .38, col);
    }
    if (skill === 37) {
      if (r > 4) {
        const step = TAU / 7, h = s.y + 4.68 - u;
        ink.loop(s, h - s.y, 3.08, .11, voidLight, .93, t, TAU, .12);
        for (let i = 0; i < 7; i++) {
          const angle = t + i * step;
          point.set(s.x + sin(angle) * 3, h, s.z + cos(angle) * 3);
          top.set(s.x + sin(angle + step * 2) * 3, h, s.z + cos(angle + step * 2) * 3);
          ink.stroke(point, top, .041, voidLight); gem(point, .25, .31, gold);
          const orbit = angle * 3, rad = u < .63 ? 1.5 : 1.5 * (1 - u) / .37;
          point.set(p.x + rad * sin(orbit), p.y + .23 + u + .36 * sin(angle), p.z + rad * cos(orbit));
          gem(point, .23, .16, 0x51436c);
        }
      } else {
        point.set(s.x, s.y + .17, s.z); top.copy(point); top.y += 5.2;
        ink.stroke(point, top, .064, col, u);
      }
    }
    if (skill === 18 || skill === 10) {
      point.set(p.x, p.y + (skill === 10 ? .14 : .7), p.z);
      top.set(s.x, s.y + .21, s.z);
      if (s.kind === 'lane') top.set(s.x + r * sin(s.yaw), s.y + .7, s.z + r * cos(s.yaw));
      if (skill === 10) top.lerp(point, 1 - u);
      ink.stroke(point, top, .11, col); ink.stroke(point, top, .044, moon);
    }
    if (skill === 32 || skill === 3) {
      for (let i = 0; i < (skill === 32 ? 2 : 5); i++) {
        const h = t + i * 2.5;
        point.set(s.x + sin(h) * 1.14, s.y + (skill === 32 ? 1.5 : 3.7) + .21 * sin(h * 2), s.z + cos(h) * .86);
        if (skill === 32) { gem(point, .31, .23, 0x312c5a); ink.loop(point, 0, .35, .074, gold, 1, t + i, 5.65, .063); }
        else { top.copy(point); top.x += .87; ink.stroke(point, top, .45, 0x7286c9, .63, .73); }
      }
    }
    if (s.speed || skill === 17 || skill === 25 || skill === 30 || skill === 22) {
      const layers = low ? 2 : 4;
      for (let i = 0; i < layers; i++) {
        const v = (t + i / layers) % 1;
        const radius = r * (skill === 17 ? 1 - v : .42 + v * .55);
        const angle = s.speed && !skill ? s.yaw - 1.2 : t * 5 + i;
        ink.loop(s, .15 + v * 1.23, radius, .19, skill === 25 ? INK.wind : col, .83 - v * .54, angle, 2.4, .124);
      }
    }
    if (skill === 8 && s.period || s.move === 'pool' || skill === 14 || skill === 25 || skill === 17) {
      for (let i = 0; i < (low ? 2 : 6); i++) {
        const angle = t * 5 + i * 2.399;
        point.set(s.x + r * sin(angle) * .63, s.y + .21, s.z + r * cos(angle) * .72);
        spark(point, element, .083, t);
      }
    }
    if (s.move === 'wave') ink.loop(s, .19, r, .31, col, .97);
    if (s.move === 'dive') ink.loop(s, .087, r * (.22 + .74 * u), .49, 0x321f42, .88);
  }
  function show(F, t, dt, events, low, reduced) {
    const h = F?.hero, p = F?.player;
    shell.visible = !!(h && (h.shield || h.counter || h.reflect || h.absorb));
    if (shell.visible) {
      const s = shell.material.uniforms;
      if (events.some(e => e.type === 'shield')) wave = 1;
      s.tint.value.set(h.reflect ? voidLight : h.absorb ? INK.shadow : h.counter ? gold : INK.water);
      s.wave.value = wave; s.charge.value = h.shield ? h.shield / h.shieldMax : .91;
      shell.position.set(p.x, p.y + .89, p.z);
      shell.scale.setScalar(1.07 + wave * .08); wave = max(0, wave - dt * 2);
    }
    const dash = !!events.find(e => e.type === 'dodge' && e.skill && e.skill !== 15 && e.skill !== 21);
    if (dash) fading = .24;
    fading = F ? max(0, fading - dt) : 0;
    for (let i = 0; i < 2; i++) {
      if (ghosts[i] && ghosts[i].skeleton !== you.skeleton) {
        ghosts[i].removeFromParent(); ghosts[i].material.dispose(); ghosts[i] = null;
      }
      if (!you.away || !h?.clones && !fading) { if (ghosts[i]) ghosts[i].visible = false; continue; }
      const m = ghosts[i] ||= double(you, scene);
      m.visible = true;
      const theta = h.clones ? p.yaw + (i ? 1.94 : -1.94) : p.yaw + PI;
      const r = h.clones ? .99 : .73 * (i + 1);
      m.position.set(sin(theta) * r, .05, cos(theta) * r);
      m.material.opacity = h.clones ? .37 : fading * 1.4;
    }
    if (!F) return;
    for (const s of F.warnings) if (!s.source?.cue?.light || s.move === 'wave' && s.started) drawField(s, p, t, low); // MOVES: quick blows have their own small signs
    for (const s of F.fields) if (!s.kind2) drawField(s, p, t, low); // SPELLS-1: those have their own picture
    if (h.overcharge) {
      point.set(p.x, p.y + .16, p.z);
      top.set(p.x + sin(t * 15) * .48, p.y + 1.67, p.z + cos(t * 15) * .48);
      ink.bolt(point, top, t, INK.lightning, .85, reduced ? .26 : .48);
    }
    for (const e of F.enemies) {
      if (e.frost && e.stun && e.hp) {
        for (let i = 0; i < 9; i++) {
          const angle = i * 2.399;
          point.set(e.x + sin(angle) * .49, e.y + .57, e.z + cos(angle) * .49);
          gem(point, .45, .7 + .31 * sin(t + i), INK.ice, .57);
        }
      }
      if (e.shock && smoke > 0) {
        point.set(e.x + sin(t * 9) * .35, e.y + .62, e.z + cos(t * 9) * .35);
        ink.speck(point, d.set(-.31, 1.18, -.07), 0x666d95, .44, .092);
      }
    }
    smoke = max(0, smoke - dt);
  }
  return { strike, show, dispose() {
    disposeMesh(shell);
    for (const m of ghosts) if (m) { m.removeFromParent(); m.material.dispose(); }
  } };
}
