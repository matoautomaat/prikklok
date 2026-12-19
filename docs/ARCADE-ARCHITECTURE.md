# Chen's Garden Arcade: architecture

This document is part of the arcade handover. Read `docs/ARCADE-HANDOVER.md` first.

Claims are marked **[Verified]** (checked in commit `eb6ac68` or in the live database on 19-12-2026) or **[Assumption]** (a recommendation or expectation; check it first).

---

## 1. The existing application

### 1.1 Frontend

**[Verified]** The frontend is one single-page app with no framework and no build step.

**Boot order** (`web/index.html`):

1. `theme.js` sets `data-theme` before the first paint.
2. `config.js` sets `window.STAFF_CONFIG`.
3. `avatar.js` sets `window.Avatar`.
4. `loonfiche.js` and `contract.js` load.
5. `app.js` runs.
6. Chen's Garden Rush is loaded only when opened, with `import('./rush/main.js')`.

**State.** One global object `S` (`web/app.js` line 25):

| Field | Meaning |
| --- | --- |
| `S.token` | Session token, also kept in `localStorage['shiftclock.token']` |
| `S.me` | The signed-in person from `get_me` |
| `S.settings` | Business settings |
| `S.view` | The current route |
| … | Other view state |

**Router.** `route()` (line 1401) reads `location.hash`:

- `#clock`, `#shifts`, `#hours`, `#ranking`, `#profile` for staff.
- `#today`, `#schedule`, `#monthly`, `#requests`, `#team`, `#quiz` for managers.
- `#team/<uuid>`, `#contracts/2027-01`, `#quiz/<id>/edit`.
- `#rush` (opens the game full screen).
- `VIEWS` (line 1359) maps a route to a view function `viewX(el, current)`.
  - A view renders HTML strings into `el` and binds events with `$` / `$$`.
  - `current()` tells an async view whether it is still the active render.

**Navigation.** `tabsFor()` (line 729) per role:

| Role | Tabs |
| --- | --- |
| Staff | Klok/Start, Shiften (if they pick shifts), Mijn uren, Ranglijst, Profiel |
| Manager | Vandaag, Planning, Overzicht, Aanvragen, Team, Quiz, Ranglijst, Profiel |
| Family (viewer) | Kalender, Personeel |

**Backend calls.** `rpc(fn, args)` (line 364):

- It POSTs to `${CFG.url}/rest/v1/rpc/<fn>` with header `apikey: <publishable key>` and body `{ p_token: S.token, ...args }`.
- Errors come back as `{ message, code }`.
- `code === '28000'` signs the person out.
- Messages are translated with `tr()` from `SERVER_NL`, `SERVER_ZH`, `SERVER_HU` and `SERVER_FR`.

**i18n.**

- Staff UI: `T(nl, zh, hu, fr)` (line 507). The current language is `ui()`, kept in `localStorage['prikklok.lang']` and on the server (`staff.language`).
- Family UI: `L(nl, zh, hu)`.

**UI helpers.**

| Helper | Where | What it does |
| --- | --- | --- |
| `modal.open(html, onMount, {wide, sheet})` | line 741 | Opens a dialog |
| `modal.confirm({title, body, ok, cancel, danger})` | line 741 | Confirmation dialog, returns a promise |
| `toast(msg, kind)` | line 659 | Short message |
| `personPic(person, size)` | line 515 | Avatar picture: SVG from `Avatar.render`, or initials |
| `esc()` | – | HTML escaping. **Always escape server text inside templates.** |

**Chen's Garden Rush integration** (lines 3915-3970) is the template for the arcade:

```js
const playsRush = () => !!S.me && !isViewer();
async function openRush() {
  // create a full-screen root, add class 'rush-open' on <html>, stop polling
  const mod = await import('./rush/main.js');
  Rush.game = await mod.start({
    root, lang: ui(), colors: Avatar.COLORS,
    me: { id: S.me.id, name: S.me.name, avatar: S.me.avatar },
    pic: p => personPic(p),
    api: {
      state: () => rpc('rush_state'),
      save: save => rpc('rush_save', { p_save: save }),
      finish: (run, save) => rpc('rush_finish', { p_run: run, p_save: save }),
    },
    onExit: done,   // removes the root, restores the previous route
  });
}
```

The game module never sees the token or `rpc` directly. It only gets an `api` object. **Do the same for the arcade.**

### 1.2 Backend

**[Verified]** The backend is Supabase project `cwncvipsaqqvwjcfphno` (EU West), Postgres 17.11.

- **PostgREST** exposes `public.*` functions as `/rest/v1/rpc/<name>`.
  - Tables are not reachable: RLS is on with no policies, and `revoke all … from anon, authenticated`.
