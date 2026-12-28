// The server supplies a checked starting point, clock, opponents, seed and stats.
// Record the exact controls played, never the runner positions or combat outcome.
import { Math } from './rt_exact.js'; // SPEED: the same last digit on every phone
import { createTape } from './profile_codec.js';
import { fightPath, HUNT_VERSION, bad } from './profile_path.js';
import { openSetup } from './profile_open.js';
import { ahead, carryOut, sent } from './rt_carry.js';
import { FELL } from './rt_fell.js';
import { settled } from './won_together.js'; // TOGETHER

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
  return record(store, fightPath(C, { ...setup, friends: !!setup.enemies[0].boss } /* TOGETHER */, player, W), hunt, null, { id: setup.from, v: setup.charge || {} });
}
// In the open world: the ticket is here already (tickets.js), so the fight begins in this very step. Nothing is sent until an animal fell.
// Throws when somebody stands where the service would not have it; then nothing has begun.
export function beginOpen(store, { C, W, player, ticket, animals, startled, at, along = false }) {
  const p = player, v = Math.min(1, 7.9 / Math.max(.001, Math.hypot(p.vx, p.vz)));
  const had = ahead(store, ticket.charge), open = { at, from: had.id, ...(startled ? { startled: true } : {}), ...(along ? { along: true } : {}), ...(C.door?.s?.gone ? { door: true } : {}), ...(C.horn && !C.horn.wicket.gone ? { shut: true } : {}) /* the Horned Gate: you walk against it, so the service has to know */, start: { x: p.x, y: p.y, z: p.z, yaw: p.yaw || 0, vx: p.vx * v || 0, vz: p.vz * v || 0 }, animals: animals.map(({ id, x, y, z, yaw }) => ({ id, x, y, z, yaw: yaw || 0 })) };
  C.apart?.(true);
  try { return record(store, fightPath(C, openSetup(C, { ...ticket.setup, charge: had.v }, open), player, W), ticket.hunt, open, had); } catch (e) { C.apart?.(false); throw e; }
}
// WICKS: one hall of the Hundred Wicks. The ticket is here already, nobody stands there yet, and what you chose goes along with the recording. Its charges
// stay in the run (nothing is told to rt_carry.js).
export const beginHall = (store, { C, W, player, setup, hunt }) => record(store, fightPath(C, setup, player, W), hunt, null, null);
function record(store, path, hunt, open, had) {
  const { F } = path, recording = createTape(), first = JSON.stringify(carryOut(F));
  let rid = null, posted = false /* the end is on its way */, pending = null, staged = null, cut = null, hits = 0 /* had you struck anything in it? */, left = null; // left: the charges at the end; cut: the recording up to the last animal that fell, for when the fight breaks off halfway
  const claims = {}; let heard = []; // TOGETHER: what friends beat: { id: his ticket }, and who still has to fall here
  const theirs = more => { const l = { ...more, ...claims }; return Object.keys(l).length ? { together: l } : {}; };
  const told = input => { const i = !input.skill && heard.length ? heard.shift() : -1; return i < 0 ? input : { ...input, skill: FELL + i }; }; // it takes the place of a spell for one step; a spell you call in that same step goes first
  // main.js already drives W.step. Stage canonical axes before it, then use
  // the same buttons for combat. Headless callers advance both clocks at once.
  function prepare(input, I) {
    if (pending || F.result || staged) return;
    staged = recording.push(told(input));
    path.steer(staged, I);
  }
  function step(input = {}) {
    if (pending || F.result) return;
    if (!staged) path.advance(recording.push(told(input)));
    else { const a = staged; staged = null; path.contact(a); }
    if (F.result) left ??= carryOut(F);
    // A friend felled one of the pack, and only after that you strike the first time: that blow is your part in it, so it belongs in the recording too
    if (open && !F.result && (F.events.some(e => e.type === 'death' && e.to && e.to.id !== 'echo') || cut && !hits && path.struck.size)) { cut = recording.encode(); hits = path.struck.size; }
  }
  // FINALE: the long film begins, so it is decided; the last blow falls in the next step. The whole recording with that step goes on the phone now. Should the
  // phone close the game during the film without a word, the store sends it the next time you open the game. finish() has the same request id: it is paid once.
  function hold() { if (F.finale?.full && !F.finale.ends) return; /* FULL: this film does not end the fight, so there is nothing to lay ready */ if (rid || pending || staged || F.result || F.horde?.ticket || !store.hold) return; try { rid = store.hold('huntEnd', { hunt, ...(open ? { open } : {}), ...theirs(), tape: recording.encode({}) }); } catch (e) { console.error('sky: laying a fight ready', e); } }
  // The store keeps the whole recording on the phone until the service has answered, and cuts a long one in parts.
  // beside: you fell, and friends still fight it (TOGETHER)
  function finish(beside = null, by = null) { // by: WATCH, the ticket of a friend beside whom you fell
    if (pending) return pending; const was = JSON.stringify(beside), more = beside && (() => (JSON.stringify(beside) === was ? {} : theirs(beside))); if (more) more.rung = () => !!beside.rung?.();
    posted = true; pending = store.do('huntEnd', { hunt, ...(open ? { open } : {}), ...(F.horde?.ticket ? { picks: F.picks } : {}), ...(rid ? { rid } : {}), ...theirs(beside), ...(by && { beside: by }), tape: recording.encode() }).then(a => a?.wait ? settled(store, hunt, a, undefined, more) : a).catch(error => { pending = null; throw error; });
    if (F.result && !F.horde?.ticket) sent(store, pending, hunt, had, left); // CARRY
    return pending;
  }
  // Nobody fell, so there is nothing to pay. But your spells filled, or you used one: that counts for the next fight (CARRY).
  function keep() { if (open && F.result && !pending && JSON.stringify(left) !== first) finish().catch(() => {}); }
  // You fell off the edge or closed the page after one of them had fallen: that one still counts.
  function broken() {
    if (!open || pending || !cut) return null;
    return pending = store.do('huntEnd', { hunt, open, ...theirs(), tape: cut }).then(a => a?.wait ? settled(store, hunt, a) : a);
  }
  // AGAIN: in the open world you ran off or lost, and nobody fell. The service is told so in one small question: else it gives this same used ticket for a minute more, and no blow begins a fight.
  function unused() { if (open && !posted && !pending && !cut && !rid /* a result that was sent or laid ready may still be on its way: never closed before it arrives */ && F.result !== 'win') store.do('huntEnd', { hunt, retreat: true }).catch(() => {}); }
  async function retreat() {
    if (open) return; // a ticket nobody used simply gets old
    if (pending) await pending.catch(() => {});
    if (!pending) return store.do('huntEnd', { hunt, retreat: true });
  }
  return { F, prepare, step, advance: step, struck: path.struck, claims, tape: () => recording.encode(), heard(i, id, ticket) { if (!path.friends || pending || F.result || heard.includes(i) || !(F.enemies[i]?.hp > 0)) return; claims[id] = ticket; heard.push(i); }, finish, hold, keep, broken, unused, retreat, hunt, open, get waiting() { return !!pending; } };
}
