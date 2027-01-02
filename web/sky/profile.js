// CLOUD GARDEN: what stays on this phone. Your clothes, your settings, which moves
// you already know, which places you have seen and where you stood last. Your
// creatures are not here: those are kept by the server (echo/store.js).
import { WEAR_ID, SLOTS, cleanOwn } from './echo/rules/wear.js'; // cleanOwn: your own hero, beside the look there was, only when you made one
// PRINCESS WINGS: every tale of a princess gives a pair of wings to wear in place of the umbrella. Only a look: you glide exactly as fast and as long.
// One row here and one painting (art/sky/wings.py) a pair. soon: her big story is still to come: you see them with your clothes and on your own figure there, and nobody can wear them yet. Nothing is kept about them: whose they are follows from the story, and
// that the service keeps (rules/snow.js, rules/tales.js): steps = how many steps the tale has, or mine() for a story that is told in another way.
// look.wing = the id, '' = your umbrella (look.umbrella stays what it was, so a page that knows no wings simply shows that one).
// The table stands in this file because the first picture needs it and may not ask for one script more (tests/sky/files.test.mjs); wings/list.js hands it on.
export const WINGS = [
  { id: 'ice', tale: 'ice', name: ['Ice Wings', '冰晶之翼'], from: ['Eira', '霜澜'], how: ['Sing her palace of ice awake with Eira', '和霜澜一起唱醒冰宫'], mine: s => (s?.tales?.snow?.n | 0) >= 1, dot: ['#EAF8FF', '#5FB6EC'] }, // her palace has risen at least once
  { id: 'braid', tale: 'braid', soon: 1, name: ['Braid Wings', '金辫之翼'], from: ['The princess of the tower', '塔里的公主'], dot: ['#FFD58A', '#E58FA8'] },
  { id: 'apple', tale: 'apple', soon: 1, name: ['Seven Lamp Wings', '七灯之翼'], from: ['Sable', '乌苓'], dot: ['#E8364A', '#5A1E4E'] },
  { id: 'sea', tale: 'sea', soon: 1, name: ['Tide Wings', '潮汐之翼'], from: ['Neris', '海璃'], dot: ['#5FD6E0', '#8A7BE0'] },
  { id: 'soldier', tale: 'soldier', soon: 1, name: ['Banner Wings', '战旗之翼'], from: ['Lin Shuo', '林朔'], dot: ['#E0344A', '#7A35B8'] },
  { id: 'frog', tale: 'frog', soon: 1, name: ['Lily Wings', '荷叶之翼'], from: ['Juno', '荷妮'], dot: ['#8FE07A', '#F28AB4'] },
  { id: 'thorn', tale: 'thorn', name: ['Night Rose Wings', '夜蔷薇之翼'], from: ['Elowen', '艾萝温'], how: ['Wake the forest with Elowen', '和艾萝温一起唤醒森林'], mine: s => (s?.tales?.rose?.n | 0) >= 1, dot: ['#6A35C4', '#FF8FC4'] },
  { id: 'reader', tale: 'reader', soon: 1, name: ['Ink Wings', '墨卷之翼'], from: ['Maud', '墨德'], dot: ['#F6E6C4', '#8A2440'] },
  { id: 'carpet', tale: 'carpet', soon: 1, name: ['Mosaic Wings', '拼花之翼'], from: ['Samira', '茉娅'], dot: ['#FFB23C', '#2E3F9C'] },
  { id: 'archer', tale: 'archer', soon: 1, name: ['Knot Wings', '藤结之翼'], from: ['Una', '尤娜'], dot: ['#B8F08A', '#3FA85C'] },
];
export const mine = q => (q.soon ? () => false : q.mine) || (s => q.steps > 0 && (s?.tales?.[q.tale] | 0) >= q.steps);
export const WING_ID = Object.fromEntries(WINGS.map(q => [q.id, q]));
export const cleanWing = v => (typeof v === 'string' && Object.hasOwn(WING_ID, v) && !WING_ID[v].soon ? v : '');
export const wingsOf = s => WINGS.filter(q => mine(q)(s)).map(q => q.id);
export const allowedWing = (look, s) => (look?.wing && !wingsOf(s).includes(look.wing) ? { ...look, wing: '' } : look);
// Her story was taken away on the service and you may earn her wings once more: then the moment you get them (wings/moment.js) comes once more too. Only on an answer that brings the stories
// themselves, never on the empty state of the start or on what this phone remembers without a line. Only the mark of a pair that is not yours, nothing else.
export const wingsAgain = (save, s, answer) => { if (answer?.tales && s.tales === answer.tales) { const own = wingsOf(s); for (const q of WINGS) if (!own.includes(q.id)) save.untell('wing.' + q.id); } };
export const helm = { shown: true }; // WORN: do you see your helmet (echo/helm.js)

