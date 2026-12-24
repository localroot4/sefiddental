import { IMAGE_VERSION } from '@/lib/imageVersion';

/** Frame sequences are for a visitor who takes motion and has the data for it. */
export function wantsFrames(win: Window): boolean {
  const net = (
    win.navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
  ).connection;
  return (
    !win.matchMedia('(prefers-reduced-motion: reduce)').matches &&
    !net?.saveData &&
    !/2g/.test(net?.effectiveType ?? '')
  );
}

/** The folder of the set (public/niche/<set>-480 or -800) that is sharp enough for the canvas box. */
export const frameUrl = (set: 'turn' | 'seq' | 'assembly', box: number, dpr: number) => {
  // Twice the density is as sharp as an eye needs on a moving picture.
  const width = box * Math.min(dpr, 2) > 600 ? 800 : 480;
  return (i: number) => `/niche/${set}-${width}/${String(i).padStart(3, '0')}.webp${IMAGE_VERSION}`;
};

/** Coarse first (every 8th, 4th, 2nd frame, then the rest), so a slow line soon has the whole arc. */
export function loadOrder(count: number): number[] {
  const rank = (i: number) => (i % 8 === 0 ? 0 : i % 4 === 0 ? 1 : i % 2 === 0 ? 2 : 3);
  return Array.from({ length: count }, (_, i) => i).sort((a, b) => rank(a) - rank(b) || a - b);
}

/** The loaded frame closest to `i`, or null while none is there. */
export function nearest<T>(frames: ReadonlyArray<T | undefined>, i: number): T | null {
  for (let d = 0; d < frames.length; d++) {
    const hit = frames[i - d] ?? frames[i + d];
    if (hit) return hit;
  }
  return null;
}

export async function loadFrame(url: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

export function draw(canvas: HTMLCanvasElement, img: HTMLImageElement): void {
  if (canvas.width !== img.naturalWidth) {
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
  }
  const ctx = canvas.getContext('2d');
  // A set on a clear ground: the frame before must not show through.
  ctx?.clearRect(0, 0, canvas.width, canvas.height);
  ctx?.drawImage(img, 0, 0);
  canvas.hidden = false;
}
