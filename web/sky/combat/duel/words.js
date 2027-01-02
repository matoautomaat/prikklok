// WHAT SIVARRE SAYS. It has no voice left but breath behind the mask, so its words stand small under the picture: English and Chinese. Its story is in them:
// the last master of a school of fencing that the sea took. The pupils went up the hill. Somebody had to keep the floor.
export const WORDS = {
  start: ['You crossed the water without a splash. Then you may see the whole lesson.', '踏水无声——那么，你有资格看完这一课。'],
  again: ['Again. Good.', '再来。很好。'],
  act2: ['The sea took my school. It never took the floor.', '大海带走了我的剑馆，却带不走这方地面。'],
  act3: ['No more lessons. Show me yours.', '课到此为止。让我看看你的剑。'],
  last: ['At last… somebody who answers.', '终于……有人接住了我的剑。'],
};
export const TITLE = ['The Tideglass Duellist', '潮镜剑主'];
let el = null, off = 0;
export function under(k, zh = false, seconds = 3.2, page = globalThis.document) { // small and low, and it goes by itself
  const l = WORDS[k]; if (!l || !page?.body) return; if (!el) { el = page.createElement('div'); el.setAttribute('aria-live', 'polite'); el.style.cssText = 'position:fixed;left:50%;bottom:7%;transform:translateX(-50%);max-width:min(52vw,26em);z-index:4;pointer-events:none;text-align:center;color:#eafcff;font:600 15px/1.35 var(--serif,serif);text-shadow:0 1px 3px #000c,0 0 12px #0009;opacity:0;transition:opacity .35s'; }
  const up = globalThis.innerHeight > globalThis.innerWidth; el.style.bottom = up ? 'auto' : '7%'; el.style.top = up ? '27%' : 'auto'; el.style.maxWidth = up ? '82vw' : 'min(46vw,26em)'; (page.querySelector?.('.sky') || page.body).append(el); el.textContent = l[zh ? 1 : 0]; el.lang = zh ? 'zh' : 'en'; void el.offsetWidth; el.style.setProperty('opacity', '1', 'important'); /* diamond.css: also while it rises */ clearTimeout(off); off = setTimeout(() => { if (el) el.style.setProperty('opacity', '0', 'important'); }, seconds * 1000);
}
export const hush = () => { clearTimeout(off); el?.remove(); el = null; };
