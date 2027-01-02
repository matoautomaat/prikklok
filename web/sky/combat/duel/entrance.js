// SIVARRE RISES: it breaks off its practice, looks over its shoulder, turns round, greets you with the blade before its face, and the fight begins. Only picture and sound; the rules
// begin after it. It stands in front of entrance.js and answers for this one boss; every other giant goes on to that file. The lens is never taken away with a cut: from where it
// is it glides to where the duel begins, and comes a little closer to Sivarre on the way. A tap ends it. The second time of a visit it is short.
import { follow1, spring, turn } from '../../camera.js';
import { duelEars } from './ears.js';
import { CAM, ENTER } from './table.js';
import { TITLE, hush, under } from './words.js';
const ID = 'sivarre', { sin, cos, atan2, min, max, exp, hypot } = Math, soft = x => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); }, TAP = .5;
const CSS = `.du{position:absolute;inset:0;z-index:6;pointer-events:none;color:#f2feff;text-align:center;overflow:hidden}.du div{position:absolute;left:4%;right:4%;bottom:12%;opacity:0;transition:opacity .5s;text-shadow:0 2px 6px #001a,0 0 26px #0238}.du div.is-on{opacity:1}
.du b{display:block;font:700 clamp(30px,6vmax,54px)/1.05 var(--serif,serif);letter-spacing:.14em;margin-right:-.14em}.du span{display:block;margin-top:6px;font:600 clamp(14px,2vmax,19px)/1.2 var(--serif,serif);color:#a9f3e6}.du i{display:block;width:0;height:1px;margin:9px auto 0;background:linear-gradient(90deg,#fff0,#dffcff,#fff0);transition:width 1.1s cubic-bezier(.2,.8,.2,1)}.du .is-on i{width:min(70%,420px)}
@media (orientation:portrait){.du div{bottom:20%}}`;
export function withDuelEntrance(rise, { root, zh, C, camera, cam, me, K, audio, settings = {}, court = () => null, win = globalThis.window }) {
  if (!rise) return rise; const ears = duelEars(audio), seen = new Set(); let S = null, el = null, box = null, off_ = 0;
  function build() { if (el || !globalThis.document) return; el = document.createElement('div'); el.className = 'du'; el.style.setProperty('opacity', '1', 'important'); /* diamond.css hides everything else of the game now */ el.innerHTML = `<style>${CSS}</style><div><b></b><span></span><i></i></div>`; box = el.querySelector('div'); el.querySelector('b').textContent = zh ? '熙瓦' : 'Sivarre'; root.append(el); }
  const tap = () => { if (S && S.t > TAP) skip(); }, key = e => { if (!e.repeat && ['Space', 'Enter', 'Escape', 'NumpadEnter'].includes(e.code)) tap(); };
  function start(o) {
    if (o.g.id !== ID) return rise.start(o); if (S || !o.B?.duel) return false; const R = o.B.root.position, n = cam.now, quick = seen.has(ID); seen.add(ID); build(); el.querySelector('span').textContent = `${TITLE[zh ? 1 : 0]}${o.level ? ` · ${zh ? '等级 ' : 'Level '}${o.level}` : ''}`;
    const to = o.g.at || o.g, T = quick ? ENTER.quick : ENTER.long; S = { ...o, T, quick, t: 0, from: { x: R.x, y: R.y, z: R.z, yaw: o.B.root.rotation.y }, to: { x: to.x, y: to.y ?? R.y, z: to.z, yaw: atan2(me.x - to.x, me.z - to.z) }, n: { ...n }, yaw: spring(n.yaw) };
    o.B.root.visible = true; o.B.hidden = false; o.B.fade(1); root.classList.add('rt-film'); ears.load(); ears.tune(0, 2.4); root.addEventListener('pointerdown', tap, true); win?.addEventListener('keydown', key, true); return true;
  }
  function frame(dt) {
    if (!S) return rise.frame(dt); if (!(dt > 0)) return; const { B, from, to, T, n } = S, was = S.t, t = S.t += dt, at = s => was < s && t >= s; ears.step(dt);
    // it turns round with its own feet, and is there where the fight wants it
    const k = soft((t - T.turn) / T.round), a = turn(to.yaw - from.yaw); B.place(from.x + (to.x - from.x) * k, to.y, from.z + (to.z - from.z) * k, from.yaw + a * k); B.clip(S.quick ? 'enterQuick' : 'enter', t); B.step(dt, { eye: t > T.look ? { x: me.x, y: me.y + 1.3, z: me.z } : null, quick: 0 });
    if (at(T.draw)) { ears.say('draw', .8) || K.sound.play('blade', .7); court()?.ripple(to.x, to.z, .9); } if (at(T.words)) under(S.quick ? 'again' : 'start', zh, S.quick ? 1.6 : 3.4); if (at(T.name)) { hush(); box?.classList.add('is-on'); } if (at(T.cut)) { ears.say('ha2', .8); K.sound.play('splash', .5); court()?.ripple(to.x + sin(to.yaw) * 2, to.z + cos(to.yaw) * 2, 1.3); }
    // the lens
    const up = camera.aspect < .85, c = up ? CAM.tall : CAM.base, u = soft(t / T.glide), near = sin(Math.PI * soft(t / T.end)) * (settings.reduced ? .4 : 1), yaw = atan2(to.x - me.x, to.z - me.z); follow1(S.yaw, S.yaw.x + turn(yaw - S.yaw.x), 4.2 / T.glide * 1.6, dt); const d = hypot(to.x - me.x, to.z - me.z), mix = (p, q) => p + (q - p) * u;
    const fx = sin(S.yaw.x), fz = cos(S.yaw.x), go = max(0, d - ENTER.near) * near * .95; cam.view = null; cam.cut({ x: mix(n.x, me.x) + fx * go, y: mix(n.y, me.y) + .1 * near, z: mix(n.z, me.z) + fz * go, yaw: S.yaw.x + c.turn * u, pitch: mix(n.pitch, c.pitch), dist: mix(n.dist, c.dist), fov: mix(n.fov, c.fov) - 7 * near, side: mix(n.side || 0, c.side), up: mix(n.up, c.up), look: mix(n.look || 0, c.look) }); cam.yaw = turn(S.yaw.x);
    court()?.reflect([B.rig.meshes.body, B.rig.meshes.blade, B.rig.meshes.light]); if (t >= T.end) finish();
  }
  function off() { const s = S; S = null; if (!s) return null; root.removeEventListener('pointerdown', tap, true); win?.removeEventListener('keydown', key, true); root.classList.remove('rt-film'); clearTimeout(off_); off_ = setTimeout(() => box?.classList.remove('is-on'), 900); s.B.place(s.to.x, s.to.y, s.to.z, s.to.yaw); return s; }
  function finish() { if (off()?.end?.() !== false) return; hush(); ears.stop(); box?.classList.remove('is-on'); } /* the fight did not begin: no music of it either */ function skip() { if (!S) return rise.skip(); hush(); box?.classList.add('is-on'); finish(); return true; }
  return Object.defineProperties(Object.create(rise), Object.getOwnPropertyDescriptors({
    start, frame, skip, near: id => (id === ID ? ears.load() : rise.near(id)), stop() { if (!S) return rise.stop(); hush(); ears.stop(); box?.classList.remove('is-on'); return !!off(); },
    get on() { return !!S || rise.on; }, get told() { return S ? null : rise.told; }, get at() { return S ? { id: ID, t: S.t, kind: S.quick ? 'quick' : 'wake', end: S.T.end } : rise.at; }, dispose() { off(); hush(); ears.stop(); el?.remove(); el = null; rise.dispose(); },
  }));
}
