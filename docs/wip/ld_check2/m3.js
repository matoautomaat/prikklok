await bot(); await go('haunt', 'mem2');
const { ctx } = get(); const c = await ctx.newCDPSession(P); const m = async n => { await c.send('HeapProfiler.collectGarbage'); await P.waitForTimeout(400); await c.send('HeapProfiler.collectGarbage'); log(n, await ev(() => Math.round(performance.memory.usedJSHeapSize / 1048576)), JSON.stringify(await c.send('Runtime.getHeapUsage')).slice(0, 260), await ev(() => [(window.OLDS || []).map(o => o.k + ':' + !!o.s.deref() + '/' + !!o.g.deref()).join(' '), __sky.w.renderer.info.memory])); }; 
await m('flight 2 haunt');
