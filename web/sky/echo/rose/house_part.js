// WOLKENTUIN, the Hundred-Year Night: how a scene in the haunted house (house_story.js) hangs in the conductor. house.js, choice.js and folk.js use it.
//   hang(K, step, more) -> { story (or null while it is not there), on, set(v): the step is asked for, update(), dispose() }     The buttons of the scenes come through the house itself (parts.resto.near)
export function hang(K, step, more = {}) {
  const parts = K.X.parts || {}; let S = null, home = null, coming = false, gone = false, on = false;
  async function start(L) { coming = true; try { const q = await L.story({ step: () => (on && !parts.rose?.conductor?.scene ? step : 0), ...more }); if (gone) { if (L.told === q) L.story(null); } else { S = q; home = L; } } catch (e) { console.warn('sky: rose scene', e?.message); } coming = false; }
  return {
    get story() { return S; }, get on() { return !!S?.on; }, set(v) { on = !!v; }, update() { const L = parts.resto; if (!S && !coming && !gone && on && L?.story && L.house) start(L); },
    dispose() { gone = true; if (S && home?.told === S) home.story(null); S = home = null; },
  };
}
