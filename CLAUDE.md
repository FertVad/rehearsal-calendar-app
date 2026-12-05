# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Rehearsal Calendar** is a React Native mobile app for theatrical rehearsal planning with availability management, smart time recommendations, and multi-project support. It consists of a React Native frontend and Express.js backend.

## Common Development Commands

### Frontend (React Native)
```bash
cd rehearsal-calendar-native

# Development
npm start                    # Start Expo dev server
npm run ios                  # Run iOS simulator (requires Xcode)
npm run android              # Run Android emulator (not configured yet)

# Code Quality
npm run lint                 # Run ESLint
npm run lint:fix             # Fix ESLint errors
npm run type-check           # TypeScript type checking
npm test                     # Run Jest tests
npm run test:watch           # Run tests in watch mode
npm run check                # Run all checks (secrets, dead code, type-check, tests)
npm run check:dead           # knip on app + server, twice: as is and --production (tests are not users); an unused file, export or dependency fails it (knip.jsonc)

# Security
npm run check:secrets        # Check for exposed secrets/API keys
```

### Backend (Express.js)
```bash
cd rehearsal-calendar-native/server

# Development: explicitly provide an isolated PostgreSQL target first.
# server/.env is not loaded automatically; it contains production credentials.
npm start                    # Start the HTTP listener; DB initializes on demand
npm run dev                  # Same contract, with --watch

# Database
npm run migrate              # Apply pending migrations (see Database section)
npm run migrate -- --dry     # Show what would be applied, change nothing

# Testing
npm test                     # Run Jest tests
npm run test:watch           # Run tests in watch mode
npm run test:coverage        # Run tests with coverage report
```

### Running Both Servers (Typical Workflow)
```bash
# Terminal 1: Backend
cd rehearsal-calendar-native/server && npm run dev

# Terminal 2: Frontend
cd rehearsal-calendar-native && npm start

# Terminal 3: iOS Simulator (optional)
# Open ios/Rehearsly.xcworkspace in Xcode and press ⌘R
```

## Architecture Overview

### Frontend Structure (Feature-Based)
```
src/
├── features/              # Feature modules (auth, calendar, projects, etc.)
│   ├── auth/             # Authentication screens & logic
│   ├── calendar/         # Rehearsals, calendar display
│   ├── projects/         # Project management
│   ├── availability/     # User availability management
│   └── profile/          # User profile & settings
├── navigation/           # React Navigation setup
├── contexts/             # React Context providers (Auth, I18n, Project, Seen, Unread)
├── shared/
│   ├── components/       # Reusable UI components
│   ├── services/         # API client, calendar sync
│   ├── utils/           # Helper functions
│   └── types/           # TypeScript types
└── i18n/                # Translations (Russian, English, Spanish, German)
```

### Backend Structure
```
server/
├── routes/              # API routes
│   ├── auth.js         # Authentication endpoints
│   ├── admin.js        # Admin dashboard API (stats, users, bug reports)
│   ├── admin/          # Admin page HTML generator (dashboardPage.js)
│   └── native/         # Native app endpoints (projects, rehearsals, availability, bug reports)
├── services/           # Business logic layer (rehearsals, notifications)
├── database/           # Database setup & migrations
├── middleware/         # Auth middleware, timezone conversion, admin auth
├── utils/              # Timezone utilities, HTML escaping, helpers
└── constants/          # Shared constants (availability types, etc.)
```

### Public Web Pages
Served by the Express server as static files, so that the landing page, the API
and `/invite/*` all share one origin. That is a requirement, not a preference:
`apple-app-site-association` must be hosted on the same domain the invite links
use, or Universal Links will not work.

```
server/public/
├── index.html           # Landing, at / — the general one; all four locales in the markup
├── lead.html            # /lead — for whoever books the rehearsals (noindex, a variant)
├── cast.html            # /cast — for the people who rehearse (noindex, a variant)
├── cinema.css           # The three pages' design (dark, cinematic)
├── cinema.js            # The page as one 3D scene: three.js from vendor/, phones with the app's screens
├── lang.js              # The language, settled in <head> before the first layout
├── i18n.js              # Language toggle; tells the scene with a langchange event
├── variant.js           # /cast's "send it to your director": hands on /lead in the reader's language
├── vendor/              # three.module.min.js (r186, MIT), served from here, never a CDN
├── privacy.html         # Privacy Policy — EN/RU/ES/DE
├── support.html         # Support — EN/RU/ES/DE
├── legal.css            # Shared styling for the two pages above
├── legal.js             # Their language toggle (4 locales, shared storage key)
└── assets/              # Each language's screens ({en,ru,es,de}/*.webp), status bar, logo, favicons, app-store/ badges
```
- **Stack**: Pure HTML/CSS/JS, no build tools. Every script is served from
  here, three.js included; the only outside request is Google Fonts, which the
  CSP allows (`middleware/securityHeaders.js`).
- **Routes**: `/` → landing, `/lead`, `/cast`, `/privacy`, `/support` (the
  `extensions: ['html']` option on `express.static` is what makes the
  extensionless paths work)
- **The CSP holds for these pages too**: no inline `<script>`, no `on…=`
  handlers and no `style="…"` attributes — `style-src` has no
  `'unsafe-inline'`, so the browser drops them without a word. A page checked
  from a file or a plain static server never sees this; check it through the
  app's own headers.
- **A module script goes through CORS**: the browser fetches `cinema.js` and
  three.js with an `Origin` header, even from the page's own address. The page
  must therefore be on an origin `app.js` allows — `BASE_URL` in production
  (exactly `https://rehearsly.me`), `http://localhost:3001` locally; anywhere
  else the server answers 500 for the script and the scene never starts.
- **i18n**: every language ships in the markup and one is hidden, so the pages
  stay readable without JavaScript — all four on every page. Each language is
  written on its own terms rather than translated slot by slot, which is why
  there is no dictionary in `i18n.js`. The choice is stored under
  `rehearsly-lang`, shared with `legal.js`; `?lang=de` overrides it for a link.
- **Two audiences, one scene**: `/lead` and `/cast` say the same thing to the
  two sides of a rehearsal. "Send it to your director" on `/cast` hands on
  `/lead` through `variant.js` (Web Share, else the clipboard, else a letter),
  with `ref=cast` in the address; the page reads the same if it never runs.
