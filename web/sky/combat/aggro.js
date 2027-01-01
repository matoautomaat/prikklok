// Who attacks first, in the open world and only on this phone: a red one that sees you stops, looks and shows its sign, and only then it
// comes. Walk away in time and nothing has happened. The fight itself begins in integration.js, when this says who stands near enough.
//   const aggro = createAggro({ C, p, wilds, land, hero, sees, say })
//   aggro.update(dt, may, armed) -> the animal that is near enough to begin, or null     armed(o): its ticket is here
//   aggro.mood(o) -> 'red' | 'yellow'   what the mark shows now     aggro.calm(seconds, home)   nobody (or nobody of that home) attacks for a while
//   aggro.home(o)                       after a fight: it runs back to where it lives
import { moodOf } from '../echo/rules/mood.js';
import { BY_ID } from '../echo/rules/species.js';
import { act, drop, gaze, plan, live } from '../echo/nav.js';
import { notice as startle, threat } from './view_moves.js'; // MOVES
import { ALARM, LOOK, attend, senses, warn } from './notice.js'; // NOTICE

export const REST = { lost: 60, won: 6, enter: 10, fled: 20, away: 6 }; // seconds without red ones. fled: the home you ran from; away: all the others, so you can breathe before the next pack comes
const NOTICE = { ember: 5, crags: 5, moon: 5.4, crown: 5.4, rime: 5.4 }, ELSE = 4.6; // metres (the owner, 26-12: only when you come close)
export const SIGN = .8, BEGIN = 3.2, LOST = { you: 9, home: 14, time: 4 };
export const STRAY = 15.5, strayed = o => !!o.b && !!o.home && Math.hypot(o.b.x - o.home.x, o.b.z - o.home.z) > STRAY; // you ran, and it came along so far that no fight can begin here (REACH.home in profile_open.js): your weapon does not point at it, and it goes back first
export const noticeOf = o => BY_ID[o.wild.species]?.sees /* ONLY TO FIGHT: each in its own way */ ?? (o.wild.statue ? 2.8 /* CASTLE: a statue, until you stand before it */ : o.pose === 'sleep' ? 2.2 : NOTICE[o.wild.area] ?? ELSE);
export const paceOf = b => Math.max(2.6, Math.min(4.6, (b.run || 4) * .8));

