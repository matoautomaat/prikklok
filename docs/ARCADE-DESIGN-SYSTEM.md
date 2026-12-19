# Chen's Garden Arcade: design system

This document is part of the arcade handover. Read `docs/ARCADE-HANDOVER.md` first.

Claims are marked **[Verified]** (checked in commit `eb6ac68` on 19-12-2026) or **[Assumption]** (a recommendation; check it with Xin).

---

## 1. Brand identity

**[Verified]**

- **Name in the app:** "Chen's Garden Prikklok", short name "Prikklok" (`web/manifest.webmanifest`, `<title>` in `web/index.html`).
- **The arcade's name:** "Chen's Garden Arcade".
- **Logo:** `web/brand/logo.svg`, a cream wordmark (`#F3ECDE`) made for the maroon bar, `viewBox="0 0 325 90"`. It is chosen in `web/config.js` (`logo: 'brand/logo.svg'`). There is also a knot mark, `web/brand/knot.svg`.
- **App icons:** `web/icon.svg`, `icon-180.png`, `icon-512.png`, `icon-maskable-512.png`.
- **Feel:** a timecard you carry in your pocket, in the restaurant's colours: maroon header, cream page, green for "go". This is the comment at the top of `web/styles.css`.
- **The Rush game** uses a darker, festive variant: deep red, warm gold and dark wood (`web/rush/rush.css`). **The arcade should follow the Rush look**, not the work screens.
- **Website brand (for reference):** chensgardentorhout.be uses green `#008C3C`, dark red `#6D141A`, cream `#F2ECDE`, Niramit headings and Montserrat body text. The app's tokens below are close to these, but the app does not use those fonts.

## 2. Colour tokens

**[Verified]** These are from `web/styles.css`, lines 5-61. Always use the CSS variables, never raw hex in components.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--bg` | `#F4EDE1` (cream) | `#150D0E` | Page background |
| `--surface` | `#FFFDF9` | `#1F1517` | Cards, dialogs, bottom nav |
| `--sunk` | `#F0E7DA` | `#2A1D20` | Recessed areas, info hints, pill background |
| `--ink` | `#24171A` | `#F3ECDE` | Main text |
| `--ink-2` | `#4B3A3D` | `#D9CCBF` | Secondary text, labels |
| `--muted` | `#7B6A67` | `#A3928C` | Muted text |
| `--line` | `#E4D8C9` | `#3B2A2D` | Borders |
| `--accent` | `#8E1B24` (ruby) | `#E8656E` | Primary buttons, links, active tab |
| `--accent-ink` | `#FFFFFF` | `#1C0708` | Text on accent |
| `--accent-soft` | `#F6E2DE` | `#3F1A1F` | Accent pill, active nav icon background |
| `--brand` | `#6E141A` (maroon) | `#4A0D12` | Top bar, `theme-color` |
| `--brand-ink` | `#F3ECDE` | `#F3ECDE` | Text and logo on the brand bar |
| `--brand-go` | `#19B35B` | – | Active tab underline, counters |
| `--on` / `--on-soft` | `#008B3C` / `#DCF0E2` | `#3FC487` / `#13291F` | Success, clocked in, "go" |
| `--warn` / `--warn-soft` | `#8F5B00` / `#FBF0D9` | `#E7B04F` / `#2E2410` | Warnings |
| `--bad` / `--bad-soft` | `#B4322A` / `#FBE7E5` | `#F2736A` / `#35191A` | Errors, danger |
| `--focus` | `#2563EB` | `#6EA0FF` | Focus ring |
| `--shadow` | soft two-layer shadow | stronger in dark | Cards |

**Shapes and layout tokens:**

| Token | Value |
| --- | --- |
| `--r` | `12px` |
| `--r-sm` | `8px` |
| `--col` (content width) | `1040px` |
| `--nav-h` (bottom nav) | `68px` |

**Rush palette** (`web/rush/rush.css`, scoped to `.rush`) [Verified]:

| Token | Value | Use |
| --- | --- | --- |
| `--r-red` | `#8E1B24` | Main red |
| `--r-deep` | `#5A1016` | Deep red |
| `--r-wood` | `#3D2618` | Dark wood |
| `--r-ink` | `#2A1A12` | Text on gold |
| `--r-gold` | `#E2B23C` | Gold |
| `--r-gold-2` | `#F6D57A` | Light gold |
| `--r-cream` | `#FFF6E2` | Cream text |
| `--r-panel` | `#2A1214` | Panel background |
| page background | `#1A0B0C` | Full-screen background |