- **The App Store badge** (since 1.0.0 went live, 22.11.2026) replaced every
  TestFlight request on the three pages: Apple's own artwork, one file per
  language in `assets/app-store/` (from toolbox.marketingtools.apple.com,
  black; Spanish is the es-ES "Consíguelo"), switched with the language like
  any `[data-l]` run. Apple's rules: never restyle the file, at least 40px
  high (it is 48, the buttons' height), a quarter of its height clear around
  it. It is served from here because `img-src` is `'self'`. The link is
  https://apps.apple.com/app/id6830809401.
- **The phones' screens**: `assets/{en,ru,es,de}/` is generated from the raw
  simulator shots in `screens/shots/` by `screens/build-assets.py`, which lifts
  the status bar, tab bar and a screen's own pinned header out of the images
  and stitches the frames of one screen into a single strip by matching row
  signatures. Each language is shot in its own demo world
  (`screens/shots/README.md`). Reshoot a screen and rerun it.
- **To preview**: run the server and open `http://localhost:3001/`
- **Caching** (`server/utils/staticCache.js`, T-432): every file here is the
  function's answer, and Vercel's CDN keeps one only if it says `s-maxage`.
  Styles, scripts, images and fonts say `public, max-age=0, s-maxage=86400,
  stale-while-revalidate=604800`: the CDN keeps them, the browser revalidates
  (file names carry no hash). HTML says `public, max-age=0, must-revalidate`
  and is never kept — each response has its own CSP nonce. The CDN's key
  includes the deployment, so a deploy starts with an empty cache. A file of a
  new kind (say `.json`) is not kept until its extension is added there.
- **Deployment gotcha**: `vercel.json` needs `includeFiles: "public/**"` —
  `express.static` resolves paths at runtime, so the bundler cannot infer the
  folder is needed and would otherwise omit it.

### Database
- **Server runtime, development and production**: PostgreSQL only. There is no SQLite fallback.
- **SQLite**: isolated test fixtures only; they do not prove PostgreSQL behavior.
- **Canonical schema**: twenty-five `native_*` application tables: thirteen domain
  tables, six shared-budget tables, two for email address proof (group 010),
  one for push tickets awaiting their receipts (group 011), one for the
  idempotency keys of creates (group 012) and two for the usage statistics —
  the days someone used the app and the invitation counts (group 016, T-294).
  Group 013 is a key, not a table; 014 and 015 are data steps outside the manifest.
  Migration history is separate. Retired
  payment/activity/participant tables are not created by fresh provisioning.
  Production's database was created by `migrate --fresh` on 2026-10-28 and is
  kept by the migrator: history root `rehearsly-pg-current-v1` (23 tables).
  Version 1's artifacts are therefore immutable; 016 is schema version 2, which
  `--apply` adds to that root ([schema README](rehearsal-calendar-native/server/database/schema/README.md)).
- **Schema**: [rehearsal-calendar-native/server/database/init-native-schema-v2.sql](rehearsal-calendar-native/server/database/init-native-schema-v2.sql) (version 2, what `--fresh` creates; version 1 is `init-native-schema.sql`)
- **Note**: runtime SQL uses PostgreSQL types and constraints; fixture SQL conversion is test-only.
- **Runtime/lifecycle and safe local startup**: [server runtime contract](rehearsal-calendar-native/docs/server-runtime.md).
- **Provisioning**: [explicit schema/migration contract](rehearsal-calendar-native/docs/server-migrations.md); no automatic startup/deployment migrations.

## Critical Patterns & Conventions

### 1. Authentication Middleware
```javascript
// ✅ CORRECT - Use req.userId
router.get('/endpoint', requireAuth, async (req, res) => {
  const userId = req.userId;  // Set by requireAuth middleware
});

// ❌ WRONG - Don't use req.user
const userId = req.user.id;  // req.user is undefined!
```

### 2. Database Query Syntax
```javascript
// ✅ RECOMMENDED - PostgreSQL parameterized queries
await db.all('SELECT * FROM users WHERE id = $1 AND status = $2', [userId, 'active']);

// Legacy question-mark placeholders are translated by the PostgreSQL adapter
await db.all('SELECT * FROM users WHERE id = ? AND status = ?', [userId, 'active']);
```

### 3. Timezone Handling (CRITICAL)
All dates/times use **ISO 8601 with timezone** (TIMESTAMPTZ in PostgreSQL):

```javascript
// Frontend → Backend: Send ISO 8601 strings with timezone
{
  startsAt: '2025-12-13T08:00:00+02:00',
  endsAt: '2025-12-13T16:00:00+02:00'
}

// Backend storage: PostgreSQL automatically converts to UTC
// Backend → Frontend: Return ISO 8601 strings (client handles display in local time)

// All-day events: MUST use UTC with .000Z suffix
{
  startsAt: '2025-12-13T00:00:00.000Z',
  endsAt: '2025-12-13T23:59:59.999Z',
  isAllDay: true
}
```

**Common Timezone Errors:**
- ❌ Using `+02:00` for all-day events → violates DB constraints
- ❌ Forgetting to convert between local and UTC
- ❌ Using wrong Date format (must be ISO 8601)

**A date-only value must never be given a timezone.** All-day rows store
`T00:00:00.000Z` to mean a calendar date, not an instant, so
`DATE(starts_at AT TIME ZONE $tz)` lands on the previous day at every negative
offset — saving one day deletes its neighbour and leaves the original standing.
Read all-day rows in UTC and timed rows in the user's zone, in the same query if
it comes to that — `deleteManualDay` in `server/services/availability/manualDays.js`
is the one place the server picks a day's rows. The client version of the
mistake is `new Date('2026-09-10')`, which prints as 9 September in New York; use
`parseDateString` from `shared/utils/time.ts`. And "today" is never
`new Date().toISOString().split('T')[0]` — that is the UTC date; use `useToday`
or `useNow` from `shared/hooks/useClock.ts`, which also move on at midnight and
when the app returns to the foreground.

### 4. Availability Types & Sources
```javascript
// Use constants from server/constants/timezone.js
AVAILABILITY_TYPES = {
  AVAILABLE: 'available',   // User is free
  BUSY: 'busy',            // User is occupied (custom mode + rehearsals)
  TENTATIVE: 'tentative'   // Imported calendar events
}

AVAILABILITY_SOURCES = {
  MANUAL: 'manual',              // User-created
  REHEARSAL: 'rehearsal',        // Auto-created from rehearsals
  GOOGLE: 'google_calendar',     // Imported from Google
  APPLE: 'apple_calendar'        // Imported from Apple Calendar
}
```

### 5. Seen System (Rehearsal Responses)
Binary "I've seen this" toggle using eye icon. No 'maybe' status.

**Two different value sets — don't confuse them:**

```javascript
// ON THE WIRE: always 'yes' or 'no' — never null.
// POST /api/native/rehearsals/:id/respond
{ response: 'yes' }  // Mark as seen
{ response: 'no' }   // Mark as unseen

// IN FRONTEND STATE (RSVPStatus): 'yes' (seen) or null (unseen)
```

`toggleSeen` in `src/contexts/SeenContext.tsx` translates between the two — `null` in UI state maps to `'no'` on the wire:
```typescript
const next: RSVPStatus = current === 'yes' ? null : 'yes';   // UI state
const onTheWire = current === 'yes' ? 'no' : 'yes';          // wire value
```

The backend **updates** the caller's existing row and never creates or deletes
one: answering is not a way onto a rehearsal. Someone not on it gets 404 (or
403 `NOT_ON_REHEARSAL` for an admin, who can see it); anything other than
`'yes'`/`'no'` is a 400.

**Having a row at all is what puts you on the rehearsal** — a row of someone who
is still an active member of the project. Who is on a rehearsal is decided in
one place, [roster.js](rehearsal-calendar-native/server/services/rehearsals/roster.js):
every read joins the row to the membership, so a leftover row puts nobody in
announcements, reminders or busy slots, and a test fails if anything else in
the server names `native_rehearsal_responses`. `'no'` means invited and not yet
seen — not declined. So editing a rehearsal must keep existing
answers and add newcomers as `'no'`; wiping the rows and reinserting everyone as
`'yes'` marks the whole cast as having seen a rehearsal at the exact moment it
changed, and dropping a `'no'` row removes that person from the call.

**Seeing a rehearsal is not being on it** (T-232). Who may *see* one is also
roster.js's: an admin or owner of the project sees every rehearsal of it, a
member only those they are on — `viewerOf` for one rehearsal,
`visibleRehearsals` for the lists, the same rule for "All projects" (`GET
/native/rehearsals/batch`) and for one project's filter. Each rehearsal in them
carries `onRoster`. One with `onRoster: false` — an admin looking in — shows "you
are not in the cast" and no eye on the card and in the details, since there is
nothing to answer (`NOT_ON_REHEARSAL`); the phone-calendar export
(`calendarSync.ts`) leaves it out. Busy slots, reminders and notices read the
roster itself, never the visible list, so an admin's calendar and time hold only
the rehearsals they are on.

**Order matters when updating.** `bookRehearsalSlots` reads the roster out of
`native_rehearsal_responses`, so participants must be settled *before* the
availability is rebuilt. The other way round books whoever was on the rehearsal
before the edit.

**`invited` is the people on that rehearsal**, not the size of the project.
Three places report this counter — the list, the participants screen, and the
response to tapping the eye — and they have to agree, or the number jumps on
the tap and snaps back on the next refresh.
See [rsvpService.js](rehearsal-calendar-native/server/services/rehearsals/rsvpService.js).

### 6. API Response Format
```javascript
// Success
res.json({
  success: true,
  data: result
});

// Error
res.status(400).json({
  error: 'Error message',
  details: 'Additional info'
});
```

### 7. Internationalization (i18n)
```typescript
// Access translations via I18nContext
const { t, language, changeLanguage } = useI18n();

// Static strings
<Text>{t.common.save}</Text>

// Dynamic strings (functions)
<Text>{t.rehearsals.selectedCount(3, 10)}</Text>  // "Selected: 3 of 10"

// Localized dates — all four languages, from one place: named formats,
// Intl's form, a capital first letter (T-028). Nothing else calls
// toLocaleDateString (dateFormat.test.ts)
formatDate('2026-10-29', 'weekdayDayMonthShort', language)   // "Чт, 29 окт." — shared/utils/dateFormat.ts
```

### 8. Authorize the ids, not only the caller

A membership check answers "may this person touch this project". It does not
answer "may they touch *these* ids". Every id arriving in a body or a query —
`participant_ids`, `userIds`, `memberIds` — is intersected with what the caller
can actually reach, before it is used.

```javascript
// ❌ WRONG - membership checked, then the body is trusted
await requireProjectAdmin(userId, projectId);
for (const id of req.body.participant_ids) {
  await db.run('INSERT INTO native_rehearsal_responses ...', [rehearsalId, id]);
}

// ✅ CORRECT - intersect first, refuse the difference
const allowed = await activeMemberIds(projectId);
const unknown = participantIds.filter((id) => !allowed.includes(id));
if (unknown.length) return res.status(400).json({ error: 'Not project members' });
```

This is the shape of the `?userIds=` IDOR fixed in `d8b6660`. The roster had it
in two more places — a project admin could write busy slots into a stranger's
personal calendar, and an ordinary member could put themselves on a rehearsal by
calling `respond` — closed in R4 by `checkParticipants` and `answer` in
[roster.js](rehearsal-calendar-native/server/services/rehearsals/roster.js).

**Leaving is removing yourself** (T-271): `DELETE /:projectId/members/:userId` with one's own id needs no rank, and the owner gets 403 (they delete the project instead); the app's "Leave Project" on the project page is that call, and `member_left` tells the owner and administrators — not whoever did it, and not one who left — while one removed by others still gets `member_removed`. Leaving a project one is no longer in (removed while its page was open, T-280) answers 200 and changes nothing, so the app leaves the page as after any leave (flow 101); removing somebody else still needs a rank.

**Authorize before the work, not after.** A range that comes from a request gets
an explicit cap before anything is expanded from it. `GET
/:projectId/members/availability` builds one row per day with no bound and the
membership lookup behind it, so `0001-01-01..9999-12-31` blocks the event loop
for about three seconds before the request is refused.

### 9. More than one write means a transaction

A handler that issues two or more writes goes through `db.transaction(fn)` and
uses the `tx` it hands back for every statement inside. Never `db.run('BEGIN')`
— the pool returns that connection to somebody else with the transaction still
open, and the rollback fires on their write.

Removing a member is three DELETEs; creating a project is the row and then its
owner; saving a rehearsal is the row, the roster, then the busy slots. Every one
of them can stop halfway, and halfway is the damaging state: a project with no
owner, a rehearsal nobody can see, hours blocked for a call that no longer
exists.

### 10. An error is not an empty result

A `catch` must not return a value that success could also return. `[]`, `false`,
`0` and `null` leave the caller unable to tell *nothing* from *could not find
out* — and the caller then acts on the difference, deleting what it failed to
read or duplicating what it failed to find.

```javascript
// ❌ WRONG - "no events" and "the calendar refused us" become one value
try { return await Calendar.getEventsAsync(...); } catch { return []; }
```

The same rule on the way out: a success flag or timestamp — `lastSyncAt`,
`sent`, a read receipt — is written only on a path where nothing failed. Partial
success is not success, and a screen that says "done" over a failed request
teaches people to trust it.

### 11. An async result belongs to the state that asked for it

Capture what you are loading *for* before the `await` — the user id, the selected
project, a request counter — and check it again before writing to state. If it
changed, drop the result.

```typescript
// ❌ WRONG - nothing between the await and the write knows the world moved
setRehearsals(await api.getRehearsals(projectId));

// ✅ CORRECT
const generation = ++loadGeneration.current;
const data = await api.getRehearsals(projectId);
if (generation !== loadGeneration.current) return;
setRehearsals(data);
```

Switching accounts is the severe case, and it is not a display bug: a calendar
sync that began under one account finishes its writes under the next one's
token, so one person's private hours land in another person's availability.

The mechanism is `src/shared/services/session.ts` (cause fix 12). Only the
AuthContext changes the owner (`changeOwner`), and every change ends the
session: provider state is held with `useSessionState` (the next person starts
empty, a write from an earlier session is dropped), an answer goes through
`useLatestRequest` (only the newest question of the live session lands), state
that is both read and changed goes through `useRequestOrder` (a change is on
its way from send to answer, and a read that answers in that time or began
before it ended does not land), and work that writes in the person's name — the
calendar sync — runs as `sessionWork`, which the change of owner waits for
before writing the next tokens and which calls `assertSession` before each
write. Only the server's refusal of the refresh token ends a session from the
API client; no network keeps it.

### 12. "Not in my list" is not a reason to delete

A client sees one device, one page, one cached snapshot. The server holds all of
them. Replacement and deletion are scoped by a key both sides name — the day,
the device connection, an explicit set of ids — never by absence from whatever
the client happens to be holding.

Save used to post the whole availability snapshot, so a day loaded an hour ago
overwrote the edit somebody made since; it now names the days it changed
(`PUT /availability/days`, R6). Calendar import diffed the phone's events
against *every* imported row of the user, so syncing on the second phone
deleted what the first one had imported; it now names the device's calendars
and the server reconciles inside them (`POST /availability/imported/sync`, R7).

## Key Features & Implementation

### Smart Planner
**Location**: `src/features/smart-planner/`

Analyzes member availability and recommends optimal rehearsal times:
- Loads availability for all project members in a date range
- Categorizes slots (`categorizeSlot` in `utils/slotGenerator.ts`): `perfect` (nobody busy), `good` (up to 25% busy), `ok` (up to 50%), `bad` (more than 50%)
- Supports filtering by specific members
- Uses batch API endpoint for performance

### Calendar Sync
**Location**: `src/shared/services/calendar/`, `src/shared/hooks/useAutoCalendarSync.ts`

Bi-directional sync with iOS/Google Calendar:
- **Export**: Rehearsals → device calendar events (batch processing, 10 parallel)
- **Import**: Calendar events → user availability, one request per sync,
  reconciled on the server (`POST /availability/imported/sync`,
  `server/services/availability/importScope.js`)
- Mappings live on the server (`/native/calendar-sync/mappings`), one per
  device calendar, with AsyncStorage as a local cache

**Everything is scoped to this device's calendars.** A calendar id is the
device's own, so an imported row or an export mapping recorded under one
belongs to the device that has it — the list comes from `deviceCalendars.ts`.
A sync names every calendar on the device, the ones it read and the ones it
could not; the server replaces rows only inside the calendars read, in one
transaction, keeps the unreadable ones, and never touches calendars it was not
told about, which are other devices'. The scope is in the key the server
composes, `cal:<calendar>|<event>`. The window read carries its instants and
the local dates they cover, and `readBy` in `importScope.js` is the one rule
for what it covers: a whole day by its dates, never by the instants; what the
read had to return goes when missing, what only touches an edge stays. Export mappings are read and deleted the
same way, newest per rehearsal. On Android calendar ids are row numbers shared
between phones, so an installation id has to join the scope before Android
ships (known-issues).

**Auto Sync runs both ways.** Saving a rehearsal exports that one immediately,
but only on the device that saved it — so without the export half of the
automatic sync, being added to someone else's rehearsal put it on nobody's
calendar but the organiser's. The export runs on foreground alongside the
import, on its own ten-minute timer because each rehearsal costs a mapping
lookup; pull-to-refresh ignores that timer.

**Removing takes back what sync did, and stays done** (T-270). Profile →
Calendar Sync has two buttons at the bottom, shown whether Auto Sync is on or
off: "Remove Exported Rehearsals" (with calendar access — the events are in
this phone's calendar) and "Remove Imported Busy Times" (always, even without
calendar access). Imported busy times are removed from all the person's
devices — `DELETE /availability/imported/all`, the server's rows, as decided in
EI03 — and only those with a calendar source; what they marked by hand stays.
The privacy policy names that button by `calendarSync.clearImported`
(`privacyPage.test.js` holds them equal). Either removal turns Auto Sync off
first, both directions as the switch does, and its question ends with
`autoSyncTurnsOff`: otherwise the next run exports or imports everything again.

**Import skips what we exported.** Rehearsal events are excluded by the
`rehearsalapp://rehearsal/` link the export puts on them, and by this device's
mapping ids for events written before the link existed; otherwise a rehearsal
would count as busy twice — once as itself and once as an imported event.

**Deleting the event in the phone's calendar does not stick.** The next sync
sees the mapping has no event and recreates it: the rehearsal is the source of
truth, the calendar a mirror. The only ways out are deleting the rehearsal,
"remove all exported" on the sync screen, or deleting the account: before
`DELETE /me`, while the server still has the mappings, `deleteAccount` turns
Auto Sync off and removes this phone's exported events the same way
(`removeExportedBeforeDeletion`, T-409). It never stops the deletion; the alert
after it says how many events stayed, or that it could not find out. Other
devices' calendars keep theirs.

**Only hours cross over, never what the events are.** The app sends each
event's key and times and nothing else; the server titles the rows
generically — `IMPORTED_TITLE` in `importScope.js`. A calendar's id crosses
over as an opaque scope. The onboarding and the landing both promise this.

### Payments

There are none, on either side. The app never had a paid tier, and the AllPay
integration that used to back one — client, subscription service, checkout
page, webhook, `requireSubscription`, the recurring-billing cron and the
frontend screen — has been deleted rather than disabled.

Two App Store guidelines drove it. 3.1.1 forbids sending customers to any
checkout but Apple's, and a WebView onto an external payment page is exactly
that; 2.3.1 covers dormant features a server flag could switch on, which is
what a merely hidden subscription flow would have been.

If money is ever taken it goes through App Store in-app purchase, which shares
no code with what was removed — receipt verification on the server and App
Store Server Notifications for cancellations. See
[app-store-release.md](rehearsal-calendar-native/docs/app-store-release.md).
The deleted code is in git history, but do not restore it: the WebView checkout
is the part Apple rejects.

The four `native_subscription_*` / `native_payment_*` / `native_allpay_*`
tables were dropped from production on 2026-09-05, along with two dead ones.
Nothing read any of them; their rows were dumped first.

### Rehearsal Reminders
**Location**: `server/services/notifications/reminderScheduler.js`, `server/routes/cron.js`

Push reminders for rehearsals starting soon. `checkUpcomingRehearsals()` finds
them and sends via Expo; `GET /api/cron/reminders` is what actually calls it.

**Nothing inside the deployment can drive it.** The in-process scheduler that
used to exist never ran on Vercel — a function is not resident between requests
— and worse, it fired on local boots against the production database, sending
real pushes from a laptop. It is gone. A `crons` entry cannot replace it either:
Hobby allows one run per day, and an entry asking for more fails the whole
deployment before it builds.

So the trigger lives outside, and there are **two of them**, both every 15
minutes and both sending `Authorization: Bearer $CRON_SECRET`:

- **cron-job.org** — the primary. Free, accurate to the minute. Note it does
  not follow redirects, so the job URL must be exactly
  `https://rehearsly.me/api/cron/reminders` — no `http://`, no `www.`
- **[.github/workflows/rehearsal-reminders.yml](.github/workflows/rehearsal-reminders.yml)** —
  the backup, using a `CRON_SECRET` repository secret. GitHub drifts 5–20
  minutes and skips runs under load, and disables scheduled workflows after 60
  days without repository activity. Free here only because the repo is public.

Running both is safe, and that is by design — see the claim below.

**Both are switched off since 2026-09-12**, so no reminders go out: a ping every
fifteen minutes kept the Neon compute awake and ran through its allowance (see
the workflow's header). Turning one back on is the owner's decision, and after
R8 it needs migration 011 (`native_push_tickets`) applied first.
On 2026-11-16 the owner kept them off until the first users are asked whether they want them, and the app does not promise them anywhere (T-266, `noReminderPromise.test.ts`).

**The windows are deliberately wide** — 12–24h ahead for the day-before
reminder, 0–1h for the hour-before — because no free scheduler is punctual.
They used to be narrow bands (23–24h, 50–70min) that only worked under a
metronome: one missed run and a rehearsal crossed the band and was never
announced. Widening is free because each send is *claimed* in
`native_push_reminders` (unique on `rehearsal_id, user_id, reminder_type`), so
overlapping schedulers cannot double-send.

**Each rehearsal is reminded in one transaction** (R8,
`remindRehearsal`): the rehearsal is locked `FOR SHARE` provided it is still due
for this reminder — the same window the run found it in, never the start time
the run read, which comes back through JavaScript to the millisecond while
PostgreSQL keeps microseconds — the people not yet told are claimed in one statement, the
push goes out, and whoever no device took — Expo down, every device refusing —
has their claim and inbox row removed before the commit. A run that stops
half-way commits nothing, so nobody is left claimed and untold; a move of the
rehearsal waits for a send in flight or makes the run skip it; a second
scheduler waits on the first one's claim. Someone with no device at all counts
as told — the inbox row is the delivery.

**Nothing waits on Expo without a deadline.** Every send and receipts request
goes through `expoTransport` — `node:http` with no connection pool, because
fetch's pool reconnected behind the caller's back after an abort — whose
deadline covers the whole exchange and destroys the connection; a send that
runs out of time releases its people for the next run. A run stops starting rehearsals after its budget, and each reminder
transaction sets `idle_in_transaction_session_timeout`, so a stalled process
cannot keep the rehearsal locked: PostgreSQL ends the transaction itself.

**A reminder says when the rehearsal starts**, not "tomorrow" or "in 1
hour": today, tomorrow or the date, and the time, in each reader's own zone
and language (`reminderText.js`, R8 GR04), from the row the transaction holds.
The windows are wide, so fixed words were false whenever a run was late. A
reader whose zone is UTC — never synced — or not a real zone sees "UTC" next to
the time.

**A failed run answers 500**, with the counts and what failed: due rehearsals
that could not be read, a rehearsal whose transaction failed, people whose
devices all refused, receipts that could not be read or tickets not kept. A
quiet night and a broken query used to both answer 200 with zeros. Both
schedulers alarm on the status.

**Receipts are read at the start of every run.** Each accepted push leaves its
Expo ticket in `native_push_tickets`; fifteen minutes on its receipt is read,
and one saying the device is not registered removes that token — unless it was
registered again after the send. A ticket whose receipt Expo no longer holds
(about a day) is dropped.

Auth is fail-closed — without `CRON_SECRET` the endpoint answers 503 rather than
running unauthenticated.

### The Notification Inbox

**Location**: `server/services/notifications/notificationStore.js`,
`server/routes/native/notifications.js`,
`src/features/notifications/screens/NotificationsScreen.tsx`.

Every notification is written to `native_notifications` before it is sent — one
row per intended recipient, including recipients with no device registered, who
would otherwise never learn what happened. Reached from the bell beside the
project filter on the calendar.

Before this a push was a single moment: only the two reminder types left any
trace, in `native_push_reminders`, and that only records that a reminder was
*issued*. Everything else vanished the moment Expo accepted it, and there was
nowhere in the app to re-read what you were told.

Each push carries the id of that recipient's own row, so tapping one marks
exactly that notification read rather than guessing.

**Accepted is not delivered.** `sendPushNotification` answers per person —
`delivered` (Expo accepted it for one of their devices), `undelivered` (they
have devices and none took it), `unreachable` (no device: the inbox row is the
delivery) — and throws when the database fails rather than answer "nobody".
Whether the phone then got it is in the receipt, read by the reminder cron
(above) and used only to drop dead tokens; nothing shows a person their
delivery state.

### The Rehearsal Details Sheet

**Location**: `src/features/calendar/screens/RehearsalDetailsScreen.tsx`, registered
in the root stack in `src/navigation/index.tsx`.

A **route**, not a `Modal` rendered inside a screen, and reached by
`navigate('RehearsalDetails', { rehearsalId })` from anywhere: the calendar, the
list of today's rehearsals, the project screen, a tapped push, the inbox. It
loads the rehearsal itself through `GET /api/native/rehearsals/:id`, so no caller
needs to be holding one.

Both of those were learned the hard way, over a day of chasing the same bug.

**Mixing React Native's `Modal` with the navigator's own modal screens strands a
layer.** Present a sheet over one iOS has not finished dismissing and the screen
underneath stays visible and stops answering touch — force-quitting is the only
way out. There were two `RehearsalDetailsModal`s on the calendar, one inside
TodayRehearsals with its own state, so a sheet opened from the "today" list was
invisible to the code opening one for a notification. As a route, presentation
and dismissal belong to one system and cannot collide. **Do not add another
`Modal` to a screen that can host this sheet.**

**Do not nest `flex: 1` containers inside a `formSheet`.** The sheet does not
hand its children a resolved height, so such a container collapses to nothing
and its children are laid from the same origin — the header behind, the rows
over it. This screen is a single `ScrollView` with `flexGrow: 1` on its content
for that reason.

### Shared State: Seen and Unread

Two contexts exist because the same mistake was made twice with per-screen
copies of the same number.

**`SeenContext`** — who has marked which rehearsal seen, plus the toggle. It was
threaded through props from `useRehearsals` to CalendarScreen to TodayRehearsals
to each card, 39 references across three files, and any screen wanting to show a
card had to be handed its own copy. Cards read it directly now.

The wire and the UI disagree on purpose here: `'no'` means invited and not yet
seen, and having a row at all is what puts you on a rehearsal, so unmarking
sends `'no'` rather than deleting. In state that same thing is `null`.

**`UnreadContext`** — how many notifications are unread, for the bell on the
calendar, the app icon badge and the inbox alike. Four places used to keep their
own answer, so a push arriving while the calendar was open lit the icon and left
the bell at zero.

Two rules it exists to enforce:
- **The badge follows the count**; it is never set beside it. Six call sites used
  to write it, which is six chances to disagree with the bell.
- **A failed request keeps the last known count.** The count is stored on the
  device and read back before the server is asked, and the badge is not written
  until a real number is in hand — otherwise every launch clears it before the
  server answers, which offline is not a flicker but the final answer.

### Admin Dashboard
**Location**: `server/routes/admin.js`, `server/routes/admin/dashboardPage.js`

Password-protected web admin panel at `/admin`. Uses JWT auth via `ADMIN_PASSWORD` env var.

The page is in Russian only, no language switch (the owner, 26.11.2026; T-419): every word is the native editor's (`audit/evidence/T-419/natives-ru.md`), API values and JSON errors stay English; project names are quoted by `public/admin/quoteName.js`, generated from `shared/quoteName.cjs` (`npm run build:admin-quote-name` in `server/` after editing it).

**Features**:
- User stats: total, new in the last 7/30 days, and the cards DAU and MAU (T-444) — who was in the app today and in the last 30 days, people and their share of the card "Пользователи", under its filters (source, language, without the app owner). They are the days in the app (016), not sign-ins — a session renews without one — and the same count as the usage section's "active today / 30 days": `appActivity` in `services/admin/usage.js` (the person's own dates, today included) serves both. Without 016 the cards say "no data: migration 016 not applied", never 0; the MAU card names the first recorded day, read from the data, and says MAU is incomplete until 30 days are recorded (`full`: the first day is 30 or more days before today in UTC, so every zone's 30 dates are covered)
- Period "Даты" (T-425): `from`/`to`, UTC days, both in, at most 366, refused with a `code` the page names before anything is read; the "Тестовая когорта" switch fixes the source to own + none and puts the dates beside the week before them at the top of the analytics — steps within 7 days of registering, of those whose 7 days are over (`testCohort` in `services/admin/analytics.js`); the dates and the switch are kept in `localStorage` (`admin_filters`)
- The calendar apart from hand marks (T-426): "Календарь подключён" is `fact.calendar` in `services/admin/people.js` (an import from a calendar or an export record, `native_calendar_connections`; sync with neither leaves nothing on the server), "Ручные отметки" is `source = 'manual'` (default weekends are neither) — in the funnel, its medians (earliest record still kept), the test cohort, the users table (`marksUntil` by hand marks only) and the projects' share of members
- Organiser funnel (T-427, `organizerFunnel` in `services/admin/analytics.js`), after the newcomer one, by registration week: owns a project still there (of the registered), then of those — the invitation opened (016's `native_invite_counts`: page or app opening, or a join; or an active member; counts tie to no person, so the owner's own opening counts), 1 and 3 active members in one project (the owner and service accounts aside), the first and second rehearsal they created in their own projects; the median from registration to that first rehearsal. The same steps are rows of the test cohort, within its 7 days, of those who created a project within them
- "Без аккаунта владельца приложения" (T-428): a filter switch, off by default (the owner's account counts, decision of 25.11), kept in `admin_filters`; on (`owner=1`), the accounts in `ADMIN_OWNER_EMAILS` leave every figure and the users table (`leftOut` in `services/admin/people.js`) and the projects they own leave the cards, the projects, invitations and sources tables (`shownProject`); members of those projects stay. Every statistics answer carries `owner: { configured, excluded }`; without the variable `owner=1` changes nothing and the page shows the switch unavailable
- Use of the app (T-294, `services/admin/usage.js`): active today / 7 / 30 days, retention on days 1, 7, 30 by registration week, builds among the active, each invitation from page to join; the users table's "last day in app". Read from migration 016's tables; without them the sections say "no data: migration 016 not applied", never zeros
- Users table with pagination
- Bug reports table with inline status management

**What 016 records** (`services/usage/`): the session check (`authenticateToken`) writes the day in the person's zone with the `X-App-Build` build — once a day per person per instance, never failing the request, nothing on 401/403/426. The invite page counts after it is sent (not HEAD, a malformed code or a link preview); `GET /api/native/invite/:code` counts an app opening; a join counts inside its transaction. No IP, nothing linking a count to a person. Rows older than 13 months are deleted when the admin opens and at most hourly on a write — there is no scheduler. Before 016 is applied all of it logs once and does nothing.

**The invite page's App Store button** (`server/routes/invitePage.js`, T-437) leads by Apple's campaign link, `https://apps.apple.com/app/apple-store/id6830809401?pt=129331369&ct=invite&mt=8` (`pt` the developer account, `ct` the campaign, `mt` the media type; the landing page's is `ct=landing`). It is one link for everyone — nothing of the person, the invitation or the request goes into it. Apple counts the installs and shows them in App Store Connect → Analytics → Campaigns (after 24 hours, from five); nothing comes to the server. The Smart App Banner on the same page carries no campaign: Apple's page on the banner names `app-id` and `app-argument` only (`audit/evidence/T-437/SOURCES.md`).

**Auth**: `server/middleware/adminAuth.js` — bcrypt password login → JWT token (24h expiry)
- Set `ADMIN_PASSWORD_HASH` (bcrypt hash, recommended) or `ADMIN_PASSWORD` (plaintext, legacy)
- Generate hash: `node -e "import('bcrypt').then(b => b.default.hash('yourpassword', 10).then(console.log))"`
- JWT secret uses `ADMIN_JWT_SECRET` or falls back to `JWT_SECRET`

**API Endpoints**:
- `POST /admin/api/login` — authenticate with password
- `GET /admin/api/stats` — aggregate stats: `users`, `active` (`recorded: false` without 016; otherwise `since`, `full`, and `day` and `month`, each `people` and `rate` — of `users.total`, null when that is 0), `usage`
- `GET /admin/api/analytics` — funnel, sources, projects, notifications and `usage` (`recorded: false` without 016); deletes statistics past 13 months first
- `GET /admin/api/users` — paginated user list, with `lastAppDay` and `appDaysRecorded`
- `GET /admin/api/bug-reports` — paginated bug reports (sorted: new → in_progress → fixed)
- `PATCH /admin/api/bug-reports/:id/status` — update bug report status (new/in_progress/fixed)

### Beta Testing: Bug Reports
**Location**: `src/features/profile/components/BugReportSheet.tsx`, `server/routes/native/bugReports.js`

The "Test Flight" banner over every tab is gone (owner, 29.10.2026, T-008); a bug report is sent from the profile.

**Frontend**:
- Profile → "About" block: "Report a Bug" / «Сообщить об ошибке» (`profile-report-bug`), after "Help" and before "Delete Account"
- Opens `BugReportSheet` (an `AppModal`) with a text field, submits to backend, then "Thanks! Report sent"
- `screen` is always `Profile`
- Strings: `t.profile.reportBug*`, in all four languages

**Backend**:
- `POST /api/native/bug-reports` — create report (requireAuth, body: `{ message, screen }`)
- Table: `native_bug_reports` (id, user_id, message, screen, status, created_at)
- Status values: `new` (default), `in_progress`, `fixed`

**Admin view**: Bug reports appear in admin dashboard at `/admin` with clickable status buttons.

**E2E**: `e2e/flows/47-bug-report-from-profile.yaml` — no banner, report from the profile, read back from the server.

### Реклама установок: Meta SDK и SKAdNetwork
**Location**: `plugins/meta-sdk/` (`RehearslyMeta.m`, `RehearslyStorefront.swift`, config plugin `withMetaSdk.js`), `src/shared/services/metaSdk.ts`; `plugins/install-attribution/` (`RehearslyAttribution.m`, `withInstallAttribution.js`), `src/shared/services/attribution.ts`; the one call at the top of `App.tsx` (T-424, T-435).

Two things work for install ads in Meta (Facebook, Instagram). Apple's install postback, which Apple sends only after the advertised app has set a SKAdNetwork conversion value (T-424). And, since 1.0.3, Meta's SDK (T-435): Ads Manager does not let an iOS 14+ app campaign pick an app without it. The SDK is there for the install and the launch and nothing else; quotes of its sources, of Apple and of Meta are in `audit/evidence/T-435/SOURCES.md`.

**What a launch does** — `registerInstallThenStartMeta()`, once, at the top of `App.tsx`, in the only order allowed:
1. `registerInstall()` asks `RehearslyAttribution.install` and waits for iOS's answer.
2. `startMetaSdk()` asks `RehearslyMeta.facts`, decides, and only then may call `RehearslyMeta.start`.

**Meta's SDK**
- **What is in the app.** `FBSDKCoreKit` `18.0.3` exactly, from CocoaPods' trunk (its minimum iOS is 12.0), with the two frameworks it brings, `FBSDKCoreKit_Basics` and `FBAEMKit`. Added by the app's own config plugin, not by `react-native-fbsdk-next` (that one brings Login, Share and GamingServices and always writes `SKAdNetworkItems`). No npm package of Meta's.
- **Why 18.0.3 and not 19.x.** So that the app starts. 18.1.0 to 19.0.1 ship their device frameworks as arm64 + arm64e, and an app that embeds them does not start on iOS 17 and 18 after an App Store update — in dyld, before any code of the app: "Only when the app is installed via an App Store *update* … Fresh installs, delete-and-reinstall, and TestFlight installs (including TestFlight updates) work fine with the exact same binary"; "no crash reporter … captures it" (facebook-ios-sdk #3997). Neither TestFlight nor e2e shows it. 18.0.3 is the last version whose device frameworks are arm64 only. The slice is **not** taken out of a later version with `lipo`: that changes frameworks Meta signed, and Meta's fix is in no release yet (the owner's decision, 01.12.2026). **When to raise it**: when Meta releases a version with arm64-only device frameworks (its CHANGELOG, "Unreleased") — then by the steps in `docs/known-issues.md`, "When to raise the version", the SDK's sources read again. Never 19.0.0 (it writes Meta's anonymous id as the frameworks load); 19.0.1 is not in trunk at all. What 18.0.3 lacks against 19.0.1 is in `docs/known-issues.md` and `audit/evidence/T-435/SOURCES.md`.
- **Where it runs.** Only in a Release build, on a real device, with the app's Meta keys in Info.plist, in an App Store storefront that is known and not closed. `decideMetaSdkStart` in `metaSdk.ts` is the rule; `META_SDK_CLOSED_STOREFRONTS` there is the one list: the EU's 27, Iceland, Liechtenstein, Norway, the United Kingdom, Switzerland (ePrivacy art. 5(3): an identifier on the device for measuring ads needs consent, and the app has no consent screen) and Russia (Meta shows no ads there and is banned there). The country is the App Store storefront's, alpha-3, not the phone's language. **The storefront is waited for** (T-440): `facts` answers when iOS has said it — `RehearslyStorefront.swift`, StoreKit 2's `await Storefront.current`, asked again while it is nil — or after ten seconds (`kStorefrontWait`), never on the main thread. Unknown after that means no start in this launch; the next asks again. Before T-440 the module read StoreKit 1's `SKPaymentQueue.defaultQueue.storefront` once, at once: on the phone it was nil on every cold launch (iOS had it 7 ms later), so the SDK started on no phone at all — Apple says of that property "Don't use storefront in a time-sensitive thread, such as during app launch … use the asynchronous current property of Storefront instead". Where the SDK cannot start anyway (Debug, simulator, no keys) iOS is not asked. **What the storefront may be used for**: Apple — "Don't use storefront information to develop or enhance a customer profile, or to track customers for advertising or marketing purposes". Here it decides whether the SDK is started and goes nowhere else: not kept, not logged (the log says `storefront closed` or `storefront unknown`, never which), not sent to the server, not given to the SDK; the plugin's test holds the two files to that. Apple's pages: `audit/evidence/T-440/SOURCES.md`.
- **Nothing before the start.** The SDK at 18.0.3 has no `+load` and no constructor; everything it does follows from `-[FBSDKApplicationDelegate application:didFinishLaunchingWithOptions:]`, and that call is in `RehearslyMeta.m`'s `start` only. It comes late, from JS, and the SDK allows for it (`handleDeferredActivationIfNeeded`), so the first launch's install is counted. `start` refuses a Debug build, a simulator and an app without its keys by itself, on constants fixed at compile time — in a simulator or Debug binary the call is not there at all (`audit/evidence/T-435/frameworks-check.txt`). So no e2e run, Release included, reaches Meta. `e2e/run.mjs` checks the Release app's device log for it after the Release flows (`metaInDeviceLog`): the native module said `[Meta] the SDK is not started: simulator` (its own NSLog line, not JS's `[WARN]` one — T-440), and no host of Meta's is named — else the run fails, whatever the machine does after.
- **What it sends where it runs.** The SDK's automatic events and nothing of the app's: `MOBILE_APP_INSTALL` once per install, `fb_mobile_activate_app` and `fb_mobile_deactivate_app` (a session and its length), and its own service events (`fb_sdk_initialize`, `fb_sdk_settings_changed`, `fb_sdk_background_status_*`). With each: an anonymous id the SDK makes for the install, and the device's description — bundle id, app version and build, iOS version, device model, language, time zone, carrier, screen size, CPU cores — and the app's URL schemes. It also fetches its settings from Meta (gatekeepers, the app's configuration, the SKAdNetwork conversion scheme). No advertising identifier, no user id, no user data, no screen titles, nothing typed or shown in the app.
- **Info.plist** (the plugin writes it; its settings in `app.json` are the one place for the keys): `FacebookAppID`, `FacebookDisplayName`, `FacebookClientToken` (not a secret, by Meta's own words; empty means the SDK is never started); `FacebookAutoLogAppEventsEnabled` true — the install and the launch are the SDK's automatic events, and the same switch must be on in Meta's Events Manager; and false: `FacebookAdvertiserIDCollectionEnabled`, `FacebookCodelessDebugLogEnabled`, `FBSDKAutoAppLinkEnabled`, and two keys 18.0.3 does not read — `FBSDKAutoLogMetaDataEnabled` (screen titles and link addresses; the app's titles carry project names) and `FBSDKAutoLogProductImprovementEnabled` (samples of the screen's layout). Both features came with 19.0.0, on by default; 18.0.3 has neither, and the keys stay so that a raise of the version cannot switch them on unasked. No `fb…` URL scheme and no `LSApplicationQueriesSchemes` (the SDK asks for them only for Login's and Share's dialogs), no `SKAdNetworkItems`, no `NSUserTrackingUsageDescription`, no ATT.
- **Refused in code, before the start** — what only Meta's server could switch on, with no Info.plist key: codeless events (on by default in the SDK), automatic advanced matching (`AAM`), on-device models that read the screen's texts (`PrivacyProtection`: suggested events), crash and error reports (`Instrument`), wrapping the app's link handlers (`AEMAutoSetup`; its Info.plist key is left out on purpose — set to false it logs an event on every launch). Through the SDK's own switch, `FBSDKFeatureManager disableFeature:`, which it reads before the server's answer. That API is marked internal; it is why the pod's version is exact — read `_FeatureManager.swift` again when the version changes, and add `MetadataCollection` to the list from 19.0.0 on.
- **Nothing about the person.** The app's JS reaches the SDK through `start` and nothing else; the module's other two methods, `facts` and `refused` (the device log's line), touch nothing of it. No `setUserID`, `setUserData`, `logEvent`, no events of the app's own; the plugin's test reads the app's and the plugins' sources for them.
- **The arm64e check.** The Podfile's `post_install` (the plugin writes it) reads the device frameworks of the three pods with `lipo -archs` and stops `pod install` if one has an arm64e slice, or is not where the check looks. It changes no file. So a raise of the version to a fat build fails loudly at `pod install` and does not reach people; CocoaPods' own run on 18.0.3 (passes) and on 18.1.1 (stops) is in `audit/evidence/T-435/pod-install.txt`. Before a build is submitted the archive is checked once more (`docs/known-issues.md`).
- **Privacy manifest.** `FBSDKCoreKit.framework` carries its own `PrivacyInfo.xcprivacy`: `NSPrivacyTracking` true, tracking domain `ep1.facebook.com`; Device ID (linked, tracking; third-party advertising, app functionality, analytics), Crash Data and Other Data Types (neither linked nor tracking); UserDefaults `CA92.1`. `app.json` sets no `ios.privacyManifests`, so the app's own manifest is Expo's and says nothing against it. App Privacy is the monitor's, not here.
- **The privacy policy** (T-436). `server/public/privacy.html`, in each of the four languages: the section `<h2 id="meta-<lang>">` with three lists — `meta-sent-<lang>` (what Meta receives), `meta-not-sent-<lang>` (what it does not), `meta-closed-<lang>` (where the SDK is not started, by the App Store account's country) — then how Meta uses it (the recipient is Meta Platforms, Inc.; it prepares our reports on our instructions and also uses the data for its own purposes), how to stop it (no switch in the app; deleting the app) and Apple's install report. Meta is the last item of `processors-<lang>`, set apart: the equal-protection sentence there covers every provider "other than Meta". **Whatever changes what the SDK sends or where it starts changes these lists in all four languages**: `privacyPage.test.js` holds the lists to the same items in every language and reads `META_SDK_CLOSED_STOREFRONTS` from `metaSdk.ts`, so a change of that list fails until the policy is read again. The policy may not say again that there is no analytics or tracking SDK, or that the data is not used for advertising (the same test). The date under the title is the day the policy goes on the site: it is in the page and in two tests (`privacyPage.test.js`, `privacyProcessors.test.js`). What Meta's terms say — the entity, the two roles, two years, the notice an app owes — is quoted in `audit/evidence/T-436/SOURCES.md`.
- **The email about a material change of the policy** (T-436, T-443). The policy promises one before such a change takes effect. It is a short notice with a link, by the owner's word of 05.12.2026: a greeting from the team, one sentence that the policy was updated, and the link to the policy on the site in the reader's language (`?lang=ru|es|de`, none for English — `legal.js` lets `?lang=` win); nothing about Meta, the policy's sections or support — what changed is the policy's to say. Text: `policyChangeMessage` in `server/services/email/messages.js`, four languages by the account's `locale`, English otherwise. Script: `server/scripts/policy-notice.mjs` (logic in `server/services/email/policyNotice.js`, test `__tests__/services/policyNotice.test.js`). `--dry` prints the number of recipients by language and sends nothing; `--send --ledger <absolute path outside the repository>` sends through `services/email/transport.js`, once to each account. **Only the owner runs `--send`, or the monitor on the owner's word**; no task and no agent runs it. 1.0.3 was released on 04.12.2026, before the notice went out — it was held for the short text. **The policy and the email are the native editors' texts.** The policy: the monitor's reading of 01.12.2026, two rounds, four editors — `audit/evidence/T-436/natives-<lang>.md` for each language and `natives-round2.md` for the changes of meaning shared by all four (E1–E14). The email: the monitor's reading of 05.12.2026, two rounds — `audit/evidence/T-443/texts.md`, final, character for character, with the owner's words and why it says "updated" and not "added to" (the change also took sentences out of the policy); the test holds a second copy of the four subjects and texts, and that each link opens `privacy.html` in its language. The email goes out once and cannot be taken back, so any later change of either text goes through the native editors' reading first (the brief is `audit/evidence/T-436/natives-brief.md`). 1.0.3 has no App Tracking Transparency prompt (the owner, 01.12.2026); the policy says what that means and no more than Meta's page does ("may restrict"), and `privacyPage.test.js` refuses a promise that Meta does not use the data — sources in `audit/evidence/T-436/SOURCES.md`. The policy's "Last updated" is set by the monitor in the release PR, on the day it goes on the site. Neither mode prints an address. "Once" is the ledger: a file of the owner's with one line per account id the provider accepted the notice for — the schema is not touched for a one-off notice. Keep the file: a run with the same ledger writes to nobody twice, a run with a new one writes to everybody again. Accounts whose address was never confirmed (`pending`) and the demo accounts are not written to, and are counted. The demo accounts are `DEMO_ADDRESS` in `policyNotice.js`, in any case of the letters (T-442): `demo@rehearsly.me` and `@demo.rehearsly.me` (the cast of `seed-demo.mjs`), and production's for App Review — `review@rehearsly.me`, which the reviewer signs in as, and its cast `review+<anything>@rehearsly.me`. Any other address of `rehearsly.me` (`support@`) is written to. This is not the admin's "service accounts" (`services/admin/people.js`: the whole domain and `ADMIN_SERVICE_EMAILS`) and is not to be merged with it: there an account leaves the figures, here a person would go without the notice. Before `--send`, compare the "demo accounts" count of `--dry` with the demo accounts production has. A refused send is tried again by the next run; one with no answer is retried only within 23 hours, under the same `Idempotency-Key` (Resend keeps a key 24 hours), and after that left alone and counted. Exit 0 done, 1 someone is still owed it or the run failed, 2 wrong arguments. For the next material change: a new text, and a new `NOTICE` name in `policyNotice.js` — the ledger and the key carry it.

**Our own SKAdNetwork value** (`RehearslyAttribution.m`). "Installed": fine 0, coarse low, window open —
- iOS 16.1+: `+[SKAdNetwork updatePostbackConversionValue:0 coarseValue:Low lockWindow:NO completionHandler:]`
- 15.4–16.0: `updatePostbackConversionValue:0 completionHandler:`
- 15.1–15.3: `registerAppForAdNetworkAttribution`

**Once per install, and never after the SDK** (T-435; before it, every launch). Meta's SDK sets conversion values of its own when its server lets it: `updatePostbackConversionValue:0` once, under its mark `com.facebook.sdk:FBSDKIsSkAdNetworkInstallReported` in NSUserDefaults, then values by Meta's scheme. A 0 of ours after one of those could lower it. So:
- the call is made on each launch until iOS has taken it once; then the mark `RehearslyAttributionInstallRegistered` stops it for good. A refused call leaves no mark, and the next launch asks again. A reinstall clears NSUserDefaults and is an install;
- it is not made once the SDK's own mark is there — the SDK writes it before it sets any value;
- in each launch it is asked, and answered, before the SDK is started.

The install is therefore registered whether or not Meta's server lets the SDK do it, in every country, and where the SDK is not started at all; and no call of ours follows a value of the SDK's. The cost: our call no longer repeats in the later conversion windows, so SKAdNetwork 4's second and third postbacks (days 3–7 and 8–35) now come only where Meta's SDK sets values itself. Apple's pages for the first postback, the coarse value and AdAttributionKit: `docs/known-issues.md`, T-424; the texts in `audit/evidence/T-429/`.

**The log**, nothing sent anywhere. **On a phone the outcome is the native modules' own lines** (T-440), written with `NSLog`: `[Attribution] the install conversion value was taken` / `is kept: <registered before | Meta's SDK registered the install | asked before in this launch>` / `was not taken: <error> (<domain> <code>)`; `[Meta] the SDK is started` / `[Meta] the SDK is not started: <debug build | simulator | no client token | storefront unknown | storefront closed | failed>` (the country is not named; `failed` is an error whose text stays in JS). "Started" is written by `start` itself; "not started" by `refused`, which JS calls with its decision's reason and which writes only a reason it knows. JS says the same through `logger` (`[Attribution]` taken or kept — `debug`, refused — `warn`; `[Meta]` — `warn`; a module missing on iOS — `warn`), and that is for Metro and a simulator's log stream only. **A Release build's `logger.warn` does not show on a phone**: the monitor's check of 1.0.3 (11) on 02.12.2026 found no line of React's in the collected device log (`log collect`) or in the console of `devicectl device process launch --console`. React Native writes a JS warning with `os_log` at the info level (`RCTLog.mm` 74–83 and 113) — which iOS keeps in memory only — and never to stderr. So "always written" in the logging convention below means Metro and a live log stream, not what a phone keeps; what must be seen on a phone is written natively. A module missing from the build writes nothing, natively or otherwise: on a phone no `[Meta]` or `[Attribution]` line at all is that sign. Off iOS: nothing called, nothing logged.
- **New architecture.** Both modules are declared with `RCT_EXPORT_MODULE` (old bridge); the app runs with `newArchEnabled: true` and reaches them through React Native's interop layer. Shown for `RehearslyAttribution` in a Debug e2e build, 28.11.2026 (`audit/evidence/T-424/metro-debug-launch.txt`).
- **No AdAttributionKit code.** AdAttributionKit (iOS 17.4+) picks up SKAdNetwork's value: Apple says SKAdNetwork bridges the values "by mirroring the call into AdAttributionKit" ([interoperability](https://developer.apple.com/documentation/adattributionkit/adattributionkit-skadnetwork-interoperability)).
- **Tests**: `plugins/meta-sdk/__tests__/meta-sdk.test.mjs` and `plugins/install-attribution/__tests__/attribution.test.mjs` run a real `expo prebuild` into a temp folder: the pod alone and exact, the Info.plist keys and what must be absent, the one start past its refusals, the features refused before it, nothing about the person in the app's sources; the storefront asked the way that waits, off the main thread, ten seconds at most, and used for the decision alone; the Swift file compiled by `swiftc` for iOS 15.1 and its Objective-C interface held to what `RehearslyMeta.m` declares (macOS only, skipped elsewhere by platform); the modules' own log lines; the SKAdNetwork calls, the two marks, and the order in `attribution.ts`. `src/shared/services/__tests__/metaSdk.test.ts` — the decision on every case (Israel starts; Debug, simulator, no token, Germany, Russia, unknown storefront do not), that `start` is never called otherwise, and that the module is told the reason for its log line, never the storefront. `src/shared/services/__tests__/attribution.test.ts` — the JS side and the order. `e2e/__tests__/native.test.mjs` — the device log's check. No e2e flow, since nothing shows on screen; `e2e/release/01-launch.yaml` covers the launch.
- **Checking on a phone**: `docs/known-issues.md`, T-435 (Meta's SDK: Events Manager, App Ads Helper) and T-424 (Apple's postback: with a real Meta ad on iOS 18 or later, only Meta's report, about 3–4 days after the first launch).

### Logging Convention
Use `logger` utility instead of `console.log` — automatically suppressed in production:

```typescript
// Frontend: src/shared/utils/logger.ts
import { logger } from '../../../shared/utils/logger';
logger.debug('Loading data:', result);  // hidden in production
logger.warn('Permission denied');       // always written — but see below for a phone
logger.error('Request failed:', err);   // always written

// Backend: server/utils/logger.js
import { logger } from '../utils/logger.js';
logger.debug(`[ServiceName] Step completed`);
```

❌ Never use `console.log` directly in production code — it leaks debug info and can expose sensitive data.

### Security Architecture
Key security measures in place (as of 2026-04-11):

- **Rate limiting**: 20 req/min on `/api/auth/*`, 5 attempts/15 min on `/admin/api/login`
- **Helmet**: Security headers (X-Frame-Options, HSTS, X-Content-Type-Options, etc.)
- **CORS**: Whitelisted origins only (via `BASE_URL` env). Requests without origin (mobile app, Vercel Cron) are allowed through.
- **Cron**: Fail-closed — returns 503 if `CRON_SECRET` not configured
- **Admin password**: bcrypt hash (`ADMIN_PASSWORD_HASH`) with plaintext fallback (`ADMIN_PASSWORD`)
- **Error responses**: Never expose `err.message` or stack traces to clients in production

### Batch API Endpoints
Optimize N+1 queries by loading data in batches:
```javascript
// ✅ Good - Single batch request
GET /api/native/rehearsals/batch?projectIds=1,2,3

// ❌ Bad - Multiple sequential requests
for (const projectId of projectIds) {
  await GET /api/native/projects/${projectId}/rehearsals
}
```

## Common Pitfalls

### 1. Authentication
❌ **Problem**: `Cannot read properties of undefined (reading 'id')`
✅ **Fix**: Change `req.user.id` → `req.userId`

### 2. Database Constraints
❌ **Problem**: `violates check constraint chk_availability_time_order`
✅ **Fix**: Use UTC (`.000Z`) for all-day events, not `+02:00`

### 3. PostgreSQL Boolean Comparison
❌ **Problem**: `operator does not exist: boolean = integer`
✅ **Fix**: Use `TRUE`/`FALSE` for PostgreSQL boolean comparisons, not `1`/`0`

```javascript
// ❌ WRONG - Works in SQLite, fails in PostgreSQL
await db.all('SELECT * FROM plans WHERE is_active = 1');

// ✅ CORRECT - Works in both SQLite and PostgreSQL
await db.all('SELECT * FROM plans WHERE is_active = TRUE');
```

### 4. API URL Configuration
The app auto-detects API URL based on environment:
- **iOS Simulator**: `http://localhost:3001/api`
- **Android Emulator**: `http://10.0.2.2:3001/api`
- **Physical Device**: Auto-detects from Expo debuggerHost
- **Override**: Set `EXPO_PUBLIC_API_URL` in `.env`

Server must listen on `0.0.0.0:3001` (not `127.0.0.1`) for physical device access.

### 5. Xcode Build Configuration
Ensure Xcode scheme uses **Debug** build configuration (not Release):
- File: `ios/Rehearsly.xcodeproj/xcshareddata/xcschemes/Rehearsly.xcscheme`
- Check: `LaunchAction` should have `buildConfiguration = "Debug"`
- Symptom if wrong: `__DEV__` returns false, app connects to production server

### 6. OAuth Implementation (Google & Apple Sign-In)

**Implemented OAuth Providers:**
- ✅ **Google Sign-In** - Fully configured and working
- ✅ **Apple Sign-In** - Implementation ready (requires paid Apple Developer account)

**Architecture:**
- **Frontend**: `src/shared/services/googleAuth.ts` - OAuth flow using `expo-auth-session`
- **Backend**: `server/utils/oauthVerification.js` - Token verification using Google/Apple APIs
- **Account Linking**: `server/utils/accountLinking.js` - Merges OAuth accounts with existing email accounts

**Key Points:**
- OAuth tokens are verified server-side to prevent forgery
- An account is joined or created only through an address the provider says it
  verified, trimmed and lower-cased (`signInWithProvider` in `accountLinking.js`)
- That proof for an account whose address nobody had proven — a pending
  registration, or one from before email confirmation, linked now or long ago —
  confirms the address and revokes every session, live code and push device,
  password or not, and removes a password if there is one (`passwordRevoked:
  true`): otherwise whoever registered someone else's address first keeps a way
  into the owner's account
- A password reset (`/auth/password-reset/*`, emailed code) is the same kind of
  proof: it revokes every session, live code and push device, verifies the
  address and sets the new password. The request answers 202 alike with and
  without an account
- Changing the sign-in address (`/auth/me/email/change`, then `/confirm`) needs a
  code to the current address and a code to the new one, and the password when
  there is one. A password alone is not proof: a session can set a first one and
  unlink Google/Apple. `PUT /me` refuses a new email
- In the app: `ResetPasswordScreen` (from sign-in and from a taken address at
  registration) and `ChangeEmailScreen` (from the profile, where the address is
  read only). Both write a session only through `startSession` in
  `AuthContext`; the address and password rules are in
  `features/auth/utils/accountRules.ts`, counted as the server counts them
- A pending account gets no session: login, refresh, Google/Apple and the auth
  middleware all refuse it
- The middleware checks the session version before the handler, outside any
  lock. A handler that changes credentials or the account (`PUT /me`,
  `DELETE /me`, logout, unlink, push-device registration) checks again with
  `lockSession` under the user row lock, or a request admitted just before a
  revocation acts after it. `lockSession` takes `FOR NO KEY UPDATE`, so foreign
  keys pointing at the user do not wait for it — `FOR UPDATE` deadlocked
  account deletion against rehearsal slot rebuilds
- Deleting an account revokes its Sign in with Apple (T-279, App Review
  5.1.1(v)). The server keeps no Apple token, so when the account has an Apple
  provider (`GET /auth/me/providers`) the app first asks Apple to confirm
  (`confirmAppleForDeletion` in `appleAuth.ts`, no scopes, before `loading`
  goes up) and sends the authorization code as `appleAuthorizationCode` with
  `DELETE /me`. After the deletion commits, `services/appleRevocation.js`
  exchanges it at Apple's `/auth/token` with an ES256 client secret
  (`kid` = `APPLE_SIGNIN_KEY_ID`, `iss` = `APPLE_TEAM_ID`, `sub` =
  `APPLE_CLIENT_ID`, five minutes) and revokes the refresh token at
  `/auth/revoke` — only if the token's `sub` is the account's linked Apple ID.
  It is an attempt: no code (sheet closed, older app), missing key variables,
  Apple down or refusing — the account is gone all the same, and the log gets
  one line, revoked or why not, never the code, token or secret
- Check `native_auth_providers` table for account linking status
- Supports multiple providers per user (can link both Google and Apple to same account)

### 7. Push Notifications on iOS Simulator
❌ **Problem**: `Invariant Violation: new NativeEventEmitter() requires a non-null argument`
✅ **Fix**: Wrap notification setup in try-catch blocks

**Root Cause**: iOS Simulator doesn't support push notifications, causing crashes when initializing Expo Notifications module.

**Solution**: All notification-related code is wrapped in try-catch blocks:
```javascript
// In notifications.ts
try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ ... }),
  });
} catch (error) {
  console.log('[Notifications] Setup failed (expected on simulator):', error);
}

// In useNotifications.ts
try {
  notificationListener.current = addNotificationReceivedListener(...);
  responseListener.current = addNotificationResponseReceivedListener(...);
} catch (error) {
  console.log('[useNotifications] Listener setup failed (expected on simulator):', error);
}
```

**Files with try-catch protection**:
- `src/shared/services/notifications.ts` - Handler setup
- `src/shared/hooks/useNotifications.ts` - Listener registration and cleanup

### 8. PostgreSQL Timezone Comparisons in Cron Jobs
❌ **Problem**: A scheduled query finds 0 rows even though the timestamps are clearly in the past
✅ **Fix**: Pin the session timezone to UTC and convert explicitly

**Root Cause**: a `timestamp without time zone` column stores no offset, so PostgreSQL
reads it in the session's zone. A server running in Jerusalem (UTC+2) compares
UTC-stored values against local `CURRENT_TIMESTAMP` and silently misses a two-hour band.

```javascript
// 1. Set the session timezone before the query (guard with isPostgres — SQLite rejects it)
if (isPostgres) await db.run("SET timezone = 'UTC'");

// 2. Convert explicitly when writing
await db.run(`UPDATE t SET due_at = ($1::timestamptz AT TIME ZONE 'UTC')::timestamp WHERE id = $2`,
  [date.toISOString(), id]);

// 3. Derive new times from the current instant, not from the stored value
const next = new Date(now);          // ✅
next.setUTCMinutes(next.getUTCMinutes() + 15);
```

**Where it matters now**: `GET /api/cron/reminders` (Vercel Cron, every 15 min) —
it selects rehearsals due soon. An in-process `node-cron` schedule cannot replace
it: Vercel functions do not stay resident, so the schedule never fires.

### 9. `loading` in AuthContext Unmounts the Whole Navigator
❌ **Problem**: a sign-in form's request bounces the person back to Login, or a
screen reached after it (the email code) never appears
✅ **Fix**: forms use `busy` from `useAuth()`; `loading` is only the session
restore at start

While `loading` is true, the root `Navigation` (`src/navigation/index.tsx`) renders a spinner instead of the
`NavigationContainer`, so a request that toggles it unmounts the auth stack
and remounts it at its first route. Logout and account deletion still use it —
they end signed out anyway.

### 10. A date or time picker goes through `PickerModal`
❌ **Problem**: Cancel in a picker keeps the value the wheel was turned to
✅ **Fix**: `PickerModal` (with `usePickerDraft`) holds a draft and calls
`onConfirm` on Done only; Cancel, a tap outside and back leave the owner's value

Every turn of the wheel used to reach the owner, so Cancel was Done (HC02).
Do not put a `DateTimePicker` in a screen directly — there is one picker, and
the rehearsal form and the availability editor both use it.

**A time on a screen goes through `shared/utils/clockFormat.ts`** (T-017):
`formatClock` shows a stored "HH:MM" on the phone's 12 or 24 hours
(`expo-localization`), `formatTimeRange` writes "18:00–21:00" and
`formatDateRange` "Oct 29 – Nov 4"; `formatRange` is the one joiner. The
picker's wheel takes its hour cycle from `timePickerLocale` and steps by five
minutes. Storage and requests stay "HH:MM" and ISO; server notification texts
are not this.

### 12. A sheet in a `Modal` goes through `ModalSheet`
❌ **Problem**: VoiceOver reads a whole sheet as one button, and a tap on the
sheet's title closes it
✅ **Fix**: `<ModalSheet overlayStyle={…} onClose={…}>` directly inside the
`Modal`; it puts the closing area *behind* the sheet

A touchable wrapped around a sheet makes iOS present everything in it as a
single element — six sheets were built that way, and neither VoiceOver nor the
e2e flows could reach a project, a member action or a picker's Done.
`modalBackdrops.test.ts` refuses a touchable as the first child of a `Modal`.

### 13. Every control can be found without looking at it
- **An icon-only button has an `accessibilityLabel`** (and
  `accessibilityRole="button"`): VoiceOver reads nothing on it otherwise, and a
  flow can only tap it by screen position. `iconButtonLabels.test.ts`.
- **A ScrollView on a screen with a text input sets
  `keyboardShouldPersistTaps="handled"`**: without it the first tap with the
  keyboard up only hides the keyboard — "Create" did nothing on the new-project
  form. `keyboardTaps.test.ts`.
- What a flow needs to find carries a `testID` (`id:` in Maestro); see
  [e2e.md](rehearsal-calendar-native/docs/e2e.md).

### 11. Navigation is typed; a route is never cast
❌ **Problem**: a button navigates to a route that is not there and nothing
happens — no error, no screen
✅ **Fix**: `useNavigation<…>()` with a type from `navigation/types.ts`, never
`<any>`, `as any` or a `@ts-ignore` above a `navigate()`

The nesting — app stack, tabs, a stack per tab — is written down there with
`NavigatorScreenParams`, and screens that leave their own stack have composite
types (`CalendarScreenNavigation`, `ProjectDetailNavigation`, `AppNavigation`).
"Create project" in the rehearsal form asked the Projects tab for a screen it
does not have, behind a `useNavigation<any>()` (R9-03). `typedNavigation.test.ts`
refuses any cast in navigation; `registeredRoutes.test.tsx` requires each
navigator to register exactly what its param list declares — add a screen to
both or the tests fail.

**Leaving a modal screen for the tabs goes back to the `MainTabs` under it,
never to a copy.** In React Navigation 7 `navigate` to a route lower in the
stack but not on top pushes a new one unless told `{ pop: true }`: "Create" on
the new-project form opened the project in a second `MainTabs` presented over
the form, going back showed the form again, and "Create" made a second project
(T-007). So every `navigate('MainTabs', …)` from a modal screen or a push tap
passes `{ pop: true }` (or uses `popTo`); the tabs open the screen named in the
changed params themselves. A screen deep in a tab's stack gets `initial: false`
next to its `screen`, so a tab not opened yet starts at its list and back is
the list. Since the tabs kept are the tabs as they were left, naming only a tab
shows whatever was open in it: to land on a tab's root, name it too with its
own `pop: true` (`{ screen: 'Projects', params: { screen: 'ProjectsMain', pop:
true } }`). `backToTabs.test.tsx` holds it against the real stack and tab
routers.

### 14. Forcing an update: `MIN_IOS_BUILD`
Every request names the app's build (`X-App-Build`, from `api.ts`); the server
refuses one older than `MIN_IOS_BUILD` with 426 `UPDATE_REQUIRED` on
`/api/native` and `/api/auth`, before the database
(`server/middleware/appBuild.js`), and the app shows "Update Required" in
place of the navigator, signed in underneath (`shared/services/appUpdate.ts`,
set only by api.ts's response interceptor). No header is build 0. Unset or 0:
nobody is refused — production and the e2e stand run so.

**Raising it is the owner's action, and only once the new build is live in the
App Store** — earlier, everyone is locked out with nothing to update to: set
`MIN_IOS_BUILD` (a whole number, the oldest build still allowed) in Vercel →
Production → Environment Variables, then redeploy; a value takes effect only
with a deployment. Lowering it or removing it, then redeploying, lets old
builds back in; their screen goes on the next return to the foreground.
Flow 97 shows it against the local server.

## Environment Setup

### Required Environment Variables

**Process environment** (Backend). Optional local files must be explicitly selected
with an absolute `SERVER_ENV_FILE` path. Do not select this repository's
`server/.env` for development: it contains the production database target.
```env
NODE_ENV=development
PORT=3001
DATABASE_URL=postgresql://...   # Explicit target; use isolated PostgreSQL locally
JWT_SECRET=<generate-with-openssl-rand-base64-32>  # REQUIRED in production

# OAuth Configuration (Google Sign-In)
GOOGLE_CLIENT_ID_IOS=your-ios-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_ID_ANDROID=your-android-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_ID_WEB=your-web-client-id.apps.googleusercontent.com

# OAuth Configuration (Apple Sign-In)
APPLE_CLIENT_ID=com.rehearsal.app  # sign-in; also the `sub` of the revocation client secret
# Revoking Sign in with Apple when an account is deleted (T-279). All three or
# none: without them deletion works and logs that revocation is off.
APPLE_TEAM_ID=          # the developer team id (client secret `iss`)
APPLE_SIGNIN_KEY_ID=    # id of the Sign in with Apple key (client secret `kid`)
# and APPLE_SIGNIN_PRIVATE_KEY: the contents of that key's .p8 ("\n" for line
# breaks is accepted). Set in Vercel only, never in a file or a message.

# Email (codes for sign-up, password reset, email change)
EMAIL_TRANSPORT=resend  # unset: routes that need an email answer 503 (services/email/transport.js)
RESEND_API_KEY=
EMAIL_FROM=
EMAIL_CODE_SECRET=      # optional, falls back to JWT_SECRET

# Admin Dashboard
ADMIN_PASSWORD_HASH=  # bcrypt hash (recommended). Generate: see Admin Dashboard section above
ADMIN_PASSWORD=       # plaintext fallback (legacy, avoid in production)
ADMIN_JWT_SECRET=     # optional, falls back to JWT_SECRET
ADMIN_OWNER_EMAILS=   # optional: the app owner's addresses, comma-separated, any case (T-428); unset: the "Без аккаунта владельца приложения" switch is unavailable

# Cron Job (Vercel Cron Jobs)
# CRITICAL: endpoint returns 503 if not set (fail-closed)
CRON_SECRET=<generate-with-openssl-rand-base64-32>

# Server URL (invite links, universal links)
BASE_URL=https://your-app.vercel.app  # required in production
HOST=0.0.0.0  # required for physical device access

# Forced update (T-265): the oldest app build answered; unset or 0 = none refused
MIN_IOS_BUILD=   # owner only, after the build is in the App Store (pitfall 14)
```

**.env** (Frontend - Optional)
```env
EXPO_PUBLIC_API_URL=http://192.168.1.100:3001/api  # Override API URL if needed
```

### Database Initialization

PostgreSQL is the only server database. Use the explicit migration CLI described
in [server migrations](rehearsal-calendar-native/docs/server-migrations.md).
It does not discover `.env`; supply process settings or an explicitly selected
absolute `SERVER_ENV_FILE`. `DATABASE_URL` / `POSTGRES_URL` must target the
intended database; `MIGRATION_SCHEMA` selects an existing application schema
(default `public`). The local `server/.env` is production and is not a test input.

```bash
cd rehearsal-calendar-native/server
npm run migrate -- --help       # no environment loading or database access
npm run migrate -- --dry        # read-only inspection, including absent history
npm run migrate -- --fresh      # reviewed canonical snapshot, EMPTY schema only
npm run migrate -- --adopt rehearsly-pg-domain13-v1
npm run migrate -- --apply      # only approved steps from verified history
```

Choose the applicable operation after reviewing dry output. `--adopt` records a
checked existing schema; it does not run business SQL. `--apply` is a separate
operation. `--baseline` is rejected: marking every historical file as executed
would hide missing constraints. Historical SQL files are not auto-discovered or
executed in filename order. Their old ledger remains untouched evidence. Never
run those files by hand: the date conversions cast in the session zone and the
OAuth backfill duplicates on rerun (see `server/migrations/README.md`).

Every write invocation uses one PostgreSQL transaction for schema changes,
postconditions and the new `native_schema_history`, a transaction advisory lock
and bounded target-table locks. A failure before COMMIT rolls back that batch;
an uncertain COMMIT outcome requires inspection, not automatic replay.
Unsupported legacy shapes and duplicate imported keys fail without deleting data.
Fresh and supported upgrades are verified on disposable PostgreSQL by required CI.

Migrations are **not wired into startup or deployment**. Production inspection,
adoption, migration and deployment require the owner's separate decision under
[the access rules](audit/PRODUCTION_ACCESS.md). Actual production schema/history
cannot be inferred from a local fixture or an old claim that baseline ran.

## Testing

**Both suites are green.** `npm test` from `rehearsal-calendar-native` runs the
frontend and the server together, with zero failures. Anything red is new. (The three long-standing failures in
`TodayRehearsals.test.tsx` are gone as of 2026-09-01.)

Route-level and service-level tests are the ones that catch things. Several
older suites drive SQL directly or assert against rows they wrote themselves,
which is why bugs in the layer above them — the order of two calls inside a
service, what a handler returns — stayed invisible for months. Prefer going
through the function under test.

Two defects found in one week were invisible to every SQL-level test and
obvious the moment a request went through the router: the calendar import
deleting hand-entered availability, and a removed member keeping access to a
project's rehearsals. Both live in what the handler *decides*, not in what the
SQL does.

**Jest runs in `America/New_York`** (`jest.config.js`). A date-only value read
as an instant — `new Date('2026-09-10')` — is the day before only west of UTC;
east of it (this machine) and in UTC CI the mistake passes every test.

The SQLite harness in `__tests__/integration/setup.js` translates the
PostgreSQL dialect the routes are written in. It covers only the constructs
actually used; anything else surfaces as a `SqliteError`, which is the signal to
extend it rather than to work around it in the test.

**Everything `npm run check` runs also runs on Linux in GitHub's "Application
checks"; a test that needs a Mac (xcrun swiftc, ffmpeg, the simulator) says so
with a skip by platform (`{ skip: process.platform === 'darwin' ? false : 'needs macOS: …' }`),
never by whether the tool is installed — on a Mac a missing tool fails it (T-282).**

### Frontend Tests
```bash
cd rehearsal-calendar-native
npm test                    # Run all tests
npm run test:watch          # Watch mode
npm run type-check          # TypeScript validation
npm run lint                # ESLint
```

### Backend Tests
```bash
cd rehearsal-calendar-native/server
npm test                    # Run all tests
npm run test:coverage       # With coverage
```

### End-to-End (Maestro)
```bash
cd rehearsal-calendar-native
npm run e2e                 # e2e/flows on Debug + e2e/release on Release, "Rehearsly E2E" simulator
npm run e2e -- e2e/release/01-launch.yaml   # only the Release launch check
npm run e2e:up              # stay up for Maestro MCP / Studio until Ctrl-C
```
Everything is local and thrown away: a PostgreSQL container, the server with an
environment built from nothing, its own Metro, a seed made through the API.
See [e2e.md](rehearsal-calendar-native/docs/e2e.md).

**The app e2e runs is built from this tree's `app.json`, never from `ios/`.**
`e2e/native.mjs` generates its own iOS project in `e2e/.native`
(`expo prebuild --clean`, then `pod install`) whenever `app.json`, `locales/`,
`assets/` or the packages changed — their hash stamps the project and every app
built from it, and an app of other inputs (`E2E_APP` included) is not used.
React Native's six archives that `pod install` downloads (190 MB) are kept
between projects in `e2e/.artifacts` and put back into `Pods` before
`pod install` (T-441); delete that folder to download them anew.
`node_modules` must be what `package-lock.json` says (versions, and no package
the lock lacks), or the run stops with 75 and asks for `npm ci`: the hash
covers the lock, not what is installed. The
`ios/` of the main checkout, where releases are built, is never touched. The
full run also builds **Release** for the simulator from the same project, its
JS bundled with `REHEARSLY_E2E=1` and the local address and checked like the
dev bundle, and runs `e2e/release/` on it: the app must reach the sign-in
screen. TestFlight 1.0.0 (1) opened on a black screen because `app.json` had
lost the `NSReminders*` keys (expo-calendar's `EXFatal`), and the old e2e build
from a stale `ios/` could not see it (T-227). A Release build is only for the
full run or a flow named from `e2e/release` — not for a task's checks (8 GB).

**Setting `EXPO_PUBLIC_API_URL` does not decide where a dev build talks.** In
development Expo bundles the project's `.env` files and lets them win over the
environment, and this checkout's `.env` names production. The runner keeps
`.env*` out of its bundle (`REHEARSLY_E2E=1` in `metro.config.js`), refuses a
bundle carrying any other address, and stops everything if the app reports
one. Never point the simulator app at a Metro the runner did not start.

**A heavy job on this Mac goes under the e2e lock.** An iOS Release build (or
any `xcodebuild`, `expo run:ios --configuration Release`, a local EAS build, a
second simulator) beside an e2e run chokes the machine; on 2026-11-07 one
made Metro take 96 s over the app's bundle, past iOS's 60 s, and a flow failed
on the dev client's "Could not connect to development server" (T-231).
`npm run ios` / `npm run android` take the lock themselves. Run anything else
as `node e2e/hold-lock.mjs <command> [args...]` from `rehearsal-calendar-native`,
never `npx expo run:ios` directly: it waits for a run that is going, and a run
started meanwhile waits for it.

## Autonomous Development

`tools/autodev/supervisor.mjs` runs Claude Code twice — the developer, and the
reviewer on Fable 5.2 (Codex, "Astra", until 19.11.2026) — through the owner's
queue in `AUTODEV/TASKS.md`: develop → guard → checks → review (≤ 2 rounds) →
push of `auto/main`, in its own worktrees
(`../reh_app-auto`, `../reh_app-auto-review`). It waits out subscription limits
and continues the same session; it pauses the whole queue for the owner on
migrations, auth, `.env`, production, keys, red checks after three attempts or
no agreement after two rounds. Reports, one per task, and `STATUS.md` are in
`AUTODEV/` (not in git). See [tools/autodev/README.md](tools/autodev/README.md).
Both get a whitelist with `dontAsk` under an OS sandbox; the reviewer cannot
edit a file or write outside its own tree (`review.sb`).

## Documentation

Key documentation files:
- [rehearsal-calendar-native/docs/README.md](rehearsal-calendar-native/docs/README.md) - Documentation index
- [rehearsal-calendar-native/docs/quick-reference.md](rehearsal-calendar-native/docs/quick-reference.md) - Quick reference for common errors
- [rehearsal-calendar-native/docs/known-issues.md](rehearsal-calendar-native/docs/known-issues.md) - Defects found and deliberately left for later
- [rehearsal-calendar-native/docs/api-documentation.md](rehearsal-calendar-native/docs/api-documentation.md) - Complete API reference
- [rehearsal-calendar-native/docs/api-standards.md](rehearsal-calendar-native/docs/api-standards.md) - API conventions

## Tech Stack

**Frontend**: React Native 0.81.5, Expo SDK 54, TypeScript, React Navigation 7.x
**Backend**: Node.js 26 (`.nvmrc`; Vercel takes `engines.node` 26.x), Express.js 4.21.2, JWT authentication
**Database**: PostgreSQL server runtime; SQLite isolated test fixtures only
**Testing**: Jest, @testing-library/react-native
**Languages**: Russian, English, Spanish, German (full i18n support). A new key goes into the interface and all four locale blocks in `src/i18n/translations/` — the type will not compile otherwise.
