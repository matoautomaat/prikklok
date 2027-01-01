// What the browser keeps of one player about who was beaten and is not back yet (giant_rest.js, respawn.js): a name of its own for every player, because a phone can have two,
// and a guest plays at the same address as a colleague. Before 1-1-2027 there was one name for everybody: a colleague takes that over once, a guest never does.
//   mineIs(id, old)     main.js, before a land is made; old: what was kept under the old name is his      mine(box) -> the same two calls as localStorage
let me = '', takes = true;
export const mineIs = (id, old = true) => { me = id ? '.' + id : ''; takes = old; };
export const whose = () => me; // for who keeps what was read: another player on the same page reads again (giant_rest.js)
export const mine = box => box && {
  getItem(name) { const v = box.getItem(name + me); if (v != null || !me || !takes) return v; const was = box.getItem(name); if (was != null) { box.setItem(name + me, was); box.removeItem(name); } return was; },
  setItem(name, v) { box.setItem(name + me, v); },
};