**[Assumption] Arcade palette:** scope a set of `--a-*` tokens to the arcade root, starting from the Rush values (deep red, gold, cream on near-black).

- **Player colours:** up to 8 distinct, colour-blind-friendly hues that are not the error red. For example: jade `#2BB673`, gold `#E2B23C`, sky `#4A9FE0`, coral `#F07A5A`, lilac `#A98BE0`, teal `#1FB5B0`, rose `#E86A9A`, sand `#C9A36A`.
  - Always pair the colour with the avatar and the first name, never colour alone.
- **Light and dark:** the TV screen can stay dark always, like Rush, which is fine for TVs. Phone controller screens should respect `data-theme` (light, dark or auto) where they show text-heavy UI, or stay dark like Rush during play.

## 3. Typography

**[Verified]** Loaded in `web/index.html` from Google Fonts. The CSP allows `fonts.googleapis.com` and `fonts.gstatic.com`.

| Token | Family | Weights | Use |
| --- | --- | --- | --- |
| `--f-display` | Bricolage Grotesque | 600, 700 (optical size 12-96) | Headings (`h1` 1.75rem, `h2` 1.2rem, `h3` 1rem), Rush titles and buttons |
| `--f-body` | Instrument Sans | 400, 500, 600 | Body text, 15px / 1.5, `font-variant-numeric: tabular-nums` |
| `--f-cal` | Jost | 300-600 | Calendar; Rush body text (`--r-f-body`) |
| `--f-mono` | JetBrains Mono | 500, 600 | Numbers, times, stats (`.stat .v`), stamps |

**Headings:** `letter-spacing: -0.01em`, `line-height: 1.15`, `text-wrap: balance`.

**[Assumption] Arcade type:**

- Bricolage Grotesque 700 for titles, scores and the room code.
- JetBrains Mono for timers and points.
- Jost for body text, like Rush.
- On the TV, set sizes in `vw`/`vh` or `clamp()`. Minimum about 28px body text at 1080p; the room code at 120px or more. Phones: minimum 16px.
- **Do not add new font families.** That needs a CSP change and adds load time.

## 4. Icons

**[Verified]**

- Inline SVG strings in `ICONS` (`web/app.js` line 676), for example `ICONS.rush`, `clock`, `shifts`, `quiz`.
- Style: `viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, `stroke-width="2"`, rounded caps and joins.
- They colour with `currentColor`.
- There is no icon font and no external icon library.
- The bottom nav shows icons at 24px inside a pill background.

**[Assumption]** Add `ICONS.arcade` in the same style, for example a game controller with stroke 2 and rounded joins.

## 5. Avatars

**[Verified]**

- `web/avatar.js` exposes `window.Avatar`:

  ```js
  Avatar.render(config, opts)   // SVG string of a full avatar
  Avatar.head(config, opts)     // head only
  Avatar.normalize(config)      // fill defaults
  Avatar.random()
  Avatar.rewardsAt(level, lang) // what unlocks at a level
  Avatar.levelOf(key, value)    // level an item needs
  Avatar.label(key, value, lang)
  Avatar.DEFAULT, Avatar.STYLES, Avatar.COLORS, Avatar.UNLOCKS, Avatar.VIEWS
  ```

- `personPic(person, cls)` in `web/app.js` (line 515) renders a person's avatar or initials. The size classes are `'lg'`, `'xl'` and others.
- `Avatar.COLORS` contains the palettes for hair, eyes, clothes, bottoms and shoes. Rush receives them as `colors` to build the 3D waiter from the player's avatar.
- **Level unlocks** (`Avatar.UNLOCKS`):

  | Slot | Items (level needed) |
  | --- | --- |
  | Hats | cap 2, bandana 5, chef 8, crown 10, bucket 14, guapi 25, hairpin 25 |
  | Shoes | bunny 3, monster 7, dragon 18, gold 19 |
  | Outerwear | puffer 4, apron 13, leather 17 |
  | Glasses | sun 6, heart 16 |
  | Tops | chef 8, garden 15, tang 25, qipao 25 |
  | Hair colours | pink, blue and lilac at 9 |
  | Neck | headphones 11, chain 12 |
  | Aura | gold 20 |

  The server enforces this in `app_private.clean_avatar`.

**[Assumption]**

- Show each player's avatar on the TV (lobby, scoreboard, podium) and on their own phone, so they can find themselves.
- Use `Avatar.render` for 2D.
- For 3D, reuse the approach in `web/rush/models.js`, which builds a figure from the avatar config and `colors`. **Read it; do not modify it.** Copy what you need into `web/arcade/`.

## 6. Reusable components (work screens)

**[Verified]** Classes in `web/styles.css`. Use them for any arcade page that lives inside the normal app shell, for example a lobby or leaderboard page reached from Ranglijst.

| Component | Class / helper | Notes |
| --- | --- | --- |
| Buttons | `button`, `.primary`, `.danger`, `.danger.solid`, `.ghost`, `.link`, `.sm`, `.icon` | Min height 40px (`.sm` 32px), radius `--r-sm` |
| Form fields | `label`, `.field`, `.help`, `input`, `select`, `textarea` | Font 1rem |
| Card | `.card`, `.card-head` | Surface, line border, radius 12, padding 18, shadow |
| Page header | `.view-head` (title + actions, `p` muted) | |
| Stats tiles | `.stats` > `.stat` (`.v` mono 1.6rem, `.k` small muted; `.alert`, `.good`) | 2 columns on phones, 4 on wider screens |
| Pills | `.pill` (`.on`, `.warn`, `.bad`, `.accent`), `.pills` | |
| Hints | `.hint` (`.info`, `.warn`, `.bad`) | |
| Lists | `.rows` > `.row` | |
| Empty state | `.empty` | |
| Promo button (Rush, quiz) | `.rank-game`, `.rank-quiz`, `.remind-icon`, `.rank-quiz-text` | Use the same pattern for an "Arcade" button: icon, title, subtitle, pill "Spelen" |
| Leaderboard podium | `.podium*`, `.place-1` … | On Ranglijst |
| Level and XP | `.xpbar`, `.levelup`, `.reward` | Level-up popup with rewards |
| Dialogs | `modal.open(html, onMount, { wide, sheet })`, `modal.confirm({...})` | `<dialog id="modal">`; on phones `.sheet` slides up from the bottom |
| Toast | `toast(msg, 'error'\|'')` | `#toast` |
| Theme toggle | `.theme-btn`, `data-theme` on `<html>` | `web/theme.js` and `applyTheme()` |

