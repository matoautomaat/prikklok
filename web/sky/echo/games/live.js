// SMALL GAMES, where they meet a land: the living part of the park or the fair keeps everything it had, and gets the games beside it.
//   withGames(part, X, spots, { stamp })     spots: [{ x, z, r, game, v, gate, ride }]     The shell itself is fetched when you come near one, or when a friend asks.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { GAMES, say as words } from './list.js';
import { PARTY, NAME } from '../party/list.js';
import { icon } from '../../icons.js';

const party = g => g === 'party' || !!PARTY[g], NEAR = 3.6, SEEN = 34;
export function withGames(part, X, spots, { stamp = () => false } = {}) {
  const say = words(X.lang), { me, w } = X, signs = []; let shell = null, coming = null, near = null, door = null, ride = null, closed = false, last = null, tick = 0, quiet = null;
  let plaza = null, coming2 = null; const any = () => (plaza?.on ? plaza : shell), named = g => (party(g) ? (g === 'party' ? NAME : PARTY[g].name) : GAMES[g].name); // PARTY PLAZA: the games for four (echo/party) have a show of their own
  const need2 = () => (coming2 ||= import('../party/show.js').then(m => { if (closed) return null; return (plaza = m.createParty(X, { door: () => door, stamp })); }).catch(e => { console.warn('sky: no party', e); coming2 = null; return null; }));
  const need = () => (coming ||= import('./shell.js').then(m => { if (closed) return null; return (shell = m.createShell(X, { door: () => door, stamp })); }).catch(e => { console.warn('sky: no games', e); coming = null; return null; }));
  const open = async s => { if (last) return; last = s; const G = await (party(s.game) ? need2() : need()); last = null; if (G && !part.busy && !closed) { chip(null); G.open(s); } else if (!G) X.ui.say(say('failed')); };
  function sign(s) { // a small lit plate above the place, only when you are near enough to read it
    const k = document.createElement('canvas'), g = k.getContext('2d'); k.width = 384; k.height = 112; g.fillStyle = '#143e45'; g.strokeStyle = '#f5dc9a'; g.lineWidth = 7; g.beginPath(); g.roundRect(5, 5, 374, 88, 40); g.fill(); g.stroke(); g.beginPath(); g.moveTo(178, 92); g.lineTo(206, 92); g.lineTo(192, 109); g.fillStyle = '#f5dc9a'; g.fill(); g.font = '600 45px Georgia, "Songti SC", "Noto Serif SC", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((s.n ? s.n + ' · ' : '') + say(named(s.game)), 192, 51, 330);
    const map = new THREE.CanvasTexture(k); map.colorSpace = THREE.SRGBColorSpace; const o = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false })); o.scale.set(2.9, 0.85, 1); o.position.set(s.x, (s.y || 0) + (s.high || 3.1), s.z); o.visible = false; w.scene.add(o); return { s, o };
  }
  const chip = s => { if (ride?.s === s) return; ride?.e.remove(); ride = null; if (!s) return; const e = document.createElement('button'); e.className = 'gm-ride'; e.innerHTML = `${icon('sit')}${say('ride')}`; e.onclick = q => { q.stopPropagation(); chip(null); s.ride(); }; const l = X.ui.layer('gm-rides'); l.style.pointerEvents = 'none'; l.append(e); ride = { s, e: l }; };
  const style = document.createElement('style'); style.textContent = '.sky .gm-ride{position:absolute;z-index:9;right:calc(var(--r) + 14px);bottom:calc(var(--b) + 236px);min-height:46px;padding:0 15px 0 11px;border-radius:23px;display:flex;align-items:center;gap:6px;font:600 15px/1 var(--sans);color:#fffaea;background:#12353ed8;box-shadow:inset 0 0 0 1px #ffeec455;pointer-events:auto}.gm-ride .sky-i{font-size:20px}.sky:not([data-view=play]) .gm-ride,.sky.is-quiet .gm-ride{display:none}@media(max-height:480px){.sky .gm-ride{bottom:calc(var(--b) + 116px);right:calc(var(--r) + 14px)}}.sky.rt-arms.is-touch .gm-ride{right:var(--rx);bottom:calc(var(--rk) + 82px)}';
  X.root?.append?.(style); for (const s of spots) signs.push(sign(s));
  const more = {
    get busy() { return any()?.on ? 'game.' + any().on : part.busy; }, get menuOpen() { return !!any()?.on || !!part.menuOpen; },
    get near() { if (any()?.on) return null; if (part.busy || part.menuOpen) return part.near; const s = near, n = part.near; if (!s || n && !s.ride && (n.d ?? 1) < s.d) return n; return { id: 'game.' + s.id, d: s.d * 0.3, x: s.x, z: s.z, icon: GAMES[s.game]?.icon || 'star', label: say('play'), name: say(named(s.game)), use: () => open(s) }; },
    update(...a) {
      part.update(...a); const dt = Math.min(0.1, a[0] || 0); shell?.update(dt); plaza?.update(dt); if ((tick -= dt) > 0) return; tick = 0.15; near = null; let far = 1e9, far2 = 1e9;
      for (const { s, o } of signs) { const d = Math.hypot(s.x - me.x, s.z - me.z); if (party(s.game)) far2 = Math.min(far2, d); else far = Math.min(far, d); o.visible = d < SEEN && !part.busy && !any()?.on; if (o.visible) { const k = Math.min(1.7, Math.max(1, d / 15)); o.scale.set(2.9 * k, 0.85 * k, 1); } if (d < (s.r || NEAR) && Math.abs(me.y - (s.y || 0)) < 1.6 && (!near || d < near.d)) { near = s; s.d = d; } }
      if (far < 14) need(); if (far2 < 14) need2(); chip(near?.ride && !part.busy && !any()?.on && !part.menuOpen && part.near ? near : null);
    },
    hands(h) { if (!any()?.on) part.hands(h); }, paint: dt => any()?.paint(dt) || false, pose(at, x) { part.pose?.(at, x); shell?.pose(at, x); },
    stop() { shell?.stop(); plaza?.stop(); part.stop?.(); },
    dispose() { closed = true; chip(null); shell?.dispose(); plaza?.dispose(); style.remove(); for (const { o } of signs) { o.removeFromParent(); o.material.map.dispose(); o.material.dispose(); } part.dispose?.(); },
    games: { spots, open, need, get shell() { return shell; }, get party() { return plaza; }, join(d) { door = d; if (d) quiet ||= d.hear((P, m) => { const two = party(m.g); if (m.k === 'ask' && !(two ? plaza : shell) && m.to === d.me) (two ? need2() : need()).then(G => { G?.update(0); d.again(P, m); }); }); else { quiet?.(); quiet = null; } } }, // asked before the shell was here: it hears it now
  };
  return Object.create(part, Object.getOwnPropertyDescriptors(more));
}
