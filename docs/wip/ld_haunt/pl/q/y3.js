const fs = process.getBuiltinModule('fs'); await ev(() => localStorage.setItem('wolkentuin.haunt.1', JSON.stringify({ soft: true, lit: ['library'], done: 1, seed: 11 }))).catch(e => log(e.message));
await open('lang=nl&film=0&hour=0.9&tier=medium&place=haunt'); await ev('(async () => {' + fs.readFileSync('plan.js', 'utf8') + '})()'); log('ready');
