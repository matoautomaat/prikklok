# Chen's Garden Arcade: technical handover

This document is the starting point for an AI coding agent (Codex) that will build **Chen's Garden Arcade**: a multiplayer arcade section inside the existing staff app ("Prikklok").

The handover has three files:

| File | What it covers |
| --- | --- |
| `docs/ARCADE-HANDOVER.md` (this file) | What the app is, how it is built, the rules for changing it safely, testing, deployment and rollback |
| `docs/ARCADE-ARCHITECTURE.md` | Database, auth, roles, APIs and the recommended arcade architecture (rooms, real time, TV and phones, scores, XP, rewards) |
| `docs/ARCADE-DESIGN-SYSTEM.md` | Brand, colours, fonts, components, layout, navigation and motion, and how the arcade should look |

Read all three before writing code.

**How claims are marked**

- **[Verified]** means it was checked in the code or the live database on 19-12-2026: repository commit `eb6ac68` on `main`, and the Supabase project `cwncvipsaqqvwjcfphno`.
- **[Assumption]** means it is a recommendation or an expectation that was not tested. Check it before you rely on it.

---

## 1. What the application is

**[Verified]** Prikklok is the staff app of Chen's Garden, a Chinese restaurant in Torhout, Belgium. The owner is Xin Chen; managers are called "verantwoordelijke" in the app.

**Live site:** <https://chensgardenplan.netlify.app>

**Who uses it:**

- **Staff** pick and give back shifts, clock in and out (students only), see their hours and payslips, build an avatar and level up with XP.
- **Staff extras:** a weekly quiz, a leaderboard and a 3D endless-runner game called **Chen's Garden Rush**.
- **Managers** plan shifts, approve time corrections and read month overviews. They also handle payslips, contracts and student contracts, link to Exact Officient (the HR/payroll platform behind Securex), and manage the team, the quiz and settings.
- **Family accounts** ("viewer") only see a month overview and today's planning.

**Languages:** Dutch (nl-BE) is the main language. Staff screens are also translated into Chinese (zh), Hungarian (hu) and French (fr). Manager screens are Dutch only.

**Arcade goal:** staff play short multiplayer games together.

- A shared **TV or computer** shows the game.
- Everyone's **phone is a controller**.
- Players sign in with their **existing employee account**.
- Results feed **scores, XP, cosmetic rewards and leaderboards**.

## 2. Technology stack

| Part | Technology | Version | Status |
| --- | --- | --- | --- |
| Frontend | Plain HTML, CSS and JavaScript, **no framework, no build step, no npm dependencies** | ES2020+, ES modules only for the game | [Verified] |
| Main app script | One classic script, `web/app.js` (5,608 lines) | – | [Verified] |
| 3D game | three.js, vendored | `web/vendor/three-0.169.0/three.module.min.js` (r169) | [Verified] |
| Other vendored libraries | pdf.js (`web/vendor/pdfjs/`), pdf-lib (`web/vendor/pdf-lib/`), Leaflet (`web/vendor/leaflet/`) | see their READMEs | [Verified] |
| Backend | Supabase: Postgres **17.11** + PostgREST RPC + Edge Functions (Deno) | – | [Verified] |
| Database logic | SQL and PL/pgSQL `security definer` functions in `supabase/schema.sql` (4,102 lines, 110 public and 76 private functions in the file) | – | [Verified] |
| Hosting (frontend) | Netlify, publishes `web/` from `main`, no build command (`netlify.toml`) | – | [Verified] |
| Alternative host config | `web/vercel.json` (same headers, kept in sync with `web/_headers`) | – | [Verified] |
| Fonts | Google Fonts: Bricolage Grotesque, Instrument Sans, Jost, JetBrains Mono | – | [Verified] |
| Local runtime available in the dev container | Node 22, psql (no Supabase CLI, no Deno) | – | [Verified] |

**Supabase extensions** (live) [Verified]: plpgsql, pgcrypto, uuid-ossp, pg_stat_statements, supabase_vault, pg_net, pg_cron, dblink.

**Realtime** [Verified]: the `supabase_realtime` publication exists with **0 tables** in it. Realtime is available on the project but no part of the app uses it yet.

## 3. Repository structure

