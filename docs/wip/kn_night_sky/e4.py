import re
def edit(p, reps):
    s=open(p).read()
    for a,b in reps:
        assert s.count(a)==1, (p, s.count(a), a[:100]); s=s.replace(a,b)
    open(p,'w').write(s)
W='/home/user/prikklok-kin/web/sky/'
edit(W+'look.js', [("dispose, glsl, lamps, glows, torch, stars,","dispose, glsl, lamps, glows, torch, stars, get dusk() { return open ? day.dark ?? 0 : 0; },")])
edit(W+'world.js', [
 ("get lit() { return C.lanterns[i].lit; } }))","get lit() { return burns(C.lanterns[i]); } }))"),
 ("else if (l.lit) { o.on.set(i, m);","else if (burns(l)) { o.on.set(i, m);"),
 ("o.lit[i] = l.lit; pools(); }","o.lit[i] = burns(l); pools(); }"),
 ("C.lanterns.forEach((l, i) => { if (l.lit) g.index","C.lanterns.forEach((l, i) => { if (burns(l)) g.index"),
 ("if (S.lamps.lit && S.lamps.lit[i] !== l.lit) light(i); if (i < ON) lampOn[i] += ((l.lit ? 1 : 0) - lampOn[i]) * Math.min(1, dt * (l.lit ? 3.5 : 20)); }","const b = burns(l); if (S.lamps.lit && S.lamps.lit[i] !== b) light(i); if (i < ON) lampOn[i] += ((b ? 1 : 0) - lampOn[i]) * Math.min(1, dt * (b ? 3.5 : 20)); }"),
 ("  let lit_ = []; const lampsOf","  const burns = l => !!(l.lit || l.eve); // lit by you, or by the evening (echo/night.js)\n  let lit_ = []; const lampsOf"),
])
edit(W+'main.js', [
 ("guard('alive', o => o.update(dt, w.camera, w.look.U.night.value));","guard('alive', o => o.update(dt, w.camera, w.look.U.night.value)); guard('night', o => o.update(dt));"),
 ("['dragons', 'createDragons']]; for","['dragons', 'createDragons'], ['night', 'createNight']]; for"),
 ("k === 'nametag' ? { wilds: () => parts.wild }","k === 'nametag' ? { wilds: () => parts.wild } : k === 'night' ? { resto: () => parts.resto }"),
 ("'alive', 'dragons', 'wonders',","'alive', 'dragons', 'night', 'wonders',"),
])
edit(W+'texts.js', [("  'say.friend': [","  'star.turtle': ['Sterrenbeeld gevonden: de schildpad', '找到星座：海龟'], 'star.wok': ['Sterrenbeeld gevonden: de wok', '找到星座：炒锅'], 'star.dragon': ['Sterrenbeeld gevonden: de draak', '找到星座：龙'],\n  'say.friend': [")])
