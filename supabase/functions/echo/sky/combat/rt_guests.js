// Whoever is not part of every fight. The rules of the demons weigh as much as all animals together, and most players are far from the castle:
// so rules.js and rt_threats.js do not import them, but ask here. rt_horde.js puts itself in when it is loaded. The phone loads it near the
// castle (combat/profile_wicks.js brings it along); the service always has it (profile_server.js and profile_replay.js import that one).
export const guests = {
  openHorde: null, // (F, setup)
  demon: null, // (F, e): one demon, one step
};
