// a land that does not load: its model file, then its living part, then its plan
const { p: P } = get(); const bad = async (pat, how) => { await P.route(pat, r => how === 'cut' ? r.abort() : r.fulfill({ status: 500, body: '' })); };
await bad('**/assets/castle.pack*', 'cut'); await open('lang=nl&film=0&weather=clear&hour=0.4&tier=medium&place=castle').catch(e => log('open', e.message.slice(0, 200))); await shot('bad_pack'); log(await ev(() => BOT.info()));
