import re
p='giants.js'; s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:80]); s=s.replace(a,b)
r("//   await G.bow(id)                it lies down for you, and stays so\n","//   await G.again(id)              you come back: a look, a growl and it is ready for you, 2.4 s      G.skip()  a tap: whatever is being played ends at once\n//   await G.bow(id)                it lies down for you, and stays so. Lies it already (after a fight), then only the dust settles\n")
r("let gone = false, T = 0;","let gone = false, fast = false, T = 0;")
r("const play = (n, vol = 0.8, at = null, more = {}) => { if (X.sound","const play = (n, vol = 0.8, at = null, more = {}) => { if (!fast && X.sound")
r("new Promise(r => { if (gone) r(); else naps.push([s, r]); })","new Promise(r => { if (gone || fast) r(); else naps.push([s, r]); })")
r("new Promise(r => { if (gone) return r(); runs.add","new Promise(r => { if (gone) return r(); if (fast) { f(1); return r(); } runs.add")
r("const shake = k => X.shake?.(k)","const shake = k => { if (!fast) X.shake?.(k); }")
r("const g = by[id], s = g.stand || {","const g = by[id], s = X.from?.(g) || g.stand || {")
r("up = 0.55, back = 3.6, more = 0) => X.film?.(","up = 0.55, back = 3.6, more = 0) => !fast && X.film?.(")
s=s.replace("; X.film?.(","; if (!fast) X.film?.(")
r("""    })(); try { return await o.busy; } finally { o.busy = null; }
  }""","""    })(); try { return await o.busy; } finally { o.busy = null; fast = false; }
  }
  function skip() { if (![...Object.values(O)].some(o => o.busy)) return false; fast = true; for (const [, r] of naps.splice(0)) r(); for (const r of [...runs]) { runs.delete(r); r.f(1); r.r(); } return true; }
  async function again(id) { // it knows you: it lifts its head, and growls
    const o = show(id); if (!o?.B?.body || o.busy || bowed(id)) return false; const q = site(id); q.h = o.B.h; o.busy = (async () => { o.B.lookAt(me.x, me.y + 1.3, me.z); film(q, 2.6, 0.55, 3.2); await nap(0.5); if (!act(o.B, 'roar')) act(o.B, 'call'); o.B.glow(0.5); await nap(0.6); play('growl', 0.8, q.out(1, q.h * 0.7)); shake(0.6); await nap(1.5); o.B.glow(0); return true; })(); try { return await o.busy; } finally { o.busy = null; fast = false; }
  }""")
r("""const q = site(id), B = o.B; home(o); B.fade(1).lookAt(null); o.state = 'bow'; play('breath', 0.8, q.out(1, 2)); if (!act(B, 'bow')) act(B, 'sleep');""","""const q = site(id), B = o.B, lies = B.what === 'bow'; q.h = B.h; film(q, 3.6, 0.3, 2.4); home(o); B.fade(1).lookAt(null); o.state = 'bow'; o.busy = Promise.resolve(); play('breath', 0.8, q.out(1, 2)); if (!lies && !act(B, 'bow')) act(B, 'sleep');""")
r("await nap(1.9); dust(q, 9, 2.4, undefined, 0.22); shake(0.25); await nap(1.2);\n  }","await nap(lies ? 0.6 : 1.9); dust(q, 9, 2.4, undefined, 0.22); shake(0.25); await nap(1.2); o.busy = null; fast = false;\n  }")
r("return { ready: Promise.resolve(), show, first, bow, update,","return { ready: Promise.resolve(), show, first, again, skip, bow, update,")
open(p,'w').write(s)