const num = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
const bool = (v, d) => (typeof v === 'boolean' ? v : d);
const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const one = (v, l) => (l.includes(v) ? v : l[0]);
const names = v => (Array.isArray(v) ? [...new Set(v.filter(s => typeof s === 'string' && s.length < 40))].slice(0, 200) : []);
const RARE = /^rare\./, toldOf = v => { const l = Array.isArray(v) ? [...new Set(v.filter(s => typeof s === 'string' && s.length < 60))] : [], old = new Set(l.filter(s => RARE.test(s)).slice(0, -40)); return l.filter(s => !old.has(s)).slice(0, 600); }; // rare animals pass by without end: only the last forty are kept, never at the cost of a story
const marks = v => { const o = obj(v); return o.kinds ? { kinds: Object.fromEntries(Object.entries(obj(o.kinds)).filter(([k, n]) => k.length < 40 && (n === 1 || n === 2)).slice(0, 300)), families: names(o.families), all: Math.round(num(o.all, 0, 999, 0)), ...(o.forms === true ? { forms: true } : {}) } : null; };
export const MOVES = ['move', 'look', 'jump', 'jump2', 'glide', 'slide', 'dive', 'smash', 'wall', 'rope', 'long']; // what the small pictures teach

function clean(raw) {
  const r = obj(raw), s = obj(r.settings), l = obj(r.look), k = obj(r.known), a = obj(r.at);
  return {
    v: 2,
    look: { who: one(l.who, ['lan', 'bo', 'xin', 'asami', 'masker']), palette: Math.round(num(l.palette, 0, 7, 0)), umbrella: Math.round(num(l.umbrella, 0, 11, 0)), ...Object.fromEntries(SLOTS.map(k => [k, WEAR_ID[l[k]]?.slot === k ? l[k] : ''])), ...(cleanWing(l.wing) ? { wing: l.wing } : {}), ...(cleanOwn(l.own) ? { own: cleanOwn(l.own) } : {}) },
    ...(cleanOwn(r.kept) ? { kept: cleanOwn(r.kept) } : {}), // the last hero you kept in the mirror, also while you are somebody else
    settings: { quality: one(s.quality, ['auto', 'high', 'medium', 'low']), sfx: num(s.sfx, 0, 1, 0.8), music: num(s.music, 0, 1, 0.6), haptics: bool(s.haptics, true), saver: bool(s.saver, false), shake: bool(s.shake, true), swift: bool(s.swift, false), together: bool(s.together, false), minimap: bool(s.minimap, true), arrival: bool(s.arrival, true), helmet: bool(s.helmet, true), noquest: names(s.noquest) /* quests whose line you hid (echo/quest.js) */, lastquest: names([s.lastquest])[0] || '' /* the one you moved last */, sens: num(s.sens, 0.4, 2, 1) },
    known: Object.fromEntries(MOVES.map(m => [m, Math.round(num(k[m], 0, 9, 0))])),
    areas: names(r.areas), told: toldOf(r.told), // places you have been, things the guide already said
    best: Object.fromEntries(Object.entries(obj(r.best)).filter(([k, s]) => /^[a-z_]{1,24}$/.test(k) && Number.isFinite(s) && s >= 1 && s < 36000).slice(0, 20)), // your best time of a race, in seconds (echo/race.js)
    films: Object.fromEntries(Object.entries(obj(r.films)).filter(([k, n]) => /^[a-z_.]{1,30}$/.test(k) && Number.isFinite(n) && n > 0 && n < 1e15).slice(0, 30)), // when the arrival film of a land last played (echo/arrival.js)
    dex: marks(r.dex), // what the monster book has shown you already
    seen: Array.isArray(r.seen) ? [...new Set(r.seen.filter(q => typeof q === 'string' && q.length < 40))].slice(-300) : null, sword: typeof r.sword === 'string' && r.sword.length < 40 ? r.sword : '', // BAG: equipment you have looked at (null: from before that was kept), the last sword you wore
    at: [a.x, a.y, a.z, a.yaw].every(Number.isFinite) && typeof a.place === 'string' ? { place: a.place, x: a.x, y: a.y, z: a.z, yaw: a.yaw, t: num(a.t, 0, 1e15, 0), ...(a.edition > 1 ? { edition: Math.round(num(a.edition, 1, 99, 1)) } : {}) } : null,
  };
}

