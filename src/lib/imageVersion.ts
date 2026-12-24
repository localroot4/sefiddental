/**
 * The version of public/niche and public/photos, in every address of them but
 * those of the self-contained system pages (a week in the cache). Browsers keep these
 * images for a year, so a changed image needs a new address; imageVersion.test.ts fails until
 * this is the hash of the files and says what to write. globals.css holds the same value.
 */
export const IMAGE_VERSION = '?v=79b59dca';
