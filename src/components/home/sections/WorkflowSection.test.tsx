import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { WorkflowSection } from './WorkflowSection';

const items = [1, 2, 3, 4].map((n) => ({ title: `گام ${n}`, text: `خط ${n}` }));

function dom(list = items): HTMLElement {
  const root = document.createElement('div');
  root.innerHTML = renderToStaticMarkup(
    <WorkflowSection items={list} copy={{ heading: 'روش دیجیتال', intro: null }} />,
  );
  return root;
}

describe('the digital method', () => {
  it('WS1 renders nothing without the published block', () => {
    expect(renderToStaticMarkup(<WorkflowSection items={[]} copy={null} />)).toBe('');
  });

  it('WS2 is a complete list without scripts: every step with its title, line and own still', () => {
    const root = dom();
    const steps = [...root.querySelectorAll('ol > li[data-step]')];
    expect(steps.map((li) => li.querySelector('h3')?.textContent)).toEqual(
      items.map((item) => item.title),
    );
    const stills = steps.map((li) => li.querySelector('img')?.getAttribute('src'));
    expect(new Set(stills).size).toBe(4);
    for (const li of steps) expect(li.querySelector('img')?.getAttribute('loading')).toBe('lazy');
    // Its height is reserved for the scene; fewer steps make a plain list.
    expect(root.querySelector('section')!.classList).toContain('wf-scene');
    expect(dom(items.slice(1)).querySelector('section')!.classList).not.toContain('wf-scene');
    // The sticky stage is the script's to turn on, and its canvas waits hidden with a name.
    expect(root.querySelector('[data-live]')).toBeNull();
    const canvas = root.querySelector('canvas')!;
    expect(canvas.hasAttribute('hidden')).toBe(true);
    expect(canvas.getAttribute('aria-label')).toBeTruthy();
    expect(root.querySelector('[style]')).toBeNull();
  });

  it('WS3 a fifth step has no picture, so it is dropped', () => {
    const root = dom([...items, { title: 'پنجم', text: 'x' }]);
    expect(root.querySelectorAll('[data-step]')).toHaveLength(4);
    expect(root.textContent).not.toContain('پنجم');
  });
});
