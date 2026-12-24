// The server supplies a checked starting point, clock, opponents, seed and stats.
// Record the exact controls played, never the runner positions or combat outcome.
import { createTape } from './profile_codec.js';
import { fightPath, HUNT_VERSION, bad } from './profile_path.js';

function spot(p) { return { id: p.id, x: p.x, y: p.y, z: p.z, yaw: p.yaw || 0, boss: p.boss || undefined }; }
export async function beginCombat(store, { C, W, land = 'isles', enemies, player }) {
  const request = { land, version: HUNT_VERSION, map: C.seed, enemies: enemies.map(spot), player: spot(player),
    ...(C.door?.s?.gone ? { open: true } : {}) }; // the great door of the mountain: the service cannot know that you opened it
  const { hunt, setup } = await store.do('hunt', request) ?? {};
  if (!hunt || setup?.version !== HUNT_VERSION || setup.map !== C.seed || !setup.start ||
      !Array.isArray(setup.enemies) || !setup.enemies.length || !setup.stats) {
    if (hunt) await store.do('huntEnd', { hunt, retreat: true }).catch(() => {});
    bad('old');
  }
  C.apart?.(true); // from here on the ground of the service: same_ground.js. Whoever began the fight puts it back
  const path = fightPath(C, setup, player, W), { F } = path, recording = createTape();
  let pending = null, staged = null;
  // main.js already drives W.step. Stage canonical axes before it, then use
  // the same buttons for combat. Headless callers advance both clocks at once.
  function prepare(input, I) {
    if (pending || F.result || staged) return;
    staged = recording.push(input);
    path.steer(staged, I);
  }
  function step(input = {}) {
    if (pending || F.result) return;
    if (!staged) return path.advance(recording.push(input));
    const a = staged; staged = null;
    return path.contact(a);
  }
  // The store keeps the whole recording on the phone until the service has answered, and cuts a long one in parts.
  function finish() {
    return pending ??= store.do('huntEnd', { hunt, tape: recording.encode() }).catch(error => { pending = null; throw error; });
  }
  async function retreat() {
    if (pending) await pending.catch(() => {});
    if (!pending) return store.do('huntEnd', { hunt, retreat: true });
  }
  return { F, prepare, step, advance: step, finish, retreat, hunt, get waiting() { return !!pending; } };
}
