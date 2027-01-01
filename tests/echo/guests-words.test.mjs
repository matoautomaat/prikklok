// GUESTS: no text that somebody from outside can meet in the game speaks of a shift, a colleague, a manager or the staff app.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { LINES, BYES, WORK } from '../../web/sky/echo/small/lines.js'; import { createWords, linesFor } from '../../web/sky/echo/small/what.js'; import { GAME, WORDS } from '../../web/play/words.js'; import { LIMITS } from '../../supabase/functions/echo/guests.js';
const WEB = new URL('../../web/', import.meta.url), read = f => readFileSync(new URL(f, WEB), 'utf8');
const EN = /\bshifts?\b(?! (with|\+|slides|加|滑行))|\bcolleagues?\b|\bco-?workers?\b|\bmanagers?\b|\bstaff\b|\bemployees?\b|\broster\b|\bpayslip|\bwages?\b|\bsalary\b|\bat work\b|\bthe app\b|\bprikklok\b/i, ZH = /同事|主管|经理|员工|老板|店长|排班|轮班|值班|早班|晚班|上班|下班|加班|工资|打卡|返回应用/;
const bad = (en, zh) => EN.test(en) || ZH.test(zh);

test('small talk: a guest never hears a line about the shift, colleagues or the restaurant as work; a colleague still hears them all', () => {
  const g = linesFor(true); assert.ok(WORK.size >= 12 && g.length === LINES.length - WORK.size && g.length >= 100); assert.equal(linesFor(false), LINES);
  for (const q of [...g.flatMap(r => r.slice(1)), ...BYES]) { assert.ok(!bad(...q), q.join(' ')); assert.ok(!/the restaurant|the team|plates|the kitchen still/i.test(q[0]) && !/今天店里|干活的时候/.test(q[1]) || /Broken plates/.test(q[0]), q.join(' ')); }
  for (const r of LINES) if (r.slice(1).some(q => bad(...q))) assert.ok(WORK.has(r), r[1][0]);
  for (const tags of ['', 'cook busy', 'guard', 'kid', 'old', 'guest', 'sweet', 'fisher']) { const W = createWords({ guest: true }), now = W.now({ hour: .4, weather: 'clear', land: 'camp' }, tags); for (let i = 0; i < 400; i++) { const r = W.pick(now); assert.ok(r && !WORK.has(r)); } }
  assert.match(read('sky/main.js'), /k === 'small' \? \{ land: key, guest: !!me\.guest,/); assert.match(read('sky/echo/small/talk.js'), /createWords\(\{ rand, guest \}\)/); assert.match(read('play/play.js'), /me: \{ id, guest: true \}/);
});
test('every other text of the game: signs, quests, rooms, hints, chat. What speaks of the staff app has a text of its own for guests', () => {
  const STR = String.raw`'((?:\\.|[^'\\\n])*)'|"((?:\\.|[^"\\\n])*)"`, PAIR = new RegExp(String.raw`(?:(?:'([\w.]+)'|\b([\w.]+)): ?\[)?(?:${STR}) ?[,:] ?(?:${STR})`, 'g'); let n = 0; const wrong = [];
  for (const f of readdirSync(new URL('sky/', WEB), { recursive: true }).map(String).filter(f => f.endsWith('.js') && f !== 'early.js')) {
    if (f === 'echo/invite.js' || f === 'echo/small/lines.js') continue; // only the owner sees the first; the second is above
    for (const m of read('sky/' + f).matchAll(PAIR)) { const key = m[1] ?? m[2], en = m[3] ?? m[4], zh = m[5] ?? m[6]; if (!/[\u4e00-\u9fff]/.test(en + zh)) continue; n++; if ((bad(en, zh) || bad(zh, en)) /* zh ? '…' : '…' has the Chinese first */ && !(f === 'texts.js' && GAME[key]) && !/^([Ss]taff|Old staff|Staff or book|With a staff or book .*)$/.test(en)) wrong.push(f + ': ' + en); } // a staff is also a weapon
  }
  assert.ok(n > 1500, 'found ' + n); assert.deepEqual(wrong, []);
  for (const q of [...Object.values(GAME), ...Object.values(WORDS)]) assert.ok(!bad(...q), q.join(' '));
});
test('the days a guest reads are the days of the service', () => { for (const i of [0, 1]) { assert.ok(WORDS.keptWhat[i].includes(String(LIMITS.unused)) && WORDS.keptWhat[i].includes(String(LIMITS.emptied))); } });
