// WOK WARS: the chefs on screen. The model, its folds and its movements are
// made in Blender (art/wok/chef.py); here they get their clothes, their
// material, and the right movement for what the runner in the simulation does.
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';

const LOOP = ['idle', 'jog', 'run', 'sprint', 'fall', 'slide', 'climb', 'tumble', 'cheer', 'dance1', 'dance2', 'wave', 'sad', 'laugh'];
const PACE = { jog: 2.94, run: 6.72, sprint: 9.62 };                                             // metres a second the planted foot of a clip really does
export const DEFAULT_LOOK = { head: 'chef', skin: '#E8B48C', hair: 'short', hairColor: '#3A2A20', hat: 'toque', back: 'none', trail: 'none', jacket: '#F8F4EA', apron: '#C8323A', pants: '#3A4A66', shoes: '#3A2A20', scarf: '#E2A62F' };

// The app's avatar (skin, hair, colours) as a starting look.
export function lookFromAvatar(av, colors) {
  const L = { ...DEFAULT_LOOK };
  if (!av) return L;
  const c = (k, v, d) => (colors && colors[k] && typeof colors[k][v] === 'string' ? colors[k][v] : d);
  L.skin = c('skin', av.skin, L.skin); L.hairColor = c('hairColor', av.hairColor, L.hairColor);
  L.hair = { long: 'long', bangs: 'long', wavy: 'long', longcurly: 'long', lob: 'long', bun: 'bun', spacebuns: 'bun', manbun: 'bun', ponytail: 'tails', highpony: 'tails', pigtails: 'tails', braids: 'tails', sidebraid: 'tails', afro: 'curly', curly: 'curly', curlytop: 'curly', spiky: 'spiky', undercut: 'spiky', none: 'none', bald: 'none' }[av.hair] || 'short';
  return L;
}

const FACE = ['blink', 'happy', 'wow', 'angry', 'dizzy', 'sad'];

// ---------- the material ----------
// Two small pictures for all chefs together. chef_m: folds, seams and faces
// (red and green the slope, blue the shade). chef_d repeats: threads of cloth
// in red, pores and leather in green, strands of hair in blue. Every point
// brings its colour and, in alpha, what it is made of (whole part) and how
// rough (rest), so a whole chef is two draw calls: the body and the face.
const grey = new Uint8Array([128, 128, 255, 255]), blank = new THREE.DataTexture(grey, 1, 1); blank.needsUpdate = true;
const maps = { chefMap: { value: blank }, chefTile: { value: blank } };
let ready = null;
const load = () => ready ||= Promise.all([['chefMap', 'chef_m', THREE.ClampToEdgeWrapping], ['chefTile', 'chef_d', THREE.RepeatWrapping]].map(([u, f, w]) => new Promise(ok => {
  new THREE.TextureLoader().load(new URL(`./assets/tex/${f}.webp`, import.meta.url).href, t => { t.flipY = false; t.wrapS = t.wrapT = w; t.anisotropy = 4; maps[u].value = t; ok(); }, undefined, ok);
})));
const VERT = 'varying vec2 vCuv;\n#include <common>', BEGIN = '#include <begin_vertex>\nvCuv = uv;';
const HEAD = `varying vec2 vCuv; uniform sampler2D chefMap, chefTile; float cKind; vec4 cMap; vec3 cTile;
mat3 chefFrame(vec3 p, vec3 n) { vec3 q0 = dFdx(p), q1 = dFdy(p); vec2 s0 = dFdx(vCuv), s1 = dFdy(vCuv); vec3 a = cross(q1, n), b = cross(n, q0), T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y; float d = max(dot(T, T), dot(B, B)), k = d == 0.0 ? 0.0 : inversesqrt(d); return mat3(T * k, B * k, n); }
float chefGrain(vec3 t) { return cKind > 5.5 ? t.r : cKind > 4.5 ? t.g : cKind > 3.5 ? t.g : cKind > 2.5 ? t.b : cKind > 1.5 ? t.g : cKind > 0.5 ? t.r : 0.5; }
vec2 chefUv() { return vCuv * (cKind > 5.5 ? 9.0 : cKind > 2.5 && cKind < 3.5 ? 5.0 : cKind > 1.5 && cKind < 2.5 ? 14.0 : 18.0); }
`;
const COLOR = `cKind = floor(vColor.a + 0.002); cMap = texture2D(chefMap, vCuv); cTile = texture2D(chefTile, chefUv()).rgb;
float cGrain = chefGrain(cTile) - 0.5, cShade = min(cMap.b * 1.1, 1.08);
float cDeep = cKind > 1.5 && cKind < 2.5 ? 0.07 : cKind > 2.5 && cKind < 3.5 ? 1.1 : cKind > 0.5 ? 0.42 : 0.0;
diffuseColor.rgb *= vColor.rgb * (1.0 + cGrain * cDeep) * mix(vec3(cShade), vec3(1.0, cShade, cShade), cKind > 1.5 && cKind < 2.5 ? 0.45 : 0.0);`;
const FULL = `#include <normal_fragment_maps>
{ vec2 g = cMap.rg * 2.0 - 1.0; float k = cKind > 1.5 && cKind < 2.5 ? 0.07 : cKind > 2.5 && cKind < 3.5 ? 0.9 : cKind > 0.5 ? 0.42 : 0.0; vec2 u = chefUv();
  g += k * (chefGrain(cTile) - vec2(chefGrain(texture2D(chefTile, u + vec2(0.004, 0.0)).rgb), chefGrain(texture2D(chefTile, u + vec2(0.0, 0.004)).rgb)));
  normal = normalize(chefFrame(-vViewPosition, normal) * vec3(g, sqrt(max(0.08, 1.0 - dot(g, g))))); }`;
