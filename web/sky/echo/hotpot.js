// THE DANCING LADLE (舞勺火锅), the hotpot restaurant on the east bank of Bellwater. Where everything stands: places/hotpot_plan.js. echo/bellwater.js calls this.
// From the ship you see the hall (hotpot/shell.js); near it come the people (staff.js) and the rooms (room.js), so there is no extra loading screen. Indoors the hall goes away
// and the lens comes closer. Before the door the crew dances (dance.js) and you can join in; at the door somebody greets you and gives you a table.
//   createHotpot(X) -> { near, busy, view, word, inside, hands(r), pose(x), mate(F, V, dt), update(dt, night), dispose() }      X: what main.js gives every living part
import { createSay } from './hotpot/say.js';
import { DO, NAME, pick } from './hotpot/words.js';
import { createBand } from './hotpot/band.js';
import { createDancer } from './dance_body.js';
import { AT, DOOR, HOST, JOIN, at, back, inside as within } from '../places/hotpot_plan.js';
const { hypot, abs, atan2, min, max } = Math, HALL = 190, ROOMS = 64, FOLK = 62, lag = (v, to, dt, s) => v + max(-dt * s, min(dt * s, to - v));
const PORCH = [[-5, -6], [5, -6], [-7, -1.4], [-2.6, -1.4], [2.6, -1.4], [7, -1.4]], INDOORS = [[0, 2.4], [6.6, 3.3], [6.6, 7.1], [6.6, 10.9], [-6.6, 10.9], [-6.6, 7.1], [-5.6, 2.6], [0, 7.6], [0, 12.4], [2.6, 5.4], [-2.8, 9.6]];
export function createHotpot(X) {
  const { w, cam, C, p, root, same } = X, me = X.me, fig = X.X, zh = X.t.lang === 'zh' ? 1 : 0, clock = () => same.now(), S = createSay({ root, w }), band = createBand({ audio: () => X.audio, clock }), D = createDancer(clock);
  let shell = null, room = null, staff = null, table = null, T = 0, gone = false, k = 0, inn = 0, near = null, tick = 0, dancing = false, body = null, hello = 0, cheer = 6, night = 0, lit = 0, walls = null; const asked = {};
  const fetch_ = (n, far, f) => { if (asked[n] || gone) return; asked[n] = 1; f().catch(e => { console.warn('sky: hotpot ' + n, e?.message); setTimeout(() => { asked[n] = 0; }, 8000); }); };
  const spot = (a, b) => hypot(me.x - at(a, b)[0], me.z - at(a, b)[1]), head = P => () => [P.x, P.y + P.who.cm / 100 + .28, P.z];
  const speak = (id, key, sec = 3.4) => { const P = staff?.P[id]; if (!P) return; S.say(pick(key, zh), head(P), sec); staff.talk(id, min(2.4, sec - .8)); };
  // ---- the dance: you join the crew and are in step with them, because all of it follows the shared clock (dances.js). You stop by walking away
  const free = () => !!p.ground && hypot(p.vx, p.vz) < 1.2 && !(p.dead > 0) && !X.parts?.combat?.on;
  function dance() { if (dancing || !free()) return; const c = w.camera.position; p.yaw = fig.yaw = atan2(c.x - p.x, c.z - p.z); dancing = true; D.set('ladle'); fig.anim = 'idle'; body = (c, dt) => D.body(c, dt); fig.body = body; speak(['h3', 'h4'][tick > .05 ? 1 : 0], 'joined', 3); X.fx?.burst?.('confetti', me.x, me.y + 2, me.z, { n: 20 }); cheer = 9; }
  function still() { if (!dancing) return; dancing = false; D.set(''); if (fig.anim === 'idle') fig.anim = null; fig.face = undefined; }
  function offers() {
    near = null; if (!p.ground || X.parts?.combat?.on) return; if (table && ready) { near = table.offer(); if (table.busy) return; }
    const take = o => { if (!near || o.d < near.d) near = o; };
    if (!inn && staff && !dancing && !w.look.isWaiting?.(staff.group)) { const d = spot(...JOIN); if (d < 3.1) { const [x, z] = at(...JOIN); take({ id: 'hp.dance', d: .5 + d * .5, x, z, icon: 'note', label: DO.join[zh], name: DO.dancers[zh], use: dance }); } }
    if (inn && staff && ready) { const P = staff.P.h1, d = hypot(me.x - P.x, me.z - P.z); if (d < 2.6) take({ id: 'hp.host', d, x: P.x, z: P.z, icon: 'hand', label: DO.ask[zh], name: DO.who[zh], use() { speak('h1', 'table', 4); P.show = 2.6; table?.give(); } }); }
  }
  const built = () => !!room && !w.look.isWaiting?.(room.root); // drawn and all: until then the hall stays, you never stand on the grass in there
  let ready = false; const door = () => { // on a slow line the doors stay closed until the room behind them is drawn and somebody can serve you
    if (ready) return; if (built() && table) { ready = true; if (shell) shell.doors.visible = false; return; }
    const [a, b] = back(p.x, p.z); if (!inn && abs(a) < DOOR.w + .2 && b > -.42 && b < .6 && p.y < DOOR.h) { const [x, z] = at(a, -.42); p.x = x; p.z = z; if (wait_ <= 0 && staff) { wait_ = 9; speak('h3', 'soon', 3); } } wait_ -= .016; };
  let wait_ = 0;
  function indoors(dt) {
    door();
    const was = inn; inn = within(me.x, me.y, me.z); k = lag(k, inn ? 1 : 0, dt, inn ? 2.6 : 1.8); const d = hypot(me.x - AT.x, me.z - AT.z);
    const open = !!inn && built(); if (shell && shell.hull.visible === open) shell.inside = open; if (was !== inn) { X.audio?.hush?.(!!inn || d < 26, 'hotpot'); const pk = X.pack?.(); if (pk) pk.tight = !!inn; const gu = X.parts?.guest; if (gu) gu.tight = !!inn; if (!inn && T > 3) { if (staff) speak('h1', 'bye', 3); } }
    if (k > 0 || cam.hp) { cam.indoors = k * .9; w.veil = open ? 1 : 0; w.hush = k; cam.hp = k > 0; }
    const close = d < 24 || inn; if (close && !walls) { walls = C.solids.filter(s => s.name === 'hotpot wall'); cam.walls = walls; } else if (!close && walls) { if (cam.walls === walls) cam.walls = null; walls = null; }
  }
  const api = {
    get near() { return near; }, get busy() { return table?.busy ? table.word || 'hotpot' : false; } /* the word a friend hears */, get view() { return table?.view || null; }, get word() { return dancing ? 'dance.ladle' : table?.word || ''; }, get inside() { return inn ? 1 : 0; }, get home() { return !!inn; }, get staff() { return staff; }, get room() { return room; }, get shell() { return shell; }, get table() { return table; }, get dancing() { return dancing; }, band, name: NAME,
    hands(r) { table?.hands(r); }, mate(F, V, dt) { table?.mate(F, V, dt); }, dance, still,
    pose(o, x) { if (dancing) { if (!free() || x.anim !== 'idle' || x.body !== body) still(); else x.face = D.face; } if (!dancing && body && x.body === body && !D.on) { x.body = null; body = null; } table?.pose(o, x); },
    update(dt, n = night) {
      if (gone) return; night = n; T += dt; const d = hypot(me.x - AT.x, me.z - AT.z), eye = w.camera.position, e = hypot(eye.x - AT.x, eye.z - AT.z);
      if (T > .5 && e < HALL) fetch_('shell', HALL, async () => { const m = await import('./hotpot/shell.js'); if (gone) return; shell = m.createShell({ w, C }); w.scene.add(shell.root); });
      if (shell && d < ROOMS && T > 1.2) fetch_('room', ROOMS, async () => { const m = await import('./hotpot/room.js'); if (gone) return; room = m.createRoom({ w }); w.scene.add(room.root); });
      if (shell && d < FOLK && T > 1.2) fetch_('staff', FOLK, async () => { const m = await import('./hotpot/staff.js'); const s = await m.createStaff({ w, clock }); if (gone) return s.dispose(); staff = s; });
      if (room) fetch_('table', ROOMS, async () => { const m = await import('./hotpot/table.js'); if (!gone) table = m.createTable({ X, staff: () => staff, speak, zh, clock, band }); });
      if (shell) { shell.root.visible = e < HALL + 20; shell.update(T, night); } indoors(dt); if (room) { room.root.visible = inn || !built() || back(eye.x, eye.z)[1] < 1 && abs(back(eye.x, eye.z)[0]) < 9 && d < 26; if (room.root.visible) room.update(T, night); }
      if (staff) { staff.update(dt, { me, inside: !!inn, night }); band.update(staff.group.visible ? inn ? .16 : max(0, 1 - max(0, d - 6) / 26) : 0); }
      const glow = shell && e < 70 ? (inn ? 2 : 1) : 0; if (glow !== lit) { lit = glow; w.lampsOf?.(!glow ? [] : (glow > 1 ? INDOORS : PORCH).map(([a, b]) => { const [x, z] = at(a, b); return { x, y: glow > 1 ? 2.3 : 2.9, z, power: glow > 1 ? 1.7 : 1, lit: true }; })); } // pools of light in the evening
      // somebody greets you when you come in, and the crew calls you when you stand and watch
      if (staff && inn) { const [x, z] = at(...HOST); if (hello <= 0 && hypot(me.x - x, me.z - z) < 5.5) { hello = 60; staff.P.h1.wave = 1.9; speak('h1', 'hello', 3.8); } } else hello -= dt;
      if (staff && !inn && !dancing && d < 12 && (cheer -= dt) < 0) { cheer = 13; speak(['h3', 'h4', 'h6', 'h7'][Math.floor(T) % 4], 'dance', 3); }
      S.update(dt); table?.update(dt, T, night); if ((tick -= dt) < 0) { tick = .1; offers(); }
    },
    dispose() { gone = true; still(); if (fig.body === body) fig.body = null; band.stop(); X.audio?.hush?.(false, 'hotpot'); table?.dispose(); staff?.dispose(); room?.dispose(); shell?.dispose(); S.dispose(); cam.indoors = 0; if (cam.walls === walls) cam.walls = null; w.veil = 0; w.hush = 0; },
  };
  return api;
}
