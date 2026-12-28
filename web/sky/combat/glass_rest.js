// Saving the battery (the class is-saving on the whole game, main.js): what moves on the glass goes along with the picture of the game (30 a second) and not with the glass itself (60), so the glass rests in between. It looks the same.
//   const R = createRest(root, box, names)   box: where to look; names: the css animations that go along (css pauses those itself while saving)
//   R.step()   once for every picture        R.free()   nobody calls step for a while: what we held goes on by itself, so a bar never stops halfway
// We only look for what moves when something began or stopped (the browser tells), and once a second to be sure; in between we only push on what we have. Never ask playState here: the browser then works out the whole style again.
const BARS = '.rt-life *,.rt-label *,.rt-stun *', LOOK = 30;
export function createRest(root, box, names, clock = () => performance.now()) {
  let last = 0, left = 0; const held = new Map(), mine = new Map(); // the bars we stopped, the animations css stopped: { t, end }
  const again = e => { if (e.animationName ? names.includes(e.animationName) : e.propertyName === 'transform') left = 0; };
  for (const n of ['transitionrun', 'transitioncancel', 'animationstart', 'animationcancel']) box.addEventListener?.(n, again, { passive: true });
  const let_go = () => { for (const a of held.keys()) if (a.playState === 'paused') a.play(); held.clear(); mine.clear(); left = 0; };
  function look() {
    left = LOOK; const now = new Set(box.getAnimations({ subtree: true })), bars = []; for (const l of [held, mine]) for (const a of l.keys()) if (!now.has(a)) l.delete(a);
    for (const a of now) {
      if (names.includes(a.animationName)) { if (!mine.has(a) && a.playState === 'paused') mine.set(a, { t: a.currentTime || 0, end: Infinity }); }
      else if (!held.has(a) && a.transitionProperty === 'transform' && a.effect?.target?.matches(BARS)) bars.push(a); // a life bar that glides
    }
    for (const a of bars) { held.set(a, { t: a.currentTime || 0, end: a.effect.getComputedTiming().endTime }); a.pause(); }
  }
  return {
    step() {
      const now = clock(), d = Math.min(100, last ? now - last : 0); last = now; if (!root.classList.contains('is-saving') || !box.getAnimations) { if (held.size || mine.size) let_go(); return; }
      if (--left < 0) look();
      for (const l of [held, mine]) for (const [a, o] of l) {
        if (a.currentTime === null) { l.delete(a); left = 0; continue; } // taken away by the page: a push would bring it back
        if ((o.t += d) < o.end) a.currentTime = o.t; else { l.delete(a); a.finish(); }
      }
    },
    free: let_go,
  };
}
