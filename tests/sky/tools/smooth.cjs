// How heavy is the game to draw, land after land? The real page, walked through by a script. No test: a measuring tool (it needs Playwright: NODE_PATH=$(npm root -g)).
//   python3 -m http.server 8080 -d web &
//   node tests/sky/tools/smooth.cjs walk <land|all> <low|medium> [out.json]    the busiest views: drawings, triangles, what they are made of
//   node tests/sky/tools/smooth.cjs again <land|all> <tier> before.json [out.json]     the busiest views of an earlier walk once more: before and after, spot by spot
//   node tests/sky/tools/smooth.cjs view <land> <tier> x,y,z,yaw out.png       one picture and what is in it (?SHARP=1 at full sharpness)
//   node tests/sky/tools/smooth.cjs work <land> <tier> x,y,z,yaw               what our own script does there: ms a picture, longest, what it makes (bytes a picture), by function
// SKY=http://localhost:8080 another address: so two versions can be laid side by side. JOBS=3 so many lands at a time.
// What it can tell: drawings, triangles, textures and what the script makes are the same on every machine. Times are of this machine, without a graphics card: compare them, do not believe them.
const { chromium } = require('playwright'), fs = require('fs'), [, , how = 'walk', land = 'all', tier = 'low', a4, a5] = process.argv, SKY = process.env.SKY || 'http://localhost:8080';
const LANDS = ['isles', 'castle', 'haunt', 'fair', 'peak', 'park', 'bellwater', 'skerry', 'house'], ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc'];
const START = { species: 'porsela' };

async function open(b, place, tier) {
  const c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: +process.env.DPR || 1 }), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message.slice(0, 200))); p.on('console', m => { if (m.type() === 'error') p.errs.push(m.text().slice(0, 200)); });
  const url = `${SKY}/sky/play.html?tier=${tier}&hour=0.4&weather=clear&me=perf&lang=en&live=1&place=${place}`, ready = () => p.waitForFunction(() => window.__sky && __sky.state === 'play', null, { timeout: 180000, polling: 200 });
  await p.goto(url); await ready(); await p.evaluate(async s => { if (!__sky.store.state.started) await __sky.store.do('start', s); }, START); await p.goto(url); await ready();
  await p.evaluate(sharp => { const g = __sky, w = g.w; if (sharp < 1) { w.sharpness(sharp); w.sharpness = () => {}; } w.setTier = () => false; // the same picture all the time, whatever this slow machine thinks of it
    window.pics = n => new Promise(r => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); });
    window.count = () => { const r = g.w.renderer.info.render; return [r.calls, r.triangles]; };
    window.settle = async (most = 40) => { let was = -1, same = 0; const end = performance.now() + 9000; for (let i = 0; i < most && same < 3 && performance.now() < end; i++) { await pics(5); g.w.unseen?.hurry?.(); const t = count()[1]; same = Math.abs(t - was) < 400 && !g.w.unseen?.waiting ? same + 1 : 0; was = t; } return count(); };
    window.parts = async () => { // which things are in the picture, and what each costs
      const R = g.w.renderer, was = R.renderBufferDirect, own = Object.hasOwn(R, 'renderBufferDirect'), by = new Map(); let on = false; const S = g.w.look, render = S.render;
      R.renderBufferDirect = function (c, s, geo, m, o, gr) { const i = R.info.render, n = i.calls, t = i.triangles; was.call(this, c, s, geo, m, o, gr); if (!on) return; const names = []; for (let q = o; q && q.type !== 'Scene'; q = q.parent) if (q.name) names.unshift(q.name); const k = (names.join('/') || o.type + ':' + (m.name || m.type)) + (c === g.w.camera || c.isPerspectiveCamera ? '' : ' (shadow)'), e = by.get(k) || [0, 0]; e[0] += i.calls - n; e[1] += i.triangles - t; by.set(k, e); };
      await pics(1); on = true; await pics(1); on = false; if (own) R.renderBufferDirect = was; else delete R.renderBufferDirect; return [...by].map(([k, v]) => [k, ...v]).sort((a, b) => b[2] - a[2]); };
    window.texture = () => { const seen = new Set(); let n = 0; const add = t => { if (!t?.isTexture || seen.has(t.uuid)) return; seen.add(t.uuid); const i = t.image, w = i?.width || 0, h = i?.height || 0, k = t.isDataTexture && t.type === 1015 ? 16 : t.isDataTexture && t.format === 1036 ? 4 : 4; n += w * h * (i?.depth || 1) * k * (t.generateMipmaps ? 1.33 : 1); }; g.w.scene.traverse(o => { for (const m of [].concat(o.material || [])) { for (const k in m) add(m[k]); for (const k in m.uniforms) add(m.uniforms[k]?.value); for (const k in m.sk?.u) add(m.sk.u[k]?.value); } }); return Math.round(n / 1e5) / 10; };
  }, +process.env.SHARP || .3);
  return p;
}
const go = async (p, [x, y, z, yaw]) => { await p.evaluate(q => { __sky.set(...q); }, [x, y, z, yaw]); await p.waitForTimeout(400); await p.waitForFunction(() => { const R = __sky.parts.resto; return !R?.away || R.away() > 38 || !!R.part('acts'); }, null, { timeout: 60000, polling: 300 }).catch(() => {}); }; // near the restaurant: until it has come in

