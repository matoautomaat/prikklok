// THE PEACEFUL ONES of the Horned Kingdom at work: they forge, stir, chat, carry and sweep; look up when you come, wave once, and say something when you ask. Who and what: who.js.
//   const P = createPeople(X, beasts)     P.update(dt, room) once a picture     P.near: for the one quiet button, or null     P.dispose()          made by town.js
// Only the few nearest have a body (MOST), and far fewer than that are ever in the picture. They are not wild: no level, no fight, no count, nothing is sent or kept. While you fight, whoever is close steps back and watches.
import { BY_ID } from '../rules/species.js';
import { createNav, dice, wrap } from '../nav.js';
import { createTalk, lasts } from '../tales/talk.js';
import { PLACED } from '../../places/bull_town.js';
import { PEOPLE, atAnvil } from './who.js';
const MOST = { low: 3, medium: 5, high: 8 }, COME = { low: 30, medium: 42, high: 55 }, GO = 8, TALK = 3, { hypot, min, atan2, abs } = Math;
const KIND = { hornsmith: { size: 2.05, r: .52 }, horncook: { size: 2.15, r: .46 } };
for (const id in KIND) if (!BY_ID[id]) { const s = { ...KIND[id] }; Object.defineProperty(BY_ID, id, { value: { id, name: id, family: 'stone', rig: 'hopper', stages: [s, s] } }); } // only so that beasts.js can make them: in no list, no book, no wood

