// ECHO ISLES: THE PARTY on the phone. Two to four friends who do the stories of the princesses together. The service decides everything (rules/crew.js): this file asks, shows
// and listens. Fetched after the first picture. What it draws: crew/face.js, what it says: crew/words.js, the list with Invite and Go to: online.js.
//   createCrew(X) { land, calm(), free(), online() } -> {
//     mates [{ who, name, land, on, color, F }]      F: that friend's figure when they are in this land (friends.js), else null
//     key, panel(mk), invite(mark, name), has(mark), second(key)     for the list and for the small button beside Wave
//     heard()                     somebody says on the line: look again          word     who just did something, for the line of the quest, a few seconds
//     deed(story, mark)           what the party did last of that step, or null: { by, name, at, mine, got }        fresh(story, mark)   by a friend, less than FRESH ago
//     unseen(story) / saw(story)  a film of a friend's step that you did not see yet
//     lead(figure)                who walks along is seen ONCE: the friend she walks with (also when your own story is somewhere else), or null when that is you. Only a friend who is near: from far away you can bring her home yourself
//     holder(id)                  the friend of the party who has this one in the arms now, or null
//     near(q, m)                  is a friend of the party within m metres of that place
//     start(base)                 a film that the party sees together begins at this moment of the service clock; 0: nobody is here to share it with
//     free()                      nothing of your own is going on: a film may begin          update()  keep()  dispose() }
// The line (Supabase, mates_list.js) only brings speed. Without it the next look, or the next answer to anything you do, brings the same.
import { QUESTS } from './rules/quests.js';
import { LAND } from './online.js';
import { carries } from './mates_guest.js';
import { recall, silenced } from './chat.js';
import { createFace } from './crew/face.js';
import { WORDS, deedOf, titleOf } from './crew/words.js';
export const COLORS = ['#1f9fd6', '#8a4fd0', '#e08a17'], EVERY = { crew: 12, alone: 45, off: 110 }, FRESH = 30_000, WORD = 12, START = 7000, HERE = 60, AWAY = 75; // HERE, AWAY: metres; who walks along is with a friend from the first, and with you again from the second. START: ms after the step, so that every phone has everything ready. Seconds between two looks: in a party, with others in the game, and while Play together is off (then only until you were told once)
const MARK = /^[0-9a-f]{12}$/, LAST = { snow: 'rise', rose: 'wake' };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function createCrew(X) {
  const { ui, root, save, store, t, land, parts, calm = () => true, free = calm, online = () => null } = X, doc = root.ownerDocument, zh = t.lang === 'zh' ? 1 : 0, box = doc.defaultView.localStorage;
  const word = (k, n = '') => WORDS[k][zh].replace('{n}', n), tell = (k, n, icon = 'friend', ms = 4200) => ui.say(word(k, n), { icon, ms }), sound = n => X.audio?.play?.(n, { vol: .6 });
  let V = { me: null, mates: [], asks: [], asked: [], behind: null, walks: null }, wait = 1.5, beat = 0, last = -9, T = 0, looking = false, dead = false, closed = false, again = false, lead_ = {}, line = null, sentAt = 0, news = null; const no = new Set(), names = new Map(), queue = []; let next = 0, clock = performance.now();
  const face = createFace({ ui, root, open: () => online()?.open() }), on = () => !!save.settings.together, figure = who => { for (const [, F] of parts.friends?.figs || []) if (F.P?.mark === who && F.o?.x != null) return F; return null; };
  // ------------------------------------------------------------ asking
  async function look() { if (looking || dead || closed || !store.state.started) return; looking = true; last = T; again = false; try { await store.do('crew', { do: 'look', land }); } catch (e) { if (['bad', 'not_now'].includes(e?.code)) dead = true; /* a service of before, or one without playing together */ } looking = false; wait = EVERY[V.mates.length ? 'crew' : on() ? 'alone' : 'off']; }
  async function ask(what, more, whom = [], lost = null) { try { const a = await store.do('crew', { do: what, land, ...more }); online()?.nudge([...new Set([...whom, ...V.mates.map(m => m.who)])]); return a; } catch (e) { if (!['gone', 'full'].includes(e?.code)) lost?.(); /* it did not come through: you can try again */ tell(['gone', 'full'].includes(e?.code) ? e.code : 'later', '', 'person'); return null; } finally { paint(); } }
  // ------------------------------------------------------------ hearing
  function take(a) {
    const had = V.mates, mates = (a.mates || []).slice().sort((p, q) => (p.who < q.who ? -1 : 1)).map((m, i) => ({ ...m, color: had.find(o => o.who === m.who)?.color })); const spare = COLORS.filter(c => !mates.some(m => m.color === c)); for (const m of mates) { m.color ??= spare.shift() ?? COLORS[0]; names.set(m.who, m.name); }
    V = { ...V, mates, behind: a.behind ?? null, walks: a.walks ?? null, ...('me' in a && { me: a.me, asks: a.asks || [], asked: a.asked || [] }) };
    if (V.ready) { for (const m of mates) if (!had.some(o => o.who === m.who) && had !== mates && !V.joining) { tell('came', m.name); sound('find'); } if (had.length && !mates.length && !V.leaving) tell('over'); } if (mates.length > had.length) again = true; /* they want to know in which land you are */ V.leaving = V.joining = false; if ('me' in a) V.ready = true;
    for (const q of V.asked) if (q.no && !no.has('no' + q.who + q.until)) { no.add('no' + q.who + q.until); if (names.has(q.who)) tell('refused', names.get(q.who), 'person'); } if (a.off && !save.told('cr.off')) { save.tell('cr.off'); tell('off', '', 'person', 9000); }
  }
  const KEY = () => 'sky.crew.' + V.me, seen = () => { if (news === null && V.me) { try { news = +box.getItem(KEY()) || 0; } catch { news = 0; } news = Math.max(news, store.now() - 36e5); } return news; }; // told once, also after the page was loaded again
  function told() { // what the party did since the last time: of a friend it is said, of yours the others are called
    const l = store.state.crew?.news || []; if (seen() === null || !V.mates.length && !l.length) return; let mine = false;
    for (const n of l) { if (n.at <= news) continue; news = n.at; try { box.setItem(KEY(), String(news)); } catch { /* private window */ } if (n.by === V.me) mine = true; else queue.push(n); } if (queue.length > 3) queue.splice(0, queue.length - 3); if (mine) online()?.nudge(V.mates.map(m => m.who));
  }
  function speak(dt) { if ((next -= dt) > 0 || !queue.length || !names.size) return; const n = queue[0], l = deedOf(n.q, n.m); if (doc.hidden || root.classList.contains('is-quiet')) return; /* a film: afterwards */ queue.shift(); if (!l) return; const s = l[zh].replace('{n}', names.get(n.by) ?? '?'), g = n.got?.crystals ? ` · +${n.got.crystals}` : ''; ui.say(s + g, { icon: n.got ? 'crystal' : 'friend', ms: 4200 }); line = { s, until: T + WORD }; sound('pick'); next = 3.2; }
  recall(doc.defaultView); // whom you silenced: the chat itself may come later, or never
  const win = doc.defaultView, back = () => { if (!doc.hidden) again = true; }; win.addEventListener('online', back); doc.addEventListener('visibilitychange', back); // the line is back, or you are
  const off = store.on((s, what) => { if (closed) return; const a = what.answer; if (a && 'mates' in a) take(a); if (a) { told(); paint(); } });
  // ------------------------------------------------------------ showing
  function tick() { const real = performance.now(), dt = Math.min(5, (real - clock) / 1000); clock = real; /* by the real clock: on a slow phone the time of the game runs behind */ T += dt; if ((wait -= dt) <= 0 || again && T - last > 1.2) { if (!doc.hidden && (on() || V.mates.length || !save.told('cr.off'))) { if (again || V.mates.length || !on() || !V.ready || online()?.rows().length) look(); else wait = 5; } } return dt; }
  const landOf = l => LAND[l]?.[zh] ?? '', text = m => (m.on ? landOf(m.land) : word('away'));
  async function join(q, yes) { const k = q.who + q.until; no.add(k); paint(); if (!yes) { ask('no', { who: q.who }, [q.who]); return; } V.joining = true; sound('tap'); const a = await ask('join', { who: q.who }, [q.who], () => no.delete(k)); V.joining = false; if (a) { tell('joined', q.name); sound('find'); } }
  async function caught(b, yes) { const k = 'c' + b.q + b.who; no.add(k); paint(); const a = await ask('catch', { story: b.q, yes }, [], yes ? () => no.delete(k) : null); if (a?.caught) tell('caught'); }
  function paint() {
    if (closed) return; face.line(V.mates.map(m => ({ color: m.color, name: m.name, text: text(m), off: !m.on }))); const now = store.now(), q = V.asks.find(q => q.until > now && !no.has(q.who + q.until) && !silenced(q.who) /* and the other never hears that */), b = V.behind, may = calm();
    if (q && may) face.card({ key: q.who + q.until, title: word('card', q.name), sub: word('why'), yes: word('join'), no: word('no'), answer: yes => join(q, yes) });
    else if (!q && b && may && !no.has('c' + b.q + b.who) && !queue.length) { const s = titleOf(b.q, QUESTS); face.card({ key: 'c' + b.q + b.who, title: word('catch', names.get(b.who) ?? '?'), sub: (s ? s[zh] + (zh ? '。' : '. ') : '') + word('catch2'), yes: word('yes'), no: word('own'), answer: yes => caught(b, yes) }); } else if (!may || !q) face.card(null);
  }
  async function invite(who, name) { names.set(who, name); sound('tap'); const a = await ask('ask', { who }, [who]); if (a) tell(a.deaf ? 'deaf' : 'sent', name, 'person', a.deaf ? 6500 : 3600); }
  const asked = who => V.asked.find(q => q.who === who && q.until > store.now()) ?? null, has = who => V.mates.some(m => m.who === who), can = who => !dead && V.ready && on() && MARK.test(who || '') && who !== V.me && !has(who) && V.mates.length < 3;
  const R = {
    get mates() { return V.mates.map(m => ({ ...m, F: figure(m.who) })); }, get view() { return V; }, get face() { return face; }, get word() { return line && line.until > T ? line.s : ''; }, has, heard() { again = true; },
    get key() { return JSON.stringify([V.ready, V.mates.map(m => [m.who, m.land, m.on, !!figure(m.who)]), V.asked.map(q => [q.who, !!q.no])]); },
    invite: (who, name) => (can(who) ? { label: word(asked(who)?.no ? 'no' : asked(who) ? 'asked' : 'invite'), off: !!asked(who), use: () => invite(who, name) } : null),
    second(key) { const m = /^(?:wave|back)\.(.+)$/.exec(key || ''), F = m && parts.friends?.figs.get(m[1]), who = F?.P.mark; return F && can(who) && !asked(who) ? { icon: 'friend', label: word('invite'), use: () => invite(who, F.P.name) } : null; },
    panel(mk, go) { // at the top of the list of who is online
      if (!V.mates.length) return []; const h = mk('p'); h.append(mk('b', '', word('party'))); const E = [h];
      for (const m of V.mates) { const e = mk('div', 'on-row cr-row'), i = mk('i', 'cr-dot'), s = mk('span'), F = figure(m.who); i.style.background = m.color; s.append(mk('b', '', m.name), mk('small', '', text(m))); e.append(i, s); if (go && m.on && LAND[m.land] && (m.land !== land || F)) { const b = mk('button', 'on-go', word('go', m.name)); b.onclick = () => go({ here: m.land, F, name: m.name }); e.append(b); } E.push(e); }
      const b = mk('button', 'cr-leave', word('leave')); b.onclick = async () => { const l = V.mates.map(m => m.who); V.leaving = true; if (await ask('leave', {}, l)) tell('left', '', 'person'); }; E.push(b); return E;
    },
    deed(q, m) { const n = (store.state.crew?.news || []).findLast(n => n.q === q && n.m === m); return n ? { ...n, own: n.by === V.me, name: names.get(n.by) ?? '?' } : null; },
    fresh(q, m = LAST[q]) { const n = R.deed(q, m); return !!n && !n.own && !!n.mine && store.now() - n.at < FRESH; },
    unseen(q) { const n = R.deed(q, LAST[q]); return !!n && !n.own && !!n.mine && !save.told(`cr.${q}.${n.at.toString(36)}`); }, saw(q) { if (R.unseen(q)) save.tell(`cr.${q}.${R.deed(q, LAST[q]).at.toString(36)}`); }, film: word('film'), waits: word('waits'),
    lead: k => lead_[k] ?? null, holder(id) { for (const m of V.mates) { const F = figure(m.who); if (F && carries(F.P) === id) return F; /* however far: else she is there twice */ } return null; },
    near: (q, m = HERE) => V.mates.some(o => { const F = figure(o.who); return !!F && Math.hypot(F.o.x - q.x, F.o.z - q.z) < m; }), start: (base, q) => (base && store.now() - base < 25_000 && R.near(q) ? base + START : 0), free: () => free() && !closed,
    keep() { if (!closed) tick(); }, // the book is open, or the picture rests: you are still playing, and the service hears it (rules/crew.js, GONE)
    update() {
      if (closed) return; const dt = tick(); speak(dt);
      if ((beat -= dt) > 0) return; beat = .4; paint(); face.place(); for (const [, F] of parts.friends?.figs || []) F.tint = V.mates.find(m => m.who === F.P?.mark)?.color || null;
      for (const k of ['e', 'b']) { const l = V.walks?.[k] ? [{ who: V.me, v: V.walks[k] }] : []; for (const m of V.mates) if (m.walks?.[k]) { const F = figure(m.who); if (F && dist(F.o, X.me) < (lead_[k] === F ? AWAY : HERE)) l.push({ who: m.who, v: m.walks[k], F }); } l.sort((a, b) => b.v - a.v || (a.who < b.who ? -1 : 1)); lead_[k] = l[0]?.F ?? null; }
    },
    dispose() { if (closed) return; closed = true; off(); win.removeEventListener('online', back); doc.removeEventListener('visibilitychange', back); face.dispose(); for (const [, F] of parts.friends?.figs || []) F.tint = null; },
  }; return R;
}
