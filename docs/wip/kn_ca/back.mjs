// what the OLD files do with a save that already has a new animal
import { createCore } from './joined/web/sky/echo/rules/core.js'; import { memoryDb } from './joined/web/sky/echo/rules/memory.js'; import * as homes from './joined/web/sky/echo/rules/homes.js'; import fs from 'fs';
const D = JSON.parse(JSON.parse(fs.readFileSync('old.json'))['echo.world.old']); const id = 'c' + D.next++; D.creatures[id] = { ...D.creatures.c1, id, species: 'kwaki' }; D.players.old.team.walk = [id];
const db = memoryDb({ demo: false, data: D, dump: D }); try { db.load?.(D); } catch {} const core = createCore(db, homes);
try { const r = await core.run({ staff: 'old', action: 'hello', args: {}, now: Date.now(), rid: 'z' }); console.log('hello ok', JSON.stringify(r).slice(0, 160), 'has kwaki', JSON.stringify(r).includes('kwaki')); } catch (e) { console.log('THROWS', e.message); }
