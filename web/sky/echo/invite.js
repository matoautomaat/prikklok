// WOLKENTUIN, GUESTS: the owner invites people from outside to play the game, and takes that back. One fold in the settings (settings.js), fetched when it is opened.
//   const I = createInvite({ zh, host, audio })     host: main.js { call, now, set(v) }     I.node goes into the page, I.load() asks the service how it stands
// A link is web/play/#<code>: a page of its own that knows nothing of the staff app. The service keeps only a hash of the code and gives it once, so the links
// you made are kept on this phone; on another phone you see them, with who came in, but cannot copy them again.
// Who may do this is decided by the service at every question (supabase/functions/echo/server.js: OWNERS), never here.
const W = {
  with: ['Play with', '一起玩的人'], staff: ['Colleagues', '同事'], guests: ['Guests', '客人'],
  withStaff: ['You are in the room of your colleagues. Guests do not see you.', '你在同事的房间里，客人看不到你。'],
  withGuests: ['You are in the room of your guests. They see the name below, never your real one. Colleagues do not see you.', '你在客人的房间里。他们只看到下面的名字，看不到真名。同事看不到你。'],
  name: ['Your name for guests', '客人看到的名字'], host: ['Host', '主人'],
  make: ['Make a link', '生成邀请链接'], forHow: ['For how many people?', '给几个人？'], what: ['Works for 14 days. They only get into the game, never into the staff app.', '14天内有效。他们只能进入游戏，进不了员工应用。'],
  text: ['Come and play Echo Isles with me', '来和我一起玩云上花园吧'], share: ['Share', '分享'], copy: ['Copy', '复制'], copied: ['Copied', '已复制'],
  joined: ['{n} of {m} joined', '已加入 {n}/{m}'], until: ['until {d}', '{d}前有效'], over: ['closed', '已关闭'], off: ['Take back', '收回'], out: ['Remove', '移除'], sure: ['Sure?', '确定吗？'],
  outWhat: ['Who is in stays in until you remove them. Their game then stops at once and the link closes; for up to 5 minutes they could still see where the others walk.', '进来的人会一直在，直到你移除他们。移除后游戏立刻停止，链接也会关闭；最多5分钟内，对方还可能看到其他人的位置。'],
  outAll: ['Remove everybody of this link? One person can have taken several places. Also out: {n}.', '移除用这个链接进来的所有人？一个人可能占了几个名额。同时移除：{n}。'], all: ['Remove all', '全部移除'], only: ['Only {n}', '只移除{n}'], no: ['Cancel', '取消'],
  inRoom: ['here now', '正在玩'], closed: ['The game is closed for guests right now.', '游戏暂时不对客人开放。'],
  none: ['No invitations yet', '还没有链接'], wait: ['One moment', '请稍等'], later: ['That does not work right now', '现在暂时不行'], many: ['There are many open invitations. Take one back first.', '有效链接太多了，请先收回一个。'], again: ['Try again', '再试一次'],
};
const CSS = `
.iv{display:grid;gap:8px;padding:6px 0 4px}.sky .iv p{font:500 13.5px/1.4 var(--sans);color:var(--ink2);margin:0}
.iv-row{display:flex;align-items:center;gap:8px;min-height:44px}.iv-row>span{flex:1;min-width:0;overflow-wrap:anywhere}.iv-row b{display:block;font:600 15px/1.25 var(--sans)}.iv-row small{font:500 13px/1.3 var(--sans);color:var(--ink2)}
.iv-link{border-top:1px solid #ebdfc3;padding-top:4px}.iv-link .iv-row+.iv-row{padding-left:12px;margin-top:6px}
.sky.sky .iv-b{flex:none;min-height:44px;padding:0 12px;border-radius:12px;background:#f2e6cb;color:var(--ink);font:600 14px/1 var(--sans)}.sky.sky .iv-b.is-main{background:var(--jade);color:#fffaea;min-height:46px}.sky.sky .iv-b.is-red{background:#f6dcd2;color:#8c2f22}.sky.sky .iv-b:disabled{opacity:.5}
.sky.sky .iv input[type=text]{width:132px;min-height:44px;border:0;border-radius:10px;padding:0 10px;background:#f2e6cb;color:var(--ink);font:600 16px/1 var(--sans);user-select:text;-webkit-user-select:text}`;
export const linkOf = code => new URL('../../play/#' + code, import.meta.url).href;

