// SP my first friend, FOE who I meet; LV its level; ZONE only in this zone. MORE: other friends of mine
for (let i = 0; i < 80 && !g.parts.wild; i++) await nap(100);
await g.store.do('start', { species: SP }); const all = Object.values(g.store.state.creatures);
g.sync(); g.around(); await nap(300);
const at = () => g.parts.wild.near, l = [...g.parts.wild.list.values()], pick = l.find(o => o.wild.species === FOE && (!ZONE || o.wild.area === ZONE || String(o.wild.home || o.home?.id).includes(ZONE))) || l.find(o => o.wild.species === FOE) || l[0], q = pick.wild;
g.set(pick.home.x + 3, pick.home.y + 0.5, pick.home.z + 2, 0); for (let i = 0; i < 120 && !pick.B; i++) await nap(100); if (!pick.B) return 'no body ' + q.species;
if (LV) q.level = LV; let o = null; for (let i = 0; i < 12; i++) { const z = pick.B.root.position; g.set(z.x + 1.8, z.y + 0.5, z.z + 1.2, Math.atan2(-1.8, -1.2)); await nap(350); g.look(); o = g.offer; if (o && /fight/.test(JSON.stringify(o.key || o.label || '')) || o?.label === 'Uitdagen' || o?.label === '挑战') break; }
if (!o) return 'no offer, near: ' + !!at() + ' ' + q.species; o.do(); for (let i = 0; i < 100 && !g.parts.duel?.site; i++) await nap(100);
return [q.species, q.level, q.id, o.label, g.parts.duel?.phase, !!g.parts.duel?.site, g.scene, l.map(o => o.wild.species + ':' + (o.home?.id || '')).join(' ')];
