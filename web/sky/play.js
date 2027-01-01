// CLOUD GARDEN: the page that opens the game by itself (play.html). Nothing goes to a server: the rules run here
// and what you have is kept in this browser.
// ?lang=zh the other language, ?tier=low|medium|high a fixed picture quality, ?fresh=1 begin all over again,
// ?place=lotus|clockwork|roofs|sky|tree one of the older gardens (only to walk in).
// To try things out: ?at=resto|front|bar|south|veranda|terrace|lawn|... begin at the restaurant (HERE in echo/resto.js), &yaw=1.57 where you look, &who=xin,
// &hour=0.4 (0..1) and &weather=clear an hour and a weather that stay; &day=0..5 the colours of that day (echo/day/palettes.js).
import { script, start } from './open.js'; // it asks again when a file does not come

const q = new URLSearchParams(location.search), combat = q.get('combat') ?? '1', demo = ['demo', 'raijin'].includes(combat), id = q.get('me') || (demo && 'training-' + combat) || (q.get('at') ? 'resto' : 'me'), num = k => (q.has(k) && isFinite(+q.get(k)) ? +q.get(k) : null);
if (q.get('fresh')) for (const k of ['echo.world.', 'echo.state.', 'sky.save.']) try { localStorage.removeItem(k + id); } catch { /* private window */ }
const snow = q.get('snow') ? await import('./echo/snow/try.js') : null, had = await snow?.begin(id, q.get('snow')); // ?snow=cage|key|pal|both|rise|day|melt: one moment of the snow quest
const rose = q.get('rose') ? await import('./echo/rose/try.js') : null, was = await rose?.begin(id, q.get('rose')); // ?place=haunt&rose=midnight|carry|house|dream|boss|chair|film1|film2|films|awake|dusk|gone: one moment of the Hundred-Year Night
const opts = { place: q.get('place') || (demo ? 'isles' : null), tier: ['low', 'medium', 'high'].includes(q.get('tier')) ? q.get('tier') : null, who: q.get('who') }; import('./early.js').then(m => m.early({ id, opts })).catch(() => {});
const lang = q.get('lang') || (navigator.language || 'en').slice(0, 2);
script(() => import('./texts.js')).then(({ texts }) => { const t = texts(lang); document.documentElement.lang = t.lang; document.title = t('name'); }).catch(() => {});
const back = () => { if (history.length > 1) history.back(); else location.href = '../'; };
// &friends=1 playing together without a server: two tabs of one browser see each other (each its own &me=an, &name=An). No other computer hears it
const pretend = !q.get('friends') ? null : { call: async () => ({ room: 'sky-only-in-this-browser', name: q.get('name') || id, now: Date.now(), until: Date.now() + 864e5 }), line({ topic, msg, up }) { const c = new BroadcastChannel(topic); let on = false; c.onmessage = e => msg(e.data[0], e.data[1]); setTimeout(() => { on = true; up(true); }, 50); return { get up() { return on; }, send: (k, o) => { if (on) c.postMessage([k, o]); return on; }, close() { on = false; c.close(); } }; } };
start({ root: document.body, lang, me: { id, name: q.get('name') || '' }, onExit: back, opts: { ...opts, combat: combat !== '0', training: demo ? combat : null, at: q.get('at'), yaw: num('yaw'), hour: num('hour'), day: num('day'), weather: q.get('weather'), talk: pretend } }).then(g => { Object.defineProperty(window, '__sky', { configurable: true, get: () => g.debug }); if (had === false) snow.first(g); else if (was === false) rose.first(g); else rose?.after(g, q.get('rose'), q.has('at')); }); // for the tests
