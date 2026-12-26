// WOLKENTUIN: the guard of the picture. A phone can take the graphics card away without saying so: then the screen is black and
// nothing happens any more. This looks at it now and then, and says so, so the game is built again by itself (again.js).
//   const W = createWatch({ gl, box, now, why })   why(k) is called once: 'gone' the card is away, 'black' the picture is all black, 'still' no pictures come
//   W.before            what the last time ended with, when it stopped in the middle of the start of a battle: { ph, sec, land, tier } or null
//   W.drawn(real, ph)   after every picture, in the same breath; ph: how far the battle is ('load' 'intro' 'ask' 'show' ...) or null
//   W.note(o)           what goes with it when it goes wrong; W.tick() every second or two, by a clock that is not the picture
const KEY = 'sky.battle', LOOK = [0.5, 1, 1.6, 2.4, 3.4]; // seconds after the start of a battle, then every four; outside a battle every twelve
export const brokeOff = (box = globalThis.localStorage) => { try { return Number.isFinite(JSON.parse(box.getItem(KEY))?.sec); } catch { return false; } }; // the last time ended there: known before anything is built
export function createWatch({ gl, box = globalThis.localStorage, now = () => performance.now(), why = () => {}, seen = () => true }) {
  const get = () => { try { return JSON.parse(box.getItem(KEY)); } catch { return null; } }, put = v => { try { if (v) box.setItem(KEY, JSON.stringify(v)); else box.removeItem(KEY); } catch { /* private window */ } };
  const before = get(); put(null); const eyes = createGlance(gl); let from = null, last = null, chosen = false, next = 2, /* not in the first pictures: to look is to wait until the card has drawn everything */ turn = 0, black = 0, told = false, at = now(), extra = {}, asked = false, empty = 0;
  const tell = k => { if (told) return; told = true; why(k); };
  return {
    before: before && Number.isFinite(before.sec) ? before : null,
    note(o) { extra = { ...extra, ...o }; }, get told() { return told; },
    drawn(real, ph = null) {
      at = now(); empty = 0; if (told) return;
      if (ph !== last) {
        if (ph && from == null) { from = real; next = real + LOOK[0]; turn = 0; chosen = asked = false; }
        if (ph === 'ask') asked = true; else if (asked && ph) chosen = true; // your first choice was carried out: the picture was there
        if (!ph) from = null; put(ph && !chosen ? { ...extra, ph, sec: Math.round((real - from) * 10) / 10, at: Date.now() } : null); last = ph;
      }
      if (real < next) return; if (gl.isContextLost()) return tell('gone');
      if (!eyes.asked) eyes.ask(); const dark = eyes.answer(); if (dark === undefined) return; // nine small places. A cleared, lost or broken picture is nothing but zeros; even the deepest cave is not
      if (dark) { if (++black >= 3) return tell('black'); next = real + 0.35; return; }
      black = 0; next = from == null ? real + 12 : ++turn < LOOK.length ? from + LOOK[turn] : real + 4;
    },
    tick() { if (told) return; if (!seen()) { at = now(); empty = 0; return; } if (gl.isContextLost()) return tell('gone'); empty++; if (now() - at > 7000 && empty >= 4) tell('still'); }, // four looks in a row: one long hiccup of a busy phone is no reason to begin again
    wake() { at = now(); empty = 0; }, close() { put(null); told = true; },
  };
}

// A look at the picture without waiting for it. readPixels straight into memory makes the phone stand still until the card has drawn
// everything (60 to 350 ms in the middle of a fight). Here the card puts nine small places aside by itself, and a few pictures later they are read.
//   const G = createGlance(gl); G.ask(); ... G.answer() -> undefined not there yet · true all black · false there is a picture
//   without WebGL2 (or when the card refuses) the answer is there at once, the old way
const SPOTS = 9, SIZE = 4 * 4 * 4, LONG = 240; // so many pictures without an answer: then the old way
export function createGlance(gl) {
  const px = new Uint8Array(SPOTS * SIZE); let able = typeof gl.fenceSync === 'function' && typeof gl.getBufferSubData === 'function', buf = null, sync = null, asked = false, n = 0;
  const each = f => { const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight; for (let i = 0; i < SPOTS; i++) f((w - 4) * (0.12 + 0.38 * (i % 3)) | 0, (h - 4) * (0.12 + 0.38 * (i / 3 | 0)) | 0, i); };
  const lit = i => { for (let k = i * SIZE; k < (i + 1) * SIZE; k += 4) if (px[k] + px[k + 1] + px[k + 2] > 3) return true; return false; };
  const black = () => { for (let i = 0; i < SPOTS; i++) if (lit(i)) return false; return true; };
  const now = () => { let seen = false; each((x, y, i) => { if (seen) return; gl.readPixels(x, y, 4, 4, gl.RGBA, gl.UNSIGNED_BYTE, px.subarray(i * SIZE, (i + 1) * SIZE)); seen = lit(i); }); return !seen; }; // one place with a picture is enough
  const drop = () => { if (sync) gl.deleteSync(sync); if (buf) gl.deleteBuffer(buf); sync = buf = null; asked = false; };
  return {
    get asked() { return asked; },
    ask() { // right after the picture, in the same breath
      drop(); asked = true; n = 0; if (!able) return;
      try { buf = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); gl.bufferData(gl.PIXEL_PACK_BUFFER, px.length, gl.STREAM_READ); // a new one for every look: the browser warns about one that is written twice
        each((x, y, i) => gl.readPixels(x, y, 4, 4, gl.RGBA, gl.UNSIGNED_BYTE, i * SIZE)); sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
      } catch { able = false; } finally { gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); }
      if (!sync) able = false;
    },
    answer() { // also right after a picture: the old way reads the picture that stands there now
      if (!asked) return undefined; if (!able) { drop(); return now(); }
      const s = gl.clientWaitSync(sync, 0, 0); if (s === gl.WAIT_FAILED || ++n > LONG) { able = false; drop(); return now(); }
      if (s === gl.TIMEOUT_EXPIRED) return undefined;
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); drop(); return black();
    },
    drop,
  };
}