**Repository:** `matoautomaat/prikklok` on GitHub. It was moved from `xinchen300-cpu/prikklok`, which still redirects. Default branch: `main`.

Other branches [Verified]: `nederlands-leren`, `install-guide-fr`, `remove-driver`. See section 6.2 about `nederlands-leren`.

```
netlify.toml                     Netlify: publish web/, no build
README.md                        Dutch user/owner documentation of all features
supabase/
  schema.sql                     The whole database: tables, functions, grants (source of truth in git; see 6.2)
  officient-nightly.sql          pg_cron job for the nightly Officient sync
  mato-link.sql, mato-sync.sql   History: link with MATO Info (switched off)
  functions/
    officient/index.ts           Edge Function: Officient OAuth, sync, calendar, contracts, payslip reading
    officient/sync.js            Its logic (shared with old local tests)
    officient/payslip.js         Securex payslip PDF reader
    mato/                        History: MATO Info refills sync (switched off)
tests/rush/
  mech.mjs                       Game mechanics checks for Chen's Garden Rush (node)
  solver.mjs                     Proves generated Rush levels are survivable (node)
web/                             The website, served as is
  index.html                     Shell: fonts, styles.css, theme.js, config.js, avatar.js, loonfiche.js, contract.js, app.js
  config.js                      Supabase URL + publishable key + logo (window.STAFF_CONFIG)
  theme.js                       Sets light/dark before first paint
  app.js                         The whole app: router, views, i18n, RPC client, modals, toasts
  styles.css                     All styles and design tokens (1,181 lines)
  avatar.js                      SVG avatar builder (window.Avatar), level unlocks, colours
  loonfiche.js                   Payslip PDF reader in the browser (pdf.js)
  contract.js                    Student contract PDF writer (pdf-lib)
  rush/                          Chen's Garden Rush (ES modules, loaded on demand)
    main.js                      Entry: start({root, me, colors, lang, api, onExit, pic})
    sim.js, rules.js, patterns.js, world.js   Deterministic simulation and level generation
    view.js, models.js, scenery.js, asia.js   three.js rendering
    audio.js                     WebAudio music and effects
    rush.css                     Game overlay styles
  vendor/                        Pinned third-party libraries (never edit)
  brand/logo.svg, brand/knot.svg Logo and the knot mark
  icon*.png, icon.svg, manifest.webmanifest   PWA icons and manifest
  _headers                       Netlify headers: CSP, caching
  vercel.json                    The same headers for Vercel
```

**Important files for the arcade:**

| File | Why it matters |
| --- | --- |
| `web/app.js` lines 9-40 | Global state `S`, token key `shiftclock.token`, language helpers |
| `web/app.js` line 364 | `rpc(fn, args)`: the only way the app talks to the backend |
| `web/app.js` line 494 / 507 | `isManager()`, `T(nl, zh, hu, fr)` translations |
| `web/app.js` line 515 | `personPic(person, size)`: avatar picture |
| `web/app.js` line 676 | `ICONS`: inline SVG icons |
| `web/app.js` line 729 | `tabsFor()`: navigation per role |
| `web/app.js` line 741 | `modal`: dialogs, `modal.confirm()` |
| `web/app.js` line 1359 | `VIEWS`: route name to view function |
| `web/app.js` line 1401 | `route()`: hash router (`#rush` opens the game) |
| `web/app.js` lines 3915-3970 | **Chen's Garden Rush integration**: the pattern to copy for the arcade |
| `web/avatar.js` lines 143-168 | `UNLOCKS` (cosmetics per level), `rewardsAt`, `levelOf` |
| `supabase/schema.sql` lines 266-310 | `current_account`, `current_staff`, `current_manager`, `new_session` |
| `supabase/schema.sql` line 455 | `login(p_name, p_pin)` |
| `supabase/schema.sql` line 1816 / 1858 | `level_for`, `xp_json` (the XP formula) |
| `supabase/schema.sql` lines 3936-4060 | **Rush tables and functions**: the pattern to copy for arcade storage |

## 4. Architecture in one picture

