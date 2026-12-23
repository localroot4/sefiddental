import type { ReactNode } from 'react';

import { Section, SectionHeader } from '@/components/ui/Layout';
import { ltr } from '@/components/ui/ltr';
import type { Media } from '@/payload-types';

export type Copy = { heading: string; intro: string | null } | null;

export const media = (value: number | Media | null | undefined): Media | null =>
  typeof value === 'object' && value !== null ? value : null;

/**
 * One home section: its scene id for the `scene_view` event (homeEvents.ts), its place in the
 * T-home order and its layout family, which the e2e checks read. `beside` puts the heading and
 * that node in a column at the start side, sticky from 1024 px.
 */
export function HomeSection(props: {
  scene?: string;
  section: string;
  family: string;
  copy: Copy;
  action?: ReactNode;
  tone?: 'plain' | 'raised' | 'soft';
  beside?: ReactNode;
  children: ReactNode;
}) {
  const id = `home-${props.section}-title`;
  const header = props.copy ? (
    <SectionHeader
      id={id}
      title={ltr(props.copy.heading)}
      lead={props.copy.intro ? ltr(props.copy.intro) : undefined}
      action={props.action}
      className={props.beside ? 'mb-6 md:mb-6' : undefined}
    />
  ) : null;
  return (
    <div data-scene={props.scene} data-home-section={props.section} data-family={props.family}>
      <Section labelledBy={props.copy ? id : undefined} tone={props.tone}>
        {props.beside ? (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,.7fr)_minmax(0,1.3fr)] lg:gap-16 xl:gap-24">
            <div className="lg:sticky lg:top-[calc(var(--nav-h)+var(--space-8))] lg:self-start">
              {header}
              {props.beside}
            </div>
            <div className="min-w-0">{props.children}</div>
          </div>
        ) : (
          <>
            {header}
            {props.children}
          </>
        )}
      </Section>
    </div>
  );
}
