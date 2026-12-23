# Photos of the client preview

Two dentist portraits, cropped from the clinic's own photos (taken at the
clinic, sent by the owner on 2026-11-13, originals in `content/photos/clinic/`).
They stand on the demo dentists of the client preview (`DEMO_CONTENT`,
`src/lib/demoPhotos.ts`). The live site never shows these files: it refuses
`DEMO_CONTENT`, and a dentist's portrait is published through the admin.

Encoded by `node scripts/clinic-photos.mjs` at the focal points given there.