```
 Phone / PC browser                      Supabase project cwncvipsaqqvwjcfphno (EU West)
 ┌──────────────────────────┐   HTTPS    ┌────────────────────────────────────────────┐
 │ web/ (static, Netlify)   │ ─────────▶ │ PostgREST  /rest/v1/rpc/<function>          │
 │  app.js  rpc(fn, args)   │   POST     │   → public.<function>(p_token, …)           │
 │  token in localStorage   │            │     security definer, checks session + role │
 └──────────────────────────┘            │   → tables (RLS on, no policies, no grants) │
                                         │ Edge Function /functions/v1/officient       │
                                         │ pg_cron: officient-nightly, ratelimit job   │
                                         │ Realtime: available, unused (0 tables)      │
                                         └────────────────────────────────────────────┘
```

**[Verified] The three rules that hold the app together:**

1. **The browser never touches tables.**
   - Every table has RLS on, no policies, and no grants to `anon` or `authenticated`.
   - Everything goes through `public.*` functions that take `p_token`, resolve it with `app_private.current_staff(p_token)` (or `current_manager`, or `current_account`), and only then read or write.
2. **Authentication is the app's own, not Supabase Auth.**
   - Login is with name + PIN (`public.login`).
   - It returns a random 32-byte hex token. Only its hash is stored, in `public.sessions`, and it is valid for 30 days.
   - The browser keeps the token in `localStorage['shiftclock.token']`.
   - There are **no Supabase Auth users and no JWTs per person**.
3. **History is archived, never deleted.**
   - Shifts get `cancelled_at`, entries get `deleted_at`, and contracts and payslips get `archived_at`.
   - Payroll depends on this.

Details are in `docs/ARCADE-ARCHITECTURE.md`.

## 5. Recommended arcade approach (summary)

The full design, schema and message protocol are in `docs/ARCADE-ARCHITECTURE.md`.

1. **Same app, same login.**
   - The arcade lives in `web/arcade/` as ES modules, loaded on demand, like `web/rush/`.
   - It opens from a button and the hash routes `#arcade`, `#arcade/tv` and `#arcade/join/CODE`.
   - It uses the existing session token. There is no new login.
2. **Real time:** use Supabase Realtime **Broadcast + Presence** channels on the same project.
   - There is no extra server and no extra hosting.
   - The **TV is the authoritative host**: it runs the game simulation, while phones send inputs only.
3. **Rooms, results, XP and rewards go through new `arcade_*` RPC functions** that check the session token.
   - This follows the exact Rush pattern (`rush_state`, `rush_save`, `rush_finish`).
   - Realtime carries only throwaway game traffic. Nothing a player earns is ever trusted from a Realtime message alone.
4. **New tables only** (`arcade_*`), added with additive migrations.
   - Do not change existing tables or functions.
   - The one exception: if arcade XP must count toward the staff level, `app_private.xp_json` has to change. That needs Xin's explicit approval (see section 7).
5. **Two mandatory small changes outside the arcade:**
   - **CSP:** add `wss://cwncvipsaqqvwjcfphno.supabase.co` to `connect-src` in **both** `web/_headers` and `web/vercel.json`. Without it the browser blocks the Realtime websocket.
   - **Entry points in `web/app.js`:** an arcade button next to `rushButton()`, and hash handling in `route()`.

## 6. Development safety

### 6.1 Files and areas you must not change (unless the task truly needs it)

| Path / object | Why |
| --- | --- |
| `web/vendor/**` | Pinned third-party builds. Add a new versioned folder instead of editing. |
| `web/rush/**`, `tests/rush/**` | A finished, tested game. Reuse ideas, do not refactor it. |
| `web/avatar.js` | Avatars and level unlocks are shared by profile, ranking and Rush. Only read `Avatar.render`, `Avatar.COLORS`, `Avatar.UNLOCKS`, `Avatar.levelOf`. |
| `web/loonfiche.js`, `web/contract.js` | Payslips and legal contracts. |
| `web/app.js`: `rpc`, `signOut`, `route`, `tabsFor`, `refreshMe`, `SERVER_*` maps, all payroll, shift, contract and Officient views | Core flows used daily by real staff. Add small hooks only. |
| `web/config.js` | Production Supabase URL and key. |
| `supabase/functions/officient/**`, `supabase/officient-nightly.sql` | Payroll integration with Officient and Securex. |
| Existing tables: `staff`, `sessions`, `shifts`, `time_entries`, `time_edits`, `payslips`, `payslip_calcs`, `contracts`, `payroll_exports`, `settings`, … | Payroll and legal data. Do not alter columns. Adding a nullable column to `settings` for a feature flag is acceptable. |
| Existing functions in `public` and `app_private` | See 6.2: the repo copy is not always the live copy. |
| Schemas `fin_private`, `menu_private`, `tafel_private`, `ratelimit`, and tables `public.menu_document`, `public.messages`, `public.learn_progress` | **[Verified] They belong to other applications that share this database.** They are not in this repository. Never touch them. |
| pg_cron jobs `officient-nightly`, `ratelimit-marks-every-minute` | Used by payroll and other apps. |