- **Functions** in `public` are `security definer` and `set search_path = public, extensions`. Each starts by resolving the token.
- **Private helpers** live in schema `app_private`, revoked from `public`, `anon` and `authenticated`.
- **Edge Functions (Deno):**
  - `officient`: OAuth with Exact Officient, nightly sync, calendar compare, sending hours, student contracts, payslip PDF reading. Called with `rpc('officient', {...}, { auth: false, path: '/functions/v1/officient' })`.
  - `mato`: history, switched off.
- **pg_cron jobs (live):** `officient-nightly`, `ratelimit-marks-every-minute` (the latter belongs to another app).
- **Realtime:** enabled on the project. The publication `supabase_realtime` has 0 tables. Not used by the app yet.

### 1.3 Database: main tables

**[Verified]** These are in `supabase/schema.sql` (line numbers in parentheses).

| Table | Purpose | Key columns |
| --- | --- | --- |
| `settings` (16) | One row (`id = 1`) with business settings | `business_name`, `timezone`, `grace_minutes`, `clock_types text[]`, `daily_xp`, `daily_xp_from`, `plan_lock_day`, contact fields, Securex `wage_codes jsonb`, `contract_info jsonb` |
| `staff` (46) | Every account | `id uuid`, `name` (unique, case-insensitive), `pin_hash` (bcrypt), `role ('staff'\|'manager')`, `active`, `view_only` (family), `driver`, `contract_type ('student'\|'flexi'\|'extra'\|'vast')`, `avatar jsonb`, `language ('nl'\|'zh'\|'hu'\|'fr')`, `fun_title`, `xp_bonus`, `in_ranking`, `shifts_hidden`, plus personal data (`birth_date`, `phone`, `email`, `iban`, `national_id`, address, `hourly_rate`, `officient_id`, `contract_minutes`) |
| `sessions` (99) | Sign-in tokens | `token_hash` (PK, SHA-256 of the token), `staff_id → staff`, `expires_at` (30 days) |
| `shift_templates` (109) | Weekly standard shifts | `label`, `weekdays int[]` (0 = Sunday), `start_time`, `end_time`, `people`, `staff_id` (fixed worker or null), `archived_at` |
| `shifts` (128) | Concrete shifts | `starts_at`, `ends_at`, `label`, `staff_id` (null = open), `cancelled_at`, `template_id`, `template_day`, `template_slot` |
| `time_entries` (149) | Clocked time | `staff_id`, `shift_id`, `clock_in`, `clock_out`, `note`, `edited`, `deleted_at` |
| `shift_releases` (167), `time_edits` (182) | Shift give-backs; time-correction requests (`status 'pending'…`) | |
| `quizzes` (206), `quiz_questions` (218), `quiz_answers` (231) | Weekly quiz | `week_start` (Monday, one active per week), `xp_per_question`; questions with `options text[]`, `correct`; answers per `(question_id, staff_id)` |
| `payslips` (1391), `payslip_calcs` (1425), `payroll_exports` (1603) | Payroll | **sensitive** |
| `contracts` (1668) | Uploaded and generated contracts | **sensitive** |
| `availability` (2781), `checkpoints` (3246), `route_points` (3260), `machine_visits` (3563) | Older features (drivers moved to another app) | |
| `rush_players` (3940) | Chen's Garden Rush per person | `staff_id` (PK), `save jsonb` (≤ 16 kB, game-owned), `best`, `best_distance`, `best_at`, `runs`, `updated_at` |
| `app_private.officient`, `app_private.mato` | Integration secrets and state | **never read from the arcade** |

**Relationships.** Almost everything hangs off `staff.id`:

```
staff 1─* sessions
staff 1─* shifts ─* time_entries
staff 1─* time_entries
staff 1─* quiz_answers *─1 quiz_questions *─1 quizzes
staff 1─1 rush_players
staff 1─* payslips, contracts
shift_templates 1─* shifts
```

**[Verified] The live database also contains objects that are not in the repository**, from other apps and from the `nederlands-leren` branch:

- schemas `fin_private`, `menu_private`, `tafel_private`, `ratelimit`;
- tables `public.menu_document`, `public.messages`, `public.learn_progress`;
- functions `fin_*`, `menu_*`, `tafel_*`, messages and learning functions.

**`public.get_me` differs from the repository version.** Do not touch any of these (see the handover §6.2).

### 1.4 Authentication and employee accounts

**[Verified]**

- **Login:** `public.login(p_name, p_pin)`.
  - Matches the name case-insensitively and checks the bcrypt PIN.
  - After 5 wrong PINs, the account is locked for 15 minutes.
  - Returns `{ ok, token }`. The token is 32 random bytes as hex.
- **Sessions:** `app_private.new_session` stores `hash_token(token)` with a 30-day expiry.
- **Logout:** `public.logout(p_token)` deletes the session row.
- **Token check helpers:**
  - `app_private.current_account(p_token)`: any active account, or raise `28000`.
  - `app_private.current_staff(p_token)`: same, but refuses `view_only` (family).
  - `app_private.current_manager(p_token)`: staff with `role = 'manager'`.
