// WOLKENTUIN: everybody grown up in the world can be picked up, not only a princess (the owner, 29-12). Who they are comes from echo/small/who.js, how they lie in your arms from carry_pose.js and
// carry_body.js, and the lifting itself stays in carry.js. Here: who may be lifted now, a word of theirs, and their place that goes on without them.
// While you have somebody, their own land still tells them where to walk and what to do; a shadow keeps what it says (lend). So a clock, a route or a story never stops, and afterwards they walk to where the land wants them by then.
// Not: children; who performs, swims, plays or lies down; who still has a story of their own open (the hidden princesses); ghosts, suits of armour, who rides in a train.
//   const M = createLifts({ parts, me, ui, t, w, p })     M.list() for carry.js     M.said(s, what)     M.update(dt)     M.mine(f) -> f, but what it says to somebody counts
import { everybody } from './small/who.js';
import { createTalk } from './tales/talk.js';
import { bodyOf } from './carry_body.js';
const { hypot, abs } = Math;
export const LEASH = 85; // metres: the restaurant puts its people away when you are far; before that they step down
// [who (a word of who.js, or ''), English, Chinese]; written by itself in both
export const UP = [
  ['', 'Whoa! You are stronger than you look.', '哇！没想到你力气这么大。'], ['', 'Oh! Well, this is new.', '哎呀！这还是头一回呢。'], ['', 'Careful, I had a big lunch!', '小心点，我中午吃得可多了！'], ['', 'Ha! The view is lovely from up here.', '哈哈，上面的风景真不错。'], ['', 'My feet say thank you.', '我的脚说谢谢你。'], ['', 'Where are we going?', '咱们这是去哪儿呀？'],
  ['busy', 'A break? You came at the right moment.', '休息一下？你来得正是时候。'], ['busy', 'Five minutes. Then back to work!', '就五分钟啊，然后我得回去干活！'], ['cook', 'Mind the apron, it is full of flour.', '小心围裙，上面全是面粉。'], ['guard', 'Nobody has ever carried the guard before.', '从来没人抱过守卫呢。'], ['old', 'Like on my wedding day! Only then I did the carrying.', '跟我结婚那天似的！不过那天是我抱别人。'], ['old', 'Slowly, dear. These bones are older than you.', '慢点儿，孩子，我这把骨头比你年纪大。'], ['guest', 'And my dinner? Well, it can wait.', '那我的饭呢？算了，等会儿再吃。'], ['guest', 'I only asked for the bill!', '我只是想买单而已呀！'], ['guest', 'Is this on the menu too?', '这个也在菜单上吗？'], ['guest', 'Please, not past the kitchen. I get hungry again.', '别从厨房那边走，我又该饿了。'], ['cook', 'Put me down near the dumplings, please.', '麻烦把我放在饺子旁边。'], ['guard', 'Well, nobody can say I left my post by myself.', '这可不算我擅离职守啊。'], ['fisher', 'Shh, the fish are laughing at me.', '嘘，鱼都在笑我呢。'],
  ['fisher', 'Now you caught something big!', '这下你可钓到大的了！'],
];
export const OFF = [['', 'Thank you, that was fun!', '谢谢你，真好玩！'], ['', 'Solid ground again. Nice.', '又踩到地啦，真踏实。'], ['', 'I walk back from here. See you!', '我自己走回去啦，回头见！'], ['busy', 'Right, back to work.', '好了，我回去干活啦。'], ['old', 'That was better than a taxi.', '比打车还舒服。']];
export const FIGHT = [['', 'I can walk! You go!', '我自己能走！你快去！'], ['', 'Put me down, this one is yours!', '放我下来，这家伙交给你了！']], HOME = [['', 'This is far enough, my table is waiting!', '够远啦，我那桌还等着我呢！']];

