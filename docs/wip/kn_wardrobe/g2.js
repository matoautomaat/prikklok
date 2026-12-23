const tap = q => `document.querySelector('${q}')?.click();`;
module.exports = { steps: [
 ['q_boot', `for (const b of document.querySelectorAll('button')) if (b.textContent.includes('Toch zo') && b.offsetParent) b.click(); const O = { wear: ['straw','panda','cook','winter','crown','shades','fox','basket','lamp','wings','kitten','u_koi','u_stars','u_crane','u_lotus','c_wave'], people: ['asami'] }; if (!g.store.state.started) { try { await g.store.do('start', { species: 'bambas' }); } catch (e) { console.log('start', e.message); } } g.store.state.owned = O; return { started: g.store.state.started };`, 0],
 ['q_head', `await g.openBook('me'); await nap(2500);` + tap('[data-wear=crown]') + `await nap(1800); g.parts.book.debug.now.near += 9; await nap(1200); return g.save.look;`],
 ['q_umb', `g.parts.book.debug.now.near = 0;` + tap('[data-wear=u_lotus]') + `g.parts.book.debug.now.near += 9; await nap(3500); return g.save.look;`],
 ['q_back', tap('[data-wear=kitten]') + `g.parts.book.debug.now.near += 12; await nap(4500); return g.parts.book.debug.now.turn;`],
 ['q_full', `g.parts.book.debug.now.near = 0; document.querySelector('.sky-roll').scrollTop = 150; ` + tap('[data-wear=u_dragon]') + `await nap(3000); return document.querySelector('.sky-hid')?.textContent;`],
 ['q_asami', `document.querySelector('.sky-roll').scrollTop = 0; ` + tap('[data-look=who][data-v=asami]') + `await nap(6000);` + tap('[data-wear=straw]') + `g.parts.book.debug.now.near = 0; await nap(2500); return g.save.look;`],
 ['q_play', `g.closeBook(); await nap(3000); const r = g.w.renderer.info.render; return { look: g.save.look, calls: r.calls, tri: r.triangles };`],
] };
