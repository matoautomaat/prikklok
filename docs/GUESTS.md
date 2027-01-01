# Guests: inviting people from outside (1-1-2027)

The owner sends a link, the other picks a play name and plays Echo Isles. They get no account in the staff app, no link to it, and see nobody of the staff.

## How it works
| | |
|---|---|
| Link | `/play/#<code>`: 128 random bits. For 1 person, or up to 5 if the owner says so, 14 days, at most 20 open links. What is after `#` never reaches the web server, and the page takes it out of the address |
| Key | `echoguest_` + 64 hex, kept on the guest's phone. The service looks at the first letters: with them it asks only among guests, without them only among colleagues |
| In the database | schema `echo_guest` (`supabase/echo_guests.sql`): invitations, guests, tries, the same four tables of players, and one for board games. Only hashes of codes and keys. A key that is not used for 60 days ends by itself. No row in `public.staff`, no link to it |
| Rules | `db.js` is one file for both; `makeDb(sql, { guests: true })` sets every table name. A test reads every question that goes to the database |
| Room | the same secret, another word. It changes every day and with every guest who is removed. Guests' phones ask again every 5 minutes |
| Owner | settings, "Invite a friend": make, share, take back, remove, and "Play with: colleagues / guests". Guests see the name typed there, or "Host". Who the owner is: `OWNERS` in `server.js` |
| Limits | 50 guests in all. In ten minutes: 20 tries from one address, 200 wrong ones from everybody (who has a good link never waits for those), 1500 questions of one guest, 60 recordings of one guest that the service plays again. Guests share one database connection of their own, so they never hold one of colleagues. One answer (`no_invite`) for a link that is unknown, full, old or taken back, and for a full house |

- Taking a link back stops new people. Who is in stays in, until "Remove".
- One person can take every place of a link. So "Remove" takes out everybody who came with that link; "Only this one" is the second choice, and the other names are shown first. The link closes either way.
- Who is removed: the service refuses the key at once. Who does not play for 60 days is taken out the same way. 28 days after that the play name and the saved game are emptied; the row stays, switched off, because the name of the room counts it. This happens the next time a guest or the owner opens the game (`sweep` in `guests.js`), also when that is later. For who stopped playing the 28 days count from day 60. Guests read this on their page, "What is kept".
- The last answers a player got are remembered (`data.done`), but never with the name of somebody else, so an erased name is gone from the games of others too.
- **The secret `ECHO_GUESTS`** has three forms: not there: open; `off`: closed; `on 2027-03-01`: open since that day (UTC). Anything else counts as `off`. The 60 days count from that day at the earliest. Without a day nobody is taken out or erased for not playing, so a forgotten day never erases anybody; a key that is not used for 60 days is refused, and works again when the day is filled in. Who was removed by the owner is erased in every form.
- Nobody can be called Host / 主人, or as somebody who plays already, also not with the common letters that only look the same (`foldName`; no list of those is complete). Names can have Latin, Greek, Cyrillic and Chinese letters. The service does not know the name the owner typed for guests, so a guest could still pick that one.
- At "hello", and at every hundredth question, a guest's own fights and duels are deleted: finished more than 3 days ago, or begun more than 8 days ago. At most 200 of each at a time. Never those of colleagues.
- The code of a link is given once. On another phone the owner sees the link and who came in, but cannot copy it again.
- "Play on another device" gives a guest their own link. Whoever has it plays as them. An iPhone page on the home screen has a memory of its own and needs it too.

## Going live: the exact list
Only after the owner's yes. SQL, then the function, then the page: every step leaves what was there working. Stop at the first check that is not as written here, and go to "The way back".

For the checks in a terminal. `URL` and `KEY` are the two public values in `web/play/config.js`:
```sh
ask() { curl -s "$URL/functions/v1/echo" -H "apikey: $KEY" -H 'Content-Type: application/json' -d "$1"; echo; }
```

