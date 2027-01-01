// every line as one picture on nothing, 2560x1184: words/<nr>.png
const { chromium } = require('playwright'), fs = require('fs'), S = __dirname + '/'; (async () => { fs.mkdirSync('words', { recursive: true });
  const { LINES } = await import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(S + 'last_words.js', 'utf8'))), css = fs.readFileSync(S + 'last_film.js', 'utf8').match(/const CSS = `([^`]*)`/)[1];
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 592 }, deviceScaleFactor: 2 });
  for (const [i, l] of LINES.entries()) { await p.setContent(`<style>body{margin:0;background:none}${css}</style><div class=rosetale><p class="${l.who}" style="opacity:1"><i lang=en>${l.en}</i><b lang=zh>${l.zh}</b></p></div>`); await p.screenshot({ path: `words/${i}.png`, omitBackground: true }); }
  fs.writeFileSync('words/lines.json', JSON.stringify(LINES)); await b.close(); })();
