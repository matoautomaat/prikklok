// Which names does a script use that nobody ever made? Only that: no style, no opinions. Reads every script with the parser that is inside Node itself, so
// nothing has to be installed. It runs as a program of its own, because that parser only opens with a switch:
//   node --expose-internals tests/sky/names.mjs <file or folder> ...      prints a list [{ file, line, name }] as JSON. names.test.mjs does this for the game
import { createRequire, stripTypeScriptTypes } from 'node:module'; import { readFileSync, readdirSync, statSync } from 'node:fs'; import { join } from 'node:path'; import vm from 'node:vm';
const { parse } = createRequire(import.meta.url)('internal/deps/acorn/acorn/dist/acorn');

// what the language has, and what browsers, workers and the server give. Something real is missing? Add it here. Short names that are easily a mistake
// (name, event, status, top, length ...) stay out on purpose: write window.name if you mean it
const LANGUAGE = vm.runInNewContext('Object.getOwnPropertyNames(globalThis)');
const PLACE = `window self globalThis document navigator location history screen localStorage sessionStorage indexedDB caches crypto performance console fetch Request Response Headers FormData Blob File FileReader URL URLSearchParams
  setTimeout clearTimeout setInterval clearInterval queueMicrotask structuredClone requestAnimationFrame cancelAnimationFrame requestIdleCallback cancelIdleCallback getComputedStyle matchMedia innerWidth innerHeight devicePixelRatio scrollTo
  addEventListener removeEventListener dispatchEvent alert confirm prompt atob btoa Event CustomEvent MessageEvent PointerEvent MouseEvent KeyboardEvent TouchEvent EventTarget AbortController AbortSignal DOMException DOMParser DOMRect DOMMatrix Path2D
  Node Element HTMLElement HTMLCanvasElement HTMLImageElement HTMLVideoElement SVGElement Image Audio ImageData ImageBitmap createImageBitmap OffscreenCanvas CSS CSSStyleSheet MutationObserver ResizeObserver IntersectionObserver PerformanceObserver
  AudioContext webkitAudioContext OfflineAudioContext AudioBuffer AudioWorkletNode WebGLRenderingContext WebGL2RenderingContext WebSocket Worker SharedWorker WorkerGlobalScope DedicatedWorkerGlobalScope postMessage onmessage importScripts MessageChannel MessagePort BroadcastChannel
  TextEncoder TextDecoder TextDecoderStream ReadableStream WritableStream TransformStream CompressionStream DecompressionStream Notification DeviceOrientationEvent SpeechSynthesisUtterance speechSynthesis Deno`.split(/\s+/);
const KNOWN = new Set([...LANGUAGE, ...PLACE, 'undefined', 'NaN', 'Infinity']);

