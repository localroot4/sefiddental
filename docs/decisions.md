# Decisions

Product and design decisions of the owner and the reasons, newest first.
Earlier decisions: `docs/brief.md` section 8. When two entries disagree, the
newer one wins.

| Date | Decision | Why |
|---|---|---|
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
