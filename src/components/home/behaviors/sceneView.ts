import { track } from '@/lib/track/track';

/** Sends `scene_view` once for each [data-scene] section that reaches the middle of the screen. */
export function setupSceneView(root: ParentNode): () => void {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        track('scene_view', { location: (entry.target as HTMLElement).dataset.scene ?? 'other' });
      }
    },
    { rootMargin: '0px 0px -50% 0px' },
  );
  root.querySelectorAll('[data-scene]').forEach((scene) => observer.observe(scene));
  return () => observer.disconnect();
}