export function createPeople(X, beasts) {
  const { C, w, ui, t } = X, me = X.me, nav = createNav(C), talk = createTalk({ ui, t, w, me }), R = dice(77), most = MOST[w.tier] || 5, come = COME[w.tier] || 42, forges = PLACED.filter(p => p[0] === 'forge'); let near = null, look = 0, T = 0;
  const all = PEOPLE.map(p => { const [x, z, yaw] = p.forge !== undefined ? atAnvil(forges[p.forge]) : p.at; return { ...p, x, z, yaw, line: 0, B: null, b: null, want: false, hello: 0, next: 0, leg: 0, step: 1, rests: 0, busy: 0, fade: 0, d: 1e9 }; }), of = id => all.find(q => q.id === id);
  const fight = () => !!X.parts?.combat?.fight;

  function enter(o) {
    const K = KIND[o.kind], y = nav.floor(o.b0?.x ?? o.x, o.b0?.z ?? o.z, 7.5); if (!(y > -50)) return; const at = o.b0 || o, B = beasts.make(o.kind, 1, { hue: o.hue });
    o.b = nav.join({ tag: 'folk', x: at.x, y, z: at.z, yaw: at.yaw, r: K.r, h: K.size, walk: 1.15, run: 2.4 }); nav.put(o.b, at.x, y, at.z, at.yaw); o.B = B; B.plain = w.tier === 'low'; o.fade = 0; B.fade(0); B.place(o.b.x, o.b.y, o.b.z, o.b.yaw); B.mood('calm'); w.scene.add(B.root); o.next = R() * 1.5;
  }
  function leave(o) { if (!o.B) return; if (talk.on && o.says_) talk.hush(); o.says_ = false; o.b0 = o.path ? { x: o.b.x, z: o.b.z, yaw: o.b.yaw } : null; nav.leave(o.b); w.scene.remove(o.B.root); beasts.free(o.B); o.B = o.b = null; }
  const head = o => ({ get x() { return o.b?.x ?? o.x; }, get z() { return o.b?.z ?? o.z; }, get y() { return (o.b?.y ?? 0) + KIND[o.kind].size * 1.02; } });

  function speak(o) {
    const line = o.says[o.line++ % o.says.length], sec = lasts(t, line); o.says_ = true; o.busy = sec; o.hello = 1; nav.stop(o.b); o.B.do(o.line % 3 ? 'chat' : 'laugh'); o.next = 2.7; talk.say(head(o), line, sec).then(() => { o.says_ = false; });
  }
  function live(o, dt, war) {
    const { b, B } = o, d = o.d, home = hypot(b.x - o.x, b.z - o.z); o.busy = Math.max(0, o.busy - dt); o.next -= dt; B.lookAt(d < 7 ? me.x : null, me.y + 1.3, me.z);
    if (war && d < 9) { if (!b.going && d < 6.5) { const k = 2.5 / (d || 1), x = b.x + (b.x - me.x) * k, z = b.z + (b.z - me.z) * k; if (nav.free(x, b.y, z, b.r, b)) { B.do('idle'); nav.go(b, x, z, b.run); } } else if (!b.going) nav.turn(b, me.x, me.z); B.mood('worried'); return; } B.mood('calm'); // they step back and watch
    if (o.busy > 0) { nav.turn(b, me.x, me.z); if (o.next <= 0 && o.busy > 1) { B.do('chat'); o.next = 2.7; } return; }
    if (d < 5.5 && !o.hello && !o.path) { o.hello = 1; B.do('wave'); o.next = 2.6; nav.turn(b, me.x, me.z); return; } if (d > 16) o.hello = 0;
    if (b.going || B.busy) return;
    if (o.path && o.next <= 0) { if (d < 2.2) { nav.turn(b, me.x, me.z); o.next = .6; return; } // you stand in the way, or beside it
      const [x, z] = o.path[o.leg]; if (hypot(b.x - x, b.z - z) > 1.1) { if (++o.tries > 4) { o.tries = 0; } else { nav.go(b, x, z, b.walk); return; } } o.tries = 0; const stand = o.rest?.includes(o.leg) && !o.stood; if (stand) { o.stood = true; B.do(R() < .5 ? 'look' : 'nod'); o.next = 5 + R() * 5; return; } o.stood = false;
      if (o.leg + o.step < 0 || o.leg + o.step >= o.path.length) o.step = -o.step; o.leg += o.step; return; }
    if (o.path) return; if (home > .5) { nav.go(b, o.x, o.z, b.walk); return; } const pal = o.pals && of(o.pals); if (pal?.b) nav.turn(b, pal.b.x, pal.b.z); else nav.turn(b, b.x + Math.sin(o.yaw) * 4, b.z + Math.cos(o.yaw) * 4);
    if (o.next > 0) return; if (abs(wrap(b.yaw - (pal?.b ? atan2(pal.b.x - b.x, pal.b.z - b.z) : o.yaw))) > .5) return; // first it turns to its work
    if (o.does === 'chat') { B.do(['chat', 'nod', 'chat', 'laugh', 'look'][R() * 5 | 0]); o.next = 3 + R() * (pal ? 2.5 : 6); } else { B.do(o.does, o.does === 'hammer' && d < 22 ? { at: () => X.sound?.play?.('anvil', { vol: .32, at: [b.x, b.y + 1, b.z], reach: 18 }) } : {}); o.next = ++o.rests % 7 ? 0 : 2.5 + R() * 2; }
  }
  return {
    get near() { return near; }, all,
    update(dt, room) {
      T += dt; const war = fight(); if ((look -= dt) <= 0) { look = .4; for (const o of all) o.d = room ? 1e9 : hypot((o.b?.x ?? o.b0?.x ?? o.x) - me.x, (o.b?.z ?? o.b0?.z ?? o.z) - me.z); const l = all.filter(o => o.d < come + (o.B ? GO : 0)).sort((a, b) => a.d - (a.B ? 4 : 0) - b.d + (b.B ? 4 : 0)).slice(0, beasts.spare ? most - 1 : most); /* a patrol near: one less */ for (const o of all) o.want = l.includes(o); if (!war) for (const o of l) if (!o.B) { enter(o); break; } }
      near = null; for (const o of all) { if (!o.B) continue; const { b, B } = o; o.d = room ? 1e9 : hypot(b.x - me.x, b.z - me.z); o.fade = Math.max(0, Math.min(1, o.fade + (o.want ? (B.body ? dt : 0) : -dt) * 1.8)); if (!o.want && o.fade <= 0) { leave(o); continue; }
        live(o, dt, war); nav.move(b, dt, me); B.fade(o.fade); B.place(b.x, b.y, b.z, b.yaw); B.walk(b.v, b.w);
        if (!war && B.body && o.d < TALK && abs(me.y - b.y) < 2 && !(near && near.d < o.d) && !talk.on) near = { id: 'folk.' + o.id, d: o.d, x: b.x, z: b.z, icon: 'ask', label: t.of(['Talk', '聊聊']), name: t.of(o.name), use: () => { if (o.B) speak(o); } };
      }
      if (war && talk.on) talk.hush(); talk.update(dt);
    },
    dispose() { for (const o of all) leave(o); talk.dispose(); near = null; },
  };
}