### 6.2 The live database is ahead of `supabase/schema.sql` (important)

**[Verified]** The live database contains objects that are **not** in `main`'s `schema.sql`:

- Other apps' schemas (fin, menu, tafel, ratelimit).
- Functions from the `nederlands-leren` branch: `my_messages`, `send_message`, `my_learning`, `save_learning`, `mgr_set_learning`, `app_private.learn_json`, `messages_json`, and others.
- Functions from the other apps: `fin_*`, `menu_*`, `tafel_*`.
- **`public.get_me` differs** between the repo and live (different function body).

**Consequences:**

- **Never run `supabase/schema.sql` against the live database.**
- **Never `create or replace` an existing function from the repo copy.** You could overwrite a newer live version.
- Before changing any existing function, read its live body:

  ```sql
  select pg_get_functiondef(p.oid)
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'get_me';
  ```

- New arcade objects use the prefix `arcade_` (tables, functions), so they cannot collide.

### 6.3 Database migration rules

1. **Additive only:** new tables, new functions, new nullable columns.
   - Do **not** `drop` or rename anything.
   - Do not `delete` rows from existing tables.
   - Live staff use the database all day.
2. Apply each migration as one named migration, e.g. `arcade_1_tables`, `arcade_2_functions`.
   - The project keeps them in `supabase_migrations.schema_migrations` (94 so far).
   - Use the Supabase dashboard SQL editor, the Supabase MCP `apply_migration`, or the Supabase CLI.
3. **Also append the same SQL to `supabase/schema.sql`**, at the end, under a heading:

   ```sql
   -- ------------------------------------------------ Chen's Garden Arcade
   ```

   Then git and the database stay in step for the arcade part.
4. Every new table follows the house pattern:

   ```sql
   alter table public.arcade_x enable row level security;
   revoke all on public.arcade_x from anon, authenticated;
   ```

5. Every new `public.arcade_*` function:
   - is `security definer`;
   - is `set search_path = public, extensions`;
   - starts with `v := app_private.current_staff(p_token);`, or `current_manager` for manager-only actions.
6. Every new `app_private.*` helper ends the migration with:

   ```sql
   revoke all on all functions in schema app_private from public, anon, authenticated;
   ```

7. **Error messages:**
   - Raise them in English: `raise exception using message = '…', errcode = 'P0001';`
   - Add their Dutch, Chinese, Hungarian and French translations to `SERVER_NL`, `SERVER_ZH`, `SERVER_HU` and `SERVER_FR` in `web/app.js`. Lines 44, 186, 243 and 318 at the time of writing.
   - Error code `28000` means "signed out": the app then signs the person out.
8. **Validate all input inside SQL:** lengths, ranges, JSON shape and size (see `app_private.rush_check_save` and `rush_int`).

### 6.4 Security and authorization requirements

- **Identity** comes only from `p_token` → `app_private.current_staff`. Never accept a `staff_id` from the client as "who I am".
- **Roles:**
  - `view_only` (family) accounts must not play. `current_staff` already refuses them.
  - Drivers are retired from this app; treat `driver = true` like staff.
  - Managers may get extra controls (e.g. close a room, reset a leaderboard).
- **The TV (host) device** is signed in with a normal account, usually a manager's.
  - Only the room's host account may submit match results (`arcade_finish_match`).
  - Results must be sanity-checked in SQL, the way `rush_finish` rejects impossible scores (max score per game, max duration, players must be room members).
