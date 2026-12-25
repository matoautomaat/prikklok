// the web folder + the real service rules (supabase copy, as deployed) behind one address
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const R = process.argv[2], port = +process.argv[3], F = R + '/supabase/functions/echo/';
const { createCore } = await import(F + 'rules/core.js'), { verifiedHunts, sayNo } = await import(F + 'server.js'), { memoryDb } = await import(R + '/web/sky/echo/rules/memory.js');
const core = createCore(memoryDb(), undefined, verifiedHunts), log = []; let fail = '';
await core.run({ staff: 'me', action: 'start', args: { species: 'porsela' }, now: Date.now(), roll: Math.random });
const T = { js: 'text/javascript', css: 'text/css', html: 'text/html', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };
const PAGE = '<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><link rel="stylesheet" href="../styles.css"><link rel="stylesheet" href="sky.css"></head><body><script type="module" src="staff.js"></script></body></html>';
const JS = `const root=document.createElement('div');root.id='sky-root';document.body.append(root);document.documentElement.classList.add('rush-open');
const call=async(action,args={})=>{const r=await fetch('/echo',{method:'POST',body:JSON.stringify({action,args})}),b=await r.json();if(!r.ok)throw Object.assign(new Error(b.code),b);return b};
const q=new URLSearchParams(location.search),{start}=await import('./main.js');
const g=await start({root,lang:q.get('lang')||'nl',me:{id:'me'},onExit(){},call,opts:{combat:'wild',tier:q.get('tier'),hour:+(q.get('hour')||.4),weather:'clear',place:q.get('place')}});Object.defineProperty(window,'__sky',{get:()=>g.debug});`;
http.createServer(async (q, s) => { const u = new URL(q.url, 'http://x');
  if (u.pathname === '/fail') { fail = u.searchParams.get('a') || ''; return s.end('ok'); }
  if (u.pathname === '/log') return s.end(JSON.stringify(log));
  if (u.pathname === '/echo') { let b = ''; for await (const c of q) b += c; const { action, args } = JSON.parse(b), t = process.cpuUsage(); let st = 200, out;
    try { if (fail === action) throw Object.assign(new Error('x'), { code: 'CONNECT_TIMEOUT' }); out = await core.run({ staff: 'me', action, args, now: Date.now(), roll: Math.random }); } catch (e) { const r = sayNo(e, console.error); st = r.status; out = r.body; }
    const d = process.cpuUsage(t); log.push({ action, st, size: b.length, cpu: Math.round((d.user + d.system) / 1000), ...(st > 200 ? { code: out.code } : {}), ...(action === 'huntEnd' ? { how: out.how, ok: out.ok, xp: out.heroXP } : {}) }); s.writeHead(st, { 'content-type': 'application/json' }); return s.end(JSON.stringify(out)); }
  if (u.pathname === '/sky/staff.html') { s.writeHead(200, { 'content-type': 'text/html' }); return s.end(PAGE); }
  if (u.pathname === '/sky/staff.js') { s.writeHead(200, { 'content-type': 'text/javascript' }); return s.end(JS); }
  const f = path.join(R, 'web', path.normalize(u.pathname)); fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream' }); s.end(d); }); }).listen(port, '127.0.0.1', () => console.log('up', port));
