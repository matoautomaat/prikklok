// The game folder and the real service rules behind one address, for playing the snow quest: node tests/play/snow_serve.mjs <root> <port>
// Several players (?me=a), who hear each other when two pages are open in one browser. Only on this machine, nothing goes to a real server.
//   /shift?ms=86400000   the clock of the service AND of pages opened after it jumps ahead (an open page: window.__shift(ms))
//   /state?me=a          the saved state as it is; POST = lay these fields over it        /fail?a=snow   this action finds no connection ('*': none does; '' : fine again)
//   /grow?me=a           the animals of a are grown up: then the first one can carry you
//   /log                 every call          a name that begins with t_ tests the game (the switch that opens every skill)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const R = path.resolve(process.argv[2]), port = +process.argv[3], F = pathToFileURL(R + '/supabase/functions/echo/').href;
const { createCore } = await import(F + 'rules/core.js'), { verifiedHunts, sayNo } = await import(F + 'server.js'), { memoryDb } = await import(pathToFileURL(R + '/web/sky/echo/rules/memory.js').href);
const { lastStage } = await import(F + 'rules/grow.js'); const db = memoryDb(process.argv[4] ? { data: JSON.parse(fs.readFileSync(process.argv[4], "utf8")) } : {}), core = createCore(db, undefined, verifiedHunts), log = []; let fail = '', off = 0;
const now = () => Date.now() + off, run = (staff, action, args) => core.run({ staff, tester: /^t_/.test(staff), action, args, now: now(), roll: Math.random });
const born = {}, ready = me => (born[me] ||= run(me, 'start', { species: 'porsela' }).catch(() => {}));
const lay = (to, from) => { for (const [k, v] of Object.entries(from)) if (v && typeof v === 'object' && !Array.isArray(v) && to[k] && typeof to[k] === 'object') lay(to[k], v); else to[k] = v; };
const T = { js: 'text/javascript', css: 'text/css', html: 'text/html', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', mp3: 'audio/mpeg', mp4: 'video/mp4' };
const PAGE = () => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><script>{let o=${off};const D=Date,n=D.now.bind(D);window.__shift=ms=>{o+=ms};window.Date=class extends D{constructor(...a){a.length?super(...a):super(n()+o)}static now(){return n()+o}}}</script><link rel="stylesheet" href="../styles.css"><link rel="stylesheet" href="sky.css"></head><body><script type="module" src="snow_page.js"></script></body></html>`;
const JS = `const q=new URLSearchParams(location.search),me=q.get('me')||'me',root=document.createElement('div');root.id='sky-root';document.body.append(root);document.documentElement.classList.add('rush-open');
const call=async(action,args={})=>{const r=await fetch('/echo',{method:'POST',body:JSON.stringify({me,action,args})}),b=await r.json();if(!r.ok)throw Object.assign(new Error(b.code),b);return b};
const talk={call:async()=>({room:'0123456789abcdef0123456789abcdef',who:(me.replace(/[^a-z0-9]/g,'')+'0000000000').slice(0,10),name:me,now:Date.now(),until:Date.now()+864e5}),line({topic,msg,up}){const c=new BroadcastChannel(topic);let on=false;c.onmessage=e=>msg(e.data[0],e.data[1]);setTimeout(()=>{on=true;up(true)},50);return{get up(){return on},send:(k,o)=>{if(on)c.postMessage([k,o]);return on},close(){on=false;c.close()}}}};
const {start}=await import('./main.js');const g=await start({root,lang:q.get('lang')||'en',me:{id:me,name:me},onExit(){},call,opts:{combat:'wild',tier:q.get('tier'),hour:q.get('hour')?+q.get('hour'):null,weather:q.get('weather')||'clear',place:q.get('place'),talk}});Object.defineProperty(window,'__sky',{get:()=>g.debug})`;
http.createServer(async (q, s) => {
  const u = new URL(q.url, 'http://x'), me = u.searchParams.get('me') || 'me', say = (o, st = 200, type = 'application/json') => { s.writeHead(st, { 'content-type': type, 'cache-control': 'no-store' }); s.end(typeof o === 'string' ? o : JSON.stringify(o)); };
  let b = ''; if (q.method === 'POST') for await (const c of q) b += c;
  if (u.pathname === '/shift') { off += +u.searchParams.get('ms') || 0; return say({ off }); }
  if (u.pathname === '/now') return say({ now: now() });
  if (u.pathname === '/fail') { fail = u.searchParams.get('a') || ''; return say({ fail }); }
  if (u.pathname === '/log') return say(log);
  if (u.pathname === '/state') { await ready(me); if (b) lay(db.S.players[me], JSON.parse(b)); return say(db.S.players[me]); }
  if (u.pathname === '/grow') { await ready(me); const l = Object.values(db.S.creatures).filter(c => c.staff === me); for (const c of l) c.stage = Math.max(0, lastStage(c.species)); return say(l); }
  if (u.pathname === '/echo') {
    const { me: who = 'me', action, args } = JSON.parse(b); await ready(who); let st = 200, out;
    try { if (fail === '*' || fail === action) throw Object.assign(new Error('x'), { code: 'CONNECT_TIMEOUT' }); out = action === 'speed' ? {} /* the page's own measurement: server.js answers it before the rules */ : await run(who, action, args); } catch (e) { const r = sayNo(e, console.error); st = r.status; out = r.body; console.log('refused', who, action, JSON.stringify(args).slice(0, 200), st, out.code); }
    log.push({ t: now(), who, action, st, ...(action === 'snow' ? { do: args.do, who2: args.who, snow: out.snow } : {}), ...(st > 200 ? { code: out.code } : {}), ...(action === 'huntEnd' ? { ok: out.ok, how: out.how, won: out.won, key: out.key } : {}) }); return say(out, st);
  }
  if (u.pathname === '/sky/snow.html') return say(PAGE(), 200, 'text/html');
  if (u.pathname === '/sky/snow_page.js') return say(JS, 200, 'text/javascript');
  fs.readFile(path.join(R, 'web', path.normalize(decodeURIComponent(u.pathname))), (e, d) => { if (e) return say('', 404, 'text/plain'); s.writeHead(200, { 'content-type': T[u.pathname.split('.').pop()] || 'application/octet-stream' }); s.end(d); });
}).listen(port, '127.0.0.1', () => console.log('up', port));
