// ECHO ISLES: puts the rules of the game next to the Edge Function, which cannot reach web/.
//   node tests/echo/copy.mjs        after changing rules, combat replay, movement or world geometry
import { copyFileSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { syncReplay } from './replay-copy.mjs';

export const FROM = new URL('../../web/sky/echo/rules/', import.meta.url), TO = new URL('../../supabase/functions/echo/rules/', import.meta.url);
export const FILES = readdirSync(FROM).filter(f => f.endsWith('.js') && f !== 'memory.js').sort(); // memory.js is only for the browser and the tests
export const stale = () => FILES.filter(f => { try { return !readFileSync(new URL(f, FROM)).equals(readFileSync(new URL(f, TO))); } catch { return true; } });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(TO, { recursive: true });
  const old = stale();
  for (const f of old) copyFileSync(new URL(f, FROM), new URL(f, TO));
  old.push(...syncReplay(true));
  console.log(old.length ? `copied: ${old.join(', ')}` : 'nothing changed');
}
