// The Uninvited with a thumb, in the real page, behind the real rules: node tests/play/uninvited_play.mjs <game address> <pictures> steps=win,lose,two [size=844x390 lang=en, as snow_play.mjs]
// First: NODE_PATH=$(npm root -g) node tests/play/snow_serve.mjs <root of a checkout> <port>
// win: fought to the end by a strong hero, nothing forced; the service plays it again and turns the step   lose: a weak one falls, she mends, you may try again   two: a friend joins, falls, joins again; both see her kneel
import fs from 'node:fs'; import path from 'node:path'; import * as G from './snow_play.mjs';
const { O, see, carry, press, until, wait, S, api, up, go } = G, M = 60_000, ROOT = process.cwd(), only = O.steps.split(',').filter(Boolean);
const now = async () => (await api('/now')).now, state = async (who = O.me) => (await api('/state?me=' + who)).tales?.rose || null, calls = async a => (await api('/log')).filter(l => l.action === a);
const put = async (who = O.me) => { const t = await now(); return api('/state?me=' + who, { tales: { thorn: 3, rose: { n: 0, s: 4, c: 31, m: 1, t0: t - 40 * M, d0: t - 20 * M, until: 0, base: 0 } } }); };
const open = async () => { const q = await G.open('haunt'); await until(() => S(() => !!window.__sky?.parts?.rose?.conductor?.her), 260); await wait(1500); return q; };
const R = () => S(() => { const d = __sky, r = d.parts.rose.conductor, B = r.parts.boss, F = d.parts.combat?.fight; return { s: d.store.state.tales.rose?.s, near: r.near?.id ?? null, y: +d.p.y.toFixed(1), she: B?.body?.what ?? null, on: !!B?.fighting, chair: B?.chair?.up ?? null, fight: F ? { r: F.result, hp: Math.round(F.primary?.hp ?? 0), ph: F.primary?.phase, me: Math.round(F.hero?.hp ?? 0) } : null, scene: r.scene, film: !!r.film, line: document.querySelector('.qu-line')?.innerText ?? null }; });
const face = async (x = 0) => { await carry(x, -99, Math.PI, 74.1); await wait(2500); };
// a fight stops after ten seconds without a hand on the glass, so the pilot takes over in the page before anything else (a picture takes long here)
const begin = async (go = true) => { const q = await press(/Step closer|走近/, 30); if (go) { await G.page.evaluate(G.PILOT); await S(() => { window.__pilot.fight = true; }); } await until(async () => (await R()).fight, 40); return q?.s; };
async function step(name, f, most) {
  if (!only.includes(name)) return; const t = Date.now(); let r; try { r = await Promise.race([f(), new Promise((_, no) => setTimeout(() => no(new Error('took longer than ' + most + ' s')), most * 1000))]); } catch (e) { r = { ok: false, why: e.stack.slice(0, 400) }; }
  const o = { step: name, ok: r?.ok !== false, s: Math.round((Date.now() - t) / 1000), ...r, rose: await state().catch(() => null) }; fs.writeFileSync(path.join(G.OUT, name + '.json'), JSON.stringify(o, null, 1)); console.log((o.ok ? 'OK   ' : 'BAD  ') + name, JSON.stringify(o)); if (!o.ok) await see(name + '_BAD').catch(() => {});
}
await step('win', async () => {
  await put(); await G.strong(ROOT); await open(); await face(); await see('before'); const b = await begin(), f = await G.fight(700); await see('won'); await wait(2500); await see('kneels'); const a = await R();
  const counted = await until(async () => (await state()).s === 5, 40), woke = await until(async () => (await R()).y < 20, 40); await wait(2500); await see('beside_elowen'); return { ok: !!counted && !!woke, b, f, a, counted: !!counted, woke: !!woke, end: (await calls('huntEnd')).at(-1), q: await R() };
}, 1500);
await step('lose', async () => { await put(); await open(); await face(); const b = await begin(false); const r = await until(async () => { await G.tap(420, 60); const q = await R(); return (!q.fight || q.fight.r) && q; }, 400); await see('lost'); await wait(9000); await see('after_lost'); const q = await R(), again = await press(/Step closer|走近/, 30); return { ok: q.s === 4 && !!again, b, r, q, again: again?.s, end: (await calls('huntEnd')).at(-1) }; }, 800);
// two players, both fight for themselves; b's fall is the one thing that is helped (his own life is put at 1), what counts is fought
const hands = on => S(on ? () => { window.__pilot.fight = true; } : () => { window.__pilot.fight = false; });
await step('two', async () => {
  const A = O.me, out = {}; for (const who of [A, 'b']) { await api('/state?me=' + who); await put(who); await G.strong(ROOT, who); }
  const ready = async x => { await open(); await G.together(); await open(); await face(x); await G.page.evaluate(G.PILOT); await S(() => { setInterval(() => { document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 77, pointerType: 'touch', clientX: 420, clientY: 60 })); document.body.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 77, pointerType: 'touch', clientX: 420, clientY: 60 })); }, 2500); }); };
  await ready(-1.5); await G.seat('b'); await ready(1.5); out.met = !!await until(() => S(() => (__sky.parts.friends?.figs?.size | 0) > 0), 90);
  await G.seat(A); out.first = await R(); for (let i = 0; i < 3 && !out.a; i++) { out.tries = [...out.tries || [], (await press(/Step closer|走近/, 40))?.s ?? null]; await hands(true); out.a = !!await until(async () => (await R()).fight, 45); if (!out.a) { await see('a_not_yet'); await hands(false); } } console.log(JSON.stringify(out)); if (!out.a) return { ok: false, out, q: await R() };
  await G.seat('b'); const j = await press(/Join in|一起打/, 60); out.join = j?.s ?? null; await hands(true); out.b = !!await until(async () => (await R()).fight, 40); await see('b_together'); if (!out.b) return { ok: false, out, q: await R() };
  await S(() => { __sky.parts.combat.fight.hero.hp = 1; window.__pilot.fight = false; }); out.fell = !!await until(async () => { const q = await R(); return !q.fight || q.fight.r === 'lose'; }, 90); await wait(4000); await see('b_fell');
  const k = await press(/Join in|一起打/, 90); out.again = k?.s ?? null; await hands(true); await until(async () => (await R()).fight, 40); await see('b_again');
  const seen = {}, kneels = async who => { await G.seat(who); const q = await R(); if (q.she === 'kneel' && !seen[who]) { seen[who] = q; await see(who + '_kneels'); } return q; }, t = Date.now(); let a, z; while (Date.now() - t < 700000) { a = await kneels(A); z = await kneels('b'); if (a.s === 5 && a.y < 20 && z.s === 5 && z.y < 20) break; await wait(150); }
  await G.seat(A); await see('a_end'); await G.seat('b'); await see('b_end'); out.ends = (await calls('huntEnd')).slice(-4).map(l => [l.who, l.st, l.how, l.won]); return { ok: a.s === 5 && z.s === 5 && !!out.again, out, a, z, seen: Object.keys(seen) };
}, 1700);
await G.close(); process.exit(0);
