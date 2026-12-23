await fresh(); await open('lang=nl&film=0&weather=clear&hour=0.4&tier=medium', { empty: true });
await shot('new_0'); log(await ev(() => [BOT.info(), localStorage.length, Object.keys(localStorage)]));
log('text', await ev(() => document.querySelector('.sky').innerText.slice(0, 300)));
