# Information Architecture

Final for v1 unless the client objects at the phase 1 gate. Revised after the
independent review. Keywords per URL: `docs/seo/keyword-map.md`. Conversion
details: `docs/conversion.md`. Layout families: `docs/design/DESIGN.md`
section 6.

## 1. Sitemap

| URL | Page | Template | Index |
|---|---|---|---|
| `/` | خانه | T-home | yes |
| `/خدمات` | همهٔ خدمات | T-services-hub | yes |
| `/خدمات/زیبایی` | خدمات زیبایی دندان | T-category | yes |
| `/خدمات/جراحی-و-جایگزینی-دندان` | جراحی و جایگزینی دندان | T-category | yes |
| `/خدمات/درمان-دندان` | درمان و نگهداری دندان | T-category | yes |
| `/خدمات/لمینت-سرامیکی` | لمینت سرامیکی | T-service | yes |
| `/خدمات/کامپوزیت-دندان` | کامپوزیت دندان | T-service | yes |
| `/خدمات/بلیچینگ-دندان` | بلیچینگ دندان | T-service | yes |
| `/خدمات/بستن-دیاستم` | بستن دیاستم | T-service | yes |
| `/خدمات/لیفت-لثه` | لیفت لثه | T-service | yes |
| `/خدمات/طراحی-لبخند` | طراحی لبخند | T-service | yes |
| `/خدمات/ایمپلنت-دندان` | ایمپلنت دندان | T-service | yes |
| `/خدمات/اوردنچر` | اوردنچر | T-service | yes |
| `/خدمات/جراحی-دندان-عقل-و-فک` | جراحی دندان عقل و فک | T-service | yes |
| `/خدمات/جراحی-لثه` | جراحی لثه | T-service | yes |
| `/خدمات/کشیدن-دندان` | کشیدن دندان | T-service | yes |
| `/خدمات/ترمیم-دندان` | ترمیم دندان (معمولی، VIP، CIP) | T-service-tiers | yes |
| `/خدمات/جرم-گیری` | جرم‌گیری دندان | T-service | yes |
| `/خدمات/درمان-ریشه` | درمان ریشه | T-service | yes |
| `/خدمات/روکش-دندان` | روکش دندان | T-service | yes |
| `/خدمات/اینله-و-آنله` | اینله و آنله | T-service | yes |
| `/خدمات/ارتودنسی` | ارتودنسی | T-service | yes |
| `/خدمات/دندانپزشکی-کودکان` | دندانپزشکی کودکان | T-service | yes |
| `/vip` | alias | 301 to `/خدمات/ترمیم-دندان#سطح-ترمیم` | no |
| `/پزشکان` | پزشکان | T-dentists-hub | yes |
| `/پزشکان/{slug}` | one per dentist | T-dentist | yes |
| `/قبل-و-بعد` | قبل و بعد | T-cases | yes; `?service=` filters canonicalize to the base URL |
| `/هزینه-و-پرداخت` | هزینه و پرداخت | T-pricing | yes |
| `/راهنمای-بیمار` | راهنمای بیمار | T-guide-hub | yes |
| `/راهنمای-بیمار/اولین-مراجعه` | اولین مراجعه | T-guide | yes |
| `/راهنمای-بیمار/ترس-از-دندانپزشکی` | ترس از دندانپزشکی | T-guide | yes |
| `/راهنمای-بیمار/مراقبت-بعد-از-درمان` | مراقبت بعد از درمان | T-guide | yes |
| `/اورژانس` | درد شدید دندان | T-emergency | yes |
| `/درباره-ما` | درباره ما | T-about | yes |
| `/آدرس` | آدرس و ساعات کاری | T-address | yes |
| `/رزرو-نوبت` | رزرو نوبت | T-booking | yes; parameters canonicalize to the base URL |
| `/رزرو-نوبت/ثبت-شد` | درخواست ثبت شد | T-booking-success | no; redirects without a flash |
| `/مقالات` | مقالات | T-articles | yes; `?page=N` is self-canonical; noindex, follow and out of `pages.xml` while no article is published (phase 6, C25) |
| `/مقالات/{slug}` | one per article | T-article | yes |
| `/مقالات/دسته/{slug}` | article category | T-articles | noindex, follow until the category has 5 published articles |
| `/مقالات/برچسب/{slug}` | article tag | T-articles | noindex, follow |
| `/حریم-خصوصی` | حریم خصوصی | T-legal | yes |
| `/giris` (`ADMIN_ROUTE`) | admin | Payload | not in robots.txt (a public file would name it); `X-Robots-Tag: noindex, nofollow` on every admin response. `/admin` is an ordinary unknown path (404) |
| `/api/health` | health | system | no |

