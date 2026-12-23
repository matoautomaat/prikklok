// No practice flag, client course, or client time parameter at the Edge boundary.
import { spawn, replay } from './profile_replay.js';

export const serverEngine = Object.freeze({
  spawn: (args, target, now) => spawn(args, target, now),
  replay: (fight, tape, failed, limit, prefix) => replay(fight, tape, failed, limit, prefix),
});
