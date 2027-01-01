// Wolkentuin with creatures (docs/ECHO-ISLES.md): the app asks, the rules decide. Called by the app with
// { token, action, args }; server.js does the work. Edit rules/ and sky/ at their sources
// in web/sky/ and run `node tests/echo/copy.mjs`. Tables: supabase/echo.sql, echo2.sql; guests: echo_guests.sql.
import postgres from 'npm:postgres@3.4.5';
import { makeEcho, sayNo, MAX_BODY, verifiedHunts } from './server.js';
import { callerOf, gateOf } from './guests.js';

const sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { prepare: false, max: 3 });
// the secret is only used to make up the name of a channel (server.js: togetherToday). Without one, playing together is off and the rest works
// GUESTS: one connection for all of them together, and a switch: with the secret ECHO_GUESTS set to off nobody from outside comes in or plays, and `on 2027-03-01` opens it again with that day (docs/GUESTS.md)
const guestSql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { prepare: false, max: 1 });
const gate = () => gateOf(Deno.env.get('ECHO_GUESTS'));
const echo = makeEcho({ sql, guestSql, open: () => gate().open, since: () => gate().since, realtime: verifiedHunts, secret: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_SECRET_KEYS') ?? '' });

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type, apikey, authorization, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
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
    return reply(200, await echo(body ?? {}, callerOf(req.headers)) /* GUESTS: the address, only to slow down who keeps trying invitations; a hash that changes every day is all that is kept */);
  } catch (e) {
    const no = sayNo(e);
    return reply(no.status, no.body);
  }
});
