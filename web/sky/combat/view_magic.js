// Special silhouettes. Bolts, cast fields, snow and the meteor shower share the ink batch.
// The reflection sphere uses its rim instead of opacity to leave the character readable.
import { reeds } from './view_foes.js';
import { giantOf } from './view_giant.js'; // GIANT
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { INK } from './view_ink.js';
import { disposeMesh } from './view_gear.js';

const { sin, cos, min, max, PI } = Math, TAU = 2 * PI, V = () => new T.Vector3();
const a = V(), b = V(), c = V(), d = V(), top = V(), point = V();
const voidLight = 0xc98bff, moon = 0xe7fbff;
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
        float rim=pow(1.-facing,mix(5.,2.,wave)); // PLAY: carried it is a thin edge, and only a blow that lands in it lights it up. It stood before animal and hero the whole fight
        float pulse=max(0.,1.-abs(local.y-wave*2.+1.)*7.)*wave;
        float energy=charge+.087*step(.90,abs(cos(atan(local.x,local.z)*9.)));
        gl_FragColor=vec4(mix(tint,vec3(1.),rim),(mix(0.,.077,wave)+mix(.34,.92,wave)*rim+.47*pulse)*(.5+.5*energy));
        #include <colorspace_fragment>
      }`, transparent: true, depthWrite: false,
  });
  const shell = new T.Mesh(new T.SphereGeometry(1, 24, 16), mat);
  shell.name = 'combat-aegis'; shell.userData.first = true; shell.renderOrder = 7; shell.visible = false;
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
    if (!s || e.type !== 'impact' || s.duel || giantOf(e.from) /* GIANT, DUEL */) return;
    if (s.source?.cue?.id === 'reedrise') { reeds(ink, s, 1, k); return; } // ONLY TO FIGHT
    if (s.move === 'meteor') { // SPELLS-1: the player's spells have their own files; here only what animals do
      point.set(e.x, y, e.z); top.set(e.x, y + 7.5, e.z);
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
  function drawField(s, t, low) {
    const { element, range: r, progress: u = 0 } = s, col = INK[element] || moon; if (s.source?.cue?.id === 'reedrise') { reeds(ink, s, u); return; }
    if (s.move === 'meteor') {
      const z = max(0, 1 - u), dx = sin(s.x * 2 + s.z * 3);
      point.set(s.x + 2.5 * dx * z, s.y + .13 + 7 * z, s.z + z * 1.21);
      top.copy(point); top.y += 1.24; top.x += dx * .52; top.z += .5;
      ink.stroke(point, top, .38, col, .78, .02);
      gem(point, .59, .38, col);
    }
    if (s.speed) {
      const layers = low ? 2 : 4;
      for (let i = 0; i < layers; i++) {
        const v = (t + i / layers) % 1;
        const radius = r * (.42 + v * .55);
        const angle = s.skill ? t * 5 + i : s.yaw - 1.2;
        ink.loop(s, .15 + v * 1.23, radius, .19, col, .83 - v * .54, angle, 2.4, .124);
      }
    }
    if (s.move === 'pool') {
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
    shell.visible = !!(h && h.shield);
    if (shell.visible) {
      const s = shell.material.uniforms;
      if (events.some(e => e.type === 'shield')) wave = 1;
      s.tint.value.set(INK.water);
      s.wave.value = wave; s.charge.value = h.shield / h.shieldMax;
      shell.position.set(p.x, p.y + .89, p.z);
      shell.scale.setScalar(1.07 + wave * .08); wave = max(0, wave - dt * 2);
    }
    const dash = !!events.find(e => e.type === 'dodge' && e.skill && e.skill !== 15 && e.skill !== 21 && e.skill !== 33);
    if (dash) fading = .24;
    fading = F ? max(0, fading - dt) : 0;
    for (let i = 0; i < 2; i++) {
      if (ghosts[i] && ghosts[i].skeleton !== you.skeleton) {
        ghosts[i].removeFromParent(); ghosts[i].material.dispose(); ghosts[i] = null;
      }
      if (!you.away || !fading) { if (ghosts[i]) ghosts[i].visible = false; continue; }
      const m = ghosts[i] ||= double(you, scene);
      m.visible = true;
      const theta = p.yaw + PI;
      const r = .73 * (i + 1);
      m.position.set(sin(theta) * r, .05, cos(theta) * r);
      m.material.opacity = fading * 1.4;
    }
    if (!F) return;
    for (const s of F.warnings) if (!s.duel && !giantOf(s.source) /* GIANT, DUEL */ && (!s.source?.cue?.light || s.move === 'wave' && s.started)) drawField(s, t, low); // MOVES: quick blows have their own small signs
    for (const s of F.fields) if (!s.kind2 && !s.gift) drawField(s, t, low); // SPELLS-1: those have their own picture
    if (h.overcharge && !(h.answer > 0) && h.action?.kind !== 'swing') { // DODGE: while you may strike back only your weapon is lit
      point.set(p.x, p.y + .16, p.z);
      top.set(p.x + sin(t * 15) * .48, p.y + 1.67, p.z + cos(t * 15) * .48);
      ink.bolt(point, top, t, INK.lightning, .85, reduced ? .26 : .48);
    }
    for (const e of F.enemies) {
      if (e.frost && e.stun && e.hp && !e.boss) { // UNBOWED: no boss is ever locked in ice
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
