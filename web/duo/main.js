// Dim Sum Duo: a calm matching game for a break. The table is full of
// dishes; tap two of the same that are free (nothing on top, and open on the
// left or the right) and they go back to the kitchen. No clock that ends the
// game, no way to lose: hint, shuffle and undo are always there.
// Everything stays on this phone (best times per table in localStorage).

// --------------------------------------------------------------- texts
// [Dutch, Chinese, Hungarian, French]
const TX = {
  title: ['Dim Sum Duo', 'Dim Sum Duo', 'Dim Sum Duo', 'Dim Sum Duo'],
  tagline: ['Zoek de paren en neem even rust.', '找出成对的点心，放松一下。', 'Keresd a párokat, és pihenj egy kicsit.', 'Trouve les paires et prends une pause.'],
  how: ['Tik twee dezelfde gerechten die vrij liggen: niets erbovenop en open aan de linker- of rechterkant. Lichte gerechten zijn vrij.',
    '点两个相同且“空闲”的菜：上面没有东西，并且左边或右边是空的。亮的菜就是空闲的。',
    'Koppints két egyforma, szabad ételre: nincs rajta semmi, és bal vagy jobb oldalon szabad. A világos ételek szabadok.',
    'Touche deux plats identiques qui sont libres : rien dessus et libres à gauche ou à droite. Les plats clairs sont libres.'],
  pick: ['Kies een tafel', '选择一张桌子', 'Válassz asztalt', 'Choisis une table'],
  t1: ['Theepauze', '茶歇', 'Teaszünet', 'Pause thé'],
  t2: ['Lunch', '午餐', 'Ebéd', 'Déjeuner'],
  t3: ['Banket', '宴席', 'Bankett', 'Banquet'],
  pairs: ['paren', '对', 'pár', 'paires'],
  best: ['Beste tijd', '最快', 'Legjobb idő', 'Meilleur temps'],
  none: ['Nog niet gespeeld', '还没玩过', 'Még nem játszottál', 'Pas encore joué'],
  left: ['nog', '还剩', 'még', 'encore'],
  hint: ['Hint', '提示', 'Tipp', 'Indice'],
  shuffle: ['Schudden', '洗牌', 'Keverés', 'Mélanger'],
  undo: ['Terug', '撤销', 'Vissza', 'Annuler'],
  menu: ['Tafels', '桌子', 'Asztalok', 'Tables'],
  close: ['Terug naar Prikklok', '返回 Prikklok', 'Vissza a Prikklokba', 'Retour à Prikklok'],
  sound: ['Geluid', '声音', 'Hang', 'Son'],
  on: ['aan', '开', 'be', 'oui'],
  off: ['uit', '关', 'ki', 'non'],
  stuck: ['Geen paren meer vrij. Even schudden?', '没有可配对的了。洗一下牌？', 'Nincs több szabad pár. Keverjünk?', 'Plus de paires libres. On mélange ?'],
  done: ['Tafel leeg!', '桌子清空了！', 'Üres az asztal!', 'Table vide !'],
  time: ['Tijd', '用时', 'Idő', 'Temps'],
  record: ['Nieuwe beste tijd!', '新纪录！', 'Új legjobb idő!', 'Nouveau record !'],
  again: ['Nog eens', '再来一次', 'Még egyszer', 'Encore'],
  cookie: ['Je gelukskoekje zegt:', '你的幸运饼干说：', 'A szerencsesütid azt mondja:', 'Ton biscuit chinois dit :'],
  played: ['Tafels leeg gemaakt', '已清空桌子', 'Kiürített asztalok', 'Tables vidées'],
};

