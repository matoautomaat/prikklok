// Stormbreak Isle · what the server does with one piece of a run: play it again from the state it kept itself, and make the same
// cut. No word of the phone about life, loot or kills is ever read, only its buttons. Pure: no clock, no network, no database.
import { decodeTape } from '../../combat/profile_codec.js';
import { stormPath, PIECE } from './path.js';
import { cut } from './cut.js';

const bad = (code = 'bad') => { throw Object.assign(new Error(code), { code }); };
export const PART = 21000, TAPE_MOST = PART * 3; // characters: one request holds a part (24 kB with everything round it); the wildest piece is 51 000
const SPARE = 5; // seconds a phone may be ahead of our clock

// Where you may step into a run: on the island side of the bridge, at a walking or running speed.
export const enter = p => ({ x: p.x, y: p.y, z: p.z, yaw: p.yaw, vx: p.vx || 0, vz: p.vz || 0 });
export function entered(C, s, gate, floor) {
  if (!s || ![s.x, s.y, s.z, s.yaw, s.vx, s.vz].every(Number.isFinite) || Math.hypot(s.vx, s.vz) > 12 || Math.hypot(s.x - gate.x, s.z - gate.z) > (gate.r || 4)) bad('far');
  const y = floor(s.x, s.z, s.y); if (!Number.isFinite(y) || Math.abs(y - s.y) > 3) bad('far');
  return { x: s.x, y, z: s.z, yaw: Math.atan2(Math.sin(s.yaw), Math.cos(s.yaw)), vx: s.vx, vz: s.vz, vy: 0, ground: null };
}

// state   what cut() gave after the last piece (or null: the first piece, then `setup` has start, seed, clock and stats)
// tape    the buttons of this piece · seconds: real time since the run began, by the server's clock
// attach  (P, more) => run   puts the rules of the run on it; run.keep() gives what the run itself remembers
// ended   true: the last piece, the run is over (won, lost or left) → no new state
export function checkPiece({ C, state = null, setup = {}, tape, seconds = Infinity, attach = () => null, ended = false }) {
  if (typeof tape !== 'string' || !tape.length || tape.length > TAPE_MOST) bad();
  const before = state?.frame || 0, limit = Math.min(PIECE, Math.floor((seconds + SPARE) * 60) - before);
  if (!(limit > 0)) bad();
  const P = stormPath({ C, state, ...setup }), run = attach(P, state?.more ?? null), F = P.F;
  for (const input of decodeTape(tape, limit, PIECE)) {
    if (F.result || input.skill && !F.stats.skills.includes(input.skill) || input.held && !F.stats.skills.includes(input.held)) bad();
    P.advance(input);
  }
  if (!!F.result !== ended) bad(); // it says it is over and it is not, or the other way round
  return { result: F.result, steps: F.frame - before, run, state: ended ? null : cut(F, P.W, run?.keep?.() ?? null), P };
}
