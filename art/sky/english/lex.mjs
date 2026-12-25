// Finds every string and template in a JavaScript source, without a parser from outside.
//   lex(src) -> [{ a, b, q, key, holes: [[from, to]], prev, next }]    a..b with the quotes; holes: the ${...} of a template
// key is the text as it stands in the source; every ${...} in it is written {0}, {1}, ...
const WORD = /[\w$]/, BEFORE = /(?:^|[^\w$.])(?:return|typeof|case|in|of|do|else|void|delete|throw|new|await|yield)$/;
export function lex(src) {
  const out = [], n = src.length;
  let last = ''; // the last bits of code, to tell a regular expression from a division
  const code = (i, end) => { // from i up to the closing brace of a ${ (end) or the end of the file; gives the place after it
    let deep = 0;
    while (i < n) {
      const c = src[i], d = src[i + 1];
      if (c === '/' && d === '/') { while (i < n && src[i] !== '\n') i++; continue; }
      if (c === '/' && d === '*') { i = src.indexOf('*/', i + 2) + 2; if (i < 2) return n; continue; }
      if (c === "'" || c === '"') {
        const a = i++; while (i < n && src[i] !== c) i += src[i] === '\\' ? 2 : 1;
        out.push({ a, b: ++i, q: c, key: src.slice(a + 1, i - 1), holes: [] }); last = 'x'; continue;
      }
      if (c === '`') { i = tpl(i); last = 'x'; continue; }
      if (c === '/' && (!last || !/[\w$)\]}]$/.test(last) || BEFORE.test(last))) {
        let set = false; i++;
        while (i < n && (set || src[i] !== '/') && src[i] !== '\n') { if (src[i] === '\\') i++; else if (src[i] === '[') set = true; else if (src[i] === ']') set = false; i++; }
        i++; while (WORD.test(src[i] || '')) i++; last = 'x'; continue;
      }
      if (c === '{') deep++;
      if (c === '}') { if (end && !deep) return i; deep--; }
      if (/\s/.test(c)) { if (WORD.test(last.slice(-1)) && WORD.test((src.slice(i).match(/\S/) || [''])[0])) last += ' '; } else last = (last + c).slice(-12);
      i++;
    }
    return n;
  };
  const tpl = a => {
    const T = { a, b: 0, q: '`', key: '', holes: [] }; out.push(T); let i = a + 1;
    while (i < n && src[i] !== '`') {
      if (src[i] === '\\') { T.key += src.slice(i, i + 2); i += 2; continue; }
      if (src[i] === '$' && src[i + 1] === '{') { const from = i; last = ''; i = code(i + 2, true) + 1; T.key += `{${T.holes.length}}`; T.holes.push([from, i]); continue; }
      T.key += src[i++];
    }
    T.b = i + 1; return T.b;
  };
  code(0, false);
  return out;
}
