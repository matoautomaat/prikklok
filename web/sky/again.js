// WOLKENTUIN: the game that gets up again. When the graphics card is taken away (an iPhone does that when memory runs short), when a
// picture keeps failing or the way in hangs, the whole game is taken down and built again by itself, where you stood, a step
// lighter each time the card was lost. Who started it notices nothing: close() and pop() keep working on the one that is there now.
//   export const start = lasting(begin)     begin({ ..., life }) -> { close, pop, debug }
//   life.hold(o)      the first thing begin does: { close } of what is being built, so it can also be stopped halfway
//   life.again(why)   take down and build again: 'lost' the card, 'fault' a picture that keeps failing, 'slow' it hangs, 'load' it did not come, 'asked' the button
//   life.go(more)    somewhere else: the same game with other opts, without a word about it ({ place, from }: another land, main.js)
//   life.why          '' the first time   life.lean   how many times lighter   life.tired   too often now: ask first
export const lasting = (begin, { most = 3, span = 6e5, clock = Date.now } = {}) => async function start(o) {
  o = { ...o }; let game = null, building = false, shut = false, turn = 0, lean = 0, up = null, down = null; const there = new Promise((ok, no) => { up = ok; down = no; }), when = [], // there: the first one that stands, also when that is not the first that was begun
    exit = () => { shut = true; o.onExit?.(); };
  async function build(why) {
    building = true;
    const mine = ++turn, life = { why, lean, get tired() { return when.length >= most; }, hold(h) { if (mine === turn) game = h; }, again: w => (mine === turn ? again(w) : Promise.resolve()), go: more => { if (mine !== turn) return Promise.resolve(); o.opts = { ...o.opts, ...more }; return again(''); } };
    let g; try { g = await begin({ ...o, onExit: exit, life }); } catch (e) { if (mine === turn) down(e); return; } if (mine !== turn || shut) { g?.close?.(); if (shut) up(); return; } building = false; game = g; up();
  }
  function again(why) {
    if (shut) return Promise.resolve(); const t = clock(); while (when.length && when[0] < t - span) when.shift(); if (why === 'asked') when.length = 0; else if (why) when.push(t); if (why === 'lost') lean++;
    // A retry before arrival still needs the source jetty and fallback route.
    // Once play has begun, recovery restores the saved position as usual.
    if (why && !(building && (o.opts?.from || o.opts?.back))) o.opts = { ...o.opts, from: null, back: null, at: null };
    const was = game; game = null; turn++; try { was?.close?.(); } catch (e) { console.warn('sky: closing', e?.message); } return build(why);
  }
  build(''); await there;
  return { close() { shut = true; game?.close?.(); }, pop: () => game?.pop?.(), get debug() { return game?.debug; }, again };
};
