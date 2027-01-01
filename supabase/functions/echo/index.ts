// Wolkentuin with creatures (docs/ECHO-ISLES.md): the app asks, the rules decide. Called by the app with
// { token, action, args }; server.js does the work. Edit rules/ and sky/ at their sources
// in web/sky/ and run `node tests/echo/copy.mjs`. Tables: supabase/echo.sql, echo2.sql; guests: echo_guests.sql.
import postgres from 'npm:postgres@3.4.5';
import { makeEcho, sayNo, MAX_BODY, verifiedHunts } from './server.js';

const sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { prepare: false, max: 3 });
// the secret is only used to make up the name of a channel (server.js: togetherToday). Without one, playing together is off and the rest works
const echo = makeEcho({ sql, realtime: verifiedHunts, secret: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_SECRET_KEYS') ?? '' });

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type, apikey, authorization, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
// GUESTS: the address of who asks, only to slow down somebody who keeps trying invitations; guests.js makes a hash of it that changes every day
const from = (req: Request) => (req.headers.get('cf-connecting-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0] ?? '').trim().slice(0, 64);
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply(405, { message: 'Use POST.' });
  let body;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY) return reply(413, { code: 'bad', message: 'bad' });
    body = JSON.parse(text);
  } catch { return reply(400, { message: 'Send JSON.' }); }
  try {
    return reply(200, await echo(body ?? {}, from(req)));
  } catch (e) {
    const no = sayNo(e);
    return reply(no.status, no.body);
  }
});