export function createAggro({ C, p, wilds, hero, sees, say = () => {}, lets = () => false }) {
  const quiet = new Map(); let rest = REST.enter, clock = 0;
  const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const still = o => rest > 0 || (quiet.get(o.home.id) || 0) > clock;
  const own = o => lets(o) ? 'yellow' : moodOf(o.wild, o.home, hero(), C.start); // what it is, also while it is calm for a moment
  const mood = o => still(o) ? 'yellow' : own(o);
  const fit = o => o.B && !o.out && !o.bye && !o.gift && o.here && !o.inCombat && !(o.young > 0) /* RESPAWN: back only just now */ && !(o.held && !o.anger && !o.alarm?.till) && o.fade > .45 && !(o.come > 0);
  const calm = o => { o.alarm = null; o.held = false; }; // NOTICE
  const loose = o => { if (o.B?.what === 'notice') o.B.do('idle'); }; // MOVES
  const let_go = o => { loose(o); o.anger = null; o.eye = 0; o.held = false; o.told = 1; o.next = 1.5; drop(o); wilds()?.nav?.stop(o.b); };
  function back(o) { loose(o); // it gives up: home at an easy run, and it forgets you
    if (!o.b) return;
    drop(o); o.held = true; o.anger = { k: 'home', t: 0 }; wilds()?.nav?.go(o.b, o.home.x, o.home.z, Math.min(4, o.b.run * .7));
  }
  function notice(o) {
    wilds().hold(o.wild.id, true); o.anger = { k: 'see', t: 0 };
    const slept = !!o.pose; if (slept) act(o, 'wake'); plan(o, 'turn', p.x, 0, p.z, .6); o.B.mood?.('keen'); if (!slept) startle(o.B); say(o, 'notice'); // MOVES: up with everything, then low and ready
    warn(o, wilds().list.values(), clock, fit, sees); // NOTICE
  }
  function update(dt, may, armed = () => true) {
    clock += dt; if (may || rest < REST.enter) rest = Math.max(0, rest - dt);
    const W = wilds(); let ready = null, near = Infinity;
    if (!W) return null;
    for (const o of W.list.values()) {
      if (!fit(o)) { if (o.alarm) o.alarm = null; if (o.anger && !o.inCombat) { o.anger = null; o.held = false; } continue; }
      const b = o.b, d = flat(b, p), a = o.anger;
      if (!a) {
        if (strayed(o) && !o.alarm?.till) { back(o); continue; } // TOGETHER: a friend drew it away and let it go; on your phone it was put down where his fight ended (mates_foes.js), and it goes home here too
        // NOTICE: a neighbour has seen you. It gets up, turns its whole body and looks; a red one then comes by itself.
        const q = o.alarm;
        if (q && !may) { if (q.till) calm(o); else o.alarm = null; }
        else if (q && clock >= q.at) {
          if (mood(o) === 'red' && d < noticeOf(o) + 1.5 && Math.abs((b.base ?? b.y) - p.y) < 2.5 && sees(p, b)) { calm(o); notice(o); continue; }
          if (!q.till) { q.till = clock + ALARM.stare; W.hold(o.wild.id, true); drop(o); if (o.pose) act(o, 'wake'); plan(o, 'turn', p.x, 0, p.z, .6); o.B.mood?.('keen'); say(o, 'call'); }
          gaze(o, p.x, p.y + 1.1, p.z); if (clock > q.till) { calm(o); o.next = 1; }
          continue;
        }
        const red = may && p.ground && mood(o) === 'red' /* in a jump over it nobody notices you */, range = red ? BY_ID[o.wild.species]?.hides ? noticeOf(o) /* who hides hears you on every side */ : senses(o, p, noticeOf(o)) : 0;
        attend(o, red && d < range && Math.abs((b.base ?? b.y) - p.y) < 2.5 && sees(p, b), d, range, dt);
        if (o.eye > LOOK && o.pose !== 'sleep') gaze(o, p.x, p.y + 1.1, p.z); // the head first
        if (o.eye >= 1) notice(o);
        continue;
      }
      a.t += dt;
      if (a.k === 'home') { const lost = strayed(o); if (lost && (b.stuck > 1.2 || !b.going || a.t > 9)) { let_go(o); o.out = true; /* something stands in its way: it fades here and comes back where it lives (wild.js) */ } else if (!lost && (flat(b, o.home) < o.home.r + 1.5 || a.t > 6 || !b.going)) let_go(o); continue; }
      gaze(o, p.x, p.y + 1.1, p.z);
      if (!may || mood(o) !== 'red') { back(o); continue; }
      if (a.k === 'see') {
        if (!b.going) { b.face = true; b.fx = p.x; b.fz = p.z; }
        if (d > noticeOf(o) + 2.5) { let_go(o); continue; } // you walked on: nothing happened
        if (a.t < SIGN) continue;
        if (!armed(o)) { if (a.t > 8) back(o); continue; } // no line: it looks at you and stays where it is
        a.k = 'come'; a.t = 0; drop(o); threat(o.B); say(o, 'call'); // MOVES
      }
      const level = Math.abs((b.base ?? b.y) - p.y) < 1.4; // from the ground under it, for who flies
      if (d < BEGIN && level && p.ground && sees(p, b)) { if (d < near) { near = d; ready = o; } W.nav.stop(b); continue; }
      if (d > LOST.you || flat(b, o.home) > LOST.home || a.t > LOST.time || b.stuck > 1.2) { back(o); quiet.set(o.home.id, clock + 6); continue; }
      W.nav.go(b, p.x, p.z, paceOf(b));
    }
    return ready;
  }
  return { update, mood, own, home: back,
    calm(s, home) { if (home) quiet.set(home, Math.max(quiet.get(home) || 0, clock + s)); else rest = Math.max(rest, s); },
    get resting() { return rest; },
    clear() { for (const o of wilds()?.list.values() || []) if (!o.inCombat) { if (o.anger) let_go(o); else if (o.alarm) { if (o.alarm.till) calm(o); else o.alarm = null; } } } };
}
