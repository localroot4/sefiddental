'use client';

import { useEffect } from 'react';

import { setupNicheSequence } from './behaviors/nicheSequence';
import { setupNicheSpin } from './behaviors/nicheSpin';
import { setupRails } from './behaviors/rail';
import { setupSceneView } from './behaviors/sceneView';
import { setupServiceIndex } from './behaviors/serviceIndex';

/**
 * The one behavior island of the home page: it renders nothing and drives the server HTML, which
 * is complete without it. No library: native scroll, pointer events and two canvases.
 */
export function HomeScripts(): null {
  useEffect(() => {
    const cleanups = [
      setupServiceIndex(document),
      setupRails(document),
      setupNicheSpin(document),
      setupNicheSequence(document),
      setupSceneView(document),
    ];
    return () => cleanups.forEach((cleanup) => cleanup());
  }, []);
  return null;
}
