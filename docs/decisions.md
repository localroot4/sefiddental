# Decisions

Product and design decisions of the owner and the reasons, newest first.
Earlier decisions: `docs/brief.md` section 8. When two entries disagree, the
newer one wins.

| Date | Decision | Why |
|---|---|---|
| 2026-12-23 | The clinic's real rooms come right under the promise on the home page, before any service | The owner asked for a more real site, at the level of a large clinic; the place itself is the strongest proof |
| 2026-12-23 | Every object in a niche stands on a brass pin, in a niche with a hidden warm light; each service has an image of its own treatment | Floating teeth looked unreal, and one image for several services said nothing true about them |
| 2026-12-23 | All checks run locally before a push; GitHub CI is only the gate of a deploy | The owner does not want to depend on GitHub to test |
| 2026-12-23 | The search titles of home, «آدرس», «خدمات», «خدمات/زیبایی» and «رزرو نوبت» name the place: «خانی‌آباد نو» or «جنوب تهران» (`docs/seo/keyword-map.md`) | People search for a dentist by area; the old titles of four of these pages named no place, and home named only «جنوب تهران» |
| 2026-12-23 | The whole site and the admin get the «طاقچه» design: a lit green niche with an oak ledge for everything that matters (`docs/design/DESIGN.md`) | The owner did not like the scroll story and the layout of the old site at all, and asked for something clean, striking and correct in every detail |
| 2026-12-23 | The scroll story is removed with its code: the flying logo, the intro, the smile band, the footer game, the light-mode notice, WebGL, GSAP, Lenis and the device tiers. Replaces brief decisions 7, 8, 16, 19, 20 and 22 | The empty spaces, the stepped layout and the clutter all came from it; patching it had failed for several rounds |
| 2026-12-23 | One sticky scene stays: the digital method, where the tooth changes with each step | The owner liked the tooth's changing states in that section and missed them when they were gone |
| 2026-12-23 | Images are rendered once in Blender and shipped as files; no 3D runs in the visitor's browser | Same look on every device, a much smaller page |
| 2026-12-23 | Before/after and patient videos show only with real, published content; their samples left the preview | Invented proof harms trust |
| 2026-12-23 | The phone bottom bar has two actions: «رزرو نوبت» and «تماس» | Two clear choices; WhatsApp is hidden anyway until its number is verified |
| 2026-12-23 | Sources sit in a closed disclosure and warnings in one panel | They must be there, but not in the way of reading |
| 2026-12-23 | Admin: a side menu that stays open, a bottom bar on phones, a «امروز» page built around the call list | The receptionist's work is calling people back in time |
| 2026-12-23 | The database does not change. `introEnabled`, `heroMarkRelief` and `qualityTierOverride` are only hidden in the admin | The previous version can be deployed again at any time (commit `5d34201`) |
| 2026-12-23 | `sefiddental.ir` is not touched; the new site lives on `new.sefiddental.ir` until the owner says otherwise | The live site has visitors |
| 2026-12-24 | The unused cPanel package is gone; the VPS is the only way to host | Two ways to deploy meant two sets of scripts to keep right, and no host in Iran met the app's needs |
| 2026-12-24 | The database is copied off the server every day and a copy is restored as a test every month | A backup on the same server is lost with it; a backup never restored is a guess |
| 2026-12-24 | Next.js 16.5.3 and Payload 3.97.0 | Security fixes. The one migration renames a foreign key, so the older release still runs on the database |
| 2026-12-24 | The body of an article shows a video as its poster and its written summary, without a player | A video plays only with Persian captions (WCAG 1.2.2), and the block has no captions file |
| 2026-12-24 | A deploy of the preview does not wait for GitHub CI; a deploy of the live site still does | The owner wants faster work; every check runs locally before the push, and a release that fails its health check is switched back |
| 2026-12-24 | More motion that tells something: the implant is put together by the scroll, the clinic photo opens out of an arch, the header shows the reading place, the theme opens from its button | The owner asked for a very creative site for a large clinic, above all in motion and in the 3D scroll of the home page |
| 2026-12-24 | Every page has its own picture: no clinic photo is the hero of two pages, and each restoration level has its own model | The same photo on page after page, and three levels that looked the same, made the site feel small |
| 2026-12-24 | The footer links a hub only once it has something published, like the header | A visitor who follows a link must find something |
| 2026-12-24 | Nobody creates or deletes a page record in the panel; the seed owns the keys | Each page has a fixed key. A new record could never take one, and a deleted one could not come back from the panel |
| 2026-12-24 | The server opens its three main pages itself right after a start | The first visitor after a deploy waited up to nine seconds; now the wait is over before anyone comes |