**Rush components** (`web/rush/rush.css`, scoped to `.rush`) [Verified]:

- Full-screen root: `position: fixed; inset: 0; z-index: 2000`, with `touch-action: none`, no text selection and no tap highlight.
- Screens switch with `data-screen="menu|run|pause|over|loading|intro"` on the root.
- Game button `.rb`: a 3D "pressed" look with a red gradient, gold text, a gold border and a dark bottom shadow. `.rb.gold` is the main call to action. The `:active` state moves the button down 3px.

**[Assumption]** For the arcade TV and controller, **copy the Rush approach** into `web/arcade/arcade.css`:

- a full-screen root with class `.arcade`;
- `data-screen` states;
- `.ab` buttons styled like `.rb`.

Do not import or edit `rush.css`.

## 7. Navigation and layouts

**[Verified]**

- **Top bar** `.topbar`: sticky, maroon `--brand`, with the logo in the centre (44px high, 36px on phones), the person's name and the theme and sign-out buttons. It respects `env(safe-area-inset-top)`.
- **On screens ≥ 760px:** a tab strip `.tabs` under the top bar. The active tab has a green underline (`--brand-go`).
- **On phones (< 760px):** a fixed bottom nav `.bnav`, 68px plus the safe area, with icons and labels. The active item uses `--accent` with an `--accent-soft` pill behind the icon.
- **Content:** `main.view` is centred, max width 1040px, with gaps of 18px. On phones there is bottom padding for the nav.
- **Tabs per role** come from `tabsFor()`. **Do not add an arcade tab** (there is no room on the phone nav: staff have 5 items). Reach the arcade from a promo button, like Rush, on:
  - the staff start page;
  - Ranglijst (ranking);
  - the manager "Vandaag" page.
- **Full-screen experiences** (Rush, and the arcade) sit above the shell with `position: fixed; inset: 0`. `<html>` gets a class (`rush-open`) that hides scrolling. Polling stops while the game is open (`stopPolling()`), and the game returns to the previous route on exit.

**[Assumption] Arcade screens:**