URL rules:

- Services are flat under `/خدمات/{slug}`; the category lives in the
  breadcrumb, not the URL. Encoded Persian URLs get long when shared, and a
  service can move between categories without a redirect.
- Orthodontics and pediatric dentistry are services without a category page
  (their category records have `slug: null` and resolve to the service).
  Slugs are unique across categories and services.
- Articles use «مقالات» in the UI and the URL. Patients search for "مقاله".
- The address page is `/آدرس`, labeled «آدرس و ساعات». The word «تماس» is
  reserved for calling (see `docs/conversion.md` section 2).
- Article category names never equal a service's primary term (no category
  «ایمپلنت»; use «جایگزینی دندان» style topics or merge into tags).
- Area pages (for example نازی‌آباد) are out of v1; add them only with unique
  content, never as doorway pages.

## 2. Primary navigation

Desktop (one line, max 72 px, RTL so items start at the right):

```
[logo]  خدمات ▾   پزشکان   قبل و بعد   هزینه و پرداخت   آدرس و ساعات      [theme] [۰۲۱ ۵۵۱۰ ۱۰۵۴] [رزرو نوبت]
```

- Five items that follow the decision path: what, who, proof, money, where.
  Articles, guides, about and the emergency page live in the mega menu row,
  the phone drawer and the footer. Article traffic arrives from search.
- The phone number is a `tel:` link in an LTR island, hidden below 1280 px
  where a call icon remains.
- Active page: a bar under the item. The header is one opaque line, 76 px.

Services mega menu (opens on click or keyboard; on fine pointers hover intent
also opens it):

```
| زیبایی              | جراحی و جایگزینی دندان | درمان و نگهداری      | سایر خدمات            |
| لمینت سرامیکی       | ایمپلنت دندان          | ترمیم دندان (VIP/CIP)| ارتودنسی              |
| کامپوزیت دندان      | اوردنچر                | روکش دندان           | دندانپزشکی کودکان     |
| بلیچینگ دندان       | جراحی دندان عقل و فک   | درمان ریشه           |                       |
| بستن دیاستم         | جراحی لثه              | جرم‌گیری              | [همهٔ خدمات]           |
| لیفت لثه            | کشیدن دندان            | اینله و آنله         |                       |
| طراحی لبخند         |                        |                      |                       |
|--------------------------------------------------------------------------------------|
| راهنمای بیمار   مقالات   درباره ما   درد شدید دارید؟                                 |
```

The menu opens under the header with a niche image per group. Money services
sit first in each column. Category titles link to category
pages.

Phone header: logo, call icon button (closed-hours sheet applies), menu
button. Phone drawer (full screen, focus trapped, Esc and close button, 48 px
rows, two levels max):

1. «رزرو نوبت» (primary) and «تماس با کلینیک» side by side
2. خدمات: three accordion groups, then ارتودنسی and دندانپزشکی کودکان as
   direct links, each with its niche image, then «همهٔ خدمات»
3. پزشکان، قبل و بعد، هزینه و پرداخت
4. راهنمای بیمار، مقالات، درباره ما، آدرس و ساعات
5. «درد شدید دارید؟» with the warning token
6. Theme toggle and socials

Phone sticky bar: «رزرو نوبت» | «تماس». Rules in
`docs/conversion.md` section 4.

## 3. Footer