- **First setup:** `setup_first_manager`. **New accounts:** managers create them with `mgr_save_staff`, with a name and PIN.
- **`get_me`** returns the signed-in person's data (`S.me`): id, name, role, avatar, language and other fields.
  - The live version has extra fields. Read the live definition before relying on its shape.

**Implication for the arcade:**

- A phone or TV that has the app open is already signed in. The arcade only needs `S.token`.
- **There is no Supabase Auth session.** Realtime therefore runs with the publishable key, not a user JWT (see §5).

### 1.5 Roles and permissions

**[Verified]** `app_private.role_of(staff)` returns:

| Role | Rule | What they can do |
| --- | --- | --- |
| `viewer` | `view_only = true` | Family overview only. `current_staff` refuses them. They must **not** play. |
| `driver` | `driver = true` | Retired in this app; treat as `staff`. |
| `manager` | `role = 'manager'` | Everything, plus `mgr_*` functions. |
| `staff` | default | Own data, shifts, quiz, Rush, ranking. |

**Other relevant flags:**

- `active = false` accounts cannot sign in.
- `in_ranking` puts a family account on the leaderboard.
- `app_private.can_clock(staff)`: who clocks in (students by default, from `settings.clock_types`).

### 1.6 XP, levels, cosmetics, leaderboards (existing)

**[Verified]**

- **XP:** `app_private.xp_json(staff_id)` returns `{ xp, level, minutes, entries, on_time, stayed, bonus, daily, quiz }`. XP comes from:
  - worked minutes ÷ 6;
  - +5 per on-time clock-in and +5 per full shift;
  - `staff.xp_bonus` (given by a manager);
  - daily XP for people who do not clock in (`settings.daily_xp`);
  - quiz XP (correct answers × `xp_per_question`).
- **Level:** `app_private.level_for(xp) = max(1, floor((sqrt(9 + 4·xp/12.5) − 1) / 2))`. Level L needs 12.5·(L−1)·(L+2) XP (level 2 = 50, level 10 = 1,350, level 20 = 5,225, level 25 = 8,100).
- **Cosmetics:**
  - `web/avatar.js` `UNLOCKS` maps avatar items to a level, e.g. `hat: { cap: 2, chef: 8, crown: 10 }`, `aura: { gold: 20 }`, `top: { qipao: 25 }`.
  - The server enforces it: `save_my_avatar` calls `app_private.clean_avatar(p_avatar, level, old_avatar)`.
  - Some fun items (e.g. the clown nose, `piercing: 'clownnose'`) exist.
- **Fun titles:** `app_private.fun_title_level` gives title keys per level; `save_my_title` sets one. Labels are in `web/app.js` (around line 784).
- **Leaderboards:**
  - `public.leaderboard(p_token)` returns every active non-driver with `xp`, `level` and `month_xp`.
  - `app_private.rush_board(me)` ranks the best Rush scores (`rank() over (order by best desc)`).