| Route | Screen | Layout |
| --- | --- | --- |
| `#arcade` | Lobby / game picker (phone or PC) | Full-screen `.arcade`: game cards, "Speel op de tv" (host) and "Doe mee met code" (join) |
| `#arcade/tv` | TV host | 16:9: code + QR on the left, player avatars on the right in the lobby; the game canvas full screen during play; podium after |
| `#arcade/join/ABCD` | Phone controller | Portrait or landscape per game: a pad with big buttons or a stick; your avatar, colour and score at the top; "Leave" small in a corner |
| leaderboard | Inside `#arcade` (tab) or on Ranglijst | Reuse the podium look |

## 8. Mobile responsiveness

**[Verified]**

- **Breakpoints:** mainly `760px` (phone vs. tablet/desktop). Also `900px`, `720px`, `700px`, `640px`, `560px`, `520px` and `420px` for specific blocks.
- Grids use `minmax(0, 1fr)` to avoid overflow.
- **Safe areas:** `viewport-fit=cover` with `env(safe-area-inset-*)` on the top bar, bottom nav and content.
- **Touch:** buttons are at least 40px high. Hover-only affordances are shown on touch devices (`@media (hover: none)`).
- **PWA:** installed via `manifest.webmanifest` (`display: standalone`). The app shows install guides for iPhone and Android.

**[Assumption] For the arcade:**

- **Controller:**
  - Test at 360×640 up to 430×932, in portrait and landscape.
  - Targets at least 64px, with at least 12px between them.
  - `touch-action: none`, no double-tap zoom, no scrolling.
  - Reflow buttons when the phone rotates.
- **TV:**
  - Test at 1280×720 and 1920×1080, and on a laptop at 1366×768.
  - Keep a 5% overscan margin.
  - The code and QR must be readable from 3 m away.

## 9. Animations and UI interactions

**[Verified] Existing motion:**

| Animation | Where | Effect |
| --- | --- | --- |
| `pulse` | the "clocked in" dot | Pulsing ring |
| `pop` | level-up picture | Scale-in |
| `spin` | loading | Spinner |
| `sheet-up` | phone dialogs | Slide up from the bottom |
| `map-pulse` | older map | Pulsing stroke |
| `punch-pop` | clock-in/out confirmation | Scale-in check |
| `bday-bounce` | birthday popup cake | Bounce |

- **Every one of them is disabled under `@media (prefers-reduced-motion: reduce)`.** Keep this rule for every arcade animation.
- **Button feedback:** `:active { transform: translateY(1px) }`; on Rush buttons 3px with a shadow change.
- **Transitions:** about `.15s` on colour and border.
- **Popups:** level-up with rewards; the confirmation screen after clocking in/out (big check, time, friendly line); birthday popup once a day per device.
- **Rush:** WebAudio music and effects (`web/rush/audio.js`, unlocked on the first touch), screen shake (a setting), toasts in the game (max 2 at once, about 3 seconds), and a tutorial with slow motion.

**[Assumption] Arcade motion guidelines:**

- One clear animation per event: score pop, place change and podium reveal.
- **Phones:**
  - Haptics (`navigator.vibrate(20)`) for hits and button presses, where supported.
  - Visual feedback within 50 ms of a tap: the pressed state, drawn locally, without waiting for the TV.
- **TV:**
  - Lobby: players appear with a short pop when their Presence joins.
  - Countdown 3-2-1 before each round.
  - Confetti or a lantern burst on the podium, off under reduced motion.
- **Sound:** on the TV only, after a click (browser rule). Offer a mute button, as Rush does.

## 10. Writing and language

**[Verified]**

- All staff-facing text goes through `T(nl, zh, hu, fr)`: Dutch, Chinese (simplified), Hungarian and French. Manager-only screens are Dutch.
- **Tone:** short, friendly and direct, using "je/jij". It is playful in the games (Rush has fortune-cookie tips and cheerful remarks about colleagues).
- **Numbers:** `toLocaleString(loc())` (Belgian formats). **Times:** 24h, for example `17:30`.
- **Privacy in playful text:** first names only. Never ages, dates of birth or wages (the Rush "cheer" data shows first names and "in N days" only).

**[Assumption] Example arcade strings (Dutch):**

| Purpose | Dutch text |
| --- | --- |
| Join | "Doe mee" |
| Code entry | "Code van de tv" |
| Waiting | "Wachten op de tv…" |
| Start | "Start!" |
| Lost connection | "Verbinding kwijt, we proberen opnieuw…" |
| Winner | "Winnaar!" |
| XP earned | "+40 XP" |
| Reward | "Nieuw: Jade-kader" |

Provide all four languages for each.
