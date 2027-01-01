// WOLKENTUIN: nothing is solid before you see it. A corner of a story or the home of a creature comes while you play, and what is new is only drawn when the graphics card is ready for it
// (look.js: isWaiting). Its bodies stood there from the first moment: you ran against air for some seconds. Now a body counts from the first picture on, and never while you stand in it.
//   const f = firm(look, root, bodies)     f(dt, me) once a picture -> true when everything counts; after that it need not be asked again      me: { x, y, z }
const FIRST = .3; // look.js sees what is new one picture later: before that nothing is waiting yet
export function firm(look, root, bodies) {
  let left = bodies.filter(s => !s.gone), t = 0; for (const s of left) s.gone = true;
  return (dt, me) => { t += dt; if (!left.length) return true; if (t < FIRST || look?.isWaiting?.(root)) return false;
    left = left.filter(s => { const r = (s.kind === 'cyl' ? s.r : Math.hypot(s.hx, s.hz)) + .45; if (Math.hypot(s.cx - me.x, s.cz - me.z) < r && !(me.y >= s.cy - .3)) return true; s.gone = false; return false; }); return !left.length; };
}