- **Rush storage:**
  - `rush_state` returns the save, best, board and cheerful-remark data.
  - `rush_save` stores the newest save (by the save's `at` timestamp).
  - `rush_finish` checks a run (score ≤ distance × 20 + 50), keeps the best and returns the new board.

### 1.7 Existing APIs and integrations

**[Verified]** The public RPC functions in the repository, grouped:

| Group | Functions |
| --- | --- |
| App and auth | `app_status`, `setup_first_manager`, `login`, `logout`, `get_me`, `change_my_pin`, `install_help_seen`, `mgr_show_install` |
| Clock and shifts | `clock_in`, `clock_out`, `list_shifts`, `shift_alerts`, `claim_shift`, `release_shift`, `give_back_shift`, `shift_contact`, `my_hours`, `request_time_edit`, `cancel_time_edit` |
| Manager planning | `mgr_overview`, `mgr_create_shifts`, `mgr_update_shift`, `mgr_assign_shift`, `mgr_remove_shift`, `mgr_templates`, `mgr_save_template`, `mgr_save_shift_template`, `mgr_archive_template`, `mgr_set_timezone`, `mgr_report`, `mgr_requests`, `mgr_decide_request`, `mgr_save_entry`, `mgr_check_out`, `mgr_clock_shift`, `mgr_remove_entry` |
| Team and profile | `mgr_staff_list`, `mgr_save_staff`, `mgr_get_staff`, `mgr_save_profile`, `my_profile`, `save_my_profile`, `save_my_avatar`, `save_my_language`, `save_my_title`, `colleague`, `leaderboard`, `mgr_set_title`, `mgr_set_xp_bonus`, `mgr_set_in_ranking`, `mgr_set_language`, `mgr_set_shifts_hidden`, `mgr_set_pay_method`, `birthdays_today` |
| Payroll and documents | `mgr_upload_payslip`, `mgr_remove_payslip`, `mgr_payslips`, `my_payslips`, `get_payslip`, `my_pay_months`, `mgr_pay_months`, `mgr_month_totals`, `mgr_save_staff_payroll`, `mgr_save_wage_codes`, `mgr_record_export`, `mgr_set_payslip_amounts`, `mgr_upload_contract`, `mgr_remove_contract`, `get_contract`, `mgr_documents`, `mgr_student_contracts`, `mgr_student_contract_draft`, `mgr_save_student_contract`, `mgr_save_contract_info`, `mgr_officient_*` |
| Settings | `mgr_save_settings`, `mgr_save_clock_rules`, `mgr_save_clock_who`, `mgr_save_contact` |
| Family | `family_overview`, `family_today` |
| Quiz | `my_quiz`, `my_past_quiz`, `answer_quiz`, `mgr_quizzes`, `mgr_quiz`, `mgr_save_quiz`, `mgr_remove_quiz` |
| Rush | `rush_state`, `rush_save`, `rush_finish` |
| Older | `my_availability`, `save_my_availability`, `mgr_availability`, `driver_*`, `mgr_routes`, `mgr_save_checkpoint`, `mgr_archive_checkpoint`, `mgr_save_site`, `mgr_save_track_route`, `mgr_set_mato_name` |

**External services:**

| Service | Use | Where |
| --- | --- | --- |
| Exact Officient (`api.officient.io`) | HR/payroll, via the Edge Function | `supabase/functions/officient/` |
| OpenStreetMap tiles and Nominatim | Older driver map | – |
| Google Fonts | Fonts | – |

None of these are needed by the arcade.

---

## 2. Arcade requirements mapped to the stack

| Requirement | Recommendation | Reuses |
| --- | --- | --- |
| Existing employee accounts | Use `S.token`; every arcade RPC starts with `app_private.current_staff(p_token)` | Login, sessions, `current_staff` |
| Individual player profiles | `arcade_players` row per staff (arcade XP, arcade level, equipped cosmetics, stats); name and avatar come from `staff` | `staff.avatar`, `Avatar.render`, `personPic` |
| Multiplayer game rooms | `arcade_rooms` + `arcade_room_players` in Postgres; a 4-letter join code | RPC pattern |
| Real-time gameplay | Supabase Realtime **Broadcast** (inputs and state) + **Presence** (who is connected) on one channel per room | The same Supabase project; no new server |
| Shared TV or computer display | `#arcade/tv`: the host screen, authoritative game loop, renders with Canvas 2D or three.js | `web/vendor/three-0.169.0` if 3D |
| Phones as controllers | `#arcade/join/CODE`: a touch controller page that sends inputs | Same app and token |
| Scores, XP, cosmetic rewards, leaderboards | `arcade_matches`, `arcade_results`, `arcade_unlocks`; `arcade_board` like `rush_board` | Rush pattern, `level_for` |

---

## 3. Recommended architecture

### 3.1 Why this design

**[Assumption]** This is the simplest design that fits the current stack:

- **No new server and no new hosting.** Netlify static hosting plus Supabase are already in place. Supabase Realtime is included in the project and only needs the CSP change.
- **No build step.** The arcade is plain ES modules in `web/arcade/`, like `web/rush/`. One library may be vendored (see 3.5).
- **Host-authoritative.** The TV runs the simulation and is the single source of game state, so phones cannot cheat the game itself. The database only trusts results that the room's host account submits, and it sanity-checks them.
- **Persistent things stay in Postgres** (rooms, membership, results, XP, unlocks), behind token-checked RPCs. Realtime is only for short-lived traffic.

**Alternatives considered:**

| Option | Verdict |
| --- | --- |
| Polling RPCs every 100–250 ms | Too slow and heavy for action games. Fine only for turn-based quizzes. |
| Own WebSocket server (Node on Fly/Render) | More hosting, secrets and deploys. Not needed. |
| WebRTC peer-to-peer | Complex NAT handling and still needs signalling. Overkill here. |
| Realtime Postgres Changes (row updates) | Adds database writes per input. Use Broadcast instead. |

### 3.2 Components

```
 TV / computer (host)                     Phones (controllers)
 #arcade/tv                               #arcade/join/ABCD
 ┌──────────────────────────────┐         ┌──────────────────────────┐
 │ 1. rpc arcade_create_room    │         │ 1. rpc arcade_join_room  │
 │    → {room_id, code, channel}│         │    → {room_id, channel,  │
 │ 2. show code + QR            │         │       game, players}     │
 │ 3. join Realtime channel     │◀──────▶│ 2. join Realtime channel │
 │    presence: host            │  WSS    │    presence: player      │
 │ 4. game loop (authoritative) │ Broadcast│ 3. send inputs          │
 │    broadcast state ~10–20/s  │─────────▶│ 4. show own HUD/feedback│
 │ 5. rpc arcade_finish_match   │         │ 5. rpc arcade_me (rewards)│
 └──────────────────────────────┘         └──────────────────────────┘
                   │  HTTPS RPC (token-checked)       │
                   ▼                                  ▼
            Postgres: arcade_rooms, arcade_room_players, arcade_matches,
                      arcade_results, arcade_players, arcade_unlocks
```

### 3.3 Room lifecycle

1. **Create.** The host (TV) calls `arcade_create_room(p_token, p_game)`.
   - The server creates a room with a 4-letter join code (unambiguous letters, no I, O, 0, 1).
   - It creates a random channel name: `'arcade:' || encode(gen_random_bytes(16), 'hex')`.
   - It sets `expires_at = now() + 3 hours`.
   - The host becomes a room member with `is_host = true`.
2. **Lobby.**
   - The TV shows the code, a QR code for `https://chensgardenplan.netlify.app/#arcade/join/ABCD`, and the players joining (Presence).
   - Phones open the link. Signed-in people go straight in; others see the normal login first, then return to the join route.
3. **Join.** A phone calls `arcade_join_room(p_token, p_code)`. The server checks:
   - the room is open and not expired;
   - the player is not `view_only`;
   - the room is not full;
   - the player is not banned from it.

   It then adds or keeps the membership and returns the channel name and the member list.
4. **Play.** The host broadcasts `start`. Phones send inputs, and the host broadcasts state.
5. **Finish.** The host calls `arcade_finish_match(p_token, p_room, p_result)` once per match.
   - The server checks that the caller is the host and that the result is plausible.
   - It stores the results, adds arcade XP and unlocks, and returns per-player rewards.
   - The host broadcasts `results`, and phones call `arcade_me` to show their new XP and unlocks.
6. **Close.** The host calls `arcade_close_room`. Otherwise the room expires.
   - Expired rooms are only marked `closed_at` (never deleted), by the next `arcade_create_room` call or a small pg_cron job named `arcade-close-expired`.
   - **Ask before adding cron jobs.**

### 3.4 Realtime message protocol

**[Assumption]** This is a starting point, not an existing API. Keep messages small (< 1 kB) and versioned.

There is one channel per room, with the name returned by the RPC. It uses Broadcast `self: false` and Presence keyed by `staff_id`.

| Event | From → to | Payload (JSON) | Rate |
| --- | --- | --- | --- |
| `presence` (track) | everyone | `{ id, name, avatar, role: 'host'\|'player', v: 1 }` | on join |
| `start` | host → all | `{ v: 1, match: <uuid>, game, seed, players: [id…], t0 }` | once |
| `input` | phone → host | `{ v: 1, id, seq, t, k: 'left'\|'right'\|'a'\|'b'\|…, d: 0\|1 }` or `{…, ax, ay }` for a stick | on change, ≤ 30/s |
| `state` | host → all | `{ v: 1, f: frame, s: <game-specific compact state> }` | 10–20/s |
| `you` | host → all | `{ v: 1, to: id, hud: {…} }` (per-player HUD; phones ignore other ids) | on change |
| `results` | host → all | `{ v: 1, match, ranking: [{ id, score, place }] }` | once |
| `kick` / `close` | host → all | `{ v: 1, id? }` | rare |

**Rules:**

- The host ignores inputs from ids that are not in the room's membership list (fetched with `arcade_room` or `arcade_join_room`).
- The host ignores out-of-order `seq` values.
- The host drops a player whose Presence is gone for more than about 10 seconds, and lets them rejoin.
- Phones never trust `state` for anything they persist.
- If the host's Presence disappears, phones show "TV verbinding kwijt" and wait. The host can reload and rejoin as host (the RPC recognises it by token and room).

### 3.5 Client library for Realtime

**[Assumption]**

- Vendor the official `@supabase/supabase-js` v2 UMD/ESM build, pinned, into `web/vendor/supabase-js-<version>/`. CSP requires same-origin scripts.
- Use it **only** for Realtime. All data still goes through the existing `rpc()`.
- Create the client with the existing `STAFF_CONFIG.url` and `STAFF_CONFIG.key`:

  ```js
  import { createClient } from '../vendor/supabase-js-<version>/supabase.esm.js'; // exact file name depends on the build you vendor
  const sb = createClient(window.STAFF_CONFIG.url, window.STAFF_CONFIG.key, { auth: { persistSession: false, autoRefreshToken: false } });
  const ch = sb.channel(channelName, { config: { broadcast: { self: false, ack: false }, presence: { key: me.id } } });
  ch.on('broadcast', { event: 'input' }, ({ payload }) => onInput(payload))
    .on('presence', { event: 'sync' }, () => onPresence(ch.presenceState()))
    .subscribe(status => { if (status === 'SUBSCRIBED') ch.track({ id: me.id, name: me.first, avatar: me.avatar, role, v: 1 }); });
  ch.send({ type: 'broadcast', event: 'state', payload });
  ```

- **Check before you rely on it:**
  - The project uses the new **publishable key** format (`sb_publishable_…`). Confirm that the supabase-js version you vendor accepts it for Realtime. If not, use the project's legacy anon JWT key from the dashboard. It is equally public.
  - Check Realtime quotas (concurrent connections and messages per second) on the project's plan.
- **CSP (mandatory):** in `web/_headers` **and** `web/vercel.json`, add `wss://cwncvipsaqqvwjcfphno.supabase.co` to `connect-src`.
- **Alternative without supabase-js:** speak the Realtime Phoenix WebSocket protocol directly (`wss://<project>.supabase.co/realtime/v1/websocket?apikey=<key>&vsn=1.0.0`). It is smaller but has more to maintain. Prefer the library.

### 3.6 Database schema (proposed)

**[Assumption]** This is new, additive only. Apply it as named migrations (`arcade_1_tables`, `arcade_2_functions`) and append it to `supabase/schema.sql`. Names and limits are suggestions; keep the house style.

```sql
-- ------------------------------------------------ Chen's Garden Arcade
-- Multiplayer games on a shared screen with phones as controllers. Rooms,
-- results, arcade XP and unlocks live here; live game traffic goes over a
-- Realtime channel whose name only the RPCs hand out.

create table public.arcade_players (
  staff_id     uuid primary key references public.staff (id) on delete cascade,
  xp           int  not null default 0 check (xp between 0 and 10000000),
  equipped     jsonb not null default '{}'::jsonb check (jsonb_typeof(equipped) = 'object' and pg_column_size(equipped) <= 4000),
  stats        jsonb not null default '{}'::jsonb check (jsonb_typeof(stats) = 'object' and pg_column_size(stats) <= 8000),
  updated_at   timestamptz not null default now()
);

create table public.arcade_rooms (
  id           uuid primary key default gen_random_uuid(),
  code         text not null check (code ~ '^[A-HJ-NP-Z]{4}$'),
  channel      text not null unique,                 -- 'arcade:' + 32 hex, never guessable
  game         text not null check (length(game) between 1 and 40),
  host_id      uuid not null references public.staff (id),
  max_players  int  not null default 8 check (max_players between 2 and 16),
  created_at   timestamptz not null default now(),
  expires_at   timestamptz not null,
  closed_at    timestamptz
);
create unique index arcade_rooms_open_code on public.arcade_rooms (code) where closed_at is null;
create index arcade_rooms_host_idx on public.arcade_rooms (host_id, created_at);

create table public.arcade_room_players (
  room_id      uuid not null references public.arcade_rooms (id),
  staff_id     uuid not null references public.staff (id),
  is_host      boolean not null default false,
  joined_at    timestamptz not null default now(),
  left_at      timestamptz,
  primary key (room_id, staff_id)
);

create table public.arcade_matches (
  id           uuid primary key default gen_random_uuid(),
  room_id      uuid not null references public.arcade_rooms (id),
  game         text not null,
  started_at   timestamptz,
  finished_at  timestamptz not null default now(),
  duration_s   int  not null check (duration_s between 5 and 3600),
  meta         jsonb not null default '{}'::jsonb check (pg_column_size(meta) <= 8000)
);
create index arcade_matches_room_idx on public.arcade_matches (room_id);

create table public.arcade_results (
  match_id     uuid not null references public.arcade_matches (id),
  staff_id     uuid not null references public.staff (id),
  score        int  not null check (score between 0 and 100000000),
  place        int  not null check (place between 1 and 16),
  xp           int  not null default 0 check (xp between 0 and 1000),
  primary key (match_id, staff_id)
);
create index arcade_results_staff_idx on public.arcade_results (staff_id);

create table public.arcade_unlocks (
  staff_id     uuid not null references public.staff (id) on delete cascade,
  item         text not null check (length(item) between 1 and 60),   -- e.g. 'frame:jade', 'title:dumpling-king'
  source       text not null check (length(source) <= 60),            -- 'level:5', 'match:<uuid>', 'manager'
  unlocked_at  timestamptz not null default now(),
  primary key (staff_id, item)
);

alter table public.arcade_players       enable row level security;
alter table public.arcade_rooms         enable row level security;
alter table public.arcade_room_players  enable row level security;
alter table public.arcade_matches       enable row level security;
alter table public.arcade_results       enable row level security;
alter table public.arcade_unlocks       enable row level security;
revoke all on public.arcade_players, public.arcade_rooms, public.arcade_room_players,
              public.arcade_matches, public.arcade_results, public.arcade_unlocks
  from anon, authenticated;

-- Feature flag (nullable, additive): the arcade button shows only when true.
alter table public.settings add column if not exists arcade_enabled boolean not null default false;
```

### 3.7 RPC functions (proposed signatures)

**[Assumption]** Every function is `security definer`, `set search_path = public, extensions`, starts with the token check, validates its input and returns `json`. Error messages are in English (add translations to the `SERVER_*` maps).

| Function | Who | Does |
| --- | --- | --- |
| `arcade_config(p_token)` | staff | `{ enabled, games: [...] }`, the player's arcade profile (xp, level, equipped, unlocks) and whether they may host |
| `arcade_me(p_token)` | staff | Own arcade profile, recent results, unlocks |
| `arcade_create_room(p_token, p_game)` | staff (or managers only, see the handover §7) | Rate-limit (e.g. ≤ 3 open rooms per host, ≤ 5 per 10 min); close the host's expired rooms; insert the room and the host member; return `{ room_id, code, channel, game, expires_at }` |
| `arcade_join_room(p_token, p_code)` | staff | Find the open, non-expired room by code; refuse when full; upsert the member; return `{ room_id, channel, game, host: {id, name}, players: [{id, name, avatar}] }` |
| `arcade_room(p_token, p_room)` | members | The member list with first names and avatars (for the host to verify input ids) |
| `arcade_leave_room(p_token, p_room)` | members | Set `left_at` |
| `arcade_close_room(p_token, p_room)` | host or manager | Set `closed_at` |
| `arcade_finish_match(p_token, p_room, p_result jsonb)` | **host only** | Validate: caller is the host, room open, every player id is a member, `duration_s` within game limits, score ≤ the game's max for that duration, at most 1 finish per match id (idempotent on a client-generated `match` uuid). Insert the match and results, add XP (per-game formula, daily cap), insert unlocks; return `{ rewards: [{ id, xp, level_before, level_after, unlocked: [...] }] }` |
| `arcade_board(p_token, p_game, p_period)` | staff | Leaderboard: best score and wins per person for `'week'\|'month'\|'all'`, active non-family staff only, `rank() over (...)`, with first name and avatar |
| `arcade_equip(p_token, p_slot, p_item)` | staff | Equip a cosmetic only if it is in `arcade_unlocks` for that person (server-checked, like `clean_avatar`) |
| `mgr_arcade_settings(p_token, p_enabled, ...)` | manager | Toggle the feature flag and limits |

**Plausibility checks.** Keep a per-game limits table in SQL, for example a `case p_game when 'dumpling-dash' then ...` expression or an `arcade_games` table. Include:

- `max_score_per_second`;
- `min_duration_s` / `max_duration_s`;
- `min_players` / `max_players`;
- XP for 1st, 2nd and 3rd place and for participation;
- a daily XP cap per person (e.g. 150).

### 3.8 XP, levels and rewards

**[Assumption]** Ask Xin which option to use (handover §7).

- **Option A (recommended start): a separate arcade XP.**
  - `arcade_players.xp` with `arcade_level = app_private.level_for(xp)`, the same curve as staff levels.
  - Arcade rewards are arcade-only cosmetics: player-card frames, name colours, emotes on the TV, titles shown in the arcade, controller skins. They are stored in `arcade_unlocks` and equipped in `arcade_players.equipped`.
  - Zero risk to the existing work XP, ranking and avatar unlocks.
- **Option B: arcade XP also counts toward the staff level.**
  - Add `app_private.arcade_xp(p_staff)` (sum of `arcade_results.xp`, capped per day) and include it in `app_private.xp_json`, like `quiz_xp`.
  - This changes levels, avatar unlocks (`clean_avatar`), the ranking and the level-up popup for everyone.
  - Read the **live** `xp_json` first and change only that sum.

**Reusing avatar items as rewards:**

- Avatar items are unlocked by level in `web/avatar.js` `UNLOCKS` and enforced by `app_private.clean_avatar`.
- Unlocking avatar items through the arcade would need `clean_avatar` to also accept items in `arcade_unlocks`. That is a change to a shared function, so ask first.

### 3.9 Leaderboards

**[Assumption]**

- **Per game:** best score, matches played, wins (`place = 1`) and podiums, for this week (Monday start, `settings.timezone`, like the quiz week), this month and all time.
- **Overall arcade ranking:** arcade XP or level.
- **Show on the TV between rounds and on phones.** Reuse the look of the existing Ranglijst podium (`.podium*` classes in `web/styles.css`).
- Only active, non-`view_only` staff appear, plus `in_ranking` family accounts if Xin wants them to play. Use first names only on the TV.

### 3.10 Where the arcade plugs into the existing app

**[Assumption]** These are the minimal hooks.

1. **`web/app.js`:**
   - `const playsArcade = () => !!S.me && !isViewer() && S.arcade?.enabled;`, loaded from `arcade_config` once after sign-in.
   - An `arcadeButton()` next to `rushButton()`, in the same places: start pages, Ranglijst, manager Vandaag.
   - In `route()`: `#arcade`, `#arcade/tv`, `#arcade/join/<code>`. Open them like `openRush()`:

     ```js
     const mod = await import('./arcade/main.js');
     Arcade.game = await mod.start({ root, mode, code, lang: ui(), me: {...}, pic, colors: Avatar.COLORS, api: {...}, onExit });
     ```

   - If a not-signed-in phone opens `#arcade/join/ABCD`, keep the hash and show it again after login. The login view already returns to `location.hash`; verify this.
2. **New icon** `ICONS.arcade` (inline SVG, 24×24, stroke 2, `currentColor`).
3. **Translations:** all arcade UI strings through `T(nl, zh, hu, fr)`. New server messages go in the four `SERVER_*` maps.
4. **Styles:** put arcade styles in `web/arcade/arcade.css`, loaded by the module like `rush.css`. Use the tokens from `docs/ARCADE-DESIGN-SYSTEM.md`.
5. **Headers:**
   - `/arcade/*` gets `Cache-Control: no-cache` (Netlify `_headers` and `vercel.json`).
   - CSP `connect-src` gets `wss://cwncvipsaqqvwjcfphno.supabase.co`.

### 3.11 Suggested file layout

```
web/arcade/
  main.js          start({root, mode: 'lobby'|'tv'|'join', code, me, api, lang, pic, colors, onExit})
  net.js           Realtime wrapper: join(channel), send(event, payload), on(event, fn), presence
  lobby.js         game picker, create/join room
  tv.js            host screen: code + QR, players, game loop, results
  pad.js           phone controller: buttons/stick, haptics (navigator.vibrate), HUD
  qr.js            tiny QR encoder → SVG (no network)
  games/
    <game>.js      export { id, minPlayers, maxPlayers, init(seed, players), input(state, id, msg), step(state, dt), render(ctx, state), pad: {...}, result(state) }
  arcade.css
web/vendor/supabase-js-<version>/   (pinned, unedited, with LICENSE)
tests/arcade/      node tests for pure game logic (step/input/result), like tests/rush/mech.mjs
```

Keep game logic **pure and deterministic**: a fixed time step and a seeded RNG, as in `web/rush/sim.js` with `DT = 1/120`. Then it can be tested with node without a browser.

---

## 4. Shared display and phone controller details

**TV (`#arcade/tv`):**

- Full screen (`requestFullscreen` on a click).
- Keep the screen awake with `navigator.wakeLock.request('screen')`.
- Big type, readable from 3 m away.
- 16:9 layout (1920×1080 and 1280×720), with safe margins of about 5% for TVs that overscan.
- Show the room code in 120 px or larger.

**Phone (`#arcade/join/CODE`):**

- Portrait or landscape, whichever the game asks for.
- Large touch targets (≥ 64 px), no scrolling, `touch-action: none` on the pad.
- `navigator.vibrate` for feedback, where supported.
- Show your own avatar and colour so players can find themselves on the TV.

**Audio:** play it on the TV only. Browsers need a first click before audio, so put a "Start" button on the TV.

**Reconnects:**

- Phones that lose the connection rejoin automatically: `arcade_join_room` is idempotent per person and room.
- The host keeps the player's slot for about 10 seconds.

---

## 5. Security model for Realtime (threat model)

**[Assumption]** This needs a decision before going live with competitive rewards.

**Facts:**

- **Public channels** with the publishable key can be joined by anyone who knows the channel name and has the key. The key is in `web/config.js`, which is public.
- **Private channels** require a JWT with the `authenticated` role, plus RLS policies on `realtime.messages`. This app has no Supabase Auth users.

**Recommended for version 1:**

- Public Broadcast channels with **unguessable names** (`arcade:` + 128-bit hex), handed out only by `arcade_create_room` and `arcade_join_room` after the token check.
- Channels are useless after `closed_at` or expiry, because the TV stops listening.
- **No personal or sensitive data over Realtime:** first name, avatar JSON and staff UUID only.
- **Nothing persistent is decided by Realtime messages.** Only the host's `arcade_finish_match` call writes results. It is token-checked, host-only, idempotent and plausibility-checked.
- **The remaining risk:** someone who learns a live channel name could inject fake inputs into one running game. That is low impact, because no money, payroll or personal data is involved, and the session is short-lived.

**Stronger option (later):**

- Add an Edge Function `arcade-token` that verifies the app token through a database function. It then mints a short-lived JWT (`role: authenticated`, `sub: staff_id`, `room: id`, `exp: 2h`), signed with the project's JWT secret or signing key, which is stored as a Function secret.
- Use **private** channels with RLS policies on `realtime.messages` that allow only members of that room.
- This adds a secret and an Edge Function deploy, so only do it if Xin wants competitive prizes.

---

## 6. Open points to verify early

1. The supabase-js version you vendor works with the `sb_publishable_…` key for Realtime. Otherwise use the legacy anon key.
2. The Realtime quotas on the current Supabase plan: concurrent clients and messages per second. Check what 1 TV, 8 phones and 20 state messages per second need.
3. Netlify deploy previews per branch: are they enabled?
4. The login view returns to `#arcade/join/<code>` after sign-in.
5. The live `get_me` shape (it differs from the repository) before reading new fields from it.
