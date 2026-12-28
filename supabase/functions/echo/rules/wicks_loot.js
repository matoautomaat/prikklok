// THE HUNDRED WICKS: what you find. Weapons, coats, charms; which chest gives what; what lies behind which door. Read by the phone and the service.
import { hash, pick, rng } from './rand.js';
import { mostOf, offer } from './wicks_gifts.js';

export const QUALITY = [1, 1.1, 1.2, 1.3];
export const WEAPONS = {
  stick: { family: 'sword', name: ['Lamp Stick', '灯杆'], text: ['What you had with you.', '随身带来的灯杆。'] },
  snuffer: { family: 'sword', name: ["Warden's Snuffer", '熄烛剑'], text: ['Sword. Quick and even.', '剑。攻守均衡。'] },
  cleaver: { family: 'greatsword', name: ['Slab Cleaver', '石板斩'], text: ['Greatsword. Slow and very wide.', '巨剑。慢，但横扫一片。'] },
  shears: { family: 'dual', name: ['Wick Shears', '剪芯双刃'], text: ['Two blades. Fast, charges spells quickly.', '双刃。快，技能充能最快。'] },
  lighter: { family: 'spear', name: ['Long Lighter', '点灯长枪'], text: ['Spear. Through a whole row.', '长枪。贯穿整排敌人。'] },
};
export const COATS = {
  wax: { name: ['Wax Coat', '蜡衣'], text: ['You take less damage.', '受到的伤害减少。'] },
  thorn: { name: ['Thorn Coat', '荆棘衣'], text: ['Who hits you is hurt too.', '伤你者也会受伤。'] },
  bell: { name: ['Bell Coat', '钟衣'], text: ['A shield at the start of every hall.', '每进一厅先得护盾。'] },
};
export const CHARMS = {
  moth: { name: ['Moth', '飞蛾'], text: ['Everything that falls flies to you.', '掉落之物都会飞向你。'] },
  bell: { name: ['Cracked Bell', '裂铃'], text: ['Every 20th kill makes those around you flinch and breaks their guard.', '每击倒20个，周围敌人一颤并破防。'] },
};
export const TABLE = { weapon: WEAPONS, coat: COATS, charm: CHARMS };
const ODDS = [[60, 28, 10, 2], [55, 30.5, 11.7, 2.8], [50, 33, 13.5, 3.5], [45, 35.5, 15.2, 4.3], [40, 38, 17, 5]];
const quality = (R, stage, least = 0) => Math.max(least, pick(R, [0, 1, 2, 3], q => ODDS[Math.min(stage, 5) - 1][q]));
const one = (R, slot, stage, least, not = []) => { const id = pick(R, Object.keys(TABLE[slot]).filter(k => k !== 'stick' && !not.includes(k)), () => 1); return id ? { kind: slot, id, rank: 1, q: quality(R, stage, least) } : null; };

// What falls on the floor. n: the number of the fallen in this hall. -> null, { slot: 'wax' } (heals) or { slot, id, q }
export function dropOf(run, n, role) {
  const R = rng(hash(run.seed, 'drop', run.stage, run.hall, n)), luck = R();
  if (role === 'elite' || luck < (role === 'small' ? .005 : .04)) { const slot = pick(R, ['weapon', 'coat', 'charm'], s => ({ weapon: 40, coat: 25, charm: 20 })[s]), c = one(R, slot, run.stage, role === 'elite' ? 1 : 0, [run[slot]?.id]); return { slot, id: c.id, q: c.q }; }
  return luck < (role === 'small' ? .04 : .28) ? { slot: 'wax' } : null;
}
export const coinsOf = role => role === 'elite' ? 10 : role === 'boss' ? 15 : role === 'small' ? 0 : 1;

// The chest at the end of a hall: three cards. The sign over the door you came in by says what kind.
export function chestOf(run) {
  const R = rng(hash(run.seed, 'chest', run.stage, run.hall)), boss = run.hall === 4, sign = boss ? 'skull' : run.sign, least = sign === 'skull' ? 1 : 0;
  if (sign === 'book' || sign === 'flame') { const l = offer({ ...run, offers: 900 + 10 * run.stage + run.hall }, undefined, sign === 'book' ? 'spell' : 'gift'); if (l.length) return l; }
  const list = [], put = slot => { const c = one(R, slot, run.stage, boss && list.length === 1 ? 2 : least, [run[slot]?.id, ...list.filter(q => q.kind === slot).map(q => q.id)]); if (c) list.push(c); };
  if (sign === 'sword') { put('weapon'); put('weapon'); put('weapon'); } else if (sign === 'coat') { put('coat'); put('charm'); put('coat'); } else { put('weapon'); put('coat'); put('charm'); }
  return list;
}
// Better than what you have there? Then a found thing goes on by itself.
export const better = (run, i) => { const h = run[i.slot]; return !h || h.id === 'stick' || h.id === i.id && i.q > h.q; };
export function wear(run, slot, id, q) { run[slot] = { id, q }; }

// Two doors after hall 1 and 2, one to the boss, one down. hurt: under 40% life, then one of the two heals.
export function doorsOf(run, hurt) {
  if (run.hall === 3) return ['bell']; if (run.hall === 4) return ['sword'];
  const R = rng(hash(run.seed, 'door', run.stage, run.hall)), a = pick(R, ['sword', 'coat', 'skull'], () => 1), b = hurt ? 'drop' : pick(R, ['book', 'flame'], () => 1); return R() < .5 ? [a, b] : [b, a];
}
// Through the door: the run as it stands before the next hall.
export function onward(run, sign) {
  const n = { ...run, sign }; if (++n.hall > 4) { n.hall = 1; n.stage++; n.rolls = 1; n.sign = 'flame'; } return n;
}
export const full = run => Object.entries(run.gifts).every(([id, r]) => r >= mostOf(id));
