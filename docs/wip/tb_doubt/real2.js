// SP my first friend, FOE who I meet; LV its level; ZONE only in this zone
if (window.__near) Object.defineProperty(g.parts.wild, "near", window.__near); if (window.__do) g.store.do = window.__do;
if (D?.on) { D.stop(); await run(0.3); } for (let i = 0; i < 30 && g.scene; i++) { await run(0.1); await nap(20); }
for (let i = 0; i < 80 && !g.parts.wild; i++) { await run(0.1); await nap(50); }
if (!g.store.state.started) await g.store.do('start', { species: SP }); g.sync(); g.around(); await run(0.3);
if (LVME) for (const c of Object.values(g.store.state.creatures)) c.level = LVME;
const l = [...g.parts.wild.list.values()], pick = l.find(o => o.wild.species === FOE && (!ZONE || String(o.home?.area).includes(ZONE))) || l.find(o => ZONE ? String(o.home?.area).includes(ZONE) : o.wild.species === FOE) || l[0], q = pick.wild;
g.set(pick.home.x + 31, pick.home.y + 0.5, pick.home.z + 14, 0); for (let i = 0; i < 220 && !pick.B; i++) { g.set(pick.home.x + 31, pick.home.y + 3, pick.home.z + 14, 0.9); await run(0.1); await nap(40); } if (!pick.B) return 'no body ' + q.species;
if (LV) q.level = LV; let o = null; for (let i = 0; i < 20; i++) { const z = pick.B.root.position, a = Math.atan2(g.p.x - z.x, g.p.z - z.z); g.set(z.x + Math.sin(a) * 2.1, z.y + 0.5, z.z + Math.cos(a) * 2.1, a + Math.PI); await run(0.25); g.look(); o = g.offer; if (o && /^wild/.test(o.key)) break; }
if (!o) return 'no offer, near: ' + !!g.parts.wild.near + ' ' + q.species; if (WALK) await __go(0.5); o.do(); for (let i = 0; i < 100 && !g.parts.duel?.site; i++) { await run(0.034); await nap(60); }
for (let i = 0; i < 30 && g.w.look.waiting; i++) await __calm(); return [q.species, q.level, pick.home.area, o.label, g.parts.duel?.phase, !!g.parts.duel?.site, g.w.look.waiting].join(' ');
