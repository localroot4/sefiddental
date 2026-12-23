import { ButtonLink } from '@/components/ui/Button';
import { FaqList } from '@/components/ui/Content';
import { cx } from '@/components/ui/cx';
import { Icon } from '@/components/ui/Icon';
import { Band, type Tone } from '@/components/ui/Layout';
import { ltr } from '@/components/ui/ltr';
import { t } from '@/i18n/fa';
import { telHref } from '@/lib/phone';
import type { Clinic } from '@/payload-types';

/**
 * FAQ (family I): native disclosures and, from 1024 px, booking, call and WhatsApp under the
 * heading beside them; under 1024 the sticky bar does that job. Hidden without questions.
 */
export function FaqBlock(props: {
  faqs: Array<{ question: string; answer: string }>;
  clinic: Clinic;
  whatsapp: string | null;
  booking: string;
  serviceKey?: string;
  tone?: Tone;
}) {
  if (props.faqs.length === 0) return null;
  return (
    <Band
      id="faq"
      family="I"
      title={t('services.faq.heading')}
      tone={props.tone}
      split
      beside={
        <div className="hidden gap-4 lg:grid">
          <p className="text-ink-muted">{t('services.faq.aside')}</p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink
              href={props.booking}
              track={{ event: 'booking_open', location: 'aside', serviceKey: props.serviceKey }}
              data-booking-cta=""
            >
              {t('services.book')}
            </ButtonLink>
            <ButtonLink
              variant="secondary"
              href={telHref(props.clinic.phones.landline)}
              track={{ event: 'call_click', location: 'aside', serviceKey: props.serviceKey }}
              data-call-sheet=""
            >
              {t('call.label')}
            </ButtonLink>
            {props.whatsapp ? (
              <ButtonLink
                variant="ghost"
                href={props.whatsapp}
                track={{ event: 'whatsapp_click', location: 'aside', serviceKey: props.serviceKey }}
              >
                {t('services.whatsapp')}
              </ButtonLink>
            ) : null}
          </div>
        </div>
      }
    >
      <FaqList
        items={props.faqs.map((faq) => ({
          // One flex item: the summary spreads its children apart.
          question: <span>{ltr(faq.question)}</span>,
          answer: ltr(faq.answer),
        }))}
      />
    </Band>
  );
}

/**
 * The callouts of a service text in one panel, the emergency warnings first and in bold, then what
 * to tell the dentist, so nobody has to find them between the paragraphs.
 */
export function Notes(props: { items: Array<{ tone?: string | null; text: string }> }) {
  if (props.items.length === 0) return null;
  const warns = (item: { tone?: string | null }) => item.tone === 'warning';
  const items = [...props.items.filter(warns), ...props.items.filter((item) => !warns(item))];
  return (
    <section
      aria-labelledby="notes-title"
      data-section="notes"
      className="grid gap-4 rounded-card border border-line bg-surface-raised p-6 md:p-8"
    >
      <h2 id="notes-title" className="font-display text-heading font-bold">
        {t('services.notes')}
      </h2>
      <ul className="grid gap-4">
        {items.map((item, i) => (
          <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
            <Icon
              name={warns(item) ? 'warning' : 'info'}
              className={cx('mt-[.2em]', warns(item) ? 'text-warning' : 'text-brand')}
            />
            <p className={cx('max-w-measure', warns(item) ? 'font-semibold' : 'text-ink-muted')}>
              {ltr(item.text)}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
