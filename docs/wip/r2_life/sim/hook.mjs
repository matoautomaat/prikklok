// for node: the files of the game, with fetch.js replaced (bytes from disk, no pictures)
export async function resolve(s, c, n) { if (s.endsWith('fetch.js')) return { url: 'stub:fetch', shortCircuit: true }; const r = await n(s, c); return r; }
export async function load(u, c, n) { if (u === 'stub:fetch') return { format: 'module', shortCircuit: true, source: `import { readFile } from 'node:fs/promises'; import { fileURLToPath } from 'node:url';
export const LIMIT = 1, got = {}, slow = () => {}, within = p => p; export async function bytes(u) { const b = await readFile(fileURLToPath(u)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); } export async function picture() { return { width: 64, height: 64 }; } export const once = t => t, sheet = url => ({ url, most: 0 }), squeeze = i => i;` };
  if (/\/web\/sky\/.*\.js$/.test(u)) return { format: 'module', shortCircuit: true, source: await (await import('node:fs/promises')).readFile(new URL(u)) }; return n(u, c); }