const LITE = `#include <normal_fragment_maps>
{ vec2 g = cMap.rg * 2.0 - 1.0; normal = normalize(chefFrame(-vViewPosition, normal) * vec3(g, sqrt(max(0.08, 1.0 - dot(g, g))))); }`;
// Light that goes through skin, the sky along the edges, and the shine of hair.
const SOFT = lite => `#include <lights_fragment_begin>
#if NUM_DIR_LIGHTS > 0
{ float d = dot(normal, directLight.direction), e = saturate(dot(geometryViewDir, normal)), rim = 1.0 - e; rim *= rim * rim; vec3 up = inverseTransformDirection(normal, viewMatrix);
  if (cKind > 1.5 && cKind < 2.5) reflectedLight.directDiffuse += directLight.color * BRDF_Lambert(diffuseColor.rgb) * (saturate((d + 0.45) / 1.45) - saturate(d)) * vec3(1.0, 0.42, 0.26);
  else if (cKind > 0.5 && cKind < 1.5) reflectedLight.directDiffuse += directLight.color * BRDF_Lambert(diffuseColor.rgb) * (saturate((d + 0.25) / 1.25) - saturate(d)) * 0.5;
  reflectedLight.indirectDiffuse += rim * (0.35 + 0.65 * saturate(up.y * 0.5 + 0.5)) * vec3(0.62, 0.80, 1.0) * (0.10 + 0.55 * diffuseColor.rgb) * cShade * ${lite ? '0.7' : '0.6'};
  ${lite ? `if (cKind > 2.5 && cKind < 3.5) { vec3 st = viewMatrix[1].xyz; st = normalize(st - normal * (dot(st, normal) - cGrain * 0.5)); vec3 hv = normalize(directLight.direction + geometryViewDir); float th = dot(st, hv), sp = pow(max(1.0 - th * th, 0.0), 14.0); reflectedLight.directDiffuse += directLight.color * sp * saturate(d + 0.35) * (0.012 + diffuseColor.rgb * 0.30) * cShade; }` : `if (cKind > 2.5 && cKind < 3.5) { vec3 st = normalize(chefFrame(-vViewPosition, normal)[1] + normal * cGrain * 0.5), hv = normalize(directLight.direction + geometryViewDir); float th = dot(st, hv), sp = pow(max(1.0 - th * th, 0.0), 40.0); reflectedLight.directSpecular += directLight.color * sp * saturate(d + 0.3) * (0.05 + diffuseColor.rgb * 0.55) * 0.35 * cShade; }`}
}
#endif`;
function chefMaterial(lite) {
  const m = lite ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, maps); s.vertexShader = s.vertexShader.replace('#include <common>', VERT).replace('#include <begin_vertex>', BEGIN);
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <color_fragment>', COLOR).replace('#include <normal_fragment_maps>', lite ? LITE : FULL).replace('#include <lights_fragment_begin>', SOFT(lite));
    if (!lite) f = f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(fract(vColor.a + 0.002) - cGrain * 0.25 + (cKind > 1.5 && cKind < 2.5 ? (1.0 - cShade) * 0.5 : 0.0), 0.05, 1.0);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = cKind > 4.5 && cKind < 5.5 ? 0.92 : 0.0;');
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => (lite ? 'wokcheflite2' : 'wokchef2');
  return m;
}

