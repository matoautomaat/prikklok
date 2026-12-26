// The other thread of the fight sounds (sound_away.js asks). Only formulas: it never loads the drawing library or the rules of a fight.
import one from './sound_spell_1.js';
import two from './sound_spell_2.js';
import three from './sound_spell_3.js';
import four from './sound_spell_4.js';
import { SOUNDS } from './sound_spells_more.js';
import { SAMPLES } from './sound_hit_made.js';
import { recipe } from './sound_giant.js';
const SETS = [one, two, three, four, ...SOUNDS];
const KINDS = { giant: k => recipe(k), hit: (name, ...a) => SAMPLES[name](...a)[1](), spell: (id, name) => SETS.find(s => s.make[id]?.[name])?.make[id][name]() };
export function make(kind, how) { try { const d = KINDS[kind](...how); return d instanceof Float32Array ? d.byteLength === d.buffer.byteLength ? d : d.slice() : null; } catch { return null; } }
if (typeof document === 'undefined' && typeof WorkerGlobalScope === 'function') self.onmessage = ({ data: { n, kind, how } }) => { const d = make(kind, how); self.postMessage({ n, d }, d ? [d.buffer] : []); };
