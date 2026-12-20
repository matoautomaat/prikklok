// Short-lived invitation rooms on Supabase Realtime. No staff tokens, names,
// persisted messages or database subscriptions. Keep the invite in the URL fragment.
const enc = new TextEncoder(), dec = new TextDecoder();
const random = n => crypto.getRandomValues(new Uint8Array(n));
const pack = bytes => btoa(String.fromCharCode(...bytes));
const unpack = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));
export function newCode() {
  return pack(random(16)).replaceAll('+', '-').replaceAll('/', '_').slice(0, 22);
}

export function connect({code, host, config, signal, onStatus, onMessage}) {
  const me = newCode(), role = host ? 'host' : 'guest', began = Date.now();
  let room, url, key, socket, joined = false, done = false;
  let peer = '', status = '', seq = 0, lastSeq = 0, ref = 0;
  let opened = 0, seen = 0, received = 0, heartbeat = 0, ping = 0;
  let retry = 0, tries = 0, timer, inbound = Promise.resolve(), outbound = Promise.resolve();

  function report(next) {
    if (next !== status) { status = next; onStatus(next); }
  }
  function stop(reason) {
    if (done) return;
    done = true;
    clearInterval(timer);
    signal?.removeEventListener('abort', close);
    const ws = socket;
    socket = null;
    // Let a departing phone's final encrypted goodbye flush, even on AbortSignal.
    if (ws) {
      const finish = () => ws.close();
      const guard = setTimeout(finish, 500);
      outbound.finally(() => { clearTimeout(guard); finish(); });
    }
    if (reason) report(reason);
  }
  function close() {
    if (done) return;
    if (peer && joined) write('leave');
    stop();
  }
  function write(type, value = null, to = peer) {
    const ws = socket;
    if (!joined || ws?.readyState !== 1 || ws.bufferedAmount > 64000 || done) return false;
    const bytes = enc.encode(JSON.stringify([++seq, me, role, type, to, value]));
    if (bytes.length > 24000) return false;
    // Preserve action order across asynchronous crypto calls.
    outbound = outbound.then(async () => {
      const iv = random(12);
      const body = await crypto.subtle.encrypt({name:'AES-GCM', iv}, key, bytes);
      if (ws.readyState === 1) ws.send(JSON.stringify({
        topic:room, event:'broadcast', ref:String(++ref),
        payload:{type:'broadcast', event:'play', payload:{box:pack(iv) + pack(new Uint8Array(body))}}
      }));
    }).catch(() => stop('error'));
    return true;
  }
  async function read(ws, box) {
    if (typeof box !== 'string' || box.length > 32100) return;
    const iv = unpack(box.slice(0, 16));
    const bytes = await crypto.subtle.decrypt({name:'AES-GCM', iv}, key, unpack(box.slice(16)));
    if (ws !== socket || done) return;
    const [n, from, side, type, to, value] = JSON.parse(dec.decode(bytes));
    if (side !== (host ? 'guest' : 'host') || typeof from !== 'string' ||
        !Number.isSafeInteger(n) || (to !== me && !(host && type === 'join' && !to))) return;
    if (peer && peer !== from) {
      if (host && type === 'join') write('full', null, from);
      return;
    }
    if (n <= lastSeq) return;
    if (!peer) {
      if (!host && type === 'full') return stop('full');
      if (type !== (host ? 'join' : 'accept')) return;
      peer = from;
    }
    lastSeq = n;
    seen = Date.now();
    if (type === 'leave') return stop('closed');
    if (host && type === 'join') { write('accept'); return; }
    if (!host && type === 'accept') write('ack');
    report('connected');
    if (type === 'game') onMessage(value);
  }
  function reconnect() {
    const old = socket;
    socket = null;
    joined = false;
    old?.close();
    retry = Date.now() + Math.min(5000, 500 * 2 ** tries++);
    if (peer) report('lost');
  }
  function open() {
    opened = Date.now();
    const ws = socket = new WebSocket(url);
    ws.onopen = () => {
      if (ws !== socket) return;
      ws.send(JSON.stringify({topic:room, event:'phx_join', ref:'join', payload:{
        config:{broadcast:{self:false, ack:false}, presence:{enabled:false}, postgres_changes:[], private:false}
      }}));
    };
    ws.onclose = ws.onerror = () => { if (ws === socket) reconnect(); };
    ws.onmessage = event => {
      if (ws !== socket || typeof event.data !== 'string' || event.data.length > 34000) return;
      let msg;
      try { msg = JSON.parse(event.data); } catch { return; }
      received = Date.now();
      if (msg.topic !== room) return;
      if (msg.event === 'phx_error' || msg.event === 'phx_close') return reconnect();
      if (msg.event === 'phx_reply' && msg.ref === 'join') {
        if (msg.payload.status !== 'ok') return stop('error');
        joined = true; tries = 0; heartbeat = received; ping = 0;
        if (!host) write('join');
      }
      if (joined && msg.event === 'broadcast' && msg.payload?.event === 'play') {
        const box = msg.payload.payload?.box;
        // The relay is public. Ignore corrupt packets and unauthenticated traffic.
        inbound = inbound.then(() => read(ws, box)).catch(() => {});
      }
    };
  }
  function tick() {
    const now = Date.now();
    if (peer && now - seen > 30000) return stop('closed');
    if (!peer && now - began > (host ? 300000 : 30000)) return stop('closed');
    if (!peer && !joined && now - began > 20000) return stop('error');
    if (peer && now - seen > 5000) report('lost');
    if (!socket) { if (now >= retry) open(); return; }
    if (!joined) { if (now - opened > 9000) reconnect(); return; }
    if (now - received > 24000) return reconnect();
    if (now - heartbeat >= 12000) {
      heartbeat = now;
      socket.send(JSON.stringify({topic:'phoenix',event:'heartbeat',ref:String(++ref),payload:{}}));
    }
    if (now - ping >= 1500) {
      ping = now;
      if (!host && status !== 'connected') write('join');
      else if (peer) write('ping');
    }
  }
  async function start() {
    report('waiting');
    if (!/^[\w-]{21}[AQgw]$/.test(code)) throw Error('Invalid invitation');
    const bytes = unpack(code.replaceAll('-', '+').replaceAll('_', '/') + '==');
    key = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt','decrypt']);
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    room = 'realtime:kitchen:' + Array.from(hash, n => n.toString(16).padStart(2, '0')).join('');
    url = new URL('/realtime/v1/websocket', config.url);
    url.protocol = 'wss:';
    url.searchParams.set('apikey', config.key);
    url.searchParams.set('vsn', '1.0.0');
    if (done) return;
    open();
    timer = setInterval(tick, 500);
  }
  if (signal?.aborted) close();
  else {
    signal?.addEventListener('abort', close, {once:true});
    queueMicrotask(() => { if (!done) start().catch(() => stop('error')); });
  }
  return {send:data => status === 'connected' && write('game', data), close};
}