```
| کلینیک دندانپزشکی سفید        | خدمات پرطرفدار      | کلینیک           | راهنما             |
| one-line description          | لمینت سرامیکی       | پزشکان           | راهنمای بیمار      |
| address                       | کامپوزیت دندان      | قبل و بعد        | اولین مراجعه       |
| phones (LTR)                  | ایمپلنت دندان       | هزینه و پرداخت   | مقالات             |
| hours                         | روکش دندان          | درباره ما        | درد شدید دارید؟    |
| مسیریابی: گوگل‌مپ، نشان،       | ترمیم دندان         | آدرس و ساعات     | حریم خصوصی         |
| بلد، ویز                      | همهٔ خدمات           |                  |                    |
|--------------------------------------------------------------------------------------------|
| socials        license number, technical supervisor        © {سال جاری} کلینیک دندانپزشکی سفید |
```

Phones: the address and hours block stays open; the other groups are
`<details>` disclosures.

## 4. Breadcrumbs

On every page except home, booking success and system pages; visible under
the header and mirrored in `BreadcrumbList` JSON-LD.

- Service: خانه / خدمات / {category} / {service}; standalone services skip
  the category.
- Dentist: خانه / پزشکان / {name}. Article: خانه / مقالات / {category} /
  {title}. Guide: خانه / راهنمای بیمار / {title}.
- Phones: only the parent link with a back chevron (mirrored in RTL).

## 5. Internal linking rules

| From | Must link to |
|---|---|
| Service | its category (breadcrumb), 2-3 related services, dentists who perform it, the pricing page, 2 related articles, cases of this service |
| Category | all its services, the pricing page, one guide |
| Dentist | services performed, articles authored or reviewed, cases |
| Article | one primary service (in the body and the end box), one guide, 2 related articles |
| Guide | the services it mentions, the articles that own the specific aftercare terms, booking |
| Pricing | the restoration page, the three money services, booking |
| Home | every category, the restoration page, dentists hub, cases, first-visit guide |

Anchor text is descriptive Persian («هزینه و شرایط لمینت سرامیکی»), never
«اینجا کلیک کنید». Phase 6 adds an admin check for at least two internal
links per article.

## 6. Templates and section order

The family codes are defined in `docs/design/DESIGN.md` section 6.

Rules checked for every template: one H1; one primary CTA per section; no
family more than twice; at most two consecutive image-and-text splits.

### T-home

| # | Section | Family | Job | CTA |
|---|---|---|---|---|
| 1 | Hero: positioning line, subtext (up to 20 words) and the one-field form beside the tooth in its niche | M | Promise and first action | «ثبت درخواست» |
| 2 | Four verified facts | B | Credibility in 3 seconds | none |
| 3 | The clinic's rooms: one wide photo that opens as it comes up, two under it | R | The real place first | link «آدرس و ساعات» |
| 4 | Services: the five groups as rows; the niche image changes with the row | C | Orientation | row links, «همهٔ خدمات» |
| 5 | The three restoration levels on one shelf | D | Signature differentiator | «رزرو نوبت» with the level |
| 6 | The digital method: scan, design, make, result (the sticky scene) | S | How the work is done | none |
| 7 | Before and after | E | Proof for cosmetic services | none until the cases page ships |
| 8 | Dentists | F | Faces | «همهٔ پزشکان» |
| 9 | Patient videos | H | Social proof | none |
| 10 | The first visit in steps | G | Remove fear | link «راهنمای اولین مراجعه» |
| 11 | Questions | I | Objections | sticky aside: call, WhatsApp |
| 12 | Booking on the green ground, one piece with the footer | J | Action | «ثبت درخواست» |

A section without published records renders nothing (6, 7, 8 and 9 until the
client sends them); the order of the rest stays. On the client preview
(`DEMO_CONTENT`, docs/deploy.md 2.3) sections 6 and 8 show labelled samples;
7 and 9 never do. Headings and intros live in the home page's `sections`
field; the steps and the questions are the page's `steps` and `faq` blocks.

### T-service (17 pages; T-service-tiers adds section 3)

