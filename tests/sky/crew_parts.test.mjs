// THE PARTY on the phone (web/sky/echo/crew.js, crew/face.js), its parts one by one: who walks with whom, and how large the places are that you tap. Playing it with two windows: crew.test.mjs.
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const node = () => { const e = { style: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, kids: [], append(...k) { e.kids.push(...k); }, replaceChildren(...k) { e.kids = k; }, remove() {}, addEventListener() {}, removeEventListener() {}, setAttribute() {}, getBoundingClientRect: () => ({ left: 0, top: 0, right: 402, bottom: 0, width: 0, height: 0 }), querySelector: () => null, querySelectorAll: () => [] }; return e; };
const win = { addEventListener() {}, removeEventListener() {}, innerWidth: 402, innerHeight: 874, localStorage: { getItem: () => null, setItem() {} } }, doc = { createElement: node, head: node(), body: node(), defaultView: win, hidden: false, addEventListener() {}, removeEventListener() {} };
globalThis.document ??= doc; globalThis.window ??= win;
const { createCrew } = await import('../../web/sky/echo/crew.js'), nap = ms => new Promise(r => setTimeout(r, ms)), ME = 'aaaaaaaaaaaa', BO = 'bbbbbbbbbbbb';
async function stand(walks) {
  const root = Object.assign(node(), { ownerDocument: doc }), me = { x: 0, y: 0, z: 0 }, F = { P: { id: 'bo', mark: BO, name: 'Bo' }, o: { x: 20, y: 0, z: 0 }, x: 20, y: 0, z: 0, d: 20 }, parts = { friends: { figs: new Map([['bo', F]]) } }; let hear = null;
  const store = { state: { started: true, crew: { news: [] }, tales: {} }, now: () => Date.now(), on(f) { hear = f; return () => {}; }, async do() { const a = { me: ME, asks: [], asked: [], mates: [{ who: BO, name: 'Bo', land: 'isles', on: true, walks: { e: 2 } }], walks }; hear(store.state, { answer: a }); return a; } };
  const R = createCrew({ me, root, parts, store, land: 'isles', t: Object.assign(k => k, { lang: 'en', of: l => l[0] }), ui: { say() {}, layer: node }, save: { settings: { together: true }, told: () => true, tell() {} } });
  const look = async () => { await nap(440); R.update(0); await nap(1); }; R.heard(); await nap(1300); R.update(0); await nap(5); await look(); return { R, me, F, async at(x) { F.o.x = F.x = F.d = x; await look(); return R.lead('e'); } };
}
test('who walks along is with a friend only while that friend is near; from far away you can bring her home yourself', async () => {
  const W = await stand({ e: 1 }); assert.equal(W.R.mates.length, 1); assert.equal(await W.at(20), W.F); assert.equal(await W.at(66), W.F, 'not to and fro at the border'); assert.equal(await W.at(200), null, 'she is yours now'); assert.equal(await W.at(66), null); assert.equal(await W.at(50), W.F); W.R.dispose();
});
test('a friend who carries somebody in the arms does so at any distance: else she would be there twice', async () => {
  const W = await stand({}), { carries } = await import('../../web/sky/echo/mates_guest.js'); W.F.P.doing = { what: 'carry.thorn' }; assert.equal(carries(W.F.P), 'thorn'); await W.at(20); assert.equal(W.R.holder('thorn'), W.F); await W.at(90); assert.equal(W.R.holder('thorn'), W.F); W.F.P.doing = null; assert.equal(W.R.holder('thorn'), null); W.R.dispose();
});
let chromium = null; try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { /* no browser here */ }
test('what you tap is at least 44 high: the line with one friend, and Leave party', { skip: chromium ? false : 'no Playwright here' }, async () => {
  const { createFace } = await import('../../web/sky/echo/crew/face.js'); let css = ''; const head = { append: e => { css = e.textContent; } }, root = Object.assign(node(), { ownerDocument: { ...doc, head } }); createFace({ ui: { layer: node }, root, open() {} });
  const B = await chromium.launch(); try { const P = await B.newPage({ viewport: { width: 402, height: 874 } }); await P.setContent(`<style>*{box-sizing:border-box}button{border:0;padding:0;background:none}${css}</style><div class="sky" data-view="play" style="--l:14px;--sans:sans-serif"><div class="sky-hud" style="position:absolute;top:60px;left:0;right:0"><button class="cr-line"><span><i></i><b>Bo</b><small>Haunted House</small></span></button></div><div style="position:absolute;top:300px"><button class="cr-leave">Leave party</button></div></div>`);
    const high = q => P.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(), x = r.left + r.width / 2; let n = 0; for (let y = 0; y < 874; y++) if (document.elementFromPoint(x, y)?.closest(q)) n++; return n; }, q); const a = await high('.cr-line'), b = await high('.cr-leave'); assert.ok(a >= 44, 'the line: ' + a); assert.ok(b >= 44, 'Leave: ' + b); } finally { await B.close(); }
});
