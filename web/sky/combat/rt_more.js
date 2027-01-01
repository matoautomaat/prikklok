// What the spells from their own files do in a fight: { id, step(F, a, n, s, T), always?(F, T), stays? }.
// Runs in the browser and again on the server: no clock, no Math.random. How: docs/spells/NEW-SPELL.md.
import { DOES_TWO } from './rt_does_two.js';
import mirror from './rt_does_mirror.js';
import thunder from './rt_does_thunder.js';
import hound from './rt_does_hound.js';
import sky from './rt_does_sky.js';
import courier from './rt_does_courier.js';
import hotlines from './rt_does_hotlines.js';
import palms from './rt_does_palms.js';
import starless from './rt_does_starless.js';
import altar from './rt_does_altar.js';
import firedragon from './rt_does_firedragon.js';
import gale from './rt_does_gale.js';
export const DOES = [...DOES_TWO, mirror, sky, hound, thunder, courier, hotlines, palms, starless, altar, firedragon, gale];