| # | Section | Family | Notes |
|---|---|---|---|
| 1 | Hero: H1, one-sentence summary, real photo or case, CTAs | A | breadcrumb above; root canal and extraction add the quiet «درد شدید دارید؟» link |
| 2 | Fact row: sessions, duration, anesthesia, recovery, from-price | B | only filled facts render |
| 3 | Tiers comparison (restoration page only) | D | anchor `#سطح-ترمیم` |
| 4 | What it is, who it suits, who it does not, alternatives | K | table of contents beside the text from 1024 px; the page's cautions in one panel «پیش از درمان بدانید»; sources in a closed disclosure at the end |
| 5 | Treatment steps | G | |
| 6 | Cases of this service | E | hidden when none |
| 7 | Dentists who perform it | F | hidden when none |
| 8 | One testimonial | H | hidden when none |
| 9 | FAQ (5-8) with sticky aside | I | `FAQPage` schema |
| 10 | Related services and articles | C | 3 services, 2 articles; always renders (phase 6, H24): its pricing link stays when nothing is related; heading «خدمات و مقاله‌های مرتبط», «خدمات مرتبط», «مقاله‌های مرتبط» or, with neither, «هزینه و خدمات دیگر» |
| 11 | Booking block, service prefilled | J | |

### Other templates

| Template | Sections in order (family) |
|---|---|
| T-services-hub | hero with a clinic photo (A) > bento of 5 groups (C) > full list by group with icons (K) > FAQ (I) > booking (J) |
| T-category | compact hero (A) > its services (C) > short guide text (K) > FAQ (I) > booking (J) |
| T-dentists-hub | compact hero (A) > dentist grid (F) > how the team works and sterilization standards (K) > booking (J) |
| T-dentist | portrait split with name, specialty, council number (A) > fact row: degrees, years, memberships (B) > bio (K) > services performed (C) > cases (E) > articles authored or reviewed (K, list of up to 6, each with a role badge «نویسنده», «بازبین» or «نویسنده و بازبین») > booking with the dentist noted (J) |
| T-cases | compact hero with the consent line (A) > filter chips (`?service=`) > grid of compare sliders, each with a secondary-style «رزرو نوبت» link (E) > one primary booking block (J) |
| T-pricing | compact hero (A) > how pricing works (K) > restoration tiers summary (D; phase 5 decision G13: a radio per tier, none checked, one «رزرو نوبت» that carries the chosen tier) > insurers: the five featured by name under «همکاری با بیمه‌ها» (B; phase 5 decision G1 and freeze F31: no «سایر بیمه‌ها» or «طرف قرارداد» until gap 51 closes) > financing options when enabled (C) > FAQ (I) > booking (J) |
| T-guide-hub | compact hero (A) > guide list (C) > booking (J) |
| T-guide | reading column with TOC, reviewer box, sources (K) > booking (J) |
| T-emergency | focused task (L) in the order of `docs/conversion.md` section 7.1, ending with address and directions |
| T-about | space photo hero (A) > story beside two rooms (K) > verified facts (B) > team (F) > how we work, digital workflow (G) > testimonials (H) > booking (J) |
| T-address | hero with the call (A) > NAP, hours, directions beside a small photo of the entrance (B) > access notes and the static map (K) > booking form beside a photo, without a second address or map (J-form) |
| T-booking | form with trust aside: address, hours, insurers, privacy line (L) |
| T-booking-success | confirmation, callback line, save contact, directions, what to bring (L) |
| T-articles | compact hero > category chips > featured latest article (A) > article grid (C) > pagination. Phase 6 as built: the featured card sits below a compact hero and the chips; 12 articles a page; on page 1 of the hub the newest of those 12 is the featured card; categories, tags and later pages have no featured card |
| T-article | reading column with TOC, author and reviewer boxes, FAQ, sources (K) > primary service box > related articles (C) |
| T-legal | reading column (K) |
| T-system | 404, 500, 503: message, links to services, call button, «درد شدید دارید؟» on 404 |

## 7. Self-review

| Check | Result |
|---|---|
| Primary nav items | 5 (old site 7) |
| Menu depth | 2 levels (old site 3) |
| Call, WhatsApp, booking on phones | sticky bar, always within thumb reach |
| One H1 per template | yes |
| One primary CTA per section | yes; per-case gallery links use the secondary style |
| Home families | 11, none twice in a row; the booking form twice (hero and booking block), within the limit |
| Service template | 10 sections and 10 families; 11 with D on the restoration page |
| Sticky scene | one, on home (the digital method) |
| Every indexable URL has a keyword row | yes, see `docs/seo/keyword-map.md` |