let mine = 0; // above 0: carry.js speaks; otherwise it is their own land
// a figure of folk.js: what its land says goes to the shadow
const TOLD = ['set', 'play', 'look', 'fade', 'show', 'mood', 'stay'];
export function lend(a) {
  if (a.shadow) return a.shadow; const real = {}, s = { x: a.x, y: a.y, z: a.z, yaw: a.yaw, move: a.end ? a.was : a.move, speed: a.end ? 1 : a.speed, on: a.on, k: a.shown, seated: !!a.seated, face: a.look_, get gone() { return !s.on || s.k < 0.3; } }; for (const k of TOLD) real[k] = a[k];
  const note = {
    set(x, y, z, yaw) { s.x = x; s.y = y; s.z = z; if (yaw !== undefined) s.yaw = yaw; }, play(m, o) { if (!o?.once) { s.move = m; s.speed = o?.speed ?? 1; } else if (o.then) o.then(); }, look() {}, fade(k) { s.k = k; }, show(on = true) { s.on = !!on; }, mood(m) { s.face = m; }, stay(on = true) { s.seated = !!on; },
  };
  for (const k of TOLD) a[k] = (...v) => { if (mine > 0) real[k].apply(a, v); else note[k](...v); return a; };
  for (const k of ['mx', 'my', 'mz']) Object.defineProperty(a, k, { configurable: true, get: () => undefined, set() {} }); // where a tilted one is looked for (beach/people.js)
  real.stay?.call(a, false); real.show.call(a, true); real.fade.call(a, 1); s.free = () => { for (const k of TOLD) a[k] = real[k]; for (const k of ['mx', 'my', 'mz']) delete a[k]; a.shadow = null; a.look(null); a.set(s.x, s.y, s.z, s.yaw); a.stay?.(s.seated); a.mood(s.face); a.move = ''; a.play(s.move, { speed: s.speed }); a.fade(s.k); a.show(s.on); }; a.shadow = s; return s;
}

export function createLifts({ parts, me, ui, t, w, rand = Math.random }) {
  let K = null, tick = 0, l = [], T = 0, last = ''; const out = new Set();
  const pick = (rows, tags) => { const g = (tags || '').split(' '), own = rows.filter(r => r[0] && g.includes(r[0])), any = rows.filter(r => !r[0]), of = own.length && rand() < 0.65 ? own : any, free = of.filter(r => r[1] !== last), q = free.length ? free : of, r = q[Math.floor(rand() * q.length) % q.length]; last = r[1]; return [r[1], r[2]]; };
  const may = q => !q.kid && !q.lies && !q.a.taken && !/^(tale|guest|hall)$/.test(q.place) && !(q.kind === 'folk' && q.a.kind === 'princess') // those are in carry.js already
    && (!q.show || q.place === 'fair' || q.place === 'house' && !q.a.job && !q.a.rival && !q.a.things?.dish?.at || q.place === 'beach' && /busy/.test(q.tags) && !q.q?.swim && !q.q?.board && !q.q?.play) && !(q.q && (q.q.tip || q.q.lift)) && !(q.kind === 'folk' && (q.a.cradle || !q.a.K));
  const B = q => (q.place === 'village' ? parts.village?.B : q.place === 'temple' ? parts.temples?.bodies : parts.resto?.crowd?.bodies);
  function row(q) { // what carry.js wants to know of somebody
    const b = q.kind === 'body' ? B(q) : null; if (q.kind === 'body' && !b?.plant) return null; const a = b ? bodyOf(q.a, b, q.site || null) : q.a; if (a.taken) return null;
    return { id: q.key, kind: 'folk', a, name: '', tags: q.tags, place: q.place, still: true, lend() { const home = b ? a.lend() : lend(a); if (b) q.a.taken = true; out.add(a); return home; }, free() { if (b) { q.a.taken = false; a.free(); } else a.shadow?.free(); out.delete(a); } };
  }
  const M = {
    mine: f => (...v) => { mine++; try { return f(...v); } finally { mine--; } },
    list() { if (T - tick > 0.25) { tick = T; l = []; for (const q of everybody(parts)) if (hypot(q.x - me.x, q.z - me.z) < 5 && abs(q.y - me.y) < 2 && may(q)) { const r = row(q); if (r) l.push(r); } } return l; },
    find(id) { const q = everybody(parts).find(q => q.key === id); return q && may(q) ? row(q) : null; }, // a friend carries them (mates_lift.js)
    near: q => hypot(q.a.x - me.x, q.a.z - me.z),
    said(s, what) { K ||= createTalk({ ui, t, w, me }); parts.small?.stop?.(); const rows = { up: UP, off: OFF, fight: FIGHT, home: HOME }[what]; if (what !== 'off' || rand() < 0.6) K.say(s.a, pick(rows, s.tags), what === 'fight' ? 1.8 : undefined); },
    far(s) { const at = s.place === 'house' && parts.resto?.at; return !!at && hypot(me.x - at.x, me.z - at.z) > LEASH; },
    // after every land has moved its people, before the picture
    update(dt) { T += dt; K?.update(dt); for (const a of out) if (a.kind === 'body') a.late(dt, w.camera.position, parts.resto?.inside || 0); else if (a.stage) a.stage.visible = true; },
    again(a, dt) { if (a.held) a.held[0] = a.held[1] = false; /* the spear, the ladle */ a.again(dt); if (a.stage) a.stage.visible = true; }, get out() { return out; }, get talks() { return !!K?.on; },
    dispose() { K?.dispose(); for (const a of [...out]) { out.delete(a); if (a.kind === 'body') a.free(); else a.shadow?.free(); } },
  }; return M;
}
