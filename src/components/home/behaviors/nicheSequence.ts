import { draw, frameUrl, loadFrame, loadOrder, nearest, wantsFrames } from './frames';

/** The frame sets: how many frames, and where each step takes over from the one before it. */
const SETS = {
  // The digital method: the scan, the design and the making end here.
  seq: { count: 64, turns: [0.25, 0.48, 0.73] },
  // The implant: the screw is in, the post is on (design/renders/assembly.py, `pose`).
  assembly: { count: 48, turns: [0.41, 0.61] },
} as const;
type SetName = keyof typeof SETS;
/** The last frame comes a little before the end, so the result rests in view. */
const REST = 0.94;

export const stepAt = (progress: number, set: SetName = 'seq'): number =>
  SETS[set].turns.filter((turn) => progress >= turn).length;

/** How far the sticky stage has travelled through its section, 0 to 1. */
export const progressOf = (rect: { top: number; height: number }, viewport: number): number =>
  Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height - viewport)));

/**
 * The sticky scenes ([data-niche-sequence] names the frame set): `data-live` turns the list into
 * the sticky stage (`.wf` and `.asm` in globals.css). The stage follows the native scroll, never moves it: a frame loop that
 * runs only while the section is in view reads its place, marks the current step (`data-on`, and
 * `data-past` behind it), fills the oak line (`--wf`) and draws the frame of that place. The steps' own stills show until the
 * frames come and for good without them. Under reduced motion the list stays a list.
 */
export function setupNicheSequence(root: ParentNode, win: Window = window): () => void {
  if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const scenes = [...root.querySelectorAll<HTMLElement>('[data-niche-sequence]')].map((section) =>
    setupScene(section, win),
  );
  return () => scenes.forEach((stop) => stop());
}

function setupScene(section: HTMLElement, win: Window): () => void {
  const set = section.dataset.nicheSequence as SetName;
  const canvas = section.querySelector<HTMLCanvasElement>('[data-niche-canvas]');
  const steps = [...section.querySelectorAll<HTMLElement>('[data-step]')];
  if (!canvas || !SETS[set] || steps.length <= SETS[set].turns.length) return () => {};
  const { count } = SETS[set];
  section.setAttribute('data-live', '');

  const frames: Array<HTMLImageElement | undefined> = Array(count).fill(undefined);
  let stopped = false;
  let started = false;
  let inView = false;
  let raf = 0;
  /** Where the drawing is; it follows the scroll softly, and starts right at its place. */
  let at = -1;
  let shown: HTMLImageElement | null = null;

  const tick = () => {
    raf = 0;
    const to = progressOf(section.getBoundingClientRect(), win.innerHeight);
    at = at < 0 || Math.abs(to - at) < 0.0008 ? to : at + (to - at) * 0.16;
    const frame = nearest(frames, Math.round(Math.min(1, at / REST) * (count - 1)));
    if (frame && frame !== shown) {
      draw(canvas, frame);
      section.setAttribute('data-drawn', '');
      shown = frame;
    }
    const on = stepAt(at, set);
    section.setAttribute('data-at', String(on));
    steps.forEach((step, i) => {
      step.toggleAttribute('data-on', i === on);
      step.toggleAttribute('data-past', i < on);
    });
    section.style.setProperty('--wf', at.toFixed(4));
    if (inView) kick();
  };
  const kick = () => {
    raf ||= win.requestAnimationFrame(tick);
  };

  const load = () => {
    if (started || !wantsFrames(win)) return;
    started = true;
    const url = frameUrl(set, canvas.parentElement?.clientWidth ?? 0, win.devicePixelRatio);
    for (const i of loadOrder(count)) {
      loadFrame(url(i)).then(
        (img) => {
          if (!stopped) frames[i] = img;
        },
        () => {}, // The nearest loaded frame stands in for one that did not come.
      );
    }
  };
  const near = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        load();
        near.disconnect();
      }
    },
    { rootMargin: '100% 0px' },
  );
  const view = new IntersectionObserver((entries) => {
    inView = entries.at(-1)?.isIntersecting ?? false;
    if (inView) kick();
  });
  near.observe(section);
  view.observe(section);
  return () => {
    stopped = true;
    near.disconnect();
    view.disconnect();
    win.cancelAnimationFrame(raf);
    for (const name of ['data-live', 'data-drawn', 'data-at']) section.removeAttribute(name);
  };
}
