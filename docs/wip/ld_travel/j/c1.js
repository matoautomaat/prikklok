await open('lang=nl&place=castle&at=r5&film=0&hour=0.4&weather=clear&tier=medium&me=c'); await ev(() => H.film(20)); 
await ev(() => { const g = __sky; for (const k of ['task', 'seen']) g.save.tell('cs.' + k); });
const Q = await ev(() => { const g = __sky, r = g.C.plan.rests[5]; window.SP = [['r5', r.x, r.y, r.z, Math.PI], ['gate', 0, g.C.plan.F0, -14, Math.PI], ['hall', 0, g.C.plan.F0, -40, 0], ['hallin', 0, g.C.plan.F0, -28, 0]]; return SP; }); log(Q);
log(await ev(() => H.look(SP, 8)));
