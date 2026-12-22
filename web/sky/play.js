// CLOUD GARDEN: the page that opens the game by itself (play.html). Nothing goes to a server: the rules run here
// and what you have is kept in this browser.
// ?lang=zh the other language, ?tier=low|medium|high a fixed picture quality, ?fresh=1 begin all over again,
// ?place=lotus|clockwork|roofs|sky|tree one of the older gardens (only to walk in).
import { start } from './main.js';
import { texts } from './texts.js';

const q = new URLSearchParams(location.search), lang = q.get('lang') || (navigator.language || 'nl').slice(0, 2), t = texts(lang), id = q.get('me') || 'me';
document.documentElement.lang = t.lang; document.title = t('name');
if (q.get('fresh')) for (const k of ['echo.world.', 'echo.state.', 'sky.save.']) try { localStorage.removeItem(k + id); } catch { /* private window */ }
const back = () => { if (history.length > 1) history.back(); else location.href = '../'; };
start({ root: document.body, lang: t.lang, me: { id }, onExit: back, opts: { place: q.get('place'), tier: ['low', 'medium', 'high'].includes(q.get('tier')) ? q.get('tier') : null } }).then(g => Object.defineProperty(window, '__sky', { configurable: true, get: () => g.debug })); // for the tests