// Fortune cookies for the end of a table.
const FORTUNES = [
  ['Een goede pauze maakt de volgende shift lichter.', '好好休息，下一班会更轻松。', 'Egy jó szünet könnyebbé teszi a következő műszakot.', 'Une bonne pause rend le prochain service plus léger.'],
  ['Wie glimlacht naar de gast, krijgt een glimlach terug.', '对客人微笑，就会收到微笑。', 'Aki a vendégre mosolyog, mosolyt kap vissza.', 'Qui sourit au client reçoit un sourire en retour.'],
  ['Vandaag vind je iets wat je kwijt was.', '今天你会找到丢失的东西。', 'Ma megtalálsz valamit, amit elvesztettél.', 'Aujourd’hui, tu retrouves quelque chose de perdu.'],
  ['Een volle zaal is een blije keuken.', '满座的餐厅，开心的厨房。', 'Teli terem, boldog konyha.', 'Salle pleine, cuisine heureuse.'],
  ['Je collega’s zijn blij dat je er bent.', '同事们很高兴有你在。', 'A kollégáid örülnek, hogy itt vagy.', 'Tes collègues sont contents que tu sois là.'],
  ['Geduld maakt de lekkerste dumplings.', '耐心才能包出最好吃的饺子。', 'A türelem készíti a legfinomabb gombócot.', 'La patience fait les meilleurs raviolis.'],
  ['Een kop thee lost meer op dan je denkt.', '一杯茶能解决的事比你想的多。', 'Egy csésze tea több mindent megold, mint hinnéd.', 'Une tasse de thé règle plus de choses qu’on ne croit.'],
  ['Kleine stappen brengen je ver.', '小步也能走很远。', 'Kis lépésekkel is messzire jutsz.', 'Les petits pas mènent loin.'],
  ['Er komt een gast die je dag goed maakt.', '会有一位客人让你今天很开心。', 'Jön egy vendég, aki feldobja a napodat.', 'Un client va illuminer ta journée.'],
  ['Rust nu, straks vlieg je weer.', '现在休息，等会儿再起飞。', 'Most pihenj, aztán újra szárnyalsz.', 'Repose-toi, tout à l’heure tu voleras.'],
  ['Wat je met liefde maakt, smaakt dubbel zo goed.', '用心做的菜，味道加倍。', 'Amit szeretettel készítesz, kétszer olyan finom.', 'Ce qui est fait avec amour a deux fois plus de goût.'],
  ['Een opgeruimde tafel, een opgeruimd hoofd.', '桌子干净，头脑清醒。', 'Rendes asztal, rendes fej.', 'Table rangée, tête reposée.'],
];

// The dishes on the tiles.
const DISHES = ['🥟', '🍜', '🥠', '🍵', '🦐', '🍚', '🥡', '🏮', '🧧', '🍤', '🥢', '🐉', '🌸', '🍊', '🐼', '🥮'];

// Tables: per layer the columns and rows it covers (all whole positions, a
// tile on a higher layer lies exactly on the one below it).
const TABLES = [
  { key: 't1', layers: [[0, 5, 0, 2], [2, 3, 0, 2]] },                       // 18 + 6 = 24
  { key: 't2', layers: [[0, 5, 0, 4], [1, 4, 1, 3], [2, 3, 2, 2]] },         // 30 + 12 + 2 = 44
  { key: 't3', layers: [[0, 5, 0, 5], [1, 4, 1, 4], [2, 3, 2, 3]] },         // 36 + 16 + 4 = 56
];
const positions = t => t.layers.flatMap(([x0, x1, y0, y1], z) => {
  const out = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push({ x, y, z });
  return out;
});
const COLS = 6;

// ---------------------------------------------------------------- rules
const key = (x, y, z) => `${x},${y},${z}`;
// Free: nothing on top, and open on the left or the right.
function freeIn(occ, p) {
  if (occ.has(key(p.x, p.y, p.z + 1))) return false;
  return !occ.has(key(p.x - 1, p.y, p.z)) || !occ.has(key(p.x + 1, p.y, p.z));
}
const shuffled = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

