log(await ev(() => ({ sky: !!window.__sky, st: window.__sky?.state, full: __sky?.G?.full, parts: Object.keys(__sky?.parts || {}), von: VT.on, q: VT.q.size, body: document.body.innerText.slice(0,200) })));
await ev(() => VT.stop()); await p.waitForTimeout(4000); log(await ev(() => ({ st: __sky?.state, full: __sky?.G?.full, parts: Object.keys(__sky?.parts || {}), fr: __sky?.G?.fps })));
