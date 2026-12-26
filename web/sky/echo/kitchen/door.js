// WOK TOGETHER: the door of the kitchen game. Small, and the only thing of it that is there before somebody presses the button or a friend asks.
// echo/resto.js makes it and asks it first. The game itself is index.js, fetched on the first press.
//   const D = createDoor(X)      X: what every part of the restaurant gets, with place: { part(name), site(p), come(), room, hop, play(), parts }
//   D.near      the button in the kitchen: { id, d, icon, label, use }      D.busy  'cook' while you play      D.menuOpen  its sheet or its round is on the screen
//   D.join(d)   the line of "playing together" (friends.js), or null         D.update(dt)  last thing of the restaurant in every picture      D.stop()  D.dispose()
const AROUND = [-20.9, -2.05, -18.3, -0.95], WAITS = 6000, ASKS = 24000; // the middle table; ms a table that is not heard any more still counts; ms an unanswered question stays
const heard = d => { try { const a = JSON.parse(d); return Array.isArray(a) ? a : []; } catch { return []; } };

export function createDoor(X) {
  const { place: at, me } = X, ears = new Set(), clock = () => performance.now(); let line = null, off = null, was = '', game = null, coming = null, closed = false, table = null, opening = false, failed = false;
  // One line for the game, however often the real one comes and goes: a phone that sleeps for a moment gets a new one with the same name
  const link = { get me() { return line?.me || was; }, get on() { return !!line; }, list: () => line?.list() || [], send: m => line?.send(m) || false, hear(f) { ears.add(f); return () => ears.delete(f); } };
  const tell = (P, m) => { for (const f of [...ears]) f(P, m); };
  function hear(P, m) {
    if (closed || m.k !== 'q') return; if (line?.me) was = line.me; const [k, , shift, ids] = heard(m.d);
    if (k === 'open' && Array.isArray(ids)) { if (ids[0] === P.id) table = ids.length < 4 && !ids.includes(link.me) ? { id: m.id, from: P.id, shift, t: clock() } : null; } else if ((k === 'go' || k === 'out') && table?.id === m.id && table.from === P.id) table = null;
    if (game) return tell(P, m); if (k === 'ask' && Date.now() - asked > 3000) { asked = Date.now(); const t = clock(); need().then(G => { if (G && clock() - t < ASKS) tell(P, m); }); } // asked before the game was here: it hears it now
  }
  let asked = 0;
  const need = () => (coming ||= import('./index.js').then(async m => { if (closed) return null; const G = await m.createRound(X, link); if (closed) { G.dispose(); return null; } failed = false; return (game = G); }).catch(e => { console.warn('sky: no kitchen game', e); coming = null; failed = true; return null; }));
  async function use() { if (opening || game?.menuOpen) return; opening = true; const t = waiting(); X.audio?.play?.('tap'); try { const G = await need(); if (closed) return; if (!G) { X.ui?.say?.(X.t('errTitle'), { icon: 'offline' }); return; } if (at.play() && !at.parts.combat?.on) G.open(t?.id || null); } finally { opening = false; } }
  const waiting = () => (table && clock() - table.t < WAITS ? table : null);
  return {
    get near() {
      if (closed || !at.part('kitchen') || at.room !== 'kitchen' || game?.menuOpen) return null; const q = at.site(me), d = Math.hypot(Math.max(AROUND[0] - q.x, 0, q.x - AROUND[2]), Math.max(AROUND[1] - q.z, 0, q.z - AROUND[3])), t = waiting();
      return { id: 'cook', d: t ? 0.6 : d < 1.6 ? 1.2 : 1.9, at: null, icon: 'bowl', label: X.t(opening ? 'do.cook.wait' : t ? 'do.cook.join' : 'do.cook'), use }; // everywhere in the kitchen; what you stand right before comes first
    },
    get busy() { return game?.busy || ''; }, get menuOpen() { return !!game?.menuOpen; }, get game() { return game; }, get failed() { return failed; }, need,
    join(d) { if (d === line) return; off?.(); off = null; line = d; if (d) { if (d.me) was = d.me; off = d.hear(hear); } else table = null; game?.line?.(!!d); },
    update(dt) { game?.update(dt); }, stop() { game?.stop(); },
    dispose() { if (closed) return; closed = true; off?.(); off = null; ears.clear(); game?.dispose(); game = null; },
  };
}
