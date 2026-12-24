# Admin panel UI

The look of the Payload admin at `ADMIN_ROUTE` (`/giris`): the theme layer, the navigation, the
«امروز» page, the lists, and what was verified. Files:

- `src/app/(payload)/custom.scss`: the theme layer (tokens and Payload overrides).
- `src/admin/components/Nav.tsx`, `NavMenu.tsx`, `Nav.module.css`: the navigation.
- `src/admin/components/glyphs.ts`, `Glyph.tsx`: the icons (Phosphor regular, path data only). To
  add one, copy the `d` of `node_modules/@phosphor-icons/core/assets/regular/<name>.svg`; NV5 holds
  each path to that file.
- `src/admin/views/Dashboard.tsx` and `Dashboard.module.css`: the «امروز» page.
- `src/admin/bookings/callList.ts`, `CallList.tsx`, `CalledButton.tsx`: the call list.
- `src/admin/dashboard.ts`: the greeting, the seven-day trend and the quick actions (pure logic).
- `src/admin/entityAdmin.ts`: the admin components every collection and global gets.
- `src/admin/dates.ts`, `src/admin/titles.ts`: Jalali dates and names for untitled documents.
- `src/admin/bookings/bookings.module.css` and `src/admin/components/dashboard.module.css`: the
  shared panel, the KPI strip, the call list, links, the error state and the trend chart.

## 1. Design intent

Operate mode: the public site's teal and navy ink on a calm wall, white sheets with hairlines, a
dark green navigation rail, red only for danger and green only for success. Estedad for headings,
Vazirmatn for text, a 4 px grid.

## 2. Tokens

All tokens live in `custom.scss`. Payload's CSS sits in `@layer payload-default`; these rules are
unlayered, so they win without `!important`.

### 2.1 Neutral ramp

Payload derives every `--theme-elevation-*` from `--color-base-*`, and flips the mapping in dark
(`--theme-elevation-0` is `--color-base-900` there). One ramp therefore re-tints both themes. The
anchors come from `design/tokens.css`; the steps between them are OKLab interpolations.

Light runs from `#ffffff` (0) over `#f4f7f7` (50), `#7b8a9a` (400, field borders) and `#0f2c45` (800,
text) to `#020b14` (1000). Dark replaces 700 to 950, so its surfaces lean to the site's dark green.

### 2.2 Admin tokens

| Token | Light | Dark | Use |
|---|---|---|---|
| `--admin-bg` | `#f5f8f7` | `#071a22` | the page |
| `--admin-raise` | `#ffffff` | `#0e2831` | sheets, inputs, the bottom bar |
| `--admin-line` | `#dce4e3` | `#1d3a44` | hairlines |
| `--admin-mute` | `#546578` | `#a4b7c2` | second-level text |
| `--admin-brand` | `#007a72` | `#2bb5aa` | primary buttons, focus ring, today's trend bar |
| `--admin-brand-strong` | `#00655f` | `#5ccbc1` | button hover, links, the bar's current item |
| `--admin-brand-soft` | `#e6f1ef` | `#0f3337` | hover, the current item, time left |
| `--admin-on-brand` | `#ffffff` | `#06201f` | text on brand fills |
| `--admin-success` / `-soft` | `#24602f` / `#e6f3e8` | `#89c481` / `#14351c` | «تماس گرفته شد» |
| `--admin-warning` / `-soft` | `#96480f` / `#fbefe4` | `#f0a05a` / `#3a2614` | overdue |
| `--admin-danger` / `-soft` | `#b91c2b` / `#fdecec` | `#ff8a8a` / `#3b1a1f` | urgent, a failed read |
| `--admin-rail`, `-ink`, `-mute` | `#063733`, `#e8f3f1`, `#a8c8c3` | rail `#052624` | the navigation, dark in both themes |
| `--admin-oak` | `#e2bd8b` | same | the badge of waiting requests |
| `--admin-radius-card` / `-control` | 24 / 14 px | | sheets / buttons and inputs |
| `--style-radius-s/m/l` | 10 / 14 / 20 px | | Payload's own radii |
| `--admin-duration`, `--admin-ease` | 180 ms, `cubic-bezier(0.2, 0, 0, 1)` | | every transition; none under `prefers-reduced-motion` |

### 2.3 Type and digits

Payload's root is 14 px here (13 px and 12 px in Payload). Fields are 16 px below 1024 px, or iOS
zooms into them. Payload prints some numbers itself (page numbers, version counts, array rows) with
Latin digits and no hook: those elements use `AdminFaDigits` (`src/admin/fonts/fa-digits.woff2`),
which holds only Vazirmatn's ten Persian digits on the codes of 0 to 9. Use it on numbers alone,
never on text a user types or copies.

## 3. Payload surfaces the theme changes

- Buttons: brand fill for the primary one, 44 px tall. Payload's disabled state is untouched.
- Fields: a 3:1 border (WCAG 1.4.11), 44 px tall, a brand ring on focus. The states are excluded on
  the control itself, because these unlayered rules beat every Payload rule: a field in error keeps
  Payload's red border at any depth (T-AD42).
- Lists: one sheet with hairlines. Below 768 px each row is a few lines with its title first; dates
  and numbers carry their column's name, empty cells go, and the head keeps only «انتخاب همه».
  Sorting by column is not offered there. The booking tabs still sort.
- Field errors: Payload's tooltip (hidden under 1024 px, cut above it) is a full sentence between the
  field's name and its box, at every width.
- `ltr-input` on a field's `admin.className`: the box of a code, address or phone reads left to
  right; its label and help do not turn.
