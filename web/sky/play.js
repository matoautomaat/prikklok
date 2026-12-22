// CLOUD GARDEN: the page that opens the game by itself (play.html).
// ?place=lotus|clockwork|roofs|sky|tree, ?lang=zh the other language, ?tier=low|medium|high a fixed picture quality.
import { start } from './main.js';
import { texts } from './texts.js';

const q = new URLSearchParams(location.search), lang = q.get('lang') || (navigator.language || 'nl').slice(0, 2), t = texts(lang);
document.documentElement.lang = t.lang; document.title = t('name');
const back = () => { if (history.length > 1) history.back(); else location.href = '../'; };
start({ root: document.body, lang: t.lang, onExit: back, opts: { place: q.get('place'), tier: ['low', 'medium', 'high'].includes(q.get('tier')) ? q.get('tier') : null } }).then(g => { window.__sky = g.debug; }); // for the tests