async function walk(b, place, tier) {
  const t0 = Date.now(), p = await open(b, place, tier); await p.waitForTimeout(4000);
  const spots = await p.evaluate(() => { const C = __sky.C, l = [], add = (n, o, r = 0) => { if (o?.x == null || o.z == null) return; const q = { n, x: o.x + r, y: o.y ?? 0, z: o.z + r }; if (l.every(k => Math.hypot(k.x - q.x, k.z - q.z) > 9)) l.push(q); }; add('start', C.start); for (const a of C.areas) add('area ' + a.key, a); for (const s of C.wonders || []) add('wonder ' + (s.key || s.kind || ''), s); const homes = C.homes || [], step = Math.max(1, Math.ceil(homes.length / 6)); for (let i = 0; i < homes.length; i += step) add('home ' + (homes[i].species || i), homes[i]); if (C.jetty) add('jetty', C.jetty); const R = __sky.parts.resto; if (R?.where && R.here) for (const k of ['resto', 'front', 'terrace', 'kitchen', 'lawn', 'pond', 'bar', 'back']) if (R.here[k]) add('resto ' + k, R.where(k)); return l.slice(0, 22); });
  const out = []; for (const s of spots) { await go(p, [s.x, s.y, s.z, 0]); await p.evaluate(() => pics(8)); if (/resto|start/.test(s.n)) await p.waitForTimeout(2500); // it comes in when you are near
    for (let k = 0; k < 4; k++) { const r = await p.evaluate(async yaw => { const g = __sky; g.set(g.p.x, g.p.y, g.p.z, yaw); await pics(4); return [...count(), g.p.x, g.p.y, g.p.z].map(v => Math.round(v * 10) / 10); }, k * Math.PI / 2); out.push({ n: s.n, calls: r[0], tris: r[1], at: [...r.slice(2), +(k * Math.PI / 2).toFixed(3)] }); } }
  // the first look at a place is heavier than the ones after it (what is hidden is only left out once the graphics card has said so), so the busiest are looked at again, longer
  const worst = [], pick = l => { for (const o of l) if (worst.length < 8 && !worst.includes(o) && worst.filter(w => w.n === o.n).length < 2) { worst.push(o); if (worst.length % 5 === 0) return; } }; pick(out.sort((a, b) => b.calls - a.calls).slice(0, 2)); pick(out.sort((a, b) => b.tris - a.tris));
  for (const w of worst) { await go(p, w.at); w.first = [w.calls, w.tris]; [w.calls, w.tris] = await p.evaluate(() => settle(7)); w.parts = (await p.evaluate(() => parts())).slice(0, 14); } worst.sort((a, b) => b.tris - a.tris);
  const mb = await p.evaluate(() => texture()), mem = await p.evaluate(() => ({ ...__sky.w.renderer.info.memory, programs: __sky.w.renderer.info.programs.length })); await p.context().close();
  return { place, tier, sec: Math.round((Date.now() - t0) / 1000), views: out.length, over: worst.filter(o => o.tris > 130000 || o.calls > 90).length, mid: out[out.length >> 1].tris, textureMB: mb, mem, errs: [...new Set(p.errs)].slice(0, 4), worst, all: out.map(({ parts, ...o }) => o) };
}
async function again(b, was, tier) {
  const p = await open(b, was.place, tier), l = []; await p.waitForTimeout(3000); const N = +process.env.SPOTS || 9; for (const w of was.worst.slice(0, N)) { await go(p, w.at); await p.evaluate(() => pics(6)); if (/resto/.test(w.n)) await p.waitForTimeout(2000); const [calls, tris] = await p.evaluate(() => settle(24)); l.push({ n: w.n, at: w.at, calls, tris, js: await p.evaluate(() => __sky.G.meter.report?.()?.js), parts: (await p.evaluate(() => parts())).slice(0, 16) }); }
  const errs = p.errs; await p.context().close(); return { place: was.place, tier, worst: l, errs };
}
const show = r => { console.log(`\n== ${r.place} ${r.tier}: ${r.views} views, ${r.over} of the busiest ${r.worst.length} above 90 / 130k, middle ${Math.round(r.mid / 1000)}k, textures ${r.textureMB} MB, ${JSON.stringify(r.mem)}, ${r.sec} s ${r.errs.join(' | ')}`); for (const w of r.worst) { console.log(`  ${w.n} [${w.at}] ${w.calls} / ${Math.round(w.tris / 1000)}k (first ${w.first[0]} / ${Math.round(w.first[1] / 1000)}k)`); console.log('     ' + w.parts.map(q => `${q[0]} ${q[1]}/${(q[2] / 1000).toFixed(1)}k`).join(' · ')); } };

