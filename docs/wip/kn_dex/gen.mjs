// makes saves to look at: node gen.mjs -> saves.json { new, some, old, full }
import { createCore } from '/home/user/prikklok-kin/web/sky/echo/rules/core.js';
import { memoryDb } from '/home/user/prikklok-kin/web/sky/echo/rules/memory.js';
import * as homes from '/home/user/prikklok-kin/web/sky/echo/rules/homes.js';
import { SPECIES } from '/home/user/prikklok-kin/web/sky/echo/rules/species.js';
import { FULL } from '/home/user/prikklok-kin/web/sky/echo/rules/catch.js';
import { writeFileSync } from 'node:fs';
const out = {}, now = Date.now(), ids = SPECIES.map(s => s.id), base = async (first) => { const db = memoryDb({ demo: true }), core = createCore(db, homes); const r = await core.run({ staff: 'me', name: 'me', action: 'start', args: { species: first, rid: 'gen-000001' }, now }); if (r?.error) console.log(r); return db; };
const add = (db, species, stage, level, hue = 'plain', hearts = 2) => { const id = 'c' + db.S.next++; db.S.creatures[id] = { id, staff: 'me', species, stage, level, xp: 20, temper: 'calm', hue, hearts }; return id; };
{ const db = await base('bambas'), p = db.S.players.me; const l = [['vonkel', 0, 7], ['mosso', 0, 6], ['porsela', 1, 12, 'jade'], ['mosso', 0, 3]].map(a => add(db, ...a)); Object.assign(p.book, { vonkel: 1, mosso: 1, porsela: 7 }); p.pages = { bambas: 1 + 2 + 64, vonkel: 3 + 64 + 16, mosso: 7 + 64 + 128, porsela: 1023 - 8, tingel: 1 + 2, dakko: 1 + 4, geodor: 1 + 2 + 16 }; p.trust = { kwaki: 0.2 }; p.team = { fight: l.slice(0, 3), walk: l.slice(0, 2) }; p.party = l.slice(0, 3); p.rev = 5; out.some = db.dump(); }
{ const db = await base('bambas'), p = db.S.players.me; const l = [['vonkel', 0, 7], ['mosso', 1, 12], ['vliero', 0, 9]].map(a => add(db, ...a)); Object.assign(p.book, { vonkel: 1, mosso: 3, vliero: 1 }); delete p.pages; p.team = { fight: l, walk: l.slice(0, 1) }; p.party = l; p.rev = 5; out.old = db.dump(); }
{ const db = await base('bambas'), p = db.S.players.me; const l = ids.flatMap(id => [add(db, id, 0, 8), add(db, id, 1, 20, 'plain', 5)]); for (const id of ids) { p.book[id] = 3; (p.pages ||= {})[id] = FULL; } p.team = { fight: l.slice(0, 3), walk: l.slice(0, 2) }; p.party = l.slice(0, 3); p.rev = 5; out.full = db.dump(); }
writeFileSync(new URL('./saves.json', import.meta.url), JSON.stringify(out)); console.log(Object.keys(out), Object.keys(out.some.players.me).join(' '), JSON.stringify(out.old.creatures.c1));