// Deal the given pair kinds over the positions so the table can always be
// cleared: play it forward, taking two free places at a time, and give those
// two the same dish.
function deal(pos, kinds) {
  for (let tries = 0; tries < 300; tries++) {
    const occ = new Map(pos.map(p => [key(p.x, p.y, p.z), p]));
    const out = new Map(), ks = shuffled(kinds);
    let ok = true;
    for (const k of ks) {
      const free = [...occ.values()].filter(p => freeIn(occ, p));
      if (free.length < 2) { ok = false; break; }
      const [a, b] = shuffled(free);
      out.set(key(a.x, a.y, a.z), k); out.set(key(b.x, b.y, b.z), k);
      occ.delete(key(a.x, a.y, a.z)); occ.delete(key(b.x, b.y, b.z));
    }
    if (ok) return out;
  }
  return null;
}

// ---------------------------------------------------------------- sound
function createSound(on) {
  let ctx = null;
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
  const tone = (f, t0, dur, vol, type = 'sine') => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(ctx.destination); o.start(t0); o.stop(t0 + dur + 0.05);
  };
  const ready = () => {
    if (!on.value) return false;
    try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); } catch { return false; }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  };
  return {
    tap() { if (ready()) tone(scale[0] * 1.5, ctx.currentTime, 0.12, 0.05, 'triangle'); },
    match(n) {
      if (!ready()) return;
      const t = ctx.currentTime, i = Math.min(n, scale.length - 2);
      tone(scale[i], t, 0.5, 0.09); tone(scale[i + 1] * 2, t + 0.07, 0.6, 0.04);
    },
    nope() { if (ready()) tone(196, ctx.currentTime, 0.18, 0.05, 'triangle'); },
    win() {
      if (!ready()) return;
      const t = ctx.currentTime;
      [0, 2, 4, 5, 7].forEach((s, i) => tone(scale[s], t + i * 0.12, 0.9, 0.08));
    },
    close() { try { ctx && ctx.close(); } catch { /* ignore */ } },
  };
}

// --------------------------------------------------------------- styles
function loadCss() {
  const href = new URL('./duo.css', import.meta.url).href;
  let link = [...document.querySelectorAll('link[rel="stylesheet"]')].find(l => l.href === href);
  if (link) return Promise.resolve();
  link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href });
  const done = new Promise(res => { link.onload = res; link.onerror = res; setTimeout(res, 4000); });
  document.head.appendChild(link);
  return done;
}

