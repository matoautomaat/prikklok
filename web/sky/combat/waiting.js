// One small line at the top, outside a fight: your finished fight waits for a line, or this page is older than the service.
// The recording itself is kept by the store (echo/store.js: unsettled, late).
import { HUNT_VERSION } from './profile_version.js';

const KEY = 'sky.combat.renewed';
export function createWaiting({ root, word, reload = () => location.reload(), memory = globalThis.sessionStorage }) {
  const box = document.createElement('div'), text = document.createElement('span'), button = document.createElement('button');
  box.className = 'rt-wait'; box.setAttribute('role', 'status'); box.hidden = true; button.type = 'button'; box.append(text, button); root.append(box);
  let timer, shown = '';
  function put(kind, words = '', act = null, ms = 0) {
    clearTimeout(timer); shown = kind; box.hidden = !kind; text.textContent = words;
    button.hidden = !act; if (act) { button.textContent = act.name; button.onclick = act.go; }
    if (ms) timer = setTimeout(hide, ms);
  }
  function hide(kind) { if (!kind || shown === kind) put(''); }
  return {
    // the fight is over and safe on this phone, the service has not answered yet
    saved(on) {
      if (!on) return hide('saved');
      if (!shown || shown === 'busy') put('saved', word('Gevecht bewaard. Het telt mee zodra er weer verbinding is', '战斗已保存，联网后就会计入'));
    },
    busy(on) { if (!on) return hide('busy'); if (!shown || shown === 'saved') put('busy', word('Even verbinden…', '正在连接…')); },
    // The service has newer rules than this page. Loading it again is enough; when that did not help a moment ago, the update is still on its way.
    renew() {
      let tried = false; try { tried = memory.getItem(KEY) === HUNT_VERSION; } catch { /* private window */ }
      if (tried) return put('renew', word('Het spel wordt net vernieuwd. Probeer het over een paar minuten weer', '游戏正在更新，请过几分钟再试'), null, 9000);
      put('renew', word('Er is een nieuwe versie van het spel', '游戏有新版本了'), { name: word('Vernieuwen', '更新'), go() {
        try { memory.setItem(KEY, HUNT_VERSION); } catch { /* then it simply asks again */ } reload();
      } });
    },
    get shown() { return shown; }, get text() { return text.textContent; },
    dispose() { clearTimeout(timer); box.remove(); },
  };
}
