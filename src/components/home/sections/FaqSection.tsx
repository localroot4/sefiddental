import { ButtonLink } from '@/components/ui/Button';
import { FaqList } from '@/components/ui/Content';
import { Icon } from '@/components/ui/Icon';
import { TextLink } from '@/components/ui/TextLink';
import { EMERGENCY_PATH, t } from '@/i18n/fa';
import { telHref } from '@/lib/phone';

import { HomeSection, type Copy } from './HomeSection';

/**
 * The questions (family I): the heading with the call and WhatsApp stays beside the list from
 * 1024 px. The emergency answer links the emergency page (conversion.md 3: home reaches it
 * through the FAQ).
 */
export function FaqSection(props: {
  faqs: Array<{ question: string; answer: string }>;
  copy: Copy;
  phone: string;
  whatsapp: string | null;
}) {
  if (props.faqs.length === 0) return null;
  const urgent = props.faqs.findIndex((f) => f.question.includes('درد شدید'));
  const items = props.faqs.map((faq, i) => ({
    question: faq.question,
    open: i === 0,
    answer:
      i === urgent ? (
        <>
          {faq.answer}{' '}
          <TextLink href={EMERGENCY_PATH} className="whitespace-nowrap">
            {t('urgent.label')}
          </TextLink>
        </>
      ) : (
        faq.answer
      ),
  }));
  return (
    <HomeSection
      section="faq"
      family="I"
      copy={props.copy}
      beside={
        <div className="flex flex-wrap gap-3">
          <ButtonLink
            variant="secondary"
            href={telHref(props.phone)}
            track={{ event: 'call_click', location: 'aside' }}
            data-call-sheet=""
            iconStart={<Icon name="phone" size="sm" />}
          >
            {t('call.label')}
          </ButtonLink>
          {props.whatsapp ? (
            <ButtonLink
              variant="ghost"
              href={props.whatsapp}
              track={{ event: 'whatsapp_click', location: 'aside' }}
            >
              {t('booking.whatsapp')}
            </ButtonLink>
          ) : null}
        </div>
      }
    >
      <FaqList items={items} />
      {urgent < 0 ? (
        <TextLink href={EMERGENCY_PATH} standalone className="mt-4 -ms-2">
          {t('urgent.label')}
        </TextLink>
      ) : null}
    </HomeSection>
  );
}
