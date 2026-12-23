const tap = q => `document.querySelector('${q}')?.click();`;
module.exports = { steps: [
 ['r_boot', `for (const b of document.querySelectorAll('button')) if (b.textContent.includes('Toch zo') && b.offsetParent) b.click(); const O = { wear: ['straw','panda','draco','cook','flowers','winter','crown','shades','fox','basket','lamp','wings','drum','kitten','u_koi','u_lantern','u_stars','u_crane','u_lotus','u_dragon','c_wave','c_bloom'], people: ['asami'] }; if (!g.store.state.started) { try { await g.store.do('start', { species: 'bambas' }); } catch (e) { console.log('start', e.message); } } g.store.state.owned = O; return Object.keys(g.parts);`, 0],
 ['r_umb', `await g.openBook('me'); await nap(2500);` + tap('[data-look=who][data-v=bo]') + `await nap(2500);` + tap('[data-wear=straw]') + tap('[data-wear=c_bloom]') + tap('[data-wear=u_koi]') + `g.parts.book.debug.now.near += 9; await nap(3500); return g.save.look;`],
 ['r_face', tap('[data-wear=fox]') + `g.parts.book.debug.now.near += 9; await nap(3000); return g.save.look;`],
 ['r_walk', tap('[data-wear=lamp]') + `g.closeBook(); g.save.setLook({ face: '' }); await nap(2500); const r = g.w.renderer.info.render; return { look: g.save.look, calls: r.calls, tri: r.triangles };`],
 ['r_duel', `const W = g.parts.wild; const q = W?.list?.() || W?.near || null; return { keys: Object.keys(g).slice(0, 60), wild: Object.keys(W || {}), duel: Object.keys(g.parts.duel || {}) };`],
] };
