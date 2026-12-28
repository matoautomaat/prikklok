// WOLKENTUIN, playing together: what you hear of the fight of a friend. The same sounds as your own (combat/view_sound.js), but softer, softer still when he is
// further away or when you fight yourself, and from the side where he stands. Each friend gets one gain and one panner of his own; no music, ever.
//   const S = createMateSound(audio, w)     S.place(id, at, me, own)   every picture      S.cue(id, e)      S.drop(id)      S.dispose()
import { sound } from '../combat/view_sound.js';
import { createMateSpells } from './mates_spell_sound.js';

export const LOUD = 0.42, EAR = 26, OWN = 0.45; // of your own sounds, right beside you; metres you hear it; what is left of that while you fight yourself
// how loud, and from where: -0.85 left .. 0.85 right of the picture. m: the matrix of the camera (its first column points to the right)
export function heard(at, me, m, own = false) { const x = at.x - me.x, z = at.z - me.z, d = Math.hypot(x, at.y - me.y, z), k = Math.max(0, 1 - d / EAR); return { vol: LOUD * k * k * (own ? OWN : 1), pan: Math.max(-0.85, Math.min(0.85, (x * m[0] + z * m[2]) / Math.max(2.5, d))) }; }
export function createMateSound(audio, w) {
  const all = new Map(), spells = createMateSpells(id => all.get(id)?.own.tap);
  function wire(v, t) { if (v.ctx === t.ctx && v.to === t.sfx) return; cut(v); v.ctx = t.ctx; v.to = t.sfx; v.gain = t.ctx.createGain(); v.gain.gain.value = v.vol; if (t.ctx.createStereoPanner) { v.side = t.ctx.createStereoPanner(); v.side.pan.value = v.pan; v.gain.connect(v.side); v.side.connect(t.sfx); } else v.gain.connect(t.sfx); }
  function cut(v) { v.gain?.disconnect?.(); v.side?.disconnect?.(); v.gain = v.side = v.ctx = v.to = null; }
  function of(id) { let v = all.get(id); if (!v) { v = { vol: 0, pan: 0, gain: null, side: null, ctx: null, to: null }; const own = { get tap() { const t = audio?.tap; if (!t?.ctx || !t.loud || v.vol < 0.01) return null; wire(v, t); return { ctx: t.ctx, sfx: v.gain, wet: v.gain, mus: v.gain, musWet: v.gain, loud: t.loud, music: 0 }; } }; v.own = own; v.play = sound(own); all.set(id, v); } return v; }
  return {
    place(id, at, me, own) { const v = of(id), q = heard(at, me, w.camera.matrixWorld.elements, own); v.vol = q.vol; v.pan = q.pan; if (v.gain) { v.gain.gain.value = q.vol; if (v.side) v.side.pan.value = q.pan; } },
    cue(id, e) { all.get(id)?.play.cue(e); }, spell(id, e) { if (all.has(id)) spells.cue(id, e); }, /* 64 and 65 */ hush(id) { spells.drop(id); }, drop(id) { spells.drop(id); const v = all.get(id); if (v) { cut(v); all.delete(id); } }, dispose() { spells.dispose(); for (const v of all.values()) cut(v); all.clear(); }, all,
  };
}
