// The sounds of a fight are formulas, and one roar took a phone 50 to 130 ms: a hiccup at the very first blows. Here they are worked out on
// another thread (sound_maker.js). Without that (an old phone, a test, a worker that does not answer) every file makes its own again, one a picture.
//   away.feed(kind, queue, out, { key, how, has, put }) -> true: the other thread takes this queue; false: make them yourself
//     queue what is still to be made · out a Set: what is on its way · put(item, samples) when it is there · away.on: is there another thread
export const MOST = 2, QUIET = 6000, REST = 20000; // so many at a time of each kind; no answer for so long: it does not work; nothing to do for so long: it goes home
export function createAway({ spawn = () => new Worker(new URL('./sound_maker.js', import.meta.url), { type: 'module', name: 'fight-sounds' }), can = () => typeof Worker === 'function' && typeof document !== 'undefined', later = (f, ms) => setTimeout(f, ms), no = t => clearTimeout(t) } = {}) {
  let hand = null, broken = false, n = 0, watch = null; const asked = new Map();
  const home = () => { no(watch); watch = null; hand?.terminate(); hand = null; };
  function fail() { if (broken) return; broken = true; home(); const all = [...asked.values()]; asked.clear(); for (const f of all) f(null); }
  const mind = () => { no(watch); watch = later(() => asked.size ? fail() : home(), asked.size ? QUIET : REST); };
  function start() {
    if (hand || broken) return !!hand; if (!can()) return false;
    try { hand = spawn(); hand.onmessage = ({ data }) => { const f = asked.get(data.n); asked.delete(data.n); mind(); f?.(data.d); }; hand.onerror = e => { e?.preventDefault?.(); fail(); }; } catch { broken = true; hand = null; }
    return !!hand;
  }
  return {
    get on() { return !broken && can(); },
    feed(kind, queue, out, { key, how, has, put }) {
      if (!start()) return false;
      while (queue.length && out.size < MOST) {
        const q = queue.shift(), k = key(q); if (out.has(k) || has(k)) continue; out.add(k); const id = ++n;
        asked.set(id, d => { out.delete(k); if (d) { if (!has(k)) put(q, d); } else if (broken) queue.unshift(q); }); if (asked.size === 1) mind();
        try { hand.postMessage({ n: id, kind, how: how(q) }); } catch { fail(); return false; }
      }
      return true;
    },
  };
}
export const away = createAway();
