// WOLKENTUIN: an animal eats. You kneel beside it (touch.js does the walking and the kneeling), the bowl stands before its nose, a bar shows how it
// grows, and it is happy. Four seconds, and the stick ends it at any moment. And the small lights round an animal that has grown far (GROWTH in rules/grow.js).
//   const M = createMeal({ w, C, root, store, t, audio })
//   M.serve({ c, food, give }) -> what touch.js calls: { begin({ B, nose, yaw, y, up }), step(dt, palm), end(), over }     food: { dish: family } or { n: snacks }
//   M.walks(c, B, dt, still)   every picture: the one that walks with you      M.dispose()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { esc } from '../ui.js';
import { bowlOf, bowlPaint } from './lights.js';
import { BY_ID, FAMILIES, MAX_LEVEL } from './rules/species.js';
import { growthOf, nameOf, stepAt, xpFor } from './rules/grow.js';
import { DISH } from './rules/treasures.js';
import { charms } from './befriend.js';
import { floorAt } from '../sim.js';

const LAST = 4.3, part = c => (c.level >= MAX_LEVEL ? 1 : Math.min(1, c.xp / xpFor(c.level))), CSS = `.ml{position:absolute;left:max(14px,env(safe-area-inset-left));top:max(12px,env(safe-area-inset-top));transform:translateY(-8px);opacity:0;transition:opacity .3s,transform .3s;width:min(250px,60vw);padding:8px 14px 10px;border-radius:14px;background:rgba(251,245,230,.95);color:#24453f;font:600 14px/1.3 var(--sans);box-shadow:0 3px 12px #0003;pointer-events:none;z-index:8}.ml.on{opacity:1;transform:none}.ml p{display:flex;justify-content:space-between;gap:10px;margin:0}.ml i{display:block;height:9px;border-radius:9px;background:#dcd8c4;margin:6px 0 5px;overflow:hidden}.ml i b{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#4f9e55,#a5d968)}.ml small{font-weight:500;font-size:12.5px}`;
export function createMeal({ w, C = null, root, store, t, audio = null }) {
  const zh = t.lang === 'zh', doc = root.ownerDocument, el = doc.createElement('div'), css = doc.createElement('style'), charm = charms(w, null), paint = bowlPaint(w); css.textContent = CSS; el.className = 'ml'; el.setAttribute('role', 'status'); root.append(css, el);
  const dish = new THREE.Mesh(bowlOf('bloom'), paint); dish.castShadow = true; dish.name = 'its bowl'; dish.userData.first = true; dish.frustumCulled = false; dish.scale.setScalar(0.001); // too small to see, so the graphics card has it long before it is needed; from the first meal on it is gone in between
  w.scene.add(dish); let word = '', run = 0, busy = false;
  // the steam over a warm bowl and the lights of a grown animal: soft round specks, one stroke for all
  const N = 9, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), siz = new Float32Array(N), gg = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', pos, 3], ['col', col, 3], ['siz', siz, 1]]) gg.setAttribute(n, new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage));
  const px = { value: 390 }, mist = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { px },
    vertexShader: 'attribute vec3 col; attribute float siz; uniform float px; varying vec3 c; void main() { vec4 m = modelViewMatrix * vec4(position, 1.0); c = col; gl_Position = projectionMatrix * m; gl_PointSize = siz * px / max(0.4, -m.z); }',
    fragmentShader: 'varying vec3 c; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(min(c * (pow(1.0 - r, 2.0) * 0.6 + pow(max(0.0, 1.0 - r * 3.2), 2.0)), vec3(0.85)), 1.0);\n#include <colorspace_fragment>\n}' });
  const specks = new THREE.Points(gg, mist); specks.name = 'grown light'; specks.frustumCulled = false; specks.renderOrder = 6; specks.visible = false; w.scene.add(specks); let n = 0, T = 0, quiet = 0; const ink = new THREE.Color(), size = new THREE.Vector2();
  const speck = (x, y, z, a, s) => { if (n >= N) return; pos.set([x, y, z], n * 3); col.set([ink.r * a, ink.g * a, ink.b * a], n * 3); siz[n++] = s; };
  const flush = () => { specks.visible = n > 0; if (n) { for (const k in gg.attributes) gg.attributes[k].needsUpdate = true; gg.setDrawRange(0, n); px.value = w.renderer.getDrawingBufferSize(size).y; } };

  let from = null, now = null, shown = 0; // the bar: from what it was to what it has become, over a full one when it gains a level
  function bar(k) {
    const up = now.level - from.level, all = up * 1 + part(now) - part(from), at = part(from) + all * k, lv = Math.min(now.level, from.level + Math.floor(at + 1e-6)), v = lv >= MAX_LEVEL ? 1 : at - Math.floor(at + 1e-6);
    if (lv > shown) { if (shown) { audio?.play?.('gem'); el.querySelector('span').textContent = t('level', { k: lv }); } shown = lv; } el.querySelector('i b').style.width = Math.round(v * 100) + '%';
  }
  function serve({ c, food, give }) {
    const mine = ++run, f = food.dish || BY_ID[c.species].family, own = food.dish && food.dish === BY_ID[c.species].family; let on = false, t0 = 0, eaten = 0, spot = null, B = null; from = now = c; shown = 0;
    const said = food.dish ? t.of(DISH[f]) + t.of(own ? [': its favourite!', '：它的最爱！'] : [': tasty', '：好吃']) : t.of(['A snack', '小点心']) + (food.n > 1 ? ' ×' + food.n : '');
    dish.geometry = bowlOf(f); dish.scale.setScalar(0.001); dish.visible = busy = true;
    const me = { over: false,
      begin(q) {
        on = true; ({ B } = q); word = 'feed.' + f; spot = q; const x = q.nose.x + Math.sin(q.yaw) * 0.05, z = q.nose.z + Math.cos(q.yaw) * 0.05; if (!q.up) dish.position.set(x, C ? floorAt(C, x, z, q.y + 0.5) + 0.01 : q.y, z);
        el.innerHTML = `<p><b>${esc(nameOf(c, zh))}</b><span>${esc(t('level', { k: c.level }))}</span></p><i><b></b></i><small>${esc(said)}</small>`; bar(0); el.classList.add('on'); audio?.play?.('land', { vol: 0.2, pitch: 1.3 }); give(); // now it is given, not sooner: who walks off before the bowl stands there has lost nothing
      },
      step(dt, palm) {
        if (!on || mine !== run) return; t0 += dt; now = store.state.creatures.find(o => o.id === c.id) || now; if (spot.up && palm) dish.position.set(palm.x, palm.y + 0.015, palm.z);
        const gone = Math.max(0, t0 - 3.7) / 0.35; dish.scale.setScalar(Math.max(0.001, Math.min(1, t0 / 0.25) * (1 - Math.min(1, gone)) * (spot.up ? 0.72 : 1))); bar(Math.min(1, Math.max(0, (t0 - 0.9) / 2)));
        if (eaten === 0 && t0 > 0.35) { eaten = 1; B.do('eat'); audio?.play?.('eat'); } if (eaten === 1 && t0 > 1.9) { eaten = 2; audio?.play?.('eat', { vol: 0.7 }); charm.hearts(B.root.position.x, B.root.position.y + B.h, B.root.position.z, own ? 6 : 3, 0.3); }
        if (eaten === 2 && t0 > 2.75) { eaten = 3; B.do(own && growthOf(now).trick ? 'play' : 'happy'); audio?.play?.('happy', { species: c.species, stage: c.stage, vol: 0.7 }); const s = stepAt(from.level, now.level); if (s) el.querySelector('small').textContent = t.of(['New: ', '新的：']) + t.of(s.name); }
        if (t0 > LAST) me.over = true;
        T += dt; n = 0; if (dish.visible && t0 > 0.2 && t0 < 3.7) { ink.set('#fff4e0'); for (let i = 0; i < 4; i++) { const u = (t0 * 0.5 + i / 4) % 1; speck(dish.position.x + Math.sin(T * 1.7 + i * 2) * 0.035, dish.position.y + 0.18 + u * 0.36, dish.position.z + Math.cos(T * 1.3 + i) * 0.03, 0.34 * Math.sin(u * Math.PI), 0.1 + u * 0.12); } } flush();
      },
      end() { if (mine !== run) return; on = busy = false; word = ''; dish.visible = false; n = 0; flush(); setTimeout(() => { if (mine === run) el.classList.remove('on'); }, 700); },
    }; return me;
  }
  // the lights of its family drift round who has grown far; and when you stand still together, it shows its trick now and then
  function walks(c, B, dt, still) {
    if (busy) return; if (dish.visible && !w.look.isWaiting?.(dish)) dish.visible = false; const g = c && B?.root?.visible && !(B.veil > 0.5) ? growthOf(c) : null; n = 0; T += dt; if (g?.lights) {
      const p = B.root.position; ink.set(FAMILIES[BY_ID[c.species].family].color); for (let i = 0; i < g.lights; i++) { const a = T * 0.7 + i / g.lights * Math.PI * 2; speck(p.x + Math.sin(a) * (B.r + 0.16), p.y + B.h * (0.62 + 0.3 * Math.sin(T * 0.9 + i * 2.1)), p.z + Math.cos(a) * (B.r + 0.16), 0.75, 0.24); }
    } flush();
    quiet = g?.trick && still > 4 && !B.busy ? quiet + dt : 0; if (quiet > 16) { quiet = -20; B.do('play'); w.fx?.burst?.('sparkle', B.root.position.x, B.root.position.y + B.h, B.root.position.z); }
  }
  return { serve, walks, get word() { return word; }, dispose() { run++; dish.removeFromParent(); specks.removeFromParent(); mist.dispose(); gg.dispose(); charm.dispose(); el.remove(); css.remove(); } };
}
