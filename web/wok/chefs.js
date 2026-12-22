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

export function createChefs(scene, assets) {
  const src = assets.chef, clips = Object.fromEntries(src.animations.map(a => [a.name.replace(/^rig\|/, ''), a]));
  const list = new Map();

  function make(id, look, { shadow = true, label = null, me = false } = {}) {
    const root = new THREE.Group(), model = THREE.cloneSkinned(src.scene), tilt = new THREE.Group();
    tilt.add(model); root.add(tilt); scene.add(root);
    const mats = new Map(), face = [], by = {};
    model.traverse(o => {
      by[o.name] = by[o.name] || o;
      if (!o.isMesh) return;
      o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = false;
      const own = m => { if (!mats.has(m.name)) mats.set(m.name, m.clone()); return mats.get(m.name); };
      o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material);
      if (o.morphTargetDictionary) face.push(o);
    });
    const c = { id, root, model, tilt, mats, face, by, mixer: new THREE.AnimationMixer(model), acts: {}, cur: null, look: null, blink: 1 + Math.random() * 3, squash: 0, phase: Math.random() * 6, label: null, me };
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
    const L = c.look = { ...DEFAULT_LOOK, ...look };
    for (const [n, o] of Object.entries(c.by)) {
      const m = n.match(/^(hair|hat|back)_(.+)$/);
      if (m) o.visible = m[1] === 'hair' ? m[2] === L.hair && L.head === 'chef' && !(['panda', 'dragon'].includes(L.hat) && ['spiky', 'curly', 'bun'].includes(L.hair)) : L[m[1]] === m[2];
      if (n === 'head') o.visible = L.head === 'chef';
      if (n === 'head_bao') o.visible = L.head === 'bao';
    }
    const tint = (n, v) => { const m = c.mats.get(n); if (m && v) m.color.set(v); };
    tint('skin', L.head === 'bao' ? '#FFF1DC' : L.skin); tint('hair', L.hairColor); tint('jacket', L.jacket); tint('apron', L.apron); tint('pants', L.pants); tint('shoes', L.shoes); tint('scarf', L.scarf);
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
    c.root.visible = !(p.dead > 0) || p.y > -3;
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
    else if (sp > 8.6) { k = 'sprint'; s = sp / 9.6; }
    else if (sp > 0.7) { k = 'run'; s = Math.max(0.55, sp / 7.2); }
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
    const face = p.stun > 0 ? 'dizzy' : extra.face || (k === 'fall' && p.vy < -9 ? 'wow' : p.power || k.startsWith('dance') || k === 'cheer' || k === 'laugh' || k === 'wave' ? 'happy' : k === 'sprint' || p.sticky > 0 ? 'angry' : null);
    morph(c, 'blink', c.blink < 0 && face !== 'dizzy' ? 1 : 0);
    for (const f of ['happy', 'wow', 'angry', 'dizzy']) morph(c, f, f === face ? 1 : 0);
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
  function remove(id) { const c = list.get(id); if (!c) return; scene.remove(c.root); c.mixer.stopAllAction(); for (const m of c.mats.values()) m.dispose(); if (c.label) { c.label.material.map.dispose(); c.label.material.dispose(); } list.delete(id); }
  return { list, make, dress, play, pose, remove, clear() { [...list.keys()].forEach(remove); } };
}