export function createProfile(who = 'me', store = globalThis.localStorage) {
  const KEY = 'sky.save.' + who, mem = {};
  const get = k => { try { return store.getItem(k) ?? mem[k] ?? null; } catch { return mem[k] ?? null; } }; // a private window has no store: then it lasts as long as the page
  const put = (k, v) => { mem[k] = v; try { store.setItem(k, v); } catch { /* full or private */ } };
  let raw = null; try { raw = JSON.parse(get(KEY)); } catch { /* start afresh */ }
  const d = clean(raw), save = () => put(KEY, JSON.stringify(d)); helm.shown = d.settings.helmet; // WORN
  const add = (list, k) => { if (list.includes(k)) return false; list.push(k); save(); return true; };
  return {
    who, get look() { return d.look; }, get settings() { return d.settings; }, get areas() { return d.areas; }, get at() { return d.at; },
    setLook(o) { Object.assign(d.look, o); d.look = clean({ look: d.look }).look; save(); this.onLook?.(); },
    get kept() { return d.kept || null; }, keep(o) { const q = cleanOwn(o); if (!q) return; d.kept = q; d.look.own = { ...q }; save(); this.onLook?.(); },
    set(o) { Object.assign(d.settings, o); Object.assign(d.settings, clean({ settings: d.settings }).settings); helm.shown = d.settings.helmet; save(); },
    knows: m => d.known[m] || 0,
    learn(m) { if (d.known[m] < 9) { d.known[m]++; if (d.known[m] < 4) save(); } },
    forget() { for (const m of MOVES) d.known[m] = 0; d.told.length = 0; save(); },
    best: k => d.best[k] ?? null, beat(k, s) { if (!(s >= 1 && s < 36000) || d.best[k] <= s) return false; d.best[k] = s; save(); return true; },
    filmed: k => d.films[k] || 0, film(k, t) { d.films[k] = Math.round(t); save(); }, // ARRIVAL
    get dex() { return d.dex; }, setDex(o) { d.dex = marks(o); save(); },
    get seen() { return d.seen; }, see(l) { d.seen = [...new Set([...(d.seen || []), ...l])].slice(-300); save(); }, get sword() { return d.sword; }, keepSword(id) { if (d.sword !== id) { d.sword = id; save(); } }, // BAG
    visit: k => add(d.areas, k), told: k => d.told.includes(k), tell: k => add(d.told, k), untell(k) { const i = d.told.indexOf(k); if (i >= 0) { d.told.splice(i, 1); save(); } },
    stand(place, p, t, edition = this.edition) { d.at = { ...(edition > 1 ? { edition } : {}), place, x: Math.round(p.x * 100) / 100, y: Math.round(p.y * 100) / 100, z: Math.round(p.z * 100) / 100, yaw: Math.round(p.yaw * 100) / 100, t }; save(); }, // where you go on after a reload; edition: which layout of the land that was (places/big.js), 1 is not written down
  };
}
