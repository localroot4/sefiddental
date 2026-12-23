// The rendered niche set (all.sh) into public/niche: stills as AVIF and WebP in two widths, the
// two frame sets as WebP in two widths (a canvas draws them, and WebP decodes faster than AVIF).
//   node design/renders/encode.mjs [dir]      dir: the renders, default design/renders/out
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.resolve(process.argv[2] ?? path.join(here, 'out'));
const out = path.resolve(here, '../../public/niche');
const OBJECTS =
  'cosmetic implant care ortho child level1 level2 level3 smile gum denture shade wisdom crown canal scaling'.split(' ');
/** The frame of the workflow set each step rests on (NicheSequence STEPS). */
const STEP_FRAMES = [8, 23, 39, 63];
/** The oak sill is the hero render's foot, from this share of its height. */
const SILL_TOP = 0.944;

const still = async (input, name, widths) => {
  for (const width of widths) {
    const image = sharp(input).resize({ width });
    await image.clone().avif({ quality: 58 }).toFile(`${out}/${name}-${width}.avif`);
    await image.clone().webp({ quality: 80 }).toFile(`${out}/${name}-${width}.webp`);
  }
};
const frames = async (set) => {
  const files = readdirSync(path.join(src, set)).sort();
  for (const width of [480, 800]) {
    mkdirSync(`${out}/${set}-${width}`, { recursive: true });
    for (const file of files)
      await sharp(path.join(src, set, file))
        .resize({ width })
        .webp({ quality: width === 480 ? 68 : 70 })
        .toFile(`${out}/${set}-${width}/${path.parse(file).name}.webp`);
  }
  return files.map((file) => path.join(src, set, file));
};

const missing = ['n-hero.png', 'seq', 'turn', ...OBJECTS.map((name) => `o-${name}-big.png`)].filter(
  (name) => !existsSync(path.join(src, name)),
);
if (missing.length) throw new Error(`Not rendered yet: ${missing.join(', ')} (in ${src})`);
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const hero = path.join(src, 'n-hero.png');
const { width, height } = await sharp(hero).metadata();
const top = Math.round(height * SILL_TOP);
await still(hero, 'hero', [720, 1200]);
await sharp(hero)
  .extract({ left: 0, top, width, height: height - top })
  .resize({ width: 1400 })
  .webp({ quality: 82 })
  .toFile(`${out}/sill.webp`);
await Promise.all(
  OBJECTS.map((name) => still(path.join(src, `o-${name}-big.png`), name, [480, 960])),
);
const [seq] = await Promise.all([frames('seq'), frames('turn')]);
await Promise.all(STEP_FRAMES.map((frame, i) => still(seq[frame], `step${i + 1}`, [480, 800])));
