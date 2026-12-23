// Copies generated public assets from their single sources; runs before `dev` and `build`.
// Outputs are gitignored: design/ stays the one source of brand files and fonts.
//   design/brand/*                         -> public/brand/
//   design/brand/og/*.png                  -> public/brand/og/ (share cards, scripts/og-cards.mjs)
//   design/fonts/*                         -> public/fonts/  (static 503 and 410 pages; next/font
//                                             reads the same copies: no brackets in their URLs)
//   src/lib/system-pages/staticPage.ts     -> public/maintenance.html (platform serves it when Node is down)
//                                             and public/brand/lockup.svg (the header logo sprite)
//   src/components/ui/icons.ts             -> public/brand/icons.svg (Phosphor and brand-mark sprite)
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = path.join(root, 'public');
const from = (...p) => path.join(root, ...p);

const copies = [
  ...[
    'favicon.svg',
    'favicon-32.png',
    'favicon-192.png',
    'favicon-512.png',
    'apple-touch-icon.png',
    'logo-mark.svg',
  ].map((name) => [from('design', 'brand', name), path.join(pub, 'brand', name)]),
  [
    from('design', 'fonts', 'Vazirmatn[wght].woff2'),
    path.join(pub, 'fonts', 'Vazirmatn-wght.woff2'),
  ],
  [from('design', 'fonts', 'Estedad[wght].woff2'), path.join(pub, 'fonts', 'Estedad-wght.woff2')],
];

for (const [src, dest] of copies) {
  if (!existsSync(src)) {
    console.error(`sync-public-assets: missing source ${path.relative(root, src)}`);
    process.exit(1);
  }
  mkdirSync(path.dirname(dest), { recursive: true });
  copyFileSync(src, dest);
}

// /favicon.ico for clients that ask for it without reading the icon links (feed readers, some
// browsers on non-HTML responses): the 32 px PNG in an ICO container (PNG entries are valid ICO).
const png = readFileSync(from('design', 'brand', 'favicon-32.png'));
const ico = Buffer.alloc(22);
ico.writeUInt16LE(1, 2); // type: icon
ico.writeUInt16LE(1, 4); // one image
ico.writeUInt8(32, 6); // width
ico.writeUInt8(32, 7); // height
ico.writeUInt16LE(1, 10); // color planes
ico.writeUInt16LE(32, 12); // bits per pixel
ico.writeUInt32LE(png.length, 14);
ico.writeUInt32LE(ico.length, 18); // image offset
writeFileSync(path.join(pub, 'favicon.ico'), Buffer.concat([ico, png]));

// Share cards per page type (H14): the whole folder, so a removed card leaves no stale file.
const cardsOut = path.join(pub, 'brand', 'og');
rmSync(cardsOut, { recursive: true, force: true });
cpSync(from('design', 'brand', 'og'), cardsOut, { recursive: true });
const cards = readdirSync(cardsOut).length;

// The static page module uses only erasable TypeScript, so Node 22 imports it directly.
const staticPage = from('src', 'lib', 'system-pages', 'staticPage.ts');
let maintenance = 'skipped (src/lib/system-pages/staticPage.ts not present yet)';
if (existsSync(staticPage)) {
  const { renderStaticSystemPage, LOCKUP_SPRITE } = await import(pathToFileURL(staticPage).href);
  writeFileSync(path.join(pub, 'maintenance.html'), renderStaticSystemPage('maintenance'));
  writeFileSync(path.join(pub, 'brand', 'lockup.svg'), LOCKUP_SPRITE);
  maintenance = 'written';
}

// Icon sprite (freeze F2): only the names in src/components/ui/icons.ts, whose committed hash
// is the cache-busting query of every <use>; a stale hash fails here instead of in a browser.
const ui = (name) => pathToFileURL(from('src', 'components', 'ui', name)).href;
const { ICONS, ICON_SPRITE_HASH } = await import(ui('icons.ts'));
const { buildIconSprite, iconSourceFile } = await import(ui('iconSprite.ts'));
// Resolved through the package's exports map, wherever npm placed it.
const phosphorAssets = path.resolve(
  fileURLToPath(import.meta.resolve('@phosphor-icons/core/regular/x.svg')),
  '../..',
);
const sprite = buildIconSprite(ICONS, (source) =>
  readFileSync(path.resolve(root, iconSourceFile(source, phosphorAssets)), 'utf8'),
);
if (sprite.hash !== ICON_SPRITE_HASH) {
  console.error(
    `sync-public-assets: the icon sprite hashes to ${sprite.hash}, but ICON_SPRITE_HASH in src/components/ui/icons.ts is ${ICON_SPRITE_HASH}. Set it to ${sprite.hash}.`,
  );
  process.exit(1);
}
writeFileSync(path.join(pub, 'brand', 'icons.svg'), sprite.svg);

console.log(
  `sync-public-assets: ${copies.length} brand and font files, ${cards} share cards, favicon.ico, brand/icons.svg (${Object.keys(ICONS).length} icons); maintenance.html and brand/lockup.svg ${maintenance}`,
);