// ------------------------------------------------------------------ game
export async function start({ root, me = {}, lang = 'nl', onExit = () => {} }) {
  await loadCss();
  const L = { nl: 0, zh: 1, hu: 2, fr: 3 }[lang] ?? 0;
  const t = k => (TX[k] ? TX[k][L] ?? TX[k][0] : k);
  const nf = new Intl.NumberFormat({ nl: 'nl-BE', zh: 'zh-CN', hu: 'hu-HU', fr: 'fr-BE' }[lang] || 'nl-BE');
  const storeKey = `duo.save.${me.id || 'anon'}`;
  const load = () => { try { return JSON.parse(localStorage.getItem(storeKey)) || {}; } catch { return {}; } };
  const save = s => { try { localStorage.setItem(storeKey, JSON.stringify(s)); } catch { /* ignore */ } };
  const data = Object.assign({ best: {}, cleared: 0, sound: true }, load());
  const soundOn = { get value() { return data.sound; } };
  const sound = createSound(soundOn);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  root.className = 'duo';
  let game = null, timer = null, closed = false;

  // ---------- menu
  function menu() {
    stopTimer(); game = null;
    root.innerHTML = `
      <div class="duo-top">
        <button class="duo-icon" data-exit aria-label="${esc(t('close'))}">✕</button>
        <button class="duo-chip" data-sound>${esc(t('sound'))}: ${esc(data.sound ? t('on') : t('off'))}</button>
      </div>
      <div class="duo-menu">
        <div class="duo-lanterns" aria-hidden="true"><span>🏮</span><span>🏮</span></div>
        <h1>${esc(t('title'))}</h1>
        <p class="duo-tag">${esc(t('tagline'))}</p>
        <div class="duo-demo" aria-hidden="true"><span>🥟</span><span>🥟</span></div>
        <p class="duo-how">${esc(t('how'))}</p>
        <h2>${esc(t('pick'))}</h2>
        <div class="duo-tables">
          ${TABLES.map((tb, i) => {
            const n = positions(tb).length / 2, b = data.best[tb.key];
            return `<button class="duo-table" data-table="${i}">
              <span class="duo-table-dish" aria-hidden="true">${['🍵', '🍜', '🐉'][i]}</span>
              <span class="duo-table-txt"><strong>${esc(t(tb.key))}</strong>
                <span>${n} ${esc(t('pairs'))} · ${b ? `${esc(t('best'))} ${clock(b)}` : esc(t('none'))}</span></span>
              <span class="duo-go">▶</span></button>`;
          }).join('')}
        </div>
        ${data.cleared ? `<p class="duo-count">${esc(t('played'))}: <strong>${nf.format(data.cleared)}</strong></p>` : ''}
      </div>`;
  }

  // ---------- a table
  function play(i) {
    const tb = TABLES[i], pos = positions(tb);
    const n = pos.length / 2, kinds = [];
    const dishes = shuffled(DISHES);
    for (let k = 0; k < n; k++) kinds.push(dishes[k % Math.min(dishes.length, Math.max(6, Math.ceil(n / 2)))]);
    const dealt = deal(pos, kinds);
    const tiles = pos.map((p, id) => ({ id, ...p, dish: dealt.get(key(p.x, p.y, p.z)), gone: false }));
    game = { i, tb, tiles, sel: null, history: [], start: Date.now(), elapsed: 0, combo: 0, lastMatch: 0, hintIds: [] };
    root.innerHTML = `
      <div class="duo-top">
        <button class="duo-icon" data-menu aria-label="${esc(t('menu'))}">←</button>
        <div class="duo-stat"><strong data-left>${n}</strong> <span>${esc(t('pairs'))}</span></div>
        <div class="duo-stat" data-clock>0:00</div>
      </div>
      <div class="duo-stage"><div class="duo-board" data-board></div><div class="duo-toast" data-toast hidden></div></div>
      <div class="duo-tools">
        <button data-undo><span aria-hidden="true">↶</span>${esc(t('undo'))}</button>
        <button data-hint><span aria-hidden="true">💡</span>${esc(t('hint'))}</button>
        <button data-shuffle><span aria-hidden="true">🔀</span>${esc(t('shuffle'))}</button>
      </div>`;
    const board = root.querySelector('[data-board]');
    board.innerHTML = tiles.map(tl => `<button class="duo-tile" data-id="${tl.id}" aria-label="${tl.dish}"><span>${tl.dish}</span></button>`).join('');
    layout();
    refresh();
    startTimer();
  }

  // Size the board to the screen.
  function layout() {
    if (!game) return;
    const board = root.querySelector('[data-board]'), stage = root.querySelector('.duo-stage');
    if (!board || !stage) return;
    const all = positions(game.tb), rows = Math.max(...all.map(p => p.y)) + 1, maxZ = Math.max(...all.map(p => p.z));
    const sw = stage.clientWidth - 16, sh = stage.clientHeight - 16;
    const lift = 0.09; // how far a layer shifts up-left, in tile widths
    const w = Math.max(28, Math.min(84, sw / (COLS + lift * maxZ), sh / (rows * 1.22 + lift * maxZ * 1.2)));
    const h = w * 1.22, dx = w * lift, dy = w * lift * 1.2;
    board.style.width = `${COLS * w + dx * maxZ}px`;
    board.style.height = `${rows * h + dy * maxZ}px`;
    board.style.setProperty('--tw', `${w}px`);
    for (const tl of game.tiles) {
      const el = board.querySelector(`[data-id="${tl.id}"]`);
      el.style.left = `${tl.x * w + dx * (maxZ - tl.z)}px`;
      el.style.top = `${tl.y * h + dy * (maxZ - tl.z)}px`;
      el.style.zIndex = String(tl.z * 100 + tl.y * 8 + tl.x + 1);
    }
  }

  const occ = () => new Map(game.tiles.filter(x => !x.gone).map(x => [key(x.x, x.y, x.z), x]));
  const freeTiles = () => { const o = occ(); return game.tiles.filter(x => !x.gone && freeIn(o, x)); };
  function findPair() {
    const by = {};
    for (const x of freeTiles()) { (by[x.dish] ||= []).push(x); if (by[x.dish].length === 2) return by[x.dish]; }
    return null;
  }

  function refresh() {
    const o = occ(), board = root.querySelector('[data-board]');
    for (const tl of game.tiles) {
      const el = board.querySelector(`[data-id="${tl.id}"]`);
      el.classList.toggle('gone', tl.gone);
      el.classList.toggle('free', !tl.gone && freeIn(o, tl));
      el.classList.toggle('sel', game.sel === tl.id);
      el.classList.toggle('hint', game.hintIds.includes(tl.id));
      el.tabIndex = tl.gone ? -1 : 0;
    }
    const left = game.tiles.filter(x => !x.gone).length / 2;
    root.querySelector('[data-left]').textContent = String(left);
    root.querySelector('[data-undo]').disabled = !game.history.length;
    if (!left) return win();
    if (!findPair()) toast(t('stuck'), true); else toast('');
  }

  function toast(msg, withShuffle = false) {
    const el = root.querySelector('[data-toast]');
    if (!el) return;
    if (!msg) { el.hidden = true; return; }
    el.innerHTML = `${esc(msg)}${withShuffle ? ` <button data-shuffle>🔀 ${esc(t('shuffle'))}</button>` : ''}`;
    el.hidden = false;
  }

  function tap(id) {
    const tl = game.tiles[id];
    if (!tl || tl.gone) return;
    game.hintIds = [];
    if (!freeIn(occ(), tl)) {
      sound.nope();
      const el = root.querySelector(`[data-id="${id}"]`);
      if (!reduce) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
      return;
    }
    if (game.sel === id) { game.sel = null; refresh(); return; }
    const other = game.sel != null ? game.tiles[game.sel] : null;
    if (other && other.dish === tl.dish) {
      other.gone = tl.gone = true;
      game.history.push([other.id, tl.id]);
      game.sel = null;
      const nowMs = Date.now();
      game.combo = nowMs - game.lastMatch < 4000 ? game.combo + 1 : 0;
      game.lastMatch = nowMs;
      sound.match(game.combo);
      puff(other.id); puff(tl.id);
    } else {
      game.sel = id;
      sound.tap();
    }
    refresh();
  }

  // A little steam where a pair left the table.
  function puff(id) {
    if (reduce) return;
    const el = root.querySelector(`[data-id="${id}"]`), board = root.querySelector('[data-board]');
    const p = document.createElement('span');
    p.className = 'duo-puff'; p.textContent = '♨';
    p.style.left = el.style.left; p.style.top = el.style.top;
    board.appendChild(p);
    setTimeout(() => p.remove(), 900);
  }

  function undo() {
    const last = game.history.pop();
    if (!last) return;
    last.forEach(id => { game.tiles[id].gone = false; });
    game.sel = null; game.hintIds = [];
    sound.tap();
    refresh();
  }

  function hint() {
    const pr = findPair();
    if (!pr) return toast(t('stuck'), true);
    game.hintIds = pr.map(x => x.id); game.sel = null;
    refresh();
    setTimeout(() => { if (game && game.hintIds.length) { game.hintIds = []; refresh(); } }, 2200);
  }

  // Shuffle the dishes still on the table, again so it can be cleared.
  function shuffle() {
    const rest = game.tiles.filter(x => !x.gone);
    const kinds = [];
    const count = {};
    rest.forEach(x => { count[x.dish] = (count[x.dish] || 0) + 1; });
    Object.entries(count).forEach(([d, c]) => { for (let k = 0; k < c / 2; k++) kinds.push(d); });
    let dealt = deal(rest, kinds);
    if (!dealt) {
      // What is left lies on top of each other: spread it out over the table.
      const spots = positions(game.tb);
      rest.forEach((x, n) => { x.x = spots[n].x; x.y = spots[n].y; x.z = spots[n].z; });
      dealt = deal(rest, kinds);
      if (!dealt) return;
      layout();
    }
    rest.forEach(x => { x.dish = dealt.get(key(x.x, x.y, x.z)); });
    const board = root.querySelector('[data-board]');
    rest.forEach(x => {
      const el = board.querySelector(`[data-id="${x.id}"]`);
      el.querySelector('span').textContent = x.dish; el.setAttribute('aria-label', x.dish);
      if (!reduce) { el.classList.remove('flip'); void el.offsetWidth; el.classList.add('flip'); }
    });
    game.sel = null; game.hintIds = []; game.history = [];
    refresh();
  }

  function win() {
    stopTimer();
    const secs = Math.max(1, Math.round((Date.now() - game.start) / 1000));
    const k = game.tb.key, prev = data.best[k];
    const record = !prev || secs < prev;
    if (record) data.best[k] = secs;
    data.cleared = (data.cleared || 0) + 1;
    save(data);
    sound.win();
    const f = FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
    const i = game.i;
    root.querySelector('.duo-stage').insertAdjacentHTML('beforeend', `
      <div class="duo-win" role="dialog" aria-modal="true">
        ${reduce ? '' : `<div class="duo-petals" aria-hidden="true">${Array.from({ length: 18 }, (_, n) => `<i style="--x:${(n * 53) % 100};--d:${(n % 6) * 0.35}s">${n % 3 ? '🌸' : '✨'}</i>`).join('')}</div>`}
        <div class="duo-win-card">
          <div class="duo-cookie" aria-hidden="true">🥠</div>
          <h2>${esc(t('done'))}</h2>
          <p class="duo-win-time">${esc(t('time'))}: <strong>${clock(secs)}</strong>${record ? `<span class="duo-record">${esc(t('record'))}</span>` : ''}</p>
          <p class="duo-fortune-k">${esc(t('cookie'))}</p>
          <p class="duo-fortune">“${esc(f[L] || f[0])}”</p>
          <div class="duo-win-btns">
            <button class="duo-primary" data-table="${i}">${esc(t('again'))}</button>
            <button data-menu>${esc(t('menu'))}</button>
          </div>
        </div>
      </div>`);
    game = null;
  }

  function startTimer() {
    stopTimer();
    timer = setInterval(() => {
      if (!game) return;
      const el = root.querySelector('[data-clock]');
      if (el) el.textContent = clock(Math.floor((Date.now() - game.start) / 1000));
    }, 1000);
  }
  function stopTimer() { if (timer) clearInterval(timer); timer = null; }

  // ---------- events
  root.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || !root.contains(b)) return;
    if (b.matches('[data-exit]')) return close();
    if (b.matches('[data-menu]')) return menu();
    if (b.matches('[data-sound]')) { data.sound = !data.sound; save(data); return menu(); }
    if (b.matches('[data-table]')) return play(Number(b.dataset.table));
    if (!game) return;
    if (b.matches('.duo-tile')) return tap(Number(b.dataset.id));
    if (b.matches('[data-undo]')) return undo();
    if (b.matches('[data-hint]')) return hint();
    if (b.matches('[data-shuffle]')) return shuffle();
  });
  const onKey = e => {
    if (e.key === 'Escape') { if (game || root.querySelector('.duo-win')) menu(); else close(); }
  };
  const onResize = () => layout();
  // Pause the clock while the app is in the background.
  let hiddenAt = 0;
  const onVis = () => {
    if (!game) return;
    if (document.visibilityState === 'hidden') hiddenAt = Date.now();
    else if (hiddenAt) { game.start += Date.now() - hiddenAt; hiddenAt = 0; }
  };
  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVis);

  function close() {
    if (closed) return;
    closed = true;
    stopTimer();
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVis);
    sound.close();
    root.innerHTML = '';
    onExit();
  }

  menu();
  return { close };
}
