// WOLKENTUIN, the Hundred-Year Night: a part whose own maker is not ready. It does nothing but keep the promise, so that the story can be walked from end to end. Each file that still uses it is replaced by its owner.
const nap = s => new Promise(r => setTimeout(r, s * 1000));
export function wait(K, name, sec) { // a film or a scene that is only a line of text
  let end = null; return { stub: true, get on() { return !!end; }, go(done) { if (end) return; const f = end = r => { if (end !== f) return; end = null; done?.(r); }; K.tell_?.(name); nap(sec).then(() => f('end')); }, stop() { end?.('skip'); } };
}
