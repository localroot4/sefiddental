import { describe, expect, it } from 'vitest';

import { needsMedicalReview, Pages } from './Pages';

describe('pages medical review (V-REVIEWER, V-SOURCES, EM-S1)', () => {
  it('PG-MR1 guides always need it; the emergency page only once it has self-care blocks', () => {
    expect(needsMedicalReview({ key: 'guide-first-visit' })).toBe(true);
    expect(needsMedicalReview({ key: 'emergency', blocks: [] })).toBe(false);
    expect(needsMedicalReview({ key: 'emergency', blocks: [{ blockType: 'content' }] })).toBe(true);
    expect(needsMedicalReview({ key: 'about', blocks: [{ blockType: 'content' }] })).toBe(false);
  });
});

describe('pages access', () => {
  it('PG-AC1 nobody creates or deletes a page in the panel or over REST: the seed owns the keys', () => {
    for (const role of ['admin', 'editor']) {
      const req = { user: { id: 1, collection: 'users', role } };
      expect(Pages.access?.create?.({ req } as never), role).toBe(false);
      expect(Pages.access?.delete?.({ req } as never), role).toBe(false);
    }
    // The other rules of the preset stay.
    expect(Object.keys(Pages.access ?? {}).sort()).toEqual(
      ['create', 'delete', 'read', 'readVersions', 'update'].sort(),
    );
  });
});
