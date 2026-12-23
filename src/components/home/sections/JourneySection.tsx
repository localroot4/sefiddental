import { NumberedSteps } from '@/components/ui/Content';
import { TextLink } from '@/components/ui/TextLink';
import { t } from '@/i18n/fa';

import { HomeSection, type Copy } from './HomeSection';

/** The first visit in order (family G-static) and its guide once that is published. */
export function JourneySection(props: {
  steps: Array<{ title: string; text: string }>;
  guidePath: string | null;
  copy: Copy;
}) {
  if (props.steps.length === 0) return null;
  return (
    <HomeSection section="journey" family="G" copy={props.copy} tone="soft">
      <NumberedSteps items={props.steps} />
      {props.guidePath ? (
        <TextLink standalone href={props.guidePath} className="mt-6 -ms-2">
          {t('home.journey.guide')}
        </TextLink>
      ) : null}
    </HomeSection>
  );
}
