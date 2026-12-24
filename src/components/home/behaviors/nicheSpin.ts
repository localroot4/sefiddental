import { draw, frameUrl, loadFrame, loadOrder, wantsFrames } from './frames';

const FRAMES = 48;
/** Pixels of a drag per frame: about 430 px for the whole turn. */
const PX_PER_FRAME = 9;
/** Pixels of page scroll per frame: the hero leaves the screen in about a third of a turn. */
const SCROLL_PX_PER_FRAME = 48;

const wrap = (i: number) => ((Math.round(i) % FRAMES) + FRAMES) % FRAMES;

/**
 * The hero tooth ([data-niche-spin]): once every turntable frame is there it turns a little by
 * itself, then turns with the page scroll, follows a drag and coasts to a stop. A fine pointer
 * moves the light. Without the
 * frames (reduced motion, data saver, an error) the still image stays as it is.
 */
export function setupNicheSpin(root: ParentNode, win: Window = window): () => void {
  const box = root.querySelector<HTMLElement>('[data-niche-spin]');
  const canvas = box?.querySelector<HTMLCanvasElement>('[data-niche-canvas]');
  if (!box || !canvas) return () => {};
  const light = box.querySelector<HTMLElement>('[data-niche-light]');
  const off = new AbortController();
  const { signal } = off;
  let frames: HTMLImageElement[] = [];
  let angle = 0;
  let speed = 0;
  let grab: { id: number; x: number; angle: number; moved: number } | null = null;
  let raf = 0;
  let shown = -1;
  let inView = false;
  let top = 0;

  const step = () => {
    raf = 0;
    if (inView) {
      const now = box.getBoundingClientRect().top;
      if (!grab) angle += (top - now) / SCROLL_PX_PER_FRAME;
      top = now;
    }
    if (!grab) {
      angle += speed;
      speed *= 0.94;
    }
    const i = wrap(angle);
    const frame = frames[i];
    if (frame && i !== shown) {
      draw(canvas, frame);
      shown = i;
    }
    if (inView || (!grab && Math.abs(speed) > 0.02)) kick();
  };
  const kick = () => {
    raf ||= win.requestAnimationFrame(step);
  };

  box.addEventListener(
    'pointermove',
    (event) => {
      if (light && event.pointerType === 'mouse') {
        const rect = light.getBoundingClientRect();
        light.style.setProperty('--x', `${((event.clientX - rect.left) / rect.width) * 100}%`);
        light.style.setProperty('--y', `${((event.clientY - rect.top) / rect.height) * 100}%`);
      }
      if (!grab || grab.id !== event.pointerId) return;
      const before = angle;
      angle = grab.angle + (event.clientX - grab.x) / PX_PER_FRAME;
      speed = (angle - before) * 0.8;
      grab.moved = event.timeStamp;
      kick();
    },
    { signal },
  );
  box.addEventListener(
    'pointerdown',
    (event) => {
      if (!frames.length || event.button !== 0 || grab) return;
      grab = { id: event.pointerId, x: event.clientX, angle, moved: event.timeStamp };
      speed = 0;
      box.setPointerCapture(event.pointerId);
    },
    { signal },
  );
  const release = (event: PointerEvent) => {
    if (!grab || grab.id !== event.pointerId) return;
    // Held still before it was let go: it stays where it is.
    if (event.timeStamp - grab.moved > 80) speed = 0;
    grab = null;
    kick();
  };
  box.addEventListener('pointerup', release, { signal });
  box.addEventListener('pointercancel', release, { signal });

  const view = new IntersectionObserver((entries) => {
    inView = entries.at(-1)?.isIntersecting ?? false;
    top = box.getBoundingClientRect().top;
    if (inView) kick();
  });
  const load = async () => {
    if (signal.aborted) return;
    const url = frameUrl('turn', box.clientWidth, win.devicePixelRatio);
    const loaded: HTMLImageElement[] = [];
    try {
      await Promise.all(
        loadOrder(FRAMES).map(async (i) => {
          loaded[i] = await loadFrame(url(i));
        }),
      );
    } catch {
      return; // A turn with a hole would jump: the still stays.
    }
    if (signal.aborted) return;
    frames = loaded;
    box.setAttribute('data-ready', '');
    view.observe(box);
    speed = 0.55;
    kick();
  };
  // After the page's own work, so the frames never compete with the first view.
  let timer = 0;
  const soon = () => {
    timer = win.setTimeout(() => void load(), 900);
  };
  if (wantsFrames(win)) {
    if (win.document.readyState === 'complete') soon();
    else win.addEventListener('load', soon, { once: true, signal });
  }
  return () => {
    off.abort();
    view.disconnect();
    win.clearTimeout(timer);
    win.cancelAnimationFrame(raf);
  };
}
