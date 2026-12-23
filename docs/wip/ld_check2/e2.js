log(await ev(() => [...document.querySelectorAll('.sky-map button')].map(b => b.dataset.k + ':' + b.textContent.trim())));
await shot('map_open');