### 0. Before
- Write down the version of the function `echo` that is live now, and the commit that is live on `main`: the way back needs both.
- No branch that is joined later may bring a question with `public.echo_…` into `db.js`: `node --test tests/echo/guests.test.mjs` says so.
- Set the secret `ECHO_GUESTS` to `off`, so the guests' part opens only when you say so.

### 1. The SQL: `supabase/echo_guests.sql`
It only adds: a schema of its own. It was never run before, so `create table if not exists` is safe the first time. (Was an older version of the file run somewhere, it would not change those tables.) Check, in the SQL editor:
```sql
select relname, relrowsecurity from pg_class where relnamespace = 'echo_guest'::regnamespace and relkind = 'r' order by 1;
select r, has_schema_privilege(r, 'echo_guest', 'usage') as may from unnest(array['anon', 'authenticated']) r;
```
- The first: eight tables (`echo_boards`, `echo_creatures`, `echo_duels`, `echo_fights`, `echo_players`, `guests`, `invites`, `tries`), all `true`. The second: twice `false`.
- Never add `echo_guest` to "Exposed schemas" in the API settings.
- A colleague opens the game: as always. Nothing uses the new tables yet.

### 2. The function `echo`
Deploy the whole folder, with the new file `guests.js`, and with the same JWT setting it has now.
1. A colleague opens the game and it plays: pet, bag and level are there. No new errors in the log of the function.
2. Open it: set `ECHO_GUESTS` to `on ` and the day of today (UTC), for example `on 2027-01-02`. Without the day it works too, but then who stops playing is never erased, and guests read that they are. Then `ask '{"action":"join","args":{"code":"AAAAAAAAAAAAAAAAAAAAAA","name":"Tester","once":"00000000000000000000000000000000"}}'` answers `{"code":"no_invite","message":"no_invite"}`.
3. **Does `cf-connecting-ip` reach the function?** Right after 2:
```sql
select case when who = 'all' then 'everybody' when who ~ '^[0-9a-f]{24}$' then 'one address' else 'a guest' end as what, n from echo_guest.tries order by slot desc;
```
   A row "one address" and a row "everybody": yes. Only "everybody": no; then only the limit of 200 wrong tries for everybody counts. That is no leak, and no reason to go back, but write it down here.
4. Once more from a phone without wifi: a second row "one address". Still one row, with `n` 2: everybody has the same address there, and then 20 tries in ten minutes are for everybody together. Set the switch to `off` and have `callerOf` looked at.

### 3. The page
Push to `main`; live within a minute. Then, with the real owner:
1. Settings, "Invite a friend", 1 person, "Make a link". Open it on a phone that was never signed in. Pick a name, play, win one fight, close the page and come back with the same link: everything is there.
2. **A guest key gets nothing but the game.** On that phone "Play on another device" gives the personal link; what is after the `#` is the key. `G=echoguest_…`, never in a chat, an issue or a file:
```sh
ask "{\"token\":\"$G\",\"action\":\"me\"}"                                     # the play name
for a in invites invite guestOff; do ask "{\"token\":\"$G\",\"action\":\"$a\"}"; done   # three refusals: no list, no link
ask "{\"token\":\"$G\",\"action\":\"seen\"}"                                   # only play names of guests, or none
curl -s "$URL/rest/v1/rpc/get_me" -H "apikey: $KEY" -H 'Content-Type: application/json' -d "{\"p_token\":\"$G\"}"; echo   # the staff app: signed out, no name
curl -s "$URL/rest/v1/guests" -H "apikey: $KEY" -H 'Accept-Profile: echo_guest'; echo                                     # the tables: an error, no rows
```
```sql
select (select count(*) from public.staff s join echo_guest.guests g on g.id = s.id) as staff, (select count(*) from public.echo_players p join echo_guest.guests g on g.id = p.staff_id) as players; -- 0, 0
```
3. The owner sets "Play with" to Guests: the two see each other. A colleague who plays at that moment sees neither of them, and no guest in the list of who is online. Back to Colleagues.
4. **The switch.** Set the secret `ECHO_GUESTS` to `off`. The `me` of 2 answers `closed`; the guest's game closes at its next question (at most about 5 minutes) and says so; a colleague plays on. Set it to `on` with the day of today: the guest plays again with the same key. Do this on the first day, so it is known to work.
5. Remove that guest: the game stops, the phone asks for a link, and `me` answers with code `28000`.

