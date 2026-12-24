import type { ReactNode } from 'react';

import { ButtonLink } from '@/components/ui/Button';
import { DirectionsLinks } from '@/components/ui/Contact';
import { TextLink } from '@/components/ui/TextLink';
import { t } from '@/i18n/fa';
import { getClinic } from '@/lib/data/globals';
import { formatNumberFa } from '@/lib/persianText';
import { formatPhoneFa, telHref } from '@/lib/phone';
import { whatsappHref } from '@/lib/whatsapp';

import { clinicVcardHref } from './vcard';

/**
 * Success items after the callback line (conversion.md 5.4): 4, the caller line with the vCard;
 * `full` puts them in order as the three things that happen next: the call, 5, what to bring, and 6,
 * the address with «مسیریابی», then the call fallback
 * «تماس با کلینیک» (freeze G9; through the closed-hours sheet) and WhatsApp once verified (F12).
 * Shared by the form's in-place success and the success page /رزرو-نوبت/ثبت-شد.
 */
export async function BookingSuccessExtras(props: { full: boolean }) {
  const clinic = await getClinic();
  const caller = clinic.reception.callerNumber;
  const landline = clinic.phones.landline;
  const whatsapp = whatsappHref(clinic.phones, t('booking.whatsappText'));
  const line = caller ? (
    <p className="text-small text-ink-muted">
      {t('booking.callerBefore')} <bdi dir="ltr">{formatPhoneFa(caller)}</bdi>{' '}
      {t('booking.callerAfter')}
    </p>
  ) : null;
  const save = (
    <ButtonLink
      variant="secondary"
      href={clinicVcardHref({
        name: clinic.nameFa,
        phones: [caller ?? '', landline, clinic.phones.mobile ?? ''],
        street: clinic.address.fullFa,
        city: clinic.address.city,
        site: `https://${clinic.domain}`,
      })}
      download="sefid-dental.vcf"
      track={{ event: 'save_contact', location: 'success' }}
      className="mt-1 justify-self-start"
    >
      {t('booking.saveContact')}
    </ButtonLink>
  );
  if (!props.full) {
    return (
      <>
        {line}
        {save}
      </>
    );
  }
  return (
    <>
      <ol className="steps mt-6 grid gap-8">
        <Step n={1} title={t('booking.next.call')}>
          {line}
          {save}
        </Step>
        <Step n={2} title={t('booking.bringHeading')}>
          <ul className="grid list-disc gap-1 ps-5 text-small text-ink-muted">
            {(['id', 'insurance', 'xray', 'meds'] as const).map((item) => (
              <li key={item}>{t(`booking.bring.${item}`)}</li>
            ))}
          </ul>
        </Step>
        <Step n={3} title={t('booking.next.come')}>
          <p className="text-small text-ink-muted">{clinic.address.fullFa}</p>
          <DirectionsLinks maps={clinic.maps} location="success" />
        </Step>
      </ol>
      <div className="mt-4 -ms-2 flex flex-wrap gap-x-4">
        <TextLink
          standalone
          href={telHref(landline)}
          data-call-sheet=""
          track={{ event: 'call_click', location: 'success' }}
        >
          {t('call.label')}
        </TextLink>
        {whatsapp ? (
          <TextLink
            standalone
            href={whatsapp}
            track={{ event: 'whatsapp_click', location: 'success' }}
          >
            {t('booking.whatsapp')}
          </TextLink>
        ) : null}
      </div>
    </>
  );
}

/** One thing that happens next, under its numeral on the oak path (`.steps`, globals.css). */
function Step(props: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4">
      <span
        aria-hidden="true"
        className="font-display text-[2.25rem] leading-none font-bold text-brand"
      >
        {formatNumberFa(props.n)}
      </span>
      <div className="grid content-start gap-1">
        <h3 className="text-body leading-[1.6] font-semibold">{props.title}</h3>
        {props.children}
      </div>
    </li>
  );
}
