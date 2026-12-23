await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await run('window.dispatchEvent(new Event("resize")); await go(1, true); await __calm()'); log(await run('return devicePixelRatio + " " + g.w.renderer.getPixelRatio() + " " + g.w.renderer.domElement.width'));
// 2: the night by the fire
await run('await __day(.87)'); await run('await __put(1.5, 3, 4, 2.9); await go(3)'); await shot('S2a'); log(await info()); await run('await __put(0, 3, -1, 2.2); await go(3)'); await shot('S2b');
// people by day
await run('await __day(.42)'); for (const [i, id] of ['tag', 'kite', 'bench', 'easel', 'tree'].entries()) { log(await run(`const s = P.village.places['${id}']; if (!s) return 'geen'; const a = (s.yaw ?? 0) + .5; await __put(s.x + Math.sin(a) * 5, s.y + .5, s.z + Math.cos(a) * 5, a + Math.PI); await go(2.5); return '${id}'`)); await shot('S1' + i); }