## The way back
1. **The switch**, always first: Supabase, Edge Functions, Secrets, `ECHO_GUESTS` = `off`. [No new deploy is needed](https://supabase.com/docs/guides/functions/secrets). Nobody new comes in and every guest key is refused; an open game closes at its next question and says the game is closed for guests. Nothing is lost, guests keep their key, colleagues notice nothing. The owner can still see and remove guests. **To open again: `on ` and the day on which you open it**, for example `on 2027-03-01`. Then every guest has 60 new days to come back, however long it was closed. An old day there, after a long pause, erases who could not play: always fill in the new day. For most trouble this switch is enough.
2. **The page**: a new commit on `main` that takes the change back (`git revert`, never a force push). `/play/` is gone then.
3. **The function**, after the page: deploy the version written down in step 0. The page that needs the newer function has to be gone first. The older function does not know guest keys and answers as to a sign-in that is over, so a guest's page that is still open forgets its key. That is why the switch comes first, and why to wait ten minutes after step 1.
4. **The tables** can stay: colleagues never touch them. Throwing them away is not needed and is for the owner to decide.

## What to know
- **Owner and guest fighting together** is paid for both. This is the one thing looked up in the other set of tables: `acrossTickets` in `db.js`, read only, by the whole ticket, and it tells only the fight. A guest's claim is looked up only at the owner who made their link, never at another colleague. For every other colleague and guest the other's ticket is unknown.
- **Board games** (`supabase/echo3.sql`, branch `claude/w31-parks`): guests have `echo_guest.echo_boards`. When that branch is joined, its three questions in `db.js` must use `${T.boards}` instead of `public.echo_boards`. `saveBoard` calls its own argument `T`: rename that. A test in `guests.test.mjs` fails until the tables are right. `sweep` must then also clear the tables a guest sat at.
- **Words**: a guest never hears or reads about a shift, colleagues, managers or the staff app. Small talk about the work is marked `work(...)` in `web/sky/echo/small/lines.js`; other texts that need it have a guest version in `GAME` (`web/play/words.js`). `tests/echo/guests-words.test.mjs` reads every pair of texts of the game.
- **Last online** (`seen`): guests hear it of guests who play together, by play name and roughly; colleagues of colleagues. While the owner is with guests, the owner's own list still shows when colleagues were last online; a guest never gets that.
- A removed guest is refused by the service at once, but with an altered page could go on listening in the old room until the others have moved, at most about 5 minutes. When a phone cannot learn the name of the next room in time, it leaves the old one and goes on asking.
- **The room itself is not guarded.** Whoever knows its name can write anything in it, also under another `i`, name or mark. So the phones limit what they take in (`together.js`: `VOICE`, `ROOM`, `NEW`, `ANSWER`; `mates_list.js` the same), a goodbye counts only when somebody really falls silent, and while the owner is with guests no animal falls because somebody says in a greeting that he beat it. A win together still counts by its exact ticket, and the service judges that. A guest with an altered page can still make an animal fall on your screen that way: it pays nobody, and it comes back.
- "Here now" in the owner's list goes by the mark in the room: handy, not proof.
- The staff app is on the same web address. A guest who types that address sees its sign-in page, like anybody on the internet.
- The limit per address uses only `cf-connecting-ip`, which Cloudflare sets in front of Supabase; a request that brings that header along is refused there ([error 1000](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-1xxx-errors/error-1000/), [headers](https://developers.cloudflare.com/fundamentals/reference/http-headers/)). `x-forwarded-for` is never read. Supabase's own documentation does not promise the header to a function: without it only the limit for everybody counts. Look at it once after going live.
- Somebody who is removed loses the key on the phone at once. "Stop playing" keeps it, so a guest can come back; "Forget me on this device" takes it away.
- `web/play/config.js` has the public address and public key a second time. Change them in `web/config.js` too.