export function unknown(code, known = KNOWN) {
  const tree = parse(code, { ecmaVersion: 'latest', sourceType: 'module', locations: true, allowHashBang: true }), uses = [];
  const open = (up, fn = false) => ({ up, fn, has: new Set() }), home = s => { while (!s.fn) s = s.up; return s; };
  const made = (p, s, walk) => { // the names a pattern makes; what stands in it as a value is only used
    if (!p) return; if (p.type === 'Identifier') s.has.add(p.name); else if (p.type === 'ObjectPattern') for (const q of p.properties) { if (q.type === 'RestElement') made(q.argument, s, walk); else { if (q.computed) walk(q.key); made(q.value, s, walk); } }
    else if (p.type === 'ArrayPattern') for (const q of p.elements) made(q, s, walk); else if (p.type === 'AssignmentPattern') { walk(p.right); made(p.left, s, walk); } else if (p.type === 'RestElement') made(p.argument, s, walk);
  };
  const go = (n, s) => {
    if (!n) return; if (Array.isArray(n)) { for (const q of n) go(q, s); return; } if (typeof n.type !== 'string') return; const walk = q => go(q, s);
    switch (n.type) {
      case 'Identifier': uses.push([n.name, s, n.loc.start.line]); return;
      case 'VariableDeclaration': for (const d of n.declarations) { made(d.id, n.kind === 'var' ? home(s) : s, walk); walk(d.init); } return;
      case 'FunctionDeclaration': case 'FunctionExpression': case 'ArrowFunctionExpression': {
        if (n.type === 'FunctionDeclaration' && n.id) s.has.add(n.id.name); const f = open(s, true); if (n.type !== 'ArrowFunctionExpression') f.has.add('arguments'); if (n.type === 'FunctionExpression' && n.id) f.has.add(n.id.name);
        for (const p of n.params) made(p, f, q => go(q, f)); go(n.body.type === 'BlockStatement' ? n.body.body : n.body, f); return; }
      case 'ClassDeclaration': case 'ClassExpression': { const c = open(s); if (n.id) (n.type === 'ClassDeclaration' ? s : c).has.add(n.id.name); go(n.superClass, c); go(n.body.body, c); return; }
      case 'MethodDefinition': case 'PropertyDefinition': case 'Property': if (n.computed) walk(n.key); if (n.type === 'PropertyDefinition') { const f = open(s, true); go(n.value, f); } else walk(n.value); return;
      case 'StaticBlock': go(n.body, open(s, true)); return;
      case 'MemberExpression': walk(n.object); if (n.computed) walk(n.property); return;
      case 'UnaryExpression': if (n.operator === 'typeof' && n.argument.type === 'Identifier') return; walk(n.argument); return; // asking whether it is there is allowed
      case 'BlockStatement': go(n.body, open(s)); return;
      case 'ForStatement': { const b = open(s); go([n.init, n.test, n.update, n.body], b); return; }
      case 'ForInStatement': case 'ForOfStatement': { const b = open(s); go([n.left, n.right, n.body], b); return; }
      case 'SwitchStatement': walk(n.discriminant); { const b = open(s); go(n.cases, b); } return;
      case 'CatchClause': { const b = open(s); made(n.param, b, q => go(q, b)); go(n.body.body, b); return; }
      case 'LabeledStatement': walk(n.body); return; case 'BreakStatement': case 'ContinueStatement': case 'MetaProperty': return;
      case 'ImportDeclaration': for (const q of n.specifiers) s.has.add(q.local.name); return;
      case 'ExportNamedDeclaration': walk(n.declaration); if (!n.source) for (const q of n.specifiers) walk(q.local); return; case 'ExportAllDeclaration': return;
      default: for (const k in n) if (k !== 'type' && k !== 'loc' && n[k] && typeof n[k] === 'object') go(n[k], s); // the rest makes no names: look inside
    }
  };
  const top = open(null, true); go(tree.body, top); // names may be made further down than they are used, so look only when everything has been read
  return uses.filter(([name, s]) => { for (; s; s = s.up) if (s.has.has(name)) return false; return !known.has(name); }).map(([name, , line]) => ({ name, line }));
}

const scripts = p => (statSync(p).isDirectory() ? readdirSync(p).sort().flatMap(f => scripts(join(p, f))) : /\.(m?js|ts|html)$/.test(p) ? [p] : []);
if (process.argv[2] === '--code') console.log(JSON.stringify(unknown(process.argv[3])));
else if (process.argv[2]) {
  const files = process.argv.slice(2).flatMap(scripts), bad = [];
  for (const file of files) { const text = readFileSync(file, 'utf8'), parts = file.endsWith('.html') ? [...text.matchAll(/<script(?![^>]*\b(?:src|type="(?:importmap|application\/json)"))[^>]*>([\s\S]*?)<\/script>/g)].map(m => [m[1], text.slice(0, m.index).split('\n').length - 1]) : [[file.endsWith('.ts') ? stripTypeScriptTypes(text) : text, 0]];
    for (const [code, from] of parts) try { for (const u of unknown(code)) bad.push({ file, line: u.line + from, name: u.name }); } catch (e) { bad.push({ file, line: (e.loc?.line || 0) + from, name: 'cannot be read: ' + e.message }); } }
  console.log(JSON.stringify({ files: files.length, bad }));
}
