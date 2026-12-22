// WOK WARS: the chefs on screen. The model and its movements come from
// Blender; here they get their clothes, and the right movement for what the
// runner in the simulation is doing.
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';

const LOOP = ['idle', 'run', 'sprint', 'fall', 'slide', 'climb', 'tumble', 'cheer', 'dance1', 'dance2', 'wave', 'sad', 'laugh'];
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
// Every piece brings its colour, its gloss and whether it is metal along in the
// vertex colours, so a whole chef is two draw calls: the body and the face.
function chefMaterial(lite) {
  if (lite) { const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.rgb;'); }; m.customProgramCacheKey = () => 'wokcheflite'; return m; }
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.rgb;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = fract(vColor.a);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = step(1.0, vColor.a) * 0.9;');
  };
  m.customProgramCacheKey = () => 'wokchef';
  return m;
}

export function createChefs(scene, assets) {
  const src = assets.chef, clips = Object.fromEntries(src.animations.map(a => [a.name.replace(/^rig\|/, ''), a]));
  const list = new Map(), pieces = {}, made = new Map();
  let bones = null, home = '';
  src.scene.traverse(o => {
    if (!o.isSkinnedMesh) return;
    const n = o.name.match(/^((hair|hat|back)_[a-z]+|head_bao|[a-z]+)/)[0];
    (pieces[n] ||= []).push({ g: o.geometry, m: o.material, dict: o.morphTargetDictionary || {} });
    bones ||= o.skeleton; home ||= (o.parent.isGroup ? o.parent.parent : o.parent).name;
  });
  const bare = THREE.cloneSkinned(src.scene), gone = [];
  bare.traverse(o => { if (o.isMesh) gone.push(o); }); for (const o of gone) o.removeFromParent();

  // pieces: [name, colour or null]. One geometry with everything baked in.
  function weld(l, face) {
    const parts = l.flatMap(([n, col]) => (pieces[n] || []).map(p => ({ ...p, col })));
    const nv = parts.reduce((s, p) => s + p.g.attributes.position.count, 0), ni = parts.reduce((s, p) => s + p.g.index.count, 0);
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), K = new Float32Array(nv * 4), J = new Uint8Array(nv * 4), W = new Float32Array(nv * 4), I = new Uint16Array(ni), T = face ? FACE.map(() => new Float32Array(nv * 3)) : null, c = new THREE.Color();
    let v = 0, i = 0;
    for (const p of parts) {
      const at = p.g.attributes, n = at.position.count, m = p.m, a = Math.min(0.99, m.roughness) + (m.metalness > 0.5 ? 1 : 0); c.copy(m.color); if (p.col) c.set(p.col);
      P.set(at.position.array, v * 3); N.set(at.normal.array, v * 3);
      for (let k = 0; k < n; k++) {
        const o = (v + k) * 4, q = at.color;
        K[o] = c.r * (q ? q.getX(k) : 1); K[o + 1] = c.g * (q ? q.getY(k) : 1); K[o + 2] = c.b * (q ? q.getZ(k) : 1); K[o + 3] = a;
        for (let e = 0; e < 4; e++) { J[o + e] = at.skinIndex.getComponent(k, e); W[o + e] = at.skinWeight.getComponent(k, e); }
      }
      if (T) FACE.forEach((f, t) => { const mt = p.g.morphAttributes.position?.[p.dict[f]]; if (mt) T[t].set(mt.array, v * 3); });
      const x = p.g.index; for (let k = 0; k < x.count; k++) I[i++] = x.getX(k) + v;
      v += n;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 4));
    g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); g.setIndex(new THREE.BufferAttribute(I, 1));
    if (T) { g.morphAttributes.position = T.map((q, k) => { const x = new THREE.BufferAttribute(q, 3); x.name = FACE[k]; return x; }); g.morphTargetsRelative = true; }
    return g;
  }

  // The same chef for far away: points closer together than a few centimetres
  // become one, as long as they have the same colour. A quarter of the work.
  function coarse(g, cell = 0.05) {
    const p = g.attributes.position, k = g.attributes.color, at = new Map(), to = new Uint16Array(p.count), out = [];
    for (let i = 0; i < p.count; i++) {
      const key = `${Math.round(p.getX(i) / cell)},${Math.round(p.getY(i) / cell)},${Math.round(p.getZ(i) / cell)},${Math.round(k.getX(i) * 9)},${Math.round(k.getY(i) * 9)},${Math.round(k.getZ(i) * 9)}`;
      if (!at.has(key)) at.set(key, i); to[i] = at.get(key);
    }
    for (let i = 0; i < g.index.count; i += 3) { const a = to[g.index.getX(i)], b = to[g.index.getX(i + 1)], c = to[g.index.getX(i + 2)]; if (a !== b && b !== c && a !== c) out.push(a, b, c); }
    const o = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(g.attributes)) o.setAttribute(n, a); o.setIndex(new THREE.BufferAttribute(new Uint16Array(out), 1)); return o;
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

  function dress(c, look) {
    const L = c.look = { ...DEFAULT_LOOK, ...look }, bao = L.head === 'bao', skin = bao ? '#FFF1DC' : L.skin;
    const hair = !bao && !(['panda', 'dragon'].includes(L.hat) && ['spiky', 'curly', 'bun'].includes(L.hair));
    const body = [['body', skin], ['jacket', L.jacket], ['apron', L.apron], ['pants', L.pants], ['shoes', L.shoes], ['scarf', L.scarf], ['buttons', null]];
    if (hair) body.push(['hair_' + L.hair, L.hairColor]); if (L.hat !== 'none') body.push(['hat_' + L.hat, null]); if (L.back !== 'none') body.push(['back_' + L.back, null]);
    const face = [[bao ? 'head_bao' : 'head', skin], ['eyes', null], ['brows', bao ? null : L.hairColor], ['mouth', null]];
    c.meshes.forEach(m => m.removeFromParent()); c.face = []; c.lo?.removeFromParent();
    c.meshes = [[body, false], [face, true]].map(([l, f]) => {
      const key = JSON.stringify(l); if (!made.has(key)) { if (made.size > 60) { for (const [k, g] of made) if (![...list.values()].some(q => q.lo?.geometry === g || q.meshes.some(m => m.geometry === g))) { g.dispose(); made.delete(k); } } made.set(key, weld(l, f)); }
      const m = new THREE.SkinnedMesh(made.get(key), c.mats.get('chef')); m.castShadow = c.shadow && !assets.lite; m.receiveShadow = !assets.lite; m.frustumCulled = false;
      c.hold.add(m); m.bind(c.skeleton, new THREE.Matrix4()); if (f) { m.updateMorphTargets(); c.face.push(m); }
      return m;
    });
    const all = [...body, ...face], key = 'lo' + JSON.stringify(all); if (!made.has(key)) made.set(key, coarse(weld(all, false)));
    c.far = false; c.lo = new THREE.SkinnedMesh(made.get(key), c.mats.get('chef')); c.lo.frustumCulled = false; c.lo.visible = false; c.hold.add(c.lo); c.lo.bind(c.skeleton, new THREE.Matrix4());
  }

  function play(c, k, fade = 0.12, speed = 1) {
    const a = c.acts[k] || c.acts.idle;
    if (!a) return;
    a.timeScale = speed;
    if (c.cur === a) return;
    a.reset(); a.timeScale = speed; a.enabled = true; a.setEffectiveWeight(1);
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
    else if (sp > 7.4) { k = 'sprint'; s = sp / 9.6; }
    else if (sp > 0.7) { k = 'run'; s = Math.max(0.5, sp / 7.2); }
    play(c, k, fade, s);
    c.mixer.update(dt);
    // squash and stretch on top
    c.squash += (0 - c.squash) * Math.min(1, dt * 10);
    const q = 1 + c.squash + (p.ground ? 0 : Math.min(0.12, Math.abs(p.vy) * 0.008));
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
  return { list, make, dress, play, pose, detail, remove, clear() { [...list.keys()].forEach(remove); } };
}