export function createInvite({ zh, host, audio = {}, doc = document }) {
  const w = (k, o = {}) => W[k][zh ? 1 : 0].replace(/\{(\w)\}/g, (_, q) => o[q]), win = doc.defaultView, CODES = 'sky.invites';
  if (!doc.getElementById('sky-invite')) { const s = doc.createElement('style'); s.id = 'sky-invite'; s.textContent = CSS; doc.head.append(s); }
  const mk = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };
  const button = (text, run, cls = '') => { const b = mk('button', 'iv-b ' + cls, text); b.onclick = () => { audio.play?.('tap'); run(b); }; return b; };
  const codes = () => { try { return JSON.parse(win.localStorage.getItem(CODES)) || {}; } catch { return {}; } }, keep = o => { try { win.localStorage.setItem(CODES, JSON.stringify(o)); } catch { /* a private window: the link is on the screen now */ } };
  const node = mk('div', 'iv'); let S = null, busy = false, word = '', fresh = {}, sure = null, people = 1, seen = '';
  for (const k of ['click', 'input', 'pointerup', 'keydown']) node.addEventListener(k, e => e.stopPropagation()); // the book reads taps and letters of its own
  const day = ms => new Date(ms).toLocaleDateString(zh ? 'zh-CN' : 'en-GB', { day: 'numeric', month: 'short' });
  async function ask(action, args) {
    if (busy) return null; busy = true; word = ''; sure = null; draw(); let a = null;
    try { a = await host.call(action, args); S = a; } catch (e) { word = [e?.code, e?.message].includes('many') ? 'many' : 'later'; }
    busy = false; if (a) { const c = codes(); if (a.made) { c[a.made.id] = fresh[a.made.id] = a.made.code; } keep(Object.fromEntries(Object.entries(c).filter(([id]) => a.links.some(l => l.id === id && l.open)))); } draw(); return a;
  }
  async function copy(b, link) { try { await win.navigator.clipboard.writeText(link); } catch { const i = mk('input'); i.type = 'text'; i.value = link; node.append(i); i.select(); doc.execCommand?.('copy'); i.remove(); } b.textContent = w('copied'); setTimeout(() => { b.textContent = w('copy'); }, 1800); }
  const give = code => { const link = linkOf(code), out = [button(w('copy'), b => copy(b, link))]; if (win.navigator.share) out.unshift(button(w('share'), () => win.navigator.share({ title: 'Echo Isles', text: w('text'), url: link }).catch(() => { /* closed again */ }))); return out; };
  const twice = (key, text, run) => button(sure === key ? w('sure') : text, () => { if (sure !== key) { sure = key; draw(); } else run(); }, 'is-red'); // the second tap does it
  function draw() {
    const here = host.here || new Set(), E = [], H = host.now || {}; seen = [...here].sort().join(); const seg = mk('div', 'sky-two sky-seg'), top = mk('div', 'sky-line'); seg.setAttribute('role', 'radiogroup');
    for (const [k, on] of [['staff', false], ['guests', true]]) { const b = mk('button', '', w(k)); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(!!H.on === on)); b.onclick = () => { if (!!H.on === on) return; audio.play?.('tap'); host.set({ ...H, on }); draw(); }; seg.append(b); }
    top.append(mk('span', '', w('with')), seg); E.push(top, mk('p', '', w(H.on ? 'withGuests' : 'withStaff')));
    if (H.on) { const r = mk('label', 'iv-row'), i = mk('input'); i.type = 'text'; i.maxLength = 14; i.value = H.name || ''; i.placeholder = w('host'); i.autocomplete = 'off'; i.onchange = () => host.set({ ...(host.now || {}), name: i.value.trim() }); i.onkeydown = e => { if (e.key === 'Enter') i.blur(); }; r.append(mk('span', '', w('name')), i); E.push(r); }
    const many = mk('div', 'sky-two sky-seg'), ask_ = mk('div', 'sky-line'); many.setAttribute('role', 'radiogroup'); many.setAttribute('aria-label', w('forHow'));
    for (let n = 1; n <= 5; n++) { const b = mk('button', '', String(n)); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(people === n)); b.onclick = () => { audio.play?.('tap'); people = n; draw(); }; many.append(b); }
    ask_.append(mk('span', '', w('forHow')), many); const b = button(w(busy ? 'wait' : 'make'), () => ask('invite', { people }), 'is-main'); b.disabled = busy || !!S?.closed; E.push(ask_, b, mk('p', '', w(S?.closed ? 'closed' : 'what')));
    if (word) { E.push(mk('p', '', w(word))); if (!S) E.push(button(w('again'), load)); }
    if (S) {
      const known = { ...codes(), ...fresh }; if (!S.links.length) E.push(mk('p', '', w('none')));
      for (const l of S.links) {
        const box = mk('div', 'iv-link'), r = mk('div', 'iv-row'), s = mk('span'); s.append(mk('b', '', w('joined', { n: l.used, m: l.max })), mk('small', '', l.open ? w('until', { d: day(l.until) }) : w('over'))); r.append(s);
        if (l.open && known[l.id] && l.used < l.max) r.append(...give(known[l.id])); if (l.open) r.append(twice(l.id, w('off'), () => ask('inviteOff', { id: l.id }))); box.append(r);
        for (const g of l.guests) { const q = mk('div', 'iv-row'), n = mk('span'), others = l.guests.filter(o => o !== g).map(o => o.name); n.append(mk('b', '', g.name), mk('small', '', here.has(g.mark) ? w('inRoom') : day(g.seen)));
          if (sure !== g.id || !others.length) { q.append(n, twice(g.id, w('out'), () => ask('guestOff', { id: g.id }))); box.append(q); continue; }
          q.append(n, button(w('no'), () => { sure = null; draw(); })); const two = mk('div', 'iv-row'); two.append(button(w('all'), () => ask('guestOff', { id: g.id }), 'is-red'), button(w('only', { n: g.name }), () => ask('guestOff', { id: g.id, only: true }))); box.append(q, mk('p', '', w('outAll', { n: others.join(zh ? '、' : ', ') })), two); }
        E.push(box);
      }
      if (S.links.some(l => l.guests.length)) E.push(mk('p', '', w('outWhat')));
    }
    node.replaceChildren(...E);
  }
  const load = () => ask('invites', {}); draw(); const look = setInterval(() => { if (node.isConnected && !node.contains(doc.activeElement?.closest?.('input')) && [...(host.here || [])].sort().join() !== seen) draw(); }, 2000); look.unref?.(); // who is here now
  return { node, load };
}
