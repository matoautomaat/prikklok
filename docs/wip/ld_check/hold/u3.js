// the saved place: you stood in the haunted house, the game opens there again; then in Chinese
await open('lang=zh&film=0&weather=clear&hour=0.5&tier=medium'); log(await ev(() => [BOT.info(), document.body.innerText.slice(0, 200)])); await shot('saved');