- **Realtime channels:** see the threat model in `docs/ARCADE-ARCHITECTURE.md` §5.
  - Channel names must be unguessable (≥ 128 bits).
  - They are given only by an RPC after the token check.
  - No personal data goes over Realtime: first name, avatar JSON and the staff UUID only.
- **Rate limits:**
  - Room creation: at most a few per minute per person.
  - Score submission: once per match.
  - The `ratelimit` schema belongs to another app. Use your own simple counters in an arcade table.
- **Privacy:**
  - The arcade may show first names, avatars, levels and scores.
  - It must not show birth dates, addresses, wages, IBAN, national ID, payslips or contracts.
- **Content-Security-Policy** (`web/_headers`, `web/vercel.json`) stays strict:
  - Add only `wss://cwncvipsaqqvwjcfphno.supabase.co` to `connect-src`.
  - Scripts stay `script-src 'self'`, so vendor any library into `web/vendor/<name>-<version>/`. No CDN scripts.
  - Images stay `img-src 'self' data: …`, so generate QR codes in the browser as SVG or data URIs.
- **Lock the TV screen (wake lock).** `navigator.wakeLock` is not blocked by the current `Permissions-Policy`. Do not add camera or microphone.

### 6.5 Environment variables and secrets (names only)

| Where | Name | Purpose | Needed for arcade? |
| --- | --- | --- | --- |
| `web/config.js` (public by design) | `STAFF_CONFIG.url`, `STAFF_CONFIG.key` | Supabase URL and **publishable** key (`sb_publishable_…`). Safe in a browser: it can only call the RPC functions. | Yes, reuse as is |
| Edge Function `officient` (Supabase secrets) | `SUPABASE_DB_URL` (provided by Supabase) | Database connection for the function | No |
| Database (private tables) | `app_private.officient` (client id/secret, refresh token) | Officient OAuth | No, never read it |
| pg_cron | cron secret header used by `officient-nightly` | Nightly sync | No |
| Netlify / Vercel | none | Static hosting, no build variables | No |

**[Assumption]** The recommended architecture needs **no new secrets**.

If you later move to **private** Realtime channels with a signed JWT per player (§5 of the architecture doc), you would need:

- an Edge Function `arcade-token`;
- the project's JWT signing secret or a signing key, stored as a Supabase Function secret (for example `ARCADE_JWT_SECRET`).

Never put that secret in `web/` or in git.

### 6.6 Local development and testing

**[Verified] The current state of testing:**

- `tests/rush/mech.mjs` and `tests/rush/solver.mjs` test the Rush game. Run them with:

  ```
  node tests/rush/mech.mjs
  node tests/rush/solver.mjs
  ```

- The larger end-to-end suite that was used during earlier development is **not in the repository**: a local Postgres with `schema.sql` loaded, a small PostgREST-like Node shim, and Playwright scripts.
- There is **no staging database**. The live Supabase project holds real staff and payroll data.

**Recommended workflow [Assumption]:**

1. **Serve the site locally.** There is no build:

   ```
   python3 -m http.server 8765 -d web
   # open http://localhost:8765/#arcade
   ```

   Local pages talk to the **live** Supabase project, because `web/config.js` has no other target. That is fine only for read-only checks and for writes to `arcade_*` tables.

2. **Database work:** test new SQL first on a throwaway local Postgres 16/17:

   ```
   createdb arcade_test
   psql -d arcade_test -c "create role anon; create role authenticated;"
   psql -d arcade_test -f supabase/schema.sql
   psql -d arcade_test -f <your arcade migration>.sql
   ```

   - This catches syntax and logic errors.
   - Realtime cannot be emulated this way.
   - The alternative is a **Supabase branch** (paid, a separate database). Ask Xin before creating one.

3. **Real-time testing:** the arcade only writes to its own tables and channels, so you can test against the live project with:
   - two or three browser windows: one TV at `#arcade/tv` and phones at `#arcade/join/CODE`;
   - Playwright with mobile viewports. Playwright and Chromium are preinstalled in the dev container; `require('playwright')` works.

