log(await ev(() => { const w = JSON.parse(localStorage.getItem('echo.world.me')); return JSON.stringify(w).slice(0, 1500); }));
log(await ev(() => Object.keys(localStorage).map(k => k + ' ' + localStorage.getItem(k).length + ' ' + localStorage.getItem(k).slice(0, 200))));
log(await ev(() => H.state()));