export function createChefs(scene, assets) {
  load();
  const src = assets.chef, clips = Object.fromEntries(src.animations.map(a => [a.name, a]));
  const list = new Map(), pieces = {}, made = new Map(), LOOSE = ['none', 'flower', 'party'], HOODS = ['panda', 'dragon'];
  let bones = null, home = '';
  src.scene.traverse(o => { if (!o.isSkinnedMesh) return; pieces[o.name] = { g: o.geometry, dict: o.morphTargetDictionary || {} }; bones ||= o.skeleton; home ||= o.parent.name; });
  const bare = THREE.cloneSkinned(src.scene), gone = [];
  bare.traverse(o => { if (o.isMesh) gone.push(o); }); for (const o of gone) o.removeFromParent();

  // pieces: [name, colour or null]. One geometry with everything baked in.
  // The file keeps points in steps of 1/2048 m and colours as square roots.
  function weld(l, face) {
    const parts = l.filter(([n]) => pieces[n]).map(([n, col]) => ({ ...pieces[n], col }));
    const nv = parts.reduce((s, p) => s + p.g.attributes.position.count, 0), ni = parts.reduce((s, p) => s + p.g.index.count, 0);
    const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), U = new Uint16Array(nv * 2), K = new Float32Array(nv * 4), J = new Uint8Array(nv * 4), W = new Uint8Array(nv * 4), I = new Uint16Array(ni), T = face ? FACE.map(() => new Float32Array(nv * 3)) : null, c = new THREE.Color(), S = 1 / 2048;
    let v = 0, i = 0;
    for (const p of parts) {
      const at = p.g.attributes, n = at.position.count, q = at.color; c.set(p.col || '#ffffff');
      for (let k = 0; k < n; k++) {
        const o = (v + k) * 4, a = (v + k) * 3, m = Math.round(q.getW(k) * 255);
        P[a] = at.position.getX(k) * S; P[a + 1] = at.position.getY(k) * S; P[a + 2] = at.position.getZ(k) * S;
        N[o] = at.normal.getX(k) * 127; N[o + 1] = at.normal.getY(k) * 127; N[o + 2] = at.normal.getZ(k) * 127;
        U[(v + k) * 2] = at.uv.getX(k) * 65535; U[(v + k) * 2 + 1] = at.uv.getY(k) * 65535;
        K[o] = c.r * q.getX(k) ** 2; K[o + 1] = c.g * q.getY(k) ** 2; K[o + 2] = c.b * q.getZ(k) ** 2; K[o + 3] = (m >> 5) + (m & 31) / 32;
        for (let e = 0; e < 4; e++) { J[o + e] = at.skinIndex.getComponent(k, e); W[o + e] = Math.round(at.skinWeight.getComponent(k, e) * 255); }
      }
      if (T) FACE.forEach((f, t) => { const mt = p.g.morphAttributes.position?.[p.dict[f]]; if (mt) for (let k = 0; k < n; k++) { const a = (v + k) * 3; T[t][a] = mt.getX(k) * S; T[t][a + 1] = mt.getY(k) * S; T[t][a + 2] = mt.getZ(k) * S; } });
      const x = p.g.index; for (let k = 0; k < x.count; k++) I[i++] = x.getX(k) + v;
      v += n;
    }
    const g = new THREE.BufferGeometry(), set = (n, a, s, norm = false) => g.setAttribute(n, new THREE.BufferAttribute(a, s, norm));
    set('position', P, 3); set('normal', N, 4, true); set('uv', U, 2, true); set('color', K, 4); set('skinIndex', J, 4); set('skinWeight', W, 4, true); g.setIndex(new THREE.BufferAttribute(I, 1));
    if (T) { g.morphAttributes.position = T.map((q, k) => { const x = new THREE.BufferAttribute(q, 3); x.name = FACE[k]; return x; }); g.morphTargetsRelative = true; }
    return g;
  }

  function make(id, look, { shadow = true, label = null, me = false } = {}) {
    const root = new THREE.Group(), model = THREE.cloneSkinned(bare), tilt = new THREE.Group();
    tilt.add(model); root.add(tilt); scene.add(root);
    const by = {}; model.traverse(o => { by[o.name] ||= o; });
    const skeleton = new THREE.Skeleton(bones.bones.map(b => by[b.name]), bones.boneInverses), mat = chefMaterial(assets.lite);
    const c = { id, root, model, tilt, mats: new Map([['chef', mat]]), skeleton, hold: by[home] || model, shadow, face: [], meshes: [], mixer: new THREE.AnimationMixer(model), acts: {}, cur: null, look: null, blink: 1 + Math.random() * 3, squash: 0, phase: Math.random() * 6, label: null, me };
    for (const [k, clip] of Object.entries(clips)) {
      const a = c.mixer.clipAction(clip);
      if (!LOOP.includes(k)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; }
      c.acts[k] = a;
    }
    dress(c, look); play(c, 'idle', 0);
    if (label) { c.label = nameTag(label); c.label.position.y = 2.25; root.add(c.label); }
    list.set(id, c);
    return c;
  }

  // Keep the last sixty outfits; throw away what nobody wears.
  function cloth(key, build) {
    if (!made.has(key)) {
      if (made.size > 60) { const worn = new Set([...list.values()].flatMap(q => [q.lo?.geometry, ...q.meshes.map(m => m.geometry)])); for (const [k, g] of made) if (!worn.has(g)) { g.dispose(); made.delete(k); } }
      made.set(key, build());
    }
    return made.get(key);
  }
  function dress(c, look) {
    const L = c.look = { ...DEFAULT_LOOK, ...look }, bao = L.head === 'bao', skin = bao ? '#FFF1DC' : L.skin, under = LOOSE.includes(L.hat) ? '' : HOODS.includes(L.hat) ? '_hood' : '_in';
    const body = [['body', skin], ['jacket', L.jacket], ['apron', L.apron], ['pants', L.pants], ['shoes', L.shoes], ['scarf', L.scarf], ['buttons', null]];
    if (!bao && L.hair !== 'none') body.push([`hair_${L.hair}${under}`, L.hairColor]);
    if (L.hat !== 'none') body.push(['hat_' + L.hat, null]); if (L.back !== 'none') body.push(['back_' + L.back, null]);
    const face = [[bao ? 'head_bao' : 'head', skin], ['lids', skin], ['lips', skin], ['eyes', null], ['brows', bao ? '#8A5A3A' : L.hairColor], ['mouth', null]];
    c.meshes.forEach(m => m.removeFromParent()); c.face = []; c.lo?.removeFromParent();
    const wear = g => { const m = new THREE.SkinnedMesh(g, c.mats.get('chef')); m.receiveShadow = true; m.frustumCulled = false; c.hold.add(m); m.bind(c.skeleton, new THREE.Matrix4()); return m; };
    c.meshes = [[body, false], [face, true]].map(([l, f]) => { const m = wear(cloth(JSON.stringify(l), () => weld(l, f))); m.castShadow = c.shadow && !assets.lite; if (f) { m.updateMorphTargets(); c.face.push(m); } return m; });
    const far = [...body, ...face].map(([n, q]) => [n + '_lo', q]); c.lo = wear(cloth('lo' + JSON.stringify(far), () => weld(far, false))); c.lo.visible = c.far = false;
  }

  function play(c, k, fade = 0.12, speed = 1) {
    const a = c.acts[k] || c.acts.idle;
    if (!a) return;
    a.timeScale = speed;
    if (c.cur === a) return;
    a.reset(); a.timeScale = speed; a.enabled = true; a.setEffectiveWeight(1);
    if (PACE[k] && PACE[c.name] && c.cur) a.time = c.cur.time / c.cur.getClip().duration * a.getClip().duration;      // the same foot goes on
    if (c.cur && fade) { a.play(); c.cur.crossFadeTo(a, fade, false); } else { if (c.cur) c.cur.stop(); a.play(); }
    c.cur = a; c.name = k;
  }
  const morph = (c, k, v) => { for (const m of c.face) { const i = m.morphTargetDictionary[k]; if (i != null) m.morphTargetInfluences[i] += (v - m.morphTargetInfluences[i]) * 0.35; } };

  // p: a runner (or a remote one with the same fields); x,y,z,yaw where to draw
  function pose(c, p, x, y, z, yaw, dt, t, extra = {}) {
    c.root.visible = !(p.dead > 0);
    c.root.position.set(x, y, z); c.root.rotation.y = yaw;
    const sp = Math.hypot(p.vx - (extra.gx || 0), p.vz - (extra.gz || 0));
    let k = 'idle', s = 1, fade = 0.12;
    if (extra.anim) { k = extra.anim; fade = 0.2; }
    else if (p.stun > 0.22) { k = 'tumble'; fade = 0.05; }
    else if (p.stun > 0) k = 'getup';
    else if (p.climb > 0) k = 'climb';
    else if (p.slide > 0) { k = 'slide'; fade = 0.07; }
    else if (!p.ground && p.air > 0.09) { if (p.flip > 0) { k = 'flip'; fade = 0.05; } else k = p.vy > 1 ? 'jump' : 'fall'; }
    else if (p.emoteT > 0 && p.emote) { k = p.emote; fade = 0.2; }
    else if (sp > 0.6) { const g = c.gait = sp > (c.gait === 'sprint' ? 8 : 8.6) ? 'sprint' : sp > (c.gait === 'jog' ? 4.7 : 4.1) ? 'run' : 'jog'; k = g; s = Math.max(0.4, sp / PACE[g]); fade = PACE[c.name] ? 0.16 : 0.1; }
    play(c, k, fade, s);
    c.mixer.update(dt);
    // squash and stretch on top
    c.squash += (0 - c.squash) * Math.min(1, dt * 10);
    const q = 1 + c.squash * 0.35 + (p.ground ? 0 : Math.min(0.04, Math.abs(p.vy) * 0.003));
    c.tilt.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q));
    // lean into turns and speed
    let dy = yaw - (c.oy ?? yaw); while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; c.oy = yaw;
    c.lean = (c.lean || 0) + (Math.max(-0.35, Math.min(0.35, -dy / Math.max(dt, 0.008) * 0.045)) - (c.lean || 0)) * Math.min(1, dt * 8);
    c.tilt.rotation.z = p.ground && k !== 'idle' ? c.lean : 0;
    // the face
    c.blink -= dt; if (c.blink < -0.12) c.blink = 1.5 + Math.random() * 3.5;
    const face = p.stun > 0 ? 'dizzy' : extra.face || (k === 'sad' ? 'sad' : k === 'fall' && p.vy < -9 ? 'wow' : p.power || k.startsWith('dance') || k === 'cheer' || k === 'laugh' || k === 'wave' ? 'happy' : k === 'sprint' || p.sticky > 0 ? 'angry' : null);
    morph(c, 'blink', c.blink < 0 && face !== 'dizzy' ? 1 : 0);
    for (const f of ['happy', 'wow', 'angry', 'dizzy', 'sad']) morph(c, f, f === face ? 1 : 0);
    // just respawned: flicker
    c.model.visible = !(p.safe > 0 && p.stun <= 0 && !p.done && Math.sin(t * 34) > 0.55);
  }

  function nameTag(text) {
    const k = document.createElement('canvas'), g = k.getContext('2d'); k.width = 256; k.height = 64;
    g.font = '700 34px "Bricolage Grotesque", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const s = String(text).slice(0, 14); g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = 'rgba(42,16,14,.85)'; g.strokeText(s, 128, 34); g.fillStyle = '#FFF6E2'; g.fillText(s, 128, 34);
    const tx = new THREE.CanvasTexture(k); tx.colorSpace = THREE.SRGBColorSpace;
    const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, fog: false, toneMapped: false })); o.scale.set(2.4, 0.6, 1); o.renderOrder = 6;
    return o;
  }
  // far: the light version
  function detail(c, far) { if (c.far === far) return; c.far = far; for (const m of c.meshes) m.visible = !far; c.lo.visible = far; }
  function remove(id) { const c = list.get(id); if (!c) return; scene.remove(c.root); c.mixer.stopAllAction(); c.skeleton.dispose(); for (const m of c.mats.values()) m.dispose(); if (c.label) { c.label.material.map.dispose(); c.label.material.dispose(); } list.delete(id); }
  return { list, make, dress, play, pose, detail, remove, ready, clear() { [...list.keys()].forEach(remove); } };
}
