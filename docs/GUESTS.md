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
- Who is removed: the service refuses the key at once. After 28 days the play name and the saved game are emptied; the row stays, switched off, because the name of the room counts it.
- Nobody can be called Host / 主人, or as somebody who plays already, also not with the common letters that only look the same (`foldName`; no list of those is complete). Names can have Latin, Greek, Cyrillic and Chinese letters. The service does not know the name the owner typed for guests, so a guest could still pick that one.
- At "hello", and at every hundredth question, a guest's own fights and duels are deleted: finished more than 3 days ago, or begun more than 8 days ago. At most 200 of each at a time. Never those of colleagues.
- The code of a link is given once. On another phone the owner sees the link and who came in, but cannot copy it again.
- "Play on another device" gives a guest their own link. Whoever has it plays as them. An iPhone page on the home screen has a memory of its own and needs it too.

## Going live, in this order
1. `supabase/echo_guests.sql` on the database (only adds; twice does no harm). It was never run before, so `create table if not exists` is safe the first time. Was an older version of the file run somewhere, it would not change those tables.
2. The Edge Function `echo` (new file `guests.js`).
3. The web part.
Until 1 is done, colleagues notice nothing; inviting says "does not work right now".

## Stop everything at once, and the way back
1. **The switch.** Supabase, Edge Functions, Secrets: set `ECHO_GUESTS` to `off`. [No new deploy is needed](https://supabase.com/docs/guides/functions/secrets). Nobody new comes in and every guest key is refused; an open game closes at its next question (at most about 5 minutes) and says the game is closed for guests. Nothing is lost, guests keep their key, colleagues notice nothing. The owner can still see and remove guests. Delete the secret to open again.
2. **The code.** Deploy the previous version of the function `echo`, then put the web part back. The older function does not know guest keys and refuses them as a sign-in that is over: a page that is still open then forgets its key. So use the switch first.
3. **The tables** can stay: colleagues never touch them. Throwing them away is not needed and is for the owner to decide.

## What to know
- **Owner and guest fighting together** is paid for both. This is the one thing looked up in the other set of tables: `acrossTickets` in `db.js`, read only, by the whole ticket, and it tells only the fight. A guest's claim is looked up only at the owner who made their link, never at another colleague. For every other colleague and guest the other's ticket is unknown.
- **Board games** (`supabase/echo3.sql`, branch `claude/w31-parks`): guests have `echo_guest.echo_boards`. When that branch is joined, its three questions in `db.js` must use `${T.boards}` instead of `public.echo_boards`. `saveBoard` calls its own argument `T`: rename that. The same for `seen` of `claude/w31-quick`: `${T.players} p ${here}`. A test in `guests.test.mjs` fails until the tables are right.
- A removed guest is refused by the service at once, but with an altered page could go on listening in the old room until the others have moved, at most about 5 minutes. When a phone cannot learn the name of the next room in time, it leaves the old one and goes on asking.
- **The room itself is not guarded.** Whoever knows its name can write anything in it, also under another `i`, name or mark. So the phones limit what they take in (`together.js`: `VOICE`, `ROOM`, `NEW`, `ANSWER`; `mates_list.js` the same), a goodbye counts only when somebody really falls silent, and while the owner is with guests no animal falls because somebody says in a greeting that he beat it. A win together still counts by its exact ticket, and the service judges that. A guest with an altered page can still make an animal fall on your screen that way: it pays nobody, and it comes back.
- "Here now" in the owner's list goes by the mark in the room: handy, not proof.
- The staff app is on the same web address. A guest who types that address sees its sign-in page, like anybody on the internet.
- The limit per address uses only `cf-connecting-ip`, which Cloudflare sets in front of Supabase; a request that brings that header along is refused there ([error 1000](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-1xxx-errors/error-1000/), [headers](https://developers.cloudflare.com/fundamentals/reference/http-headers/)). `x-forwarded-for` is never read. Supabase's own documentation does not promise the header to a function: without it only the limit for everybody counts. Look at it once after going live.
- Somebody who is removed loses the key on the phone at once. "Stop playing" keeps it, so a guest can come back; "Forget me on this device" takes it away.
- `web/play/config.js` has the public address and public key a second time. Change them in `web/config.js` too.
