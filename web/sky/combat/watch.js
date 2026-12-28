// WATCH: together at a giant you may come back once. After your second fall you watch how your friends go on (the owner, 28-12). Alone nothing changes.
// The service keeps the count (echo/rules/watch.js, FALLS); here is what you see of it, and whether a battle still goes on: only the pages know that.
//   const V = createWatch({ root, zh, C, cam, me, friends, tickets, joint, spot, own, talk, sound })
//     friends() -> parts.friends     spot(id) -> { x, y, z, yaw } its own place     own() -> the id of the giant you fight now     talk(text, icon): one line
//   V.must(id) -> true: this player has to watch this giant now. The one question for every way into a fight (outside: parts.combat.mustWatch(id))
//   V.fell(id) -> { n, by } you fell beside friends, for the nth time; by: the ticket of one of them. null: you were alone with it, and it is over as always
//   V.told(id, n)  the service says how often you fell (after a reload)     V.over(id) -> true: nobody fights it any more; goes along with the question for a ticket
//   V.sign(near) -> the giant you can go and watch, for the button          V.begin(id, F): F the fight you lost, for how you kneel     V.leave()     V.next()     V.won(id): you beat it
//   V.step(dt, id)  once a picture, id: the giant you are near              V.frame(dt, L)  the lens, while V.on      V.pose(X)     V.lost
import { FALLS } from '../echo/rules/watch.js';
import { turn } from '../camera.js';
import { Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';

export { FALLS };
export const QUIET = 10, OUT = 2, NEW = 30, HEARD = 12; // HEARD: the line to the friends is up for so long (they say every four seconds that they fight), then QUIET is enough for a new page too.
// NEW: this page was just opened and has not heard of any friend yet, that takes a while; seconds without anybody who fights: then the battle is over. OUT: everybody has fallen twice or has gone, nobody can come back
const SEEN = 3.2, LINE = { once: ['One more chance. After that you watch.', '还有一次机会，之后就只能观战。'], on: ['You are watching. {n} fights on.', '你在观战，{n}还在战斗。'], wait: ['You are watching. {n} is on the way back.', '你在观战，{n}正在赶回来。'], over: ['This battle is over. You can start a new one.', '这场战斗结束了，可以重新开始。'], leave: ['Leave', '离开'], next: ['Next friend', '下一位'] };
export const lineOf = (k, zh, n = '') => LINE[k][zh ? 1 : 0].replace('{n}', n);

const CSS = `.wa{position:absolute;inset:0;z-index:6;pointer-events:none;color:#fff6e4;display:none}.rt-watch .wa{display:block}
.wa p{position:absolute;left:50%;top:max(14px,env(safe-area-inset-top));transform:translateX(-50%);margin:0;max-width:min(78%,30em);padding:7px 15px;border-radius:17px;background:#141a2ab8;font:600 15px/1.35 var(--sans,system-ui,sans-serif);text-align:center;text-wrap:balance}
.wa div{position:absolute;left:0;right:0;bottom:max(16px,calc(env(safe-area-inset-bottom) + 8px));display:flex;gap:12px;justify-content:center}
.wa button{pointer-events:auto;min-width:92px;min-height:44px;padding:0 18px;border:1px solid #fff4;border-radius:22px;background:#141a2ac9;color:inherit;font:600 15px/1 var(--sans,system-ui,sans-serif);touch-action:manipulation}@media(orientation:portrait){.wa p{left:calc(50% + 22px);max-width:calc(100% - 206px)}}.wa button:active{background:#33405e}.wa button[hidden]{display:none}
.rt-watch .sky-wish,.rt-watch .rt-diamond,.rt-watch .sky-btns,.rt-watch .sky-pad,.rt-watch .sky-hint,.rt-watch .sky-act,.rt-watch .sky-turn,.rt-watch .rt-journey,.rt-watch .rt-hint,.rt-watch .sky-tb{display:none!important}.rt-film .wa,.rt-watch .rt-field{display:none}@media(orientation:landscape){.rt-watch .sky-say{left:50%!important;bottom:calc(max(16px,env(safe-area-inset-bottom) + 8px) + 60px)!important}}`; // the last rule: a line of the game stands above the buttons, not on them

export function createWatch({ root, zh = false, C, cam, me, friends = () => null, tickets = null, joint = null, spot = () => null, own = () => null, talk = () => {}, sound = () => {}, doc = globalThis.document }) {
  const all = new Map(), $ = {}; let line = 0, on = null; // all: giant -> { n, q: seconds without a friend who fights, by, seen: friend -> { n: how often he fell, name, live }, over }
  const pack = () => friends()?.pack, folk = () => friends()?.folk || [], fight = id => (pack()?.of(id) || []).filter(q => !q.done);
  const at = id => { let b = all.get(id); if (!b) all.set(id, b = { n: 0, q: 0, by: '', seen: new Map(), over: false }); return b; };
  const here = who => folk().some(f => f.id === who), limit = b => !b.seen.size ? (line >= HEARD ? QUIET : NEW) : ([...b.seen].some(([who, s]) => s.live || s.n < FALLS && here(who)) ? QUIET : OUT); // can one of them still come back?
  const beside = (id, b) => b.seen.size > 0 && b.q < limit(b);
  const clean = (id, b) => { const had = b.n; b.n = 0; b.by = ''; b.seen.clear(); joint?.forget(id); if (had) tickets?.again?.(id); return had; };

  function build() {
    if ($.el || !doc) return; $.el = doc.createElement('div'); $.el.className = 'wa'; $.el.innerHTML = '<p aria-live="polite"></p><div><button type="button"></button><button type="button"></button></div>'; const css = doc.createElement('style'); css.textContent = CSS; $.el.append(css);
    $.p = $.el.querySelector('p'); [$.next, $.leave] = $.el.querySelectorAll('button'); $.next.textContent = lineOf('next', zh); $.leave.textContent = lineOf('leave', zh); $.next.addEventListener('click', e => { e.stopPropagation(); next(); }); $.leave.addEventListener('click', e => { e.stopPropagation(); leave(); }); root.append($.el);
  }
  const key = e => { if (!on || e.repeat) return; if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); leave(); } else if (e.code === 'Tab' || e.code === 'KeyE') { e.preventDefault(); next(); } };
  // What stands between the lens and who fights on opens, as in your own fight, and nothing else: not round you, who sit at the edge
  const eye = new Vector3(), clearance = (camera, hole, size) => { if (!on) return null; eye.set(on.x, on.y + 1, on.z); const d = eye.distanceTo(camera.position); eye.project(camera); hole.set((eye.x + 1) * .5 * size.x, (eye.y + 1) * .5 * size.y, Math.abs(eye.z) < 1 ? size.y * .5 * camera.projectionMatrix.elements[5] / Math.max(1, d) * 1.15 : .01, d - 1.1); return null; };
  function begin(id, F = null) {
    if (on || !must(id)) return false; build(); on = { id, F, who: null, turned: false, name: '', x: me.x, y: me.y, z: me.z, foe: null, end: 0, calm: 0, view: { dist: 10, up: 1.6, calm: true, clearance } }; me.vx = me.vz = 0; cam.near = null; root.classList.add('rt-watch'); doc?.defaultView?.addEventListener('keydown', key, true); pick(); return true;
  }
  function leave() { if (!on) return false; on = null; root.classList.remove('rt-watch'); doc?.defaultView?.removeEventListener('keydown', key, true); cam.view = null; cam.glide?.(.7); return true; }
  const pick = () => { const l = fight(on.id), q = l.find(q => q.who === on.who) || l[0]; if (q) { if (on.who !== q.who) { on.who = q.who; on.turned = false; cam.glide?.(.5); } on.name = q.name; } else on.name ||= [...all.get(on.id).seen.values()].find(s => s.n < FALLS)?.name || ''; };
  function next() { if (!on) return; const l = fight(on.id); if (l.length < 2) return; on.who = l[(l.findIndex(q => q.who === on.who) + 1) % l.length].who; on.turned = false; on.name = l.find(q => q.who === on.who).name; cam.glide?.(.5); sound(); }
  const must = id => (all.get(id)?.n || 0) >= FALLS;

  function step(dt, near = null) {
    line = friends()?.state === 'on' ? line + dt : 0; if (near) at(near); const mine = own(); for (const id of new Set([...pack()?.parts.values() || []].map(q => q.id))) at(id);
    for (const [id, b] of all) {
      const won = pack()?.fallen?.get(id); if (won) { pack().fallen.delete(id); joint?.late(id, won.hunt, true); b.n = 0; b.seen.clear(); b.by = ''; b.q = NEW; b.over = true; /* the service may not know it yet, and says once more that you have to watch */ tickets?.again?.(id); if (on?.id === id && !on.end) on.end = SEEN; continue; } // a friend beat it: it is down for you too, and who struck it is paid
      const l = fight(id); if (!l.length && b.by && !b.q) joint?.late(id, b.by); /* he stopped and the last word did not come: was it a win, then with this ticket */ for (const [who, s] of b.seen) if (s.live && !l.some(q => q.who === who)) { s.live = false; s.n++; } // he fell, or he left
      for (const q of l) { const s = b.seen.get(q.who); if (s) s.live = true; else b.seen.set(q.who, { n: 0, name: q.name, live: true }); if (q.hunt) b.by = q.hunt; }
      if (l.length) { b.q = 0; b.over = false; } else if (!b.n && !b.seen.size) { b.q = 0; continue; } /* a page that just opened has seen nothing and says nothing about it */ else b.q += dt;
      if (mine === id || l.length || b.over || b.q < limit(b)) continue; // you still fight it yourself, or somebody may come back
      b.over = true; const had = clean(id, b); if (on?.id === id && !on.end) { leave(); if (had) talk(lineOf('over', zh), 'heart'); }
    }
    if (on?.end && (on.end -= dt) <= 0) leave();
  }

  function frame(dt, L = {}) {
    if (!on) return; pick(); const f = folk().find(q => q.id === on.who), l = fight(on.id), s = spot(on.id); if (f) { on.x = f.x; on.y = f.y; on.z = f.z; if (f.foe) on.foe = f.foe; } const g = on.foe || s;
    const text = on.end || !on.name ? '' : lineOf(l.length ? 'on' : 'wait', zh, on.name); if ($.p && $.said !== text) { $.p.textContent = $.said = text; $.p.style.visibility = text ? '' : 'hidden'; } if ($.next && $.next.hidden !== l.length < 2) $.next.hidden = l.length < 2;
    // Over the shoulder of who fights on, with the giant behind it. Your thumb turns it, and then it waits a moment
    on.calm = L.lookX || L.lookY ? 1.6 : Math.max(0, on.calm - dt); const d = g ? Math.hypot(g.x - on.x, g.z - on.z) : 0;
    if (g && d > 1.5 && (!on.turned || on.foe && !on.sure)) { on.turned = true; on.sure = !!on.foe; cam.yaw = Math.atan2(g.x - on.x, g.z - on.z); cam.pitch = .3; } else if (g && !on.calm && d > 1.5) { cam.yaw = turn(cam.yaw + turn(Math.atan2(g.x - on.x, g.z - on.z) - cam.yaw) * (1 - Math.exp(-2.2 * dt))); cam.pitch += (.3 - cam.pitch) * (1 - Math.exp(-2 * dt)); }
    on.view.dist = 9 + Math.min(8, d * .4); cam.view = on.view; const walls = cam.walls; if (!C.under) cam.walls = null; cam.follow({ x: on.x, y: on.y, z: on.z, vx: 0, vz: 0, ground: true }, dt, { C, still: true, lookX: L.lookX || 0, lookY: L.lookY || 0, zoom: L.zoom || 0 }); cam.walls = walls;
  }
  return {
    must, begin, leave, next, step, frame, over: id => !!all.get(id)?.over, get on() { return on?.id || null; }, get who() { return on?.who || null; },
    fell(id) { const b = all.get(id); if (!b || !beside(id, b) || !b.by) return null; b.n++; return { n: b.n, by: b.by }; },
    told(id, n) { const b = at(id); if (!b.over && n > b.n) { b.n = n; b.q = 0; } },
    won(id) { const b = all.get(id); if (b) { b.over = true; clean(id, b); } },
    sign(near) { return !on && near && must(near) && fight(near).length > 0; },
    get lost() { return on?.F || null; }, pose(X) { if (on && !on.F) X.anim = 'sad'; }, // out of strength, on one knee: the picture of the fight you lost (view_pose.js); after a reload there is none
    dispose() { leave(); $.el?.remove(); all.clear(); },
  };
}
