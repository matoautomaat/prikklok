p='echo/peak.js'; s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
r("import { createRock } from './peak_rock.js';","import { createRock } from './peak_rock.js';\nimport { createGiants } from './giants.js';")
r("pk.b.<id> (it bowed, when the store has nothing better), pk.open (the door).","pk.b.<id> (it bowed, when the store has nothing better), pk.open (the door),\n// pk.f.<id> (you have seen it for the first time: giants.js plays that once).")
r("BEFORE = { nian: 'canyon', krakel: 'krakel', diepbek: 'eiland', donderwiek: 'nest', holle: 'hart' };","BEFORE = { nian: 'canyon', krakel: 'krakel', diepbek: 'oever', donderwiek: 'under', holle: 'hart' }; // where you stand again when it was too strong")
a=s.index("  const G = {}; // the giants themselves"); b=s.index("  const ROOM_AT = Object.fromEntries")
s=s[:a]+r"""  // the giants themselves (giants.js): a figure only near its lair, so its pack is fetched only then. seen: the first sight has been played
  const seen = id => bowed(id) || told('f.' + id), GI = createGiants({ C, w, me, get sound() { return X.sound; }, crowd, bowed, met: seen, film: (sec, e, l) => shot(sec, e, l), shake: k => { shake = max(shake, k); }, from: g => (hypot(me.x - g.x, me.z - g.z) > 9 ? { x: me.x, y: me.y, z: me.z } : null) }), LAIR_OF = { krakel: 'krakel', diepbek: 'lake', holle: 'holle' }, HALL = { krakel: 'den', holle: 'stairs' };
  const figure = {}, when = {}; let playing = null; // playing: the giant that has the picture now
  function giants(dt) {
    for (const g of C.guards) {
      const d = dist(g.x, g.y, g.z), own = LAIR_OF[g.id], on = own ? room === own || room === HALL[g.id] && (g.id !== 'holle' || Q.opened) : !room && d < 52, f = figure[g.id] ||= { off: 0 };
      if (on) { f.off = 0; f.o = GI.show(g.id); } else if (f.o?.B && playing !== g.id && ((f.off += dt) > 6 || d > 90)) { GI.show(g.id, false); f.o = null; }
      if (f.o?.B) f.o.B.root.visible = on || playing === g.id;
    }
    GI.update(dt, T);
  }
  const scene = (id, f, sec = 30) => { if (playing) return null; playing = id; const tap = () => GI.skip(), from = performance.now(), down = () => { if (performance.now() - from > 500) tap(); }; X.root?.addEventListener('pointerdown', down, true); // a tap and it is over
    return Promise.resolve(X.show(async () => { const g = C.guards.find(q => q.id === id), p0 = atan2(g.x - me.x, g.z - me.z); p.yaw = p0; if (X.X) X.X.face = 'wow'; X.audio?.music?.('off'); await f(g); return true; }, sec)).finally(() => { X.root?.removeEventListener('pointerdown', down, true); film = null; playing = null; if (X.X) delete X.X.face; }); };
  const sight = g => { const id = g.id; if (seen(id)) { when[id] = T; return scene(id, () => GI.again(id), 12); } return scene(id, async () => { if (await GI.first(id)) { tell('f.' + id); when[id] = T; } else when[id] = T; }); };
  async function meet(g) {
    const id = g.id, at = GI.at(id), B = at?.B?.body ? at.B : null; try { await store?.do?.('lair', { id }); } catch (e) { return ui.say(t(e?.code === 'network' ? 'say.offline' : 'say.later'), { icon: e?.code === 'network' ? 'offline' : 'paw' }); }
    if (gone || playing) return; playing = id; if (at) at.state = 'away'; let r = null; try { r = X.giant ? await X.giant(id, { x: g.x, y: g.y, z: g.z, yaw: g.yaw, stands: true, B }) : null; } finally { playing = null; if (at) { at.state = 'idle'; GI.settle(id, !!r?.won); } }
    if (gone || !r) return;
    if (r.won) { tell('b.' + id); tell('l.' + id); tell('f.' + id); await scene(id, () => GI.bow(id), 12); if (gone) return; X.audio?.music?.('walk'); ui.say(t('pk.yours', { n: t.of(g.name) }), { icon: 'heart', ms: 4200 }); if (r.people) later(4.6, () => ui.say(t('pk.five'), { icon: 'crown', ms: 6000 })); else if (r.first && FOUR.includes(id)) later(4.6, lights); }
    else if (r.how !== 'left') { const c = Q.rests.find(q => q.key === BEFORE[id]); if (c) await ride({ x: c.x, y: c.y, z: c.z, yaw: c.yaw }); if (!gone && r.hint) ui.say(t.of(r.hint), { icon: 'lantern', ms: 6500 }); }
  }
  const later = (s, f) => nap(s).then(() => { if (!gone) f(); });
"""+s[b:]
# lairs
a=s.index("  function lairs() {"); b=s.index("  const lifts = {};")
s=s[:a]+r"""  function lairs() { // over the threshold: the lift goes from now on, everything falls silent, and the server hears that you are here
    let hushed = 0; for (const g of C.guards) { const r = ROOM_AT[g.id], y = g.y < -44.5 ? -44 : g.y, inn = hypot(me.x - r[0], me.z - r[1]) < (g.id === 'diepbek' ? 8.8 : g.r - 1.5) && abs(me.y - y) < 4; if (inn && !bowed(g.id)) hushed = 1;
      if (inn && !playing && !busy && p.ground && !bowed(g.id) && hypot(me.x - g.x, me.z - g.z) < hypot(g.stand.x - g.x, g.stand.z - g.z) + 1.2 && GI.at(g.id)?.B?.body && (!seen(g.id) || here[g.id] === 1)) { here[g.id] = 2; if (!(when[g.id] > T - 90)) sight(g); }
      if (inn === !!here[g.id]) continue; here[g.id] = inn ? 1 : 0; if (!inn) continue; store?.do?.('lair', { id: g.id })?.catch?.(() => {}); if (!told('l.' + g.id)) { tell('l.' + g.id); ui.say(t('pk.lift'), { icon: 'rope', ms: 3600 }); lift(g.id); } else if (!bowed(g.id)) ui.say(t('pk.quiet'), { icon: 'night', ms: 2200 }); }
    if (hushed !== quiet) { quiet = hushed; if (!playing) X.audio?.music?.(quiet ? 'off' : 'walk'); }
  }
"""+s[b:]
r("const g of C.guards) { if (bowed(g.id)) { offer('g.' + g.id, g.x, g.y < -44.5 ? -44 : g.y, g.z, g.id === 'diepbek' ? 7 : 6.4, 'heart', 'do.pet', () => pat(g), t.of?.(g.name)); continue; } offer(","const g of C.guards) { if (bowed(g.id)) { offer('g.' + g.id, g.x, g.y < -44.5 ? -44 : g.y, g.z, g.id === 'diepbek' ? 7 : 6.4, 'heart', 'do.pet', () => pat(g), t.of?.(g.name)); continue; } if (!seen(g.id) && when[g.id] === undefined) continue; /* first you see it */ offer(")
r("const B = G[g.id]?.B; B?.do?.('happy'); play('breath',","const B = GI.at(g.id)?.B; if (B) B.do('happy', { then: () => { if (!gone && B.body) B.do('bow'); } }); play('breath',")
r("if (busy || film || !p.ground) return;","if (busy || film || playing || !p.ground) return;")
r("const hush = quiet ? 0.12 : 1;","const hush = GI.hush ? 0.03 : quiet ? 0.12 : 1;")
r("X.audio?.play?.('checkpoint');","X.audio?.play?.('lantern');")
r("if (film || X.quietNow) continue;","if (film || X.quietNow || quiet) continue; /* in a lair nothing else is heard */")
r("for (const k in G) if (G[k].B) crowd()?.free?.(G[k].B);","GI.dispose();")
r("get rock() { return R; }, G, SIGNS,","get rock() { return R; }, GI, SIGNS, get list() { return tags; }, get wish() { return wish(); }, get playing() { return playing; }, meet, sight,")
r("  // for the tests: ?at=name\n","""  // the name at the top (nametag.js) and the line that says what would be nice to do now
  const tags = C.guards.map(g => ({ id: g.id, giant: true, get on() { const o = figure[g.id]?.o; return !!o?.B?.body && o.B.root.visible && o.state !== 'wait' && !playing; }, get have() { return bowed(g.id); }, b: { x: g.x, y: max(g.y, -44), z: g.z, get h() { return GI.at(g.id)?.B?.h || 6; } }, wild: { id: 'giant.' + g.id, species: g.id, level: g.team[0][1], stage: 1 } }));
  const wish = () => { if (quiet || playing) return null; const n = C.guards.filter(g => bowed(g.id)).length; return n >= 5 ? null : n === 4 ? { key: 'pk.w4', text: ['pk.w4'], icon: 'lantern', soft: true } : { key: 'pk.w' + n, text: ['pk.w', { n, m: 5 }], icon: 'lantern', soft: true }; };

  // for the tests: ?at=name
""")
r(" void GIANTS; },"," },")
r("import { ROOM, GIANTS } from","import { ROOM } from")
open(p,'w').write(s)
p='echo/giants.js'; s=open(p).read()
r("show, first, again, skip, bow, update,","show, first, again, skip, bow, settle: (id, lies) => { const o = O[id]; if (o?.B && !o.busy && !lies) settle(o); }, update,")
open(p,'w').write(s)
p='places/peak.js'; s=open(p).read()
r("'pk.go': ['Kom dichterbij', '走近它'],","'pk.go': ['Kom dichterbij', '走近它'],\n  'pk.yours': ['{n} buigt voor je', '{n}向你低头了'], 'pk.five': ['Alle vijf buigen. Iemand met een masker heeft het gezien', '五只巨兽都低头了，有个戴面具的人看见了'], 'pk.w': ['Vijf reuzen, hoog en diep · {n}/{m}', '五只巨兽，在高处，在深处 · {n}/{m}'], 'pk.w4': ['Achter de grote deur wacht de laatste', '大门后面，等着最后一只'],")
open(p,'w').write(s)
