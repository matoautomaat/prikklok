// No practice flag, client course, or client time parameter at the Edge boundary.
import { spawn, replay } from './profile_replay.js';
import { HUNT_VERSION } from './profile_version.js';

export const serverEngine = Object.freeze({
  version: HUNT_VERSION, // a fight that began under other rules cannot be played again exactly (echo/rules/hunt.js)
  spawn: (args, target, now) => spawn(args, target, now),
  replay: (fight, tape, limit) => replay(fight, tape, limit),
});
