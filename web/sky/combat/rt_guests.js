// Whoever is not part of every fight. The rules of the demons weigh as much as all animals together, and most players are far from the castle:
// so rules.js and rt_threats.js do not import them, but ask here. rt_keep.js and rt_horde.js put themselves in when they are loaded. The phone loads it near the
// castle (combat/profile_wicks.js brings it along); the service always has it (profile_server.js and profile_replay.js import that one).
export const guests = {
  openHorde: null, // (F, setup)
  openKeep: null, // (F, { at, half, level }): demons in the open world (rt_keep.js)
  strong: null, // (raw, level) -> how strong a demon of that level is
  demon: null, // (F, e): one demon, one step
};
