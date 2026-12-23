// The game service picks the seed and both sides. A recording only contains the runner
// immediately before the combat step, and buttons. Identical frames share one row.
import { combatGround } from './profile_ground.js';
import { createCombat } from './rules.js';

function spot(p) { return { id: p.id, x: p.x, y: p.y, z: p.z, yaw: p.yaw || 0, boss: p.boss || undefined }; }
export async function beginCombat(store, { C, land = 'isles', enemies, player, nonlethal = true }) {
  const { hunt, setup } = await store.do('hunt', { land, enemies: enemies.map(spot), player: spot(player), nonlethal }) ?? {};
  if (!hunt || !Array.isArray(setup?.enemies) || !setup.enemies.length || !setup.stats) {
    if (hunt) await store.do('huntEnd', { hunt, retreat: true }).catch(() => {});
    throw Object.assign(new Error('old'), { code: 'old' });
  }
  const F = createCombat({ ...setup, player, ...combatGround(C) });
  const tape = [];
  let last = null, attempt = 0, pending = null;
  function step(input = {}) {
    if (pending || F.capturing || F.result) return;
    const p = F.player, a = input;
    const flags = (p.ground ? 1 : 0) | (F.nonlethal ? 2 : 0) | (a.attack ? 4 : 0) | (a.dodge ? 8 : 0)
      | (a.lock ? 16 : 0) | (a.cycle ? 32 : 0) | (a.up ? 64 : 0) | (a.down ? 128 : 0) | (a.escape ? 256 : 0) | (p.air ? 512 : 0);
    const row = [1, p.x, p.y, p.z, p.yaw, p.vx || 0, p.vy || 0, p.vz || 0, flags, a.skill || 0, a.held || 0, a.aim ?? null, a.move ?? null, a.assist ?? 1];
    let repeat = !!last;
    for (let i = 1; repeat && i < row.length; i++) repeat = row[i] === last[i];
    if (repeat) last[0]++;
    else { last = row; tape.push(row); }
    return F.step(input);
  }
  function finish(taps, lantern) {
    if (pending) return pending;
    const capture = Array.isArray(taps);
    pending = store.do('huntEnd', { hunt, attempt, tape, ...(capture ? { taps, lantern } : {}) }).then(out => {
      if (capture && !out.ok) { attempt++; last = null; pending = null; }
      return out;
    }, error => { pending = null; throw error; });
    return pending;
  }
  // A walk-away cannot grant rewards or change followers. Do not send an entire
  // recording just to abandon the fight. Never race a song currently being settled.
  async function retreat() {
    if (pending) await pending;
    if (!pending) return store.do('huntEnd', { hunt, retreat: true });
  }
  return { F, step, finish, retreat, hunt };
}
