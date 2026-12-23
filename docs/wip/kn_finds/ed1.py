p='/home/user/prikklok-kin/web/sky/echo/finds.js'; s=open(p).read()
def r(a,b,n=1):
    global s; assert s.count(a)==n,(s.count(a),a[:80]); s=s.replace(a,b)
r("import { CATS, PERSON, chestOf, found, milestones, wearName } from","import { CATS, PERSON, chestOf, found, catsOf, strongest, wearName } from")
r("  // ------------------------------------------------------------ the cats\n","""  // Tells the server and says what is new. Without a connection we do not wait: the store already knows it is yours and sends it later. Only a real no throws
  async function tell(what, id) {
    const was = has(), sent = store.do(what, { id }); sent.catch(() => {}); let bell; try { await Promise.race([sent, new Promise(ok => { bell = setTimeout(ok, 900); })]); } finally { clearTimeout(bell); }
    mine = has(); const plus = k => mine.owned[k].filter(q => !was.owned[k].includes(q)); return { again: what === 'cat' && was.cats.includes(id), wear: plus('wear'), people: plus('people') };
  }

  // ------------------------------------------------------------ the cats
""")
r("""    try { const r = await store.do('cat', { id: c.id }); mine = has(); if (r && !r.again) { ui.say(t('find.cat', { n: r.n, of: r.of }), { icon: 'luck', ms: 2600 }); if (r.fresh) setTimeout(() => { if (!closed) gift(r.fresh, r.n); }, 1500); } }
    catch { if (!has().cats.includes(c.id)) c.took = 0; } // it sits there again""","""    try { const r = await tell('cat', c.id); if (closed || r.again) return; ui.say(t('find.cat', { n: catsOf(store.state), of: CATS.length }), { icon: 'luck', ms: 2600 }); if (r.wear.length) setTimeout(() => { if (!closed) gift(r); }, 1500); }
    catch { mine = has(); if (!mine.cats.includes(c.id)) { c.took = 0; c.wait = T + 12; } } // it sits there again, and waits a moment""")
r("else if (d < HAND && Math.abs(dy) < 1.5) take(c);","else if (d < HAND && Math.abs(dy) < 1.5 && !(T < c.wait)) take(c);")
r("function gift(fresh, n) { const id = fresh.wear?.[0]; if (!id) return; const a = me.yaw; reveal({ x: me.x + Math.sin(a) * 1.5, y: me.y + 0.5, z: me.z + Math.cos(a) * 1.5, id, n }); }","function gift(r) { const id = r.wear[0], a = me.yaw; if (id) reveal({ x: me.x + Math.sin(a) * 1.6, y: me.y + 0.7, z: me.z + Math.cos(a) * 1.6, id }); }")
r("let r = null; try { r = await store.do('chest', { id: c.id }); } catch { c.busy = false; return; }\n    if (closed) return; mine = has(); const","let r = null; try { r = await tell('chest', c.id); } catch { c.busy = false; return; }\n    if (closed) return; const")
r("people: r?.fresh?.people || [] })","people: r.people })")
r("clamp(0.62 / Math.max(g.thing.h || 0.5, (g.thing.r || 0.3) * 1.6), 0.5, 2.4)","clamp(0.95 / Math.max(g.thing.h || 0.5, (g.thing.r || 0.3) * 1.6), 0.5, 3.2)")
r("(g.chest ? 0.95 : 0.55) * ease(k)","0.95 * ease(k)")
r("t('find.wear'), g.name, wear)","t('find.wear'), '', wear)")
r("try { r = await store.do('meet', { id: 'asami' }); } catch { return; } if (closed || !r) return; mine = has();\n    if (r.joined)","try { r = await tell('meet', 'asami'); } catch { return; } if (closed) return;\n    if (mine.owned.people.includes('asami'))")
r("if (r.fresh?.wear?.length) setTimeout(() => { if (!closed) gift(r.fresh); }, 3200); }","if (r.wear.length) setTimeout(() => { if (!closed) gift(r); }, 5200); }")
r("{ n: r.need, best: r.best })","{ n: PERSON.asami.level, best: strongest(store.state.creatures) })")
r("** 0.5 * 0.75, 0.3); }","** 0.5, 0.46); }")
r("MINT, q.k * 0.7, 0.32); }","MINT, q.k * 0.9, 0.46); }")
open(p,'w').write(s)
