# DESIGN.md: Sefid Dental Design System «طاقچه»

Binding for the public site. The admin panel follows `docs/admin/ui.md` on
the same tokens. Values live in `design/tokens.css`; every component renders
at `/qa/components` when the server runs with `QA_ROUTES=1`. Decisions and
their reasons: `docs/decisions.md`.

**The idea.** Everything that matters stands in a green niche with an oak
ledge. Green and oak are the clinic's own reception desk and lounge. One
object, one light, one shelf; the rest of the page stays quiet and cool.

Home, services, dentists, pricing, address and booking persuade; articles
and guides are for reading; the admin is for working.

## 1. Color

Light values on `:root`, dark values under `[data-theme="dark"]` and under
`prefers-color-scheme: dark` when no explicit theme is set. Components never
use raw hex.

| Token group | Use |
|---|---|
| `brand`, `brand-strong`, `brand-soft`, `on-brand` | actions, links, active states; the one accent. |
| `ink`, `ink-muted`, `ink-faint` | text; `ink-faint` is non-text only |
| `surface`, `surface-raised`, `surface-sunken` | page, cards and panels, alternating bands. Cool, never cream |
| `line`, `line-strong` | hairlines; input borders and icons (3:1) |
| `oak`, `oak-soft`, `on-oak` | the ledge, step numerals, icons on the green ground. Never a button, never a second accent |
| `deep`, `deeper`, `on-deep`, `on-deep-muted` | the green ground: the workflow scene, the booking block and the footer. `[data-tone="deep"]` maps the text and line tokens onto it |
| `success`, `danger`, `warning`, `info` and their `-fill` | meaning only. Red means error or danger; the emergency page uses the warning tone |

The logo keeps its own teal. No gradients in the interface; light inside a
niche comes from the render.

### 1.1 Measured contrast (`python3 design/tools/contrast.py`)

