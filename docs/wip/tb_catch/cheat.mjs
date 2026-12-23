// cheating through the actions: two fights open at once, the same animal twice, a trainer twice in his rest, rocks without steps
const R0 = '/home/user/prikklok-turtle/web/sky/echo/rules/';
const [{ createCore, applyAnswer, emptyState }, { memoryDb }, C, { createField }, { wildsAt }, { HOMES, FINDS }, { rng }] = await Promise.all(['core', 'memory', 'catch', 'field', 'wilds', 'homes', 'rand'].map(f => import(R0 + f + '.js')));
let now = 1.76e12, S = emptyState(), n = 0; const R = rng(4), core = createCore(memoryDb(), { HOMES, FINDS });
const go = async (action, args = {}, ms = 3000) => { now += ms; const a = await core.run({ staff: 'me', action, args: { rid: 'rid-' + n++, ...args }, now, roll: R }); S = applyAnswer(S, a); return a; };
const tryIt = (a, x) => go(a, x).then(r => ({ won: r.won, how: r.how, got: r.got, ok: r.ok, creature: !!r.creature }), e => e.code);
const play = (a, lantern) => { const F = createField({ ...a, catching: a.luck && C.catchingOf(a.luck) }); while (!F.done) F.act(lantern && F.need === 'choice' ? { lantern } : F.advice()); return F; };
await go('hello'); await go('start', { species: 'bambas' });
const w = wildsAt(now + 9000, HOMES).find(w => w.area === 'meadow' && w.level === 2);
const a = await go('fight', { wild: w.id }), b = await go('fight', { wild: w.id }), c = await go('fight', { wild: w.id });
console.log('wild, three open fights:'); for (const f of [a, b, c]) { const F = play(f, 'paper'); console.log('  ', F.result.how, JSON.stringify(await tryIt('fightEnd', { fight: f.fight, choices: F.log }))); }
console.log('  friends', S.creatures.length, 'of', new Set(S.creatures.map(c => c.from + c.species + c.level)).size, 'different; then catch', JSON.stringify(await tryIt('catch', { wild: w.id, lantern: 'paper' })));
for (let k = 0; k < 9; k++) await go('feed', { id: S.creatures[0].id, n: 1 }).catch(() => {});
S.creatures.length; const l = []; for (let k = 0; k < 4; k++) l.push(await go('fight', { trainer: 'meadow.easy' }));
console.log('trainer, four open fights:'); for (const f of l) { const F = play(f); console.log('  ', F.result.how, JSON.stringify(await tryIt('fightEnd', { fight: f.fight, choices: F.log }))); }
console.log('rocks without a step:', JSON.stringify(await tryIt('trial', { id: 'push_meadow' })));
