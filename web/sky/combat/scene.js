// The moment of an ultimate: the fight holds its breath, the lens stands in front of you and you see yourself do it. A second and a
// half, no film and nothing to load. Seen it once? Then any tap or key goes on at once. It is only a picture: the rules (rules.js) do not
// know about it, the recording neither, because no step is taken as long as it stands there.
import { classOf } from '../echo/rules/spells.js';
import { SKILLS } from './rt_skills.js';
import { skillArt } from './glyph.js';
import { hueOf } from './own_colour.js';

export const LONG = 1.6, AGAIN = 1.2, IN = .16, OUT = .22; // seconds: the first time, later, how fast the lens gets there and back
const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
export const worth = ev => ev.type === 'spell' && ev.stage === 'wind' && classOf(ev.skill) === 'ultimate';

// bodies(): the figures that could stand between you and the lens; they step aside for this moment.
// giant(): you fight one. It never steps aside (it looked as if it vanished): the lens stands beside you, a little further off, and you see both.
// memory: { told(key), tell(key) } · free(from, to): 0..1 of the way that nothing stands in
export function createScene({ root, zh = false, memory = null, camera, free = () => 1, bodies = () => [], giant = () => false }) {
  const doc = root.ownerDocument, box = doc.createElement('div'); box.className = 'rt-scene'; box.innerHTML = '<span></span><b></b>'; root.append(box);
  let now = null, aside = [], side = 0; const from = camera?.position.clone(), eye = from?.clone(), spot = from?.clone(), turn = camera?.quaternion.clone();
  const known = id => !!memory?.told?.('rt.scene.' + id);
  function end() { if (!now) return; for (const o of aside) o.visible = true; aside = []; if (!known(now.id)) memory?.tell?.('rt.scene.' + now.id); now = null; root.classList.remove('rt-casting'); box.classList.remove('on'); }
  function skip(e) { // -> whether this press was for the scene
    if (!now) return false; e?.preventDefault?.(); e?.stopImmediatePropagation?.();
    if (now.known && now.t > .12 && now.t < now.long - OUT) now.t = now.long - OUT; return true;
  }
  const press = e => { if (now && !(e.type === 'keydown' && (e.repeat || e.code === 'Escape'))) skip(e); }, win = doc.defaultView;
  root.addEventListener('pointerdown', press, true); win?.addEventListener('keydown', press, true);
  return {
    get on() { return !!now; }, get part() { return now ? smooth(now.t / (now.long * .72)) : 0; }, skip, end,
    begin(id, beside = null, who = null, long = 0) { // long: seconds, when something else decides (a film that is still on its way) · beside: a place next to you that has to be in the picture as well (55, the mirror)
      const s = SKILLS[id]; if (!s || !camera) return; const k = known(id); now = { id, t: 0, long: long || (k ? AGAIN : LONG), known: k && !long /* no press ends that one */, beside };
      box.dataset.element = s.element; const glow = hueOf(who, id); if (glow) box.style.setProperty('--glow', glow); else box.style.removeProperty('--glow'); box.firstChild.innerHTML = skillArt(s, who); box.lastChild.textContent = zh ? s.zh : s.name; aside = giant() ? [] : bodies().filter(o => o?.visible); side = giant() ? beside ? 2.45 : 1.45 : 0; for (const o of aside) o.visible = false; root.classList.add('rt-casting'); box.classList.add('on');
    },
    step(dt) { if (now && (now.t += dt) >= now.long) end(); },
    // After the lens of the fight has its place: in front of you, a little below your eyes, slowly coming nearer.
    lens(me) {
      if (!now) return; const k = Math.min(smooth(now.t / IN), smooth((now.long - now.t) / OUT)), u = now.t / now.long, tall = camera.aspect < .8, yaw = (me.yaw || 0) + .42 - .3 * u + side;
      spot.set(me.x, me.y + 1.12, me.z); let d = (tall ? 4.3 : 3.1) + (side ? 1.5 : 0) - .55 * u; if (now.beside) { const q = .46; spot.x += (now.beside.x - me.x) * q; spot.z += (now.beside.z - me.z) * q; d += tall ? 1.1 : .3; } eye.set(spot.x + Math.sin(yaw) * d, me.y + .85, spot.z + Math.cos(yaw) * d);
      const open = Math.max(.35, free(spot, eye)); eye.lerpVectors(spot, eye, open < 1 ? open * .92 : 1);
      from.copy(camera.position); turn.copy(camera.quaternion); camera.position.copy(eye); camera.lookAt(spot); // straight there and back: no flight through your own head
      if (k < .5) { camera.position.copy(from); camera.quaternion.copy(turn); } camera.updateMatrixWorld();
    },
    dispose() { end(); root.removeEventListener('pointerdown', press, true); win?.removeEventListener('keydown', press, true); box.remove(); },
  };
}
