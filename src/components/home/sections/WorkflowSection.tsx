import { cx } from '@/components/ui/cx';
import { ltr } from '@/components/ui/ltr';
import { Niche, type NicheName } from '@/components/ui/Niche';
import { t } from '@/i18n/fa';
import { formatNumberFa } from '@/lib/persianText';
import type { Page } from '@/payload-types';

import type { Copy } from './HomeSection';

type WorkflowBlock = Extract<NonNullable<Page['blocks']>[number], { blockType: 'workflow' }>;

/** One step of the home page's `workflow` block, as Payload generates it. */
export type WorkflowItem = NonNullable<WorkflowBlock['items']>[number];

const STEPS: readonly NicheName[] = ['step1', 'step2', 'step3', 'step4'];

/**
 * The digital method (family G), the page's one sticky scene: scan, design, making, result. The
 * list is complete server HTML, each step with its own still. Where scripts run and motion is
 * welcome, CSS (`.wf`, globals.css) lays the steps over each other in a sticky stage, and
 * nicheSequence.ts marks the current one and draws the frames between the stills; without
 * scripts, under reduced motion and in print it stays a list. The step photos of the block are
 * not shown here: the tooth itself is the picture.
 */
export function WorkflowSection(props: {
  items: Array<Pick<WorkflowItem, 'title' | 'text'>>;
  copy: Copy;
}) {
  const items = props.items.slice(0, STEPS.length);
  if (items.length === 0) return null;
  return (
    <div data-scene="workflow" data-home-section="workflow" data-family="G">
      <section
        data-tone="deep"
        data-niche-sequence="seq"
        aria-labelledby={props.copy ? 'home-workflow-title' : undefined}
        className={cx('wf bg-deeper', items.length === STEPS.length && 'wf-scene')}
      >
        <div className="wf-stage mx-auto w-full max-w-content px-gutter">
          {props.copy ? (
            <h2
              id="home-workflow-title"
              className="wf-head font-display text-heading font-bold text-ink-muted"
            >
              {ltr(props.copy.heading)}
            </h2>
          ) : null}
          <span aria-hidden="true" className="wf-track" />
          <span aria-hidden="true" className="wf-rail">
            {items.map((item, i) => (
              <span key={i}>{ltr(item.title)}</span>
            ))}
          </span>
          <ol className="wf-list">
            {items.map((item, i) => (
              <li key={i} data-step="" data-on={i === 0 ? '' : undefined}>
                <div className="wf-text">
                  <span aria-hidden="true" className="wf-number font-display text-oak">
                    {formatNumberFa(i + 1)}
                  </span>
                  <h3 className="font-display text-display-1 font-bold">{ltr(item.title)}</h3>
                  <p className="max-w-[38ch] text-body-lg text-ink-muted">{ltr(item.text)}</p>
                </div>
                <Niche
                  name={STEPS[i] as NicheName}
                  sizes="(min-width: 1024px) 37rem, (min-width: 744px) 45vw, 24rem"
                  className="wf-still"
                />
              </li>
            ))}
          </ol>
          <canvas
            data-niche-canvas=""
            role="img"
            aria-label={t('home.workflow.label')}
            hidden
            className="wf-canvas rounded-niche"
          />
        </div>
      </section>
    </div>
  );
}
