// WOLKENTUIN, the snow quest: the film of 96 seconds, in the game itself. A plain one for snow_flow.test.mjs: the palace on the clock of the song, one camera.
import { END, LIT } from '../../../web/sky/echo/snow/cues.js';
export function createFilm(K, { castle, far, land, eira, pal, cover, song }) {
  let on = false, T = 0, cut = null, close_ = null; const { H, open } = K.places, cam = K.w.camera, clamp = k => Math.max(0, Math.min(1, k));
  function pose(t) { T = t; castle.time(t); castle.lit(clamp((t - LIT.t0) / (LIT.t1 - LIT.t0))); cover.hood(clamp(1 - (t - 74))); cover.fray(clamp((t - 75) / 3)); K.night(Math.min(clamp(t / 3), clamp((END - t) / 3))); const d = castle.disc(), up = t > 62 && t < 93; eira.place(up ? d.x : open.x, up ? d.y : 0, up ? d.z : open.z, up ? 0 : Math.PI); pal.place(up ? d.x + 1.2 : open.x + 1.6, up ? d.y : 0, up ? d.z : open.z, 0); }
  return {
    get on() { return on; }, get T() { return T; }, pose, skip() { close_?.(.4); cut?.('skip'); }, dispose() { cut?.('skip'); },
    async play({ begin, close } = {}) { // called inside the scene of the game (main.js show); the camera is ours until the promise is done
      on = true; begin?.(); song.play({ from: 0 }); let how = 'end'; close_ = close; const stopped = new Promise(r => { cut = r; }); let run = true; const tick = async () => { while (run && song.T < END) { pose(song.T); cam.position.set(H.x + 24, 9, H.z + 40); cam.lookAt(H.x, 12, H.z); await new Promise(r => requestAnimationFrame(r)); } return 'end'; };
      how = await Promise.race([tick(), stopped]); run = false; cut = null; song.stop(how === 'end' ? 0 : .6); pose(END); K.night(0); on = false; return how;
    },
  };
}