4. **Signing in for tests without a real person's PIN:** create a short-lived session for a manager account. Insert **only the SHA-256 hash** of a random token into `public.sessions` with `expires_at = now() + interval '15 minutes'`, and expire it right after.

   ```sql
   -- token generated locally: openssl rand -hex 32  (keep it in a file, never print it in logs)
   insert into public.sessions (token_hash, staff_id, expires_at)
   select '<sha256-hex-of-token>', id, now() + interval '15 minutes'
     from public.staff where name = 'Xin Chen' and role = 'manager';
   -- afterwards:
   update public.sessions set expires_at = now() where token_hash = '<sha256-hex-of-token>';
   ```

   - In Playwright, set `localStorage['shiftclock.token']` to the token, then **reload**. A hash-only navigation does not reload.
   - Never sign in as another staff member's account to test.
   - Never delete rows via SQL tools that wait for confirmation; prefer updates.

5. **Always test:**
   - phone widths from 360 px, landscape, dark mode (`data-theme="dark"`) and slow network;
   - a phone that locks or loses connection mid-game;
   - a host that reloads;
   - two hosts in one room;
   - a player joining twice from two phones;
   - a family account trying to join (must be refused).

### 6.7 Deployment and rollback

**[Verified] Frontend:**

- Netlify builds nothing. It publishes `web/` from `main`, and every push to `main` is live in about a minute at <https://chensgardenplan.netlify.app>.
- Work on a branch and open a pull request. Netlify can show a deploy preview per pull request **[Assumption: check the Netlify site settings]**.
- Merge to `main` only when Xin asks.
- `index.html`, `app.js`, `styles.css`, `/rush/*` and so on are served with `Cache-Control: no-cache`, so phones pick up new versions.
  - Add `/arcade/*` with `no-cache` to `web/_headers` **and** `web/vercel.json`.
  - The app also reloads itself when a new version is online (see `Updates` in `web/app.js`).

**Frontend rollback:**

- Fastest: in Netlify, **Deploys → pick the previous deploy → Publish deploy**.
- Clean: `git revert <commit>` on `main` and push.

**Database rollout:**

- Additive migrations are safe to apply before the frontend that uses them.
- Ship a **feature flag**, so the arcade can be hidden without a deploy. Either:
  - a nullable column `settings.arcade_enabled boolean default false`, read through a new RPC `arcade_config`; or
  - an `arcade_settings` table.
- Only show the arcade button when it is on.

**Database rollback:**

- Do not drop. Switch the flag off.
- If an `arcade_*` function is wrong, `create or replace` it with the fix.
- Arcade tables can stay; they hold no payroll data.

## 7. Decisions that need Xin

Ask Xin before you do any of these:

1. **Should arcade XP count toward the existing staff level?**
   - The level unlocks avatar items, and the ranking is per level and month.
   - Counting it means changing `app_private.xp_json` (live version first!).
   - Recommendation: a separate arcade XP and arcade level first. Optionally, later, add a small daily-capped share to `xp_json`.
2. **Who may host a room on the TV?** Recommendation: managers only, or any staff. Default in this handover: any active staff account can host; managers can close any room.
3. **When may staff play?** For example, outside their shift only. The app knows open time entries (`time_entries` with `clock_out is null`) and planned shifts.
4. **Which games first, and the reward catalogue** (cosmetic items, frames, titles).
5. **Whether to spend money** on a Supabase branch for testing, or on a higher Realtime quota.

## 8. Checklist before opening a pull request

- [ ] Only new files under `web/arcade/`, `web/vendor/<lib>-<version>/` and `docs/`, plus small hooks in `web/app.js`, `web/styles.css` (only if shared), `web/_headers`, `web/vercel.json` and the arcade section appended to `supabase/schema.sql`.
- [ ] All user-facing text through `T(nl, zh, hu, fr)`. Manager-only screens may be Dutch only.
- [ ] Works in light and dark theme, at 360 px, in landscape and on a large TV (1920×1080).
- [ ] No secret in git. CSP still strict. No CDN scripts.
- [ ] Migrations are additive, applied as named migrations, and appended to `schema.sql`.
- [ ] Server messages translated in all four `SERVER_*` maps.
- [ ] `node tests/rush/mech.mjs` still passes (proves the shared game code was not touched).
- [ ] Tested with a TV window plus at least two phone windows, including disconnect and rejoin.