- Pickers: the calendar stays Gregorian, with Persian digits and 40 px days.
- Dialogs: the answer that deletes is red; on «خروج بدون ذخیره» staying is the primary button.
- A lost connection reads as `admin.network` (`src/admin/network.ts` wraps the panel's `/api/` calls).
- Booking tabs write `where[and]` filters: Payload opens its filter panel, above the rows, only for
  its own `where[or][0][and]` shape. «فیلترها» still shows and edits them.
- Pages have no create or delete button: every key is seeded, and both are refused on the server too.
- Sign-in, password and TOTP screens (`.template-minimal`): one raised sheet on the wall.

### 3.1 Navigation

`admin.components.Nav` replaces Payload's navigation. `navGroups` passes the visible entities
through Payload's own `groupNavItems` with the viewer's permissions, so hidden and unreadable
entities stay out exactly as in Payload's (NV1). «تقویم محتوا» closes «محتوا» for staff and
«وضعیت سیستم» closes «سیستم» for admins (NV2).

| Width | Navigation |
|---|---|
| 1024 px and up | an always-open rail at the right, 256 px |
| below | a bottom bar: «امروز», «درخواست‌ها», «محتوا», «همه»; «همه» opens the full list as a sheet |

The badge counts requests with status «جدید»; a failed count reads «نامشخص». A new entity needs a
line in `GLYPH`; without one it shows a plain page icon.

### 3.2 Dates and titles

- `collectionAdmin` and `globalAdmin` give every date field a Jalali list cell and a Jalali line
  under its picker (the picker itself is Payload's and Gregorian). A field's own cell stays.
- Payload prints its own dates (document header, versions, schedule list) with `admin.dateFormat`.
  That pattern is a marker: a date-fns `localize.preprocessor` (`withJalaliDates`) prints Jalali for
  it and leaves every other pattern alone. It runs on the server (`onInit`) and in the browser
  (`JalaliDates`, a provider). JD1 fails if an update of Payload or date-fns breaks it.
- A document without a title is «مقالهٔ شمارهٔ ۷» in lists, its header and the calendar.

## 4. The «امروز» page

`admin.components.views.dashboard` replaces Payload's dashboard. Order in the DOM, which is also
the order T-AD27 checks:

1. Header: the greeting by the Tehran clock and today's Jalali date, then two quick actions as a
   `nav`: «مقالهٔ تازه» (when the viewer may create articles) and «درخواست‌های منتظر تماس».
2. «درخواست‌های امروز» (BookingsToday): four figures in one strip, then the month's «فوری نبود»
   share and the open emergencies. Six links.
3. «برای تماس، اول فوری‌ها» (CallList): eight new requests, emergencies first, then by deadline,
   those without one last; a line says when there are more. Each row has the reason, the masked number, the time left or past, a `tel:`
   link and «تماس گرفته شد».
4. «درخواست‌های هفت روز اخیر» (BookingsTrend) and «انتشار بعدی» (failed publishes, then the next
   three scheduled ones).
5. SEO health, content gaps (admins only).

«تماس گرفته شد» (`CalledButton`) asks first, with the patient's name, then sends one PATCH as the
signed-in user, so access, the history note and the audit log are the record's own. Its `where`
includes the status «جدید», so a request someone has already moved on is not saved over. A double click sends one save; a failed one
says what to do and the button works again. A mistaken press is not undone from here: the status
rules do not lead from «تماس گرفته شد» back to «جدید».

The page reads again every minute while it is visible (`KeepFresh`), after `/api/health` answers: a
refresh against a dead server would replace the page with an error page.

States of every panel: a skeleton of the same frame while it loads, a sentence when it is empty,
«نامشخص» on the danger tokens when the read failed (never zero).

The trend is one query, capped at 2 000 rows; a full cap shows «نامشخص». Days are bucketed in
Asia/Tehran in `trendDays`. The panels appear a moment after the load event, so e2e rows wait for no
skeleton and no hidden panel (`dashboardSettled` in `tests/e2e/admin.spec.ts`).

## 5. Measured contrast

WCAG 2.2 ratios, computed from the token values with the sRGB relative luminance formula.

| Pair | Light | Dark |
|---|---|---|
| Text on page | 13.40 | 17.80 |
| Text on sheet | 14.32 | 15.37 |
| Muted text on page | 5.60 | 8.59 |
| Muted text on sheet | 5.98 | 7.41 |
| Text on a primary button | 5.22 | 6.72 |
| Text on a hovered primary button | 6.94 | 8.72 |
| Link on sheet | 6.94 | 7.88 |
| Current item of the bottom bar | 6.01 | 6.95 |
| Rail text | 11.56 | 14.15 |
| Rail group title | 7.31 | 8.95 |
| Rail badge | 7.42 | 9.08 |
| Overdue on its tint | 5.75 | 6.73 |
| Urgent on its tint | 5.63 | 6.84 |
| Focus ring on page, non-text, 3:1 needed | 4.88 | 7.03 |
| Field border on sheet, non-text, 3:1 needed | 3.53 | 3.84 |

## 6. Verified

- Unit and DOM: `Nav.test.tsx`, `callList.test.tsx`, `entityAdmin.test.ts`, `calendar.test.ts`,
  `dashboard.test.ts` and `dashboard.test.tsx`. Each new row was seen failing once against broken
  code.
- e2e (`admin` project): T-AD9, T-AD16, T-AD18, T-AD21, T-AD22, T-AD26, T-AD27, T-AD33, T-AD34,
  T-AD41 and T-AD42.