| Pair | Role | Light | Dark | Min |
|---|---|---|---|---|
| --color-ink on --color-surface | body text | 14.70 OK | 15.58 OK | 4.5 |
| --color-ink on --color-surface-raised | text on cards | 15.71 OK | 13.46 OK | 4.5 |
| --color-ink on --color-surface-sunken | text on bands | 13.73 OK | 14.55 OK | 4.5 |
| --color-ink-muted on --color-surface | secondary text | 6.43 OK | 9.07 OK | 4.5 |
| --color-ink-muted on --color-surface-raised | secondary on cards | 6.87 OK | 7.83 OK | 4.5 |
| --color-ink-muted on --color-surface-sunken | secondary on bands | 6.01 OK | 8.46 OK | 4.5 |
| --color-ink-faint on --color-surface | non-text: placeholder glyphs and dividers | 3.31 OK | 5.54 OK | 3.0 |
| --color-brand on --color-surface | links and brand text >= 16 px | 4.88 OK | 7.03 OK | 4.5 |
| --color-brand on --color-surface-raised | links on cards | 5.22 OK | 6.07 OK | 4.5 |
| --color-brand-strong on --color-surface | small brand text | 6.49 OK | 9.60 OK | 4.5 |
| --color-brand on --color-brand-soft | brand text on soft chip | 4.52 OK | 5.35 OK | 4.5 |
| --color-ink on --color-brand-soft | ink on soft chip | 13.61 OK | 11.87 OK | 4.5 |
| --color-on-brand on --color-brand | label on primary button | 5.22 OK | 6.72 OK | 4.5 |
| --color-on-oak on --color-oak | label on the oak badge | 8.89 OK | 8.89 OK | 4.5 |
| --color-ink on --color-oak-soft | ink on oak soft | 13.65 OK | 12.00 OK | 4.5 |
| --color-on-deep on --color-deep | text on the green ground | 10.89 OK | 12.42 OK | 4.5 |
| --color-on-deep-muted on --color-deep | secondary on the green ground | 7.20 OK | 8.21 OK | 4.5 |
| --color-on-deep on --color-deeper | text on the workflow scene | 13.38 OK | 15.14 OK | 4.5 |
| --color-on-deep-muted on --color-deeper | secondary on the workflow scene | 8.85 OK | 10.01 OK | 4.5 |
| --color-oak on --color-deep | icons and urgent link on the green ground | 6.67 OK | 7.60 OK | 4.5 |
| --color-oak on --color-deeper | step numerals (large text) | 8.19 OK | 9.27 OK | 3.0 |
| --color-success on --color-surface | success text | 4.95 OK | 10.18 OK | 4.5 |
| --color-danger on --color-surface | error text | 5.34 OK | 7.84 OK | 4.5 |
| --color-warning on --color-surface | warning text | 5.14 OK | 8.37 OK | 4.5 |
| --color-info on --color-surface | info text | 5.25 OK | 11.13 OK | 4.5 |
| #FFFFFF on --color-danger-fill | white on danger fill | 4.96 OK | 4.96 OK | 4.5 |
| --color-on-fill on --color-info-fill | label on info fill | 7.70 OK | 7.70 OK | 4.5 |
| --color-on-fill on --color-success-fill | label on success fill | 6.75 OK | 6.75 OK | 4.5 |
| --color-on-fill on --color-warning-fill | label on warning fill | 5.43 OK | 5.43 OK | 4.5 |
| --color-line-strong on --color-surface | borders and icons (non-text, 3:1) | 3.08 OK | 3.92 OK | 3.0 |
| --color-focus on --color-surface | focus ring (non-text, 3:1) | 4.88 OK | 9.60 OK | 3.0 |
| #FFFFFF on #C81E2E | white on danger-strong (danger button hover, both themes) | 5.70 OK | 5.70 OK | 4.5 |
| #C81E2E on --color-surface | danger-strong button shape (non-text, 3:1) | 5.34 OK | 3.12 OK | 3.0 |
| --color-ink on info alert tint (#DAF1FB / #1E4A5B) | alert text | 13.43 OK | 8.41 OK | 4.5 |
| --color-info on info alert tint (#DAF1FB / #1E4A5B) | alert icon (non-text, 3:1) | 4.79 OK | 6.01 OK | 3.0 |
| --color-ink on success alert tint (#E1F0DE / #25483E) | alert text | 13.25 OK | 8.86 OK | 4.5 |
| --color-success on success alert tint (#E1F0DE / #25483E) | alert icon (non-text, 3:1) | 4.46 OK | 5.79 OK | 3.0 |
| --color-ink on warning alert tint (#F8E3D3 / #3C3B33) | alert text | 12.65 OK | 9.86 OK | 4.5 |
| --color-warning on warning alert tint (#F8E3D3 / #3C3B33) | alert icon (non-text, 3:1) | 4.43 OK | 5.30 OK | 3.0 |
| --color-ink on danger alert tint (#FAE0E2 / #2B2731) | alert text | 12.58 OK | 12.79 OK | 4.5 |
| --color-danger on danger alert tint (#FAE0E2 / #2B2731) | alert icon (non-text, 3:1) | 4.57 OK | 6.44 OK | 3.0 |

The alert tints mix the tone's fill into `surface-raised` (22%, danger 14%;
the dark warning mixes into `oak-soft`). A change in `Alert.tsx` changes
`TINTS` in the script and this table in the same commit.

## 2. Typography

| Family | File | Use |
|---|---|---|
| Estedad, variable 700-800 (18 KB) | `design/fonts/Estedad[wght].woff2` | H1, H2, large numerals (`font-display`) |
| Vazirmatn, variable 400-700 (59 KB) | `design/fonts/Vazirmatn[wght].woff2` | everything else |

Both are preloaded subsets with `font-display: swap`; together under the
120 KB budget. Every kilobyte of them loads before the hero image, so it counts
in the LCP. Latin inside display text falls back to Vazirmatn.

Estedad holds the weights 700 to 800 and the Persian letters, digits and marks
only. To rebuild it from the `@fontsource-variable/estedad` 5.3.1 Arabic file
(fonttools 4.69):

```sh
fonttools varLib.instancer estedad-arabic-wght-normal.woff2 wght=700:800 -o e.ttf
pyftsubset e.ttf --flavor=woff2 --layout-features='*' --name-IDs='*' --notdef-outline \
  --unicodes="U+0020,U+00A0,U+060C,U+061B,U+061F,U+0621-063A,U+0640-0655,U+0660-066C,U+0670,U+067E,U+0686,U+0698,U+06A9,U+06AF,U+06C0,U+06C2,U+06CC,U+06D4,U+06D5,U+06F0-06F9,U+200C-200E,U+2010,U+2011,U+FD3E,U+FD3F,U+FDF2,U+FDFC" \
  --output-file="Estedad[wght].woff2"
```

| Role | Size | Line height |
|---|---|---|
| hero | `clamp(2.1rem, 1rem + 3.6vw, 4.5rem)` | 1.28 |
| display-1 | `clamp(2rem, 1.35rem + 2.7vw, 3.75rem)` | 1.35 |
| display-2 | `clamp(1.75rem, 1.2rem + 2.2vw, 3.125rem)` | 1.35 |
| heading | `clamp(1.3rem, 1.1rem + 0.8vw, 1.75rem)` | 1.5 |
| body-lg, body | 1.125rem, 1rem | 1.9 |
| small, caption | 0.9375rem, 0.875rem | 1.8, 1.7 |

At most three text levels in a view. The home H1 takes two lines from 1024
and at most three below. Measure 62ch. Persian digits in Persian text,
thousands separator «٬». Never letter-space, justify, italicize or fake-bold
Persian.

## 3. Spacing, radius, elevation, layout

- 4 px base: 4, 8, 12, 16, 24, 32, 48, 64, 96. Section padding
  `--section-y`; container 1360 px; gutter `--gutter` (20 to 48 px).
- One radius set: badge 8, control 14, card 24, the niche's arch
  (`--radius-niche`), and the top corners of the green ground
  (`--radius-base`).
- Two shadows: raised and floating, tinted navy. Whitespace and alignment
  come before borders, borders before boxes. No cards inside cards.
- Breakpoints 744, 1024, 1280. Phones are designed first; tablets
  have their own columns.
- Header 76 px, one line, opaque. Phone bottom bar 72 px plus the safe area.
- Targets at least 44 px, 52 px for primary actions, 48 px drawer rows.
  Links inside a sentence are exempt (WCAG 2.2, 2.5.8).

## 4. Iconography and imagery

- Icons: Phosphor regular only, from the sprite (`src/components/ui/icons.ts`).
  Arrows and carets mirror in RTL; phones, clocks, checks, play and logos do
  not. An icon sits on the optical center of its text line.
- Niche images: `design/renders/` holds the Blender scripts. `all.sh` renders,
  `encode.mjs` writes `public/niche/` (AVIF and WebP, two widths). One camera,
  one light, one ledge for every image: a back panel with a warm light hidden
  behind it, and a slim brass pin that carries the object, so nothing floats.
  Each service has the image of its own treatment (`nicheOf`). `Niche` (`src/components/ui/Niche.tsx`)
  draws them; the ledge is `.sill`.
- Three frame sets drive the motion: `turn` (48 frames, the hero tooth),
  `seq` (64 frames, scan to result) and `assembly` (48 frames with a clear
  ground, the implant put together in a cut jaw). Changing a count means changing the
  constants in `src/components/home/behaviors/` and `encode.mjs` together.
- Photographs: real photos of the clinic only (`src/lib/clinicPhotos.ts`,
  `public/photos/`). Tall ones may take the niche's arch, wide ones the card
  radius. No stock, no generated people. A patient's photo needs written
  consent.
- No labels or pills over an image. A missing photo gets a plain panel with
  its caption on the preview, and a row in `docs/content/gaps.md`.

## 5. Brand assets

`design/brand/`: horizontal logo, lockup without the Latin line (header),
mark, wordmark, favicons. The mark is toothpaste on a brush head and the bar
of the wordmark is the handle; never draw a literal brush beside it.

Share cards: `design/og/card.html` is the one template.
`node scripts/og-cards.mjs` renders it in Chromium into
`design/brand/og/<card>.png` (1200x630, 15 cards, one per page type). After a
copy or template change run it again and look at every PNG.

## 6. Layout families

| Code | Family |
|---|---|
| M | home hero: headline, subtext and the one-field form beside the tooth in its niche |
| A | inner page header: title, lead and actions beside a niche image or a clinic photo in the arch, on the ledge |
| B | fact row: three to six short verified facts |
| C | service index (home): rows of the five groups; the niche beside them changes with the row |
| D | restoration levels on one shelf (home); level cards with a choice (pricing, restoration page) |
| S | a sticky scene the scroll plays: the implant and its three parts (home, implant page); the digital method and its four steps (home, family G) |
| R | the rooms: one photo seen through the niche's arch, then a square and a wide one of one height |
| E | before and after slider |
| F | portraits |
| G | numbered steps |
| H | patient videos |
| I | questions beside a sticky heading with the call |
| J | booking block on the green ground |
| K | reading column with a sticky table of contents from 1024 px |
| L | one focused task: booking, emergency |

One H1 per page and one primary action per view. A family appears at most
twice on a page, never twice in a row.

## 7. Components and states

Every control has default, hover (fine pointer), focus-visible, active,
disabled and, where it applies, loading, empty, error and success, in both
themes.

| Component | Rule |
|---|---|
| Button | primary (brand fill), secondary (outline), ghost, danger; radius 14; heights 44 and 52; the label names the outcome and never wraps; loading keeps the width; press `scale(.98)` |
| Link | brand-strong with an underline; standalone links get a 44 px hit area |
| Header | logo, the menu items, theme, phone, «رزرو نوبت». An oak line along its foot shows how far down the page you are. The services menu shows the five groups with their niche images, one column a moment after the other |
| Footer | the clinic block, three link groups, then the logo as wide as the page. An empty hub is no link, here or in the header |
| Drawer | full screen, focus trapped, Esc closes; two actions on top, the five groups with images, then the pages |
| Bottom bar | under 1024 px: «رزرو نوبت» and «تماس»; rules in `docs/conversion.md` 4 |
| Input | label above, help, 44 px (the one field of the hero 52), line-strong border; the error under the field says how to fix it (`aria-invalid`, `aria-describedby`); the phone field is an LTR island with `inputmode="numeric"` |
| Chips | native radios as 44 px controls in a fieldset; selected is brand-soft with a brand border |
| Booking form | `docs/conversion.md` 5; full and compact. The success replaces the form in place and its heading comes into view |
| Warnings | «پیش از درمان بدانید»: one panel per page, not one box per line |
| Sources | a closed disclosure at the end of the text |
| Contents list | beside a long text from 1024 px, a closed disclosure over it below |
| Facts | the label first and quiet, then the fact in bold |
| Questions | native `<details>`; the caret turns |
| Empty state | one sentence and one next step |
| Skeleton | the shape of the final layout; no spinners for content |
| System pages | 404, 410, 500 and 503 with a niche image, the call and useful links. 410 and 503 are self-contained (`src/lib/system-pages/staticPage.ts`) |

## 8. RTL rules

`<html dir="rtl" lang="fa">`. Logical properties only. LTR islands (`<bdi>`
or `dir="ltr"`) for Latin, phone numbers, URLs and codes. Persian
punctuation, ZWNJ, Persian ی and ک. Numbers through `Intl.NumberFormat('fa-IR')`.

## 9. Motion

Durations 120, 200, 320 and 700 ms with `--ease-out` or `--ease-in-out`;
all become 0 under reduced motion. Transform and opacity only, and
a clip where something opens (the service niche, the clinic photo, a heading,
the theme).

| Motion | What it says |
|---|---|
| The hero tooth turns with a drag and with the scroll; the light follows the pointer | this object is real |
| The niche changes with the service row at the middle of the screen, or under the pointer | this row is about this |
| The sticky scene: scan, design, make, result | the order of the work |
| The implant scene: the screw turns in, the post and the crown follow | what goes where, and in which order |
| The clinic photo stands in the niche's arch, then opens to its full measure | come in |
| The oak line of the sticky scene fills | how far through the four steps you are |
| A link to another page fades the old page into the new one under a header that stays; the picked service's niche moves to its place on that page | it is one place |
| Headings rise out of their line on entry | reading order. They never fade |
| An oak line runs from one numbered step to the next | they have an order |
| The oak line under the header fills | how far down the page you are |
| The theme opens as a circle from its button | this button did it |
| The lamp along the top of the green ground lights; the logo in the footer opens like a sign | the end of the page, and who it was |

Scroll is never taken over: a scene is `position: sticky`, the rows of
cards on phones are native scrollers. Frames load only near the view. Under reduced motion, with
Save-Data or without JavaScript, a scene is its still images with their text
and nothing else changes. A `:has()` rule is never used for it
(`scripts/check-has.mjs`): the behaviors set attributes.

## 10. Banned

Gradients in the interface; three equal feature cards; cards inside cards;
small labels above headings; labels over images; decorative dots; scroll
cues; marquees; custom cursors; emoji in the public site; em dashes; glass;
spinners where a skeleton fits; cream grounds; scroll listeners; pinned
sections beyond the two scenes and the arch photo; WebGL; third-party requests on public pages
except optional analytics.
