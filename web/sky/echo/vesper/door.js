// VESPER: the door of his hall. Small, because it is read with the castle: who stands in the hall is fetched only when you come near (hall.js).
//   const H = hallOf(X, court, lord)     lord(): his line in echo/keep/foes.js     H.absent() -> the monster is not there: it is beaten, and you did not ask for the fight again
//   H.part (hall.js) | null     H.lost: the people did not come over the line, so everything is as it was before     H.update(dt)  H.dispose()
const { hypot, abs } = Math, NEAR = 58;
export function hallOf(X, q, lord) {
  const me = X.me, H = { part: null, lost: false, absent: () => !H.lost && (X.store.state.hero?.bosses?.vesper | 0) > 0 && !H.part?.called, update() {}, dispose() {} }; if (!q) return H;
  let asked = false, gone = false, tries = 0, wait = 0;
  H.update = dt => {
    if (H.part) return H.part.update(dt);
    if (asked || (wait -= dt) > 0 || hypot(me.x - q.x, me.z - q.z) > NEAR || abs(me.y - q.y) > 45) return;
    asked = true; import('./hall.js').then(m => { if (!gone) H.part = m.createHall(X, q, lord, () => { H.lost = true; H.part?.dispose(); H.part = null; }); }, () => { if (++tries > 2) H.lost = true; else { asked = false; wait = 4; } });
  };
  H.dispose = () => { gone = true; H.part?.dispose(); H.part = null; }; return H;
}