// what our script costs: the profile of the page itself, by function
async function work(p, cdp, sec = 6) {
  await p.evaluate(() => gc()); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('HeapProfiler.startSampling', { samplingInterval: 2048, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); await cdp.send('Profiler.start');
  const r = await p.evaluate(async sec => { const m = __sky.G.meter, l = [], was = m.work; m.work = ms => l.push(ms); const f = __sky.w.renderer.info.render.frame, t = performance.now(); while (performance.now() - t < sec * 1000) await pics(1); m.work = was; l.sort((a, b) => a - b); return { n: l.length, mean: l.reduce((a, b) => a + b, 0) / l.length, p95: l[Math.floor(l.length * .95)], most: l.at(-1) }; }, sec);
  const { profile } = await cdp.send('Profiler.stop'), { profile: heap } = await cdp.send('HeapProfiler.stopSampling'), self = new Map(), made = new Map(), at = f => (f.functionName || '(nameless)') + ' ' + f.url.split('/').slice(-2).join('/') + ':' + (f.lineNumber + 1), dt = profile.timeDeltas, by = new Map(profile.nodes.map(n => [n.id, n]));
  profile.samples.forEach((id, i) => { const k = at(by.get(id).callFrame); self.set(k, (self.get(k) || 0) + dt[i] / 1000); }); const dig = n => { const k = at(n.callFrame); made.set(k, (made.get(k) || 0) + n.selfSize); n.children.forEach(dig); }; dig(heap.head);
  const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n), total = [...made.values()].reduce((a, b) => a + b, 0), gc = self.get('(garbage collector) :0') || 0;
  return { ...r, gc: gc / r.n, bytes: total / r.n, cpu: top(self, 24).map(([k, v]) => [k, +(v / r.n).toFixed(3)]), heap: top(made, 20).map(([k, v]) => [k, Math.round(v / r.n)]) };
}
const told = r => { console.log(`script ${r.mean.toFixed(1)} ms a picture (95%: ${r.p95.toFixed(1)}, longest ${r.most.toFixed(1)}), garbage ${r.gc.toFixed(2)} ms, makes ${(r.bytes / 1024).toFixed(1)} kB a picture, ${r.n} pictures`); console.log('  ms    ' + r.cpu.map(q => q.join(' ')).join('\n        ')); console.log('  bytes ' + r.heap.map(q => q.join(' ')).join('\n        ')); };
module.exports = { open, go, work, told, ARGS, LANDS, chromium };

if (require.main === module) (async () => {
  const b = await chromium.launch({ args: ARGS });
  if (how === 'again') { const l = JSON.parse(fs.readFileSync(a4)).filter(r => land === 'all' || land.split(',').includes(r.place)), res = []; let i = 0; await Promise.all(Array.from({ length: +process.env.JOBS || 3 }, async () => { while (i < l.length) { const k = l[i++]; try { const r = await again(b, k, tier); res.push(r); console.log(`== ${r.place} ${tier} ${r.errs.join(' | ')}`); r.worst.forEach((w, j) => { console.log(`  ${w.n} [${w.at}] ${k.worst[j].calls} / ${Math.round(k.worst[j].tris / 1000)}k -> ${w.calls} / ${Math.round(w.tris / 1000)}k`); console.log('     ' + w.parts.map(q => `${q[0]} ${q[1]}/${(q[2] / 1000).toFixed(1)}k`).join(' · ')); }); } catch (e) { console.log(k.place, 'FAILED', e.message.slice(0, 300)); } } })); if (a5) fs.writeFileSync(a5, JSON.stringify(res)); }
  else if (how === 'walk') { const l = land === 'all' ? LANDS : land.split(','), res = []; let i = 0; await Promise.all(Array.from({ length: +process.env.JOBS || 3 }, async () => { while (i < l.length) { const k = l[i++]; try { const r = await walk(b, k, tier); res.push(r); show(r); } catch (e) { console.log(k, 'FAILED', e.message.slice(0, 300)); } } })); if (a4) fs.writeFileSync(a4, JSON.stringify(res)); }
  else { const p = await open(b, land, tier), at = a4.split(',').map(Number); await go(p, at); await p.waitForTimeout(5000); console.log(await p.evaluate(() => settle())); if (how === 'view') { for (const q of (await p.evaluate(() => parts())).slice(0, 40)) console.log(q.join('  ')); if (a5) await p.screenshot({ path: a5 }); } else { await p.waitForTimeout(+process.env.WARM || 15000); told(await work(p, await p.context().newCDPSession(p), +process.env.SEC || 8)); } if (p.errs.length) console.log(p.errs); }
  await b.close();
})();
