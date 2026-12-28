// WOLKENTUIN, the Hundred-Year Night: the sound files (assets/rose/), fetched when somebody first needs them and out of the memory again when nobody does.
//   const F = createFiles({ day: 32000 })   F.need('day') -> AudioBuffer or null (asks for it by itself, never throws, once a minute again after a mistake)   await F.load('day') -> is it there?   F.tidy() F.free('day') F.dispose()
import { bytes } from '../../fetch.js';
export const KEEP = 30, AGAIN = 60; // seconds
export const at = n => new URL(`../../assets/rose/${n}.mp3`, import.meta.url).href;
export const tapOf = K => { try { const a = K.audio; return (typeof a === 'function' ? a() : a)?.tap || null; } catch { return null; } }; // null while nothing may sound
export function createFiles(rates, { K = {}, get = bytes, clock = () => performance.now() / 1000, keep = KEEP, Offline = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext } = {}) {
  const raw = {}, buf = {}, job = {}, used = {}, wait = {}; let dead = false;
  function load(n) { // unpacked at the rate that is in it: less memory than the sound card's own
    used[n] = clock(); if (buf[n] || dead) return Promise.resolve(!!buf[n]); return job[n] ||= (async () => {
      try { raw[n] ||= await get(at(n), { more: { priority: 'low' } }); if (dead) return false; let b; try { b = await new Offline(1, 1, rates[n]).decodeAudioData(raw[n].slice(0)); } catch { const c = tapOf(K)?.ctx; if (!c) throw new Error('no sound card'); b = await c.decodeAudioData(raw[n].slice(0)); } if (dead) return false; buf[n] = b; used[n] = clock(); return true; }
      catch (e) { wait[n] = clock() + AGAIN; if (!dead) console.warn('sky: no sound', n, e?.message); return false; } finally { job[n] = null; }
    })();
  }
  return {
    load, need(n) { used[n] = clock(); if (!buf[n] && !job[n] && !(wait[n] > clock())) load(n); return buf[n] || null; }, has: n => !!buf[n], use(n) { used[n] = clock(); },
    tidy() { for (const n in buf) if (buf[n] && clock() - used[n] > keep) buf[n] = null; }, free(n) { buf[n] = null; }, dispose() { dead = true; for (const o of [raw, buf]) for (const n in o) o[n] = null; },
  };
}
