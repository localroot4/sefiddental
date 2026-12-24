// The clinic's photos for the site, each a crop of a photo in content/photos/clinic at its focal
// point: the empty rooms, which every environment shows (public/photos, ratios and widths from
// src/lib/clinicPhotos.ts), and the two dentist portraits of the client preview
// (public/demo-photos, src/lib/demoPhotos.ts).
//   node scripts/clinic-photos.mjs
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';

import { CLINIC_PHOTOS } from '../src/lib/clinicPhotos.ts';
import { DEMO_WIDTHS } from '../src/lib/demoPhotos.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(root, 'content/photos/clinic');
const OUT = path.join(root, 'public/demo-photos');
const ROOMS_OUT = path.join(root, 'public/photos');

/** Portrait of src/lib/demoPhotos.ts → source file, focal point (0..1) and zoom. */
const DENTISTS = {
  'dentist-1': ['dr-woman.jpg', 0.5, 0.36, 1.5],
  'dentist-2': ['dr-man.jpg', 0.5, 0.33, 1.5],
};

/** Photo of src/lib/clinicPhotos.ts → source file, focal point and zoom. */
const ROOMS = {
  reception: ['reception.jpg', 0.5, 0.42],
  // The benches, the table and the plant only: above them a taped window and a camera, beside them a bin.
  lounge: ['lounge.jpg', 0.66, 0.7, 1.47],
  room: ['room-window.jpg', 0.5, 0.5],
  chair: ['room-chair.jpg', 0.5, 0.42],
  tray: ['instrument-tray.jpg', 0.6, 0.45, 1.15],
  // Between the flyers on the left wall and the shop on the right.
  entrance: ['entrance.jpg', 0.455, 0.41, 1.37],
};

/** Exposure of the photos taken against the window or in a dim room. */
const LIGHT = { room: 1.5, chair: 1.25, tray: 1.15 };

/** The largest `ratio` box around (fx, fy) inside the image, shrunk by `zoom`, kept inside. */
function cropBox(w, h, ratio, fx, fy, zoom = 1) {
  let cw = w;
  let ch = Math.round(w / ratio);
  if (ch > h) {
    ch = h;
    cw = Math.round(h * ratio);
  }
  cw = Math.round(cw / zoom);
  ch = Math.round(ch / zoom);
  const left = Math.min(w - cw, Math.max(0, Math.round(fx * w - cw / 2)));
  const top = Math.min(h - ch, Math.max(0, Math.round(fy * h - ch / 2)));
  return { left, top, width: cw, height: ch };
}

/** One crop at every width, as AVIF and WebP; `base` is the output path without the width. */
async function encode(base, ratio, widths, [file, ...focus], light = 1) {
  const input = path.join(SRC, file);
  const { width, height } = await sharp(input).metadata();
  const box = cropBox(width, height, ratio, ...focus);
  for (const w of widths) {
    const img = sharp(input).extract(box).resize({ width: w }).modulate({ brightness: light });
    await img.clone().avif({ quality: 55 }).toFile(`${base}${w}.avif`);
    await img.clone().webp({ quality: 78 }).toFile(`${base}${w}.webp`);
  }
  console.log(`${path.basename(base)} ${file} ${box.width}x${box.height}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  mkdirSync(OUT, { recursive: true });
  mkdirSync(ROOMS_OUT, { recursive: true });
  for (const [key, spec] of Object.entries(ROOMS)) {
    const { ratio, widths } = CLINIC_PHOTOS[key];
    await encode(path.join(ROOMS_OUT, `${key}-`), ratio[0] / ratio[1], widths, spec, LIGHT[key]);
  }
  for (const [key, spec] of Object.entries(DENTISTS)) {
    await encode(path.join(OUT, `${key}-p`), 4 / 5, DEMO_WIDTHS, spec);
  }
}
