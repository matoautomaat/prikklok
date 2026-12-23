import fs from 'fs'; import zlib from 'zlib';
const { read } = await import('/home/user/prikklok-r2/web/sky/echo/crowd_pack.js');
for (const f of process.argv.slice(2)) { let b = fs.readFileSync(f); if (b[0]===0x1f) b = zlib.gunzipSync(b); const { parts } = read(new Uint8Array(b)); let a=0,l=0; for (const k in parts) if (k.endsWith('~')) l+=parts[k].index.count/3; else a+=parts[k].index.count/3; console.log(f, a, l); }
