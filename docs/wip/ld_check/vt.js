// virtual clock: the game can run faster than real time without drawing; real when VT.on is false
performance.setResourceTimingBufferSize(3000);
(() => { const R = { raf: requestAnimationFrame.bind(window), caf: cancelAnimationFrame.bind(window), now: performance.now.bind(performance), st: setTimeout.bind(window), ct: clearTimeout.bind(window) };
 const V = window.VT = { on: false, off: 0, v: 0, q: new Map(), tm: new Map(), id: 1e6, R, hold: false, errs: [], slow: [] };
 performance.now = () => V.on ? V.v : R.now() + V.off;
 const pump = () => { if (V.on || V.hold) return; const l = [...V.q.values()]; V.q.clear(); const t = performance.now(); for (const f of l) f(t); V.kick(); };
 V.pend = false; V.kick = () => { if (V.on || V.hold || V.pend || !V.q.size) return; V.pend = true; R.raf(() => { V.pend = false; pump(); }); };
 window.requestAnimationFrame = f => { const i = V.id++; V.q.set(i, f); V.kick(); return i; }; window.cancelAnimationFrame = i => { V.q.delete(i); };
 window.setTimeout = (f, ms = 0, ...a) => { if (!V.on) return R.st(f, ms, ...a); const i = V.id++; V.tm.set(i, [V.v + ms, () => f(...a)]); return i; }; window.clearTimeout = i => { if (V.tm.delete(i)) return; R.ct(i); };
 addEventListener('error', e => V.errs.push(e.message)); addEventListener('unhandledrejection', e => V.errs.push('rej ' + (e.reason?.message || e.reason)));
 V.draw = on => { const r = window.__sky?.w?.renderer; if (!r) return; if (!r.R0) r.R0 = r.render; r.render = on ? r.R0 : () => {}; };
 const rest = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
 V.start = () => { if (V.on) return; V.v = performance.now(); V.on = true; };
 V.stop = () => { if (!V.on) return; V.off = V.v - R.now(); V.on = false; for (const [i, [t, f]] of V.tm) R.st(f, Math.max(0, t - V.v)); V.tm.clear(); V.kick(); };
 // sec seconds of game; f(t) before every picture, true = enough. real: at most so many ms of true time
 V.run = async (sec, f, { real = 40000, dt = 1 / 60, draw = false } = {}) => { V.start(); V.draw(draw); const t0 = V.v, r0 = R.now(); let n = 0, ok = false; try { while (V.v - t0 < sec * 1000 && R.now() - r0 < real) { if (window.__sky?.state === 'load') { await new Promise(r => R.st(r, 16)); } if (f && f((V.v - t0) / 1000)) { ok = true; break; } V.v += dt * 1000; for (const [i, [t, g]] of [...V.tm].sort((a, b) => a[1][0] - b[1][0])) if (t <= V.v && V.tm.has(i)) { V.tm.delete(i); g(); } const l = [...V.q.values()]; V.q.clear(); for (const g of l) g(V.v); await null; if (++n % 4 === 0) await rest(); } } finally { V.draw(true); } return { ok, t: +((V.v - t0) / 1000).toFixed(1) }; };
 V.pics = async (n = 3) => { V.start(); V.draw(true); for (let i = 0; i < n; i++) { V.v += 16.7; const l = [...V.q.values()]; V.q.clear(); for (const g of l) g(V.v); await rest(); } };
})();
