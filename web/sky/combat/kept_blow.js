// You strike a giant while the world is still coming in, or while its ticket is on its way: the blow is not lost. It is kept, one line says why
// it waits, and the fight begins with it as soon as both are there. Walk out of reach and it is forgotten. (Small animals: surprise() in integration.js.)
//   const kept = createKept({ near, reach, free, ready, ticket, begin, early, none, sign, calm, clock })
//   kept.press(n)   n = { g, d } from lair.hand(); as often as you like, it stays one blow        kept.step()   every frame        kept.drop()        kept.on
export const SLACK = 1.5, TICKET = 8000, LINE = 1000; // metres past your reach before it is forgotten; ms the ticket may take once the world is there; ms before a late ticket is worth the line
export function createKept({ near, reach, free, ready, ticket, begin, early = () => {}, none = () => {}, sign = () => {}, calm = () => {}, clock = () => performance.now() }) {
  let g = null, since = 0, told = false;
  const drop = () => { if (!g) return; const id = g.id; g = null; calm(id); };
  const say = () => { if (!told) { told = true; early(); } };
  return {
    get on() { return !!g; }, drop,
    press(n) {
      if (g?.id !== n.g.id) { drop(); g = n.g; since = clock(); sign(g.id); }
      if (!ready()) say();
    },
    step() {
      if (!g) return false; const n = near();
      if (!free() || !n || n.g.id !== g.id || n.d > reach(g) + SLACK) { drop(); return false; }
      if (!ready()) { since = clock(); return false; } // the time for the ticket begins when the world is there
      if (ticket(g)) { g = null; return !!begin(n); }
      if (clock() - since > LINE) say();
      if (clock() - since > TICKET) { const id = g.id; drop(); none(id); }
      return false;
    },
  };
}
