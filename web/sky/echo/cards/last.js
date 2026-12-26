// The door of The Hundred Wicks is closed: the open demon castle has taken its place. Only who still has a run lying there finds the door, to finish it or
// to stop; then it is gone. Nobody else loads it.   const D = lastDoor(X, how, lights)   the same promises as cards/door.js
export function lastDoor(X, how, lights) {
  let D = null, asked = false, gone = false, lamp = null, again = 0; const run = () => !!X.store?.state?.wicks?.run;
  const shut = () => { D?.dispose(); D = null; asked = false; const i = lights.indexOf(lamp); if (i >= 0) lights.splice(i, 1); lamp = null; };
  return {
    get near() { return D && run() ? D.near : null; }, get busy() { return !!D?.busy; }, get room() { return D?.room || null; }, get AT() { return D?.AT || []; }, go: () => D?.go(), leave: () => D?.leave(),
    update(dt, now) {
      if (D) { D.update(dt, now); if (!run() && !D.busy) shut(); return; }
      if (asked || (again -= dt) > 0 || !run()) return; asked = true;
      import('./door.js').then(({ createDoor }) => { if (gone || !run()) { asked = false; return; } D = createDoor(X, how); lights.push(lamp = { ...D.lamp, power: 0.9 }); }, () => { asked = false; again = 6; });
    },
    dispose() { gone = true; shut(); },
  };
}
