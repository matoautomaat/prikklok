// Bespoke body cues on the existing species rigs. Field displacement comes from the
// simulation, so no clip is allowed to jump forward out of its own lane.
import { compile } from '../echo/beasts/_move.js';
import { DT } from './rt_space.js';
import { heldBack, late, poseOf, recoverOf } from './view_moves.js';
import { strikeAt, strikeClip, strikeOf } from './view_strike.js'; // STRIKES
import { heavyOf } from './view_heavy.js'; // the heavy ones that several kinds share

// Its bar is full, or it has lost: it sits down in the way of its own kind. How it staggers there, with its head going round
// and stars about it, lies on top of this (view_impact.js, layer).
const slump = compile({ dur: .5, hold: true, blend: .14, mood: 'worried', keys: [
  [.12, { pitch: -9, hp: -10, w: 20 }, 'snap'], [.5, { y: -.12, pitch: 8, hp: 12, w: -20, ear: -20 }, 'out'],
] });
export function sink(B) { if (B.body) begin(B, B.body.form.acts.sit || slump, 'catch-breath'); }
// The last blow: down with its whole weight, eyes shut. The way it goes over and what it leaves behind: view_impact.js.
export function fall(B) { if (B.body) begin(B, B.body.form.acts.faint || slump, 'catch-breath'); }

const cues = new WeakMap(); // which blow the body is busy with: the same one twice is two blows
function begin(B, clip, name, again = false) {
  if (B.now === clip && !again) return;
  // A contact can arrive in the same picture that starts the tell. Move that
  // hit to the rig's additive layer before the authored cue takes its place.
  const hit = B.what === 'hit' && !B.time;
  B.stop(); B.start(clip, name);
  if (hit) B.do('hit');
}

// own: the clip of an opening that belongs to one kind only (view_tells.js).
export function express(B, e, shape, dt, own) {
  if (!B.body) return;
  const wind = e.windup || 0, move = shape?.move || e.move, now = poseOf(B, e) || own || heavyOf(B, move), quick = !!e.cue?.light;
  const duration = e.cue?.duration || 1;
  const released = Math.max(0, (e.cue?.t || 0) - duration);
  B.glow(Math.max((e.cue?.plain ? 0 : wind) * (quick ? .4 : .68) * Math.max(0, 1 - released * 3), e.shock ? .42 : 0));
  B.mood(e.stun ? 'worried' : 'keen');
  const plain = (!e.cue || e.cue.plain) && strikeOf(e); // STRIKES: the blow without a mark has its own short clip; once begun it runs out by itself
  if (plain) {
    const again = cues.get(B) !== plain.key, at = strikeAt(plain); if (again) { cues.set(B, plain.key); begin(B, strikeClip(B, plain.kind, plain.side < 0), 'strike', true); B.time = Math.max(0, at - dt); }
    else if (B.what === 'strike') B.time = Math.max(0, Math.abs(B.time + dt - at) > DT * 1.5 ? at - dt : B.time);
    return;
  }
  if (B.what === 'strike' && (e.stun || e.broken)) B.do('idle');
  if (wind > 0 && wind < 1 && now && !e.stun) {
    const again = e.cue && cues.get(B) !== e.cue; if (again) cues.set(B, e.cue);
    begin(B, now, 'anticipate', again);
    // Interpolate between fixed steps, corrected against the simulation clock
    // each picture. beasts.tick adds dt once just before sampling the clip.
    const part = !own && heldBack(e) ? late(wind) : 0; // it seems to go, and draws in again
    const next = part || Math.min(wind, Math.max(wind - DT / duration, B.time + dt / duration));
    B.time = Math.max(0, next - dt);
  } else if (e.broken) {
    sink(B);
  } else if (B.what === 'catch-breath' || B.what === 'anticipate' && (e.stun || B.time < .8)) {
    B.do('idle');
  } else if (B.what === 'anticipate' && B.time < 1) {
    // Waves and pools remain dangerous after the creature has finished casting.
    // Land the strike on the impact frame, then let its own recovery clock run.
    B.time = Math.max(B.time, 1 - dt);
  } else if (!e.stun && !e.cue && !e.habit && e.open > .12 && !(B.now?.stay && B.time < B.now.stay) /* MOOGUARD: its blade sticks in the ground */ && (!B.now || B.what === '' || B.what === 'anticipate' && B.time > 1.24)) begin(B, recoverOf(B), 'recover'); // the whole string is out: you come in now
  else if (B.what === 'recover' && (e.stun || !(e.open > 0) || e.cue || e.habit)) B.do('idle');
}
