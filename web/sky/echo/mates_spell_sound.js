// WOLKENTUIN, playing together: what you hear of a friend's Starless Hour (64), Altar of Still Water (65), Dance of the Fire Dragon (66) and Heart of the Gale (67): the same recordings as your own (combat/sound_more_starless.js, sound_more_firedragon.js), as soft as
// everything of his (mates_sound.js: further away is softer, and from the side where he stands). Asked for at the first one you see; what is not there yet stays silent, nothing is worked out for it.
//   const V = createMateSpells(tap)   tap(id) -> { ctx, sfx } of that friend, or null while you do not hear him     V.cue(id, e)   his word     V.drop(id)   he is gone
import { bytes } from '../fetch.js';
import starless, { caster } from '../combat/sound_more_starless.js';
import firedragon, { caster as burning } from '../combat/sound_more_firedragon.js';
import gale, { caster as blowing } from '../combat/sound_more_gale.js';
import { LEVEL, WHOLE } from '../combat/sound_level.js';
const set = { files: { ...starless.files, ...firedragon.files, ...gale.files } };
const K = LEVEL.small * WHOLE; // as loud as your own come out of the desk of the fight
export function createMateSpells(tap, { get = url => bytes(url, { more: { priority: 'low' } }) } = {}) {
  const raw = new Map(), ready = new Map(), all = new Map(); let home = null;
  function want(ctx, id) {
    if (home !== ctx) { home = ctx; ready.clear(); }
    for (const [name, url] of Object.entries(set.files[id])) { const key = id + name; if (ready.has(key)) continue; ready.set(key, null); if (!raw.has(url)) raw.set(url, get(url));
      raw.get(url).then(d => new Promise((ok, no) => { ctx.decodeAudioData(d.slice(0), ok, no)?.then?.(ok, no); })).then(b => { if (home === ctx) ready.set(key, b); }).catch(() => { raw.delete(url); if (home === ctx) ready.delete(key); }); } // it did not come: asked for again with his next one
  }
  function sound(who, id, name, vol, { rate = 1 } = {}) {
    const t = tap(who), b = t && t.ctx === home && ready.get(id + name); if (!b) return null; const c = home, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; if (s.playbackRate) s.playbackRate.value = rate; g.gain.value = vol * K; s.connect(g); g.connect(t.sfx); s.start();
    return { stop(d = .03) { g.gain.setTargetAtTime(0, c.currentTime, d / 2); try { s.stop(c.currentTime + d * 3); } catch { /* over already */ } } };
  }
  const of = who => { let C = all.get(who); if (!C) all.set(who, C = { n: 0, ...one(who) }); return C; }, one = who => { const P = { play: (id, name, vol, o) => sound(who, id, name, vol, o), loop: (id, name, vol) => sound(who, id, name, vol) }, l = [caster(P, false), burning(P, false), blowing(P, false)]; return { v: { cue: (...a) => { for (const c of l) c.cue(...a); }, hush: () => { for (const c of l) c.hush(); } } }; };
  return {
    cue(who, e) { const t = tap(who); if (!set.files[e.skill]) return; if (t?.ctx) want(t.ctx, e.skill); const C = of(who); if (e.stage === 'start') C.n = 0; C.v.cue(e.skill, e.stage, e.stage === 'pulse' ? C.n++ : 0); },
    drop(who) { all.get(who)?.v.hush(); all.delete(who); }, dispose() { for (const C of all.values()) C.v.hush(); all.clear(); raw.clear(); ready.clear(); },
  };
}
