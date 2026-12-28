// Saving the battery (the class is-saving on the whole game, main.js): what moves on the glass goes along with the picture of the game (30 a second) and not with the glass itself (60), so the glass rests in between. It looks the same.
//   const R = createRest(root, box, names)   box: where to look; names: the css animations that go along (css pauses those itself while saving)
//   R.step()   once for every picture        R.free()   nobody calls step for a while: what we held goes on by itself, so a bar never stops halfway
const BARS = '.rt-life *,.rt-label *,.rt-stun *';
export function createRest(root, box, names, clock = () => performance.now()) {
  let last = 0; const held = new Set(), let_go = () => { for (const a of held) if (a.playState === 'paused') a.play(); held.clear(); };
  return {
    step() {
      const now = clock(), d = Math.min(100, last ? now - last : 0); last = now; if (!root.classList.contains('is-saving') || !box.getAnimations) { if (held.size) let_go(); return; }
      for (const a of held) if (a.playState !== 'paused') held.delete(a);
      for (const a of box.getAnimations({ subtree: true })) {
        if (names.includes(a.animationName)) { if (a.playState === 'paused') a.currentTime = (a.currentTime || 0) + d; continue; }
        if (a.transitionProperty !== 'transform' || !a.effect?.target?.matches(BARS)) continue; // a life bar that glides
        if (!held.has(a)) { a.pause(); held.add(a); } const t = (a.currentTime || 0) + d; if (t < a.effect.getComputedTiming().endTime) a.currentTime = t; else { held.delete(a); a.finish(); }
      }
    },
    free: let_go,
  };
}
