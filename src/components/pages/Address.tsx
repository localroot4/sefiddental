import type { ReactNode } from 'react';

import { JsonLd } from '@/components/seo/JsonLd';
import { ButtonLink } from '@/components/ui/Button';
import { ClinicPhoto } from '@/components/ui/ClinicPhoto';
import { DirectionsLinks, PhoneNumber } from '@/components/ui/Contact';
import { hoursBadgeLabels, HoursTable } from '@/components/ui/Hours';
import { HoursBadge } from '@/components/ui/HoursBadge';
import { Icon } from '@/components/ui/Icon';
import { Band, heroTitleSize, PageHero, SoftFoot } from '@/components/ui/Layout';
import { Breadcrumbs } from '@/components/ui/Navigation';
import { Picture } from '@/components/ui/Picture';
import { TextLink } from '@/components/ui/TextLink';
import { t } from '@/i18n/fa';
import { toClinicHours } from '@/lib/data/clinicHours';
import { getClinic } from '@/lib/data/globals';
import { PAGE_PATHS } from '@/lib/paths';
import { hoursTableNote, type HoursStateName } from '@/lib/hoursState';
import { telHref } from '@/lib/phone';
import { whatsappHref } from '@/lib/whatsapp';
import { paragraphs } from '@/components/services/view';
import { breadcrumbNode, jsonLdGraph } from '@/lib/seo/jsonld';
import type { Page } from '@/payload-types';

import { LiveHours } from './LiveHours';
import { HeroMedia, PageBooking } from './parts';
import { mediaOf, telegramHref } from './view';

/** Every HoursBadge, rendered here so the LiveHours island imports no labels or icon code (F2). */
function hoursBadges(): Record<HoursStateName | 'pending', ReactNode> {
  const labels = hoursBadgeLabels();
  const icon = <Icon name="clock" size="sm" />;
  const states = [null, ...(Object.keys(labels) as HoursStateName[])];
  return Object.fromEntries(
    states.map((state) => [
      state ?? 'pending',
      <HoursBadge key={state} state={state} labels={labels} icon={icon} />,
    ]),
  ) as Record<HoursStateName | 'pending', ReactNode>;
}

/**
 * T-address (docs/ia.md): the reception beside the call (A); the address with its directions, the
 * phones and the hours with today's live state (B) beside a small photo of the entrance, under the
 * clinic's contact headline, an H2 and never a second H1 (templates C13); the access notes and the
 * static map once the clinic has them (K); the booking form without a second address (J-form). Phones are LTR islands; WhatsApp and
 * Telegram wait for the verified number (F12).
 */
export async function Address({ page }: { page: Page }) {
  const clinic = await getClinic();
  const { address, phones } = clinic;
  const hours = toClinicHours(clinic);
  const crumbs = [
    { label: t('pages.crumb.home'), href: '/' },
    { label: page.title, href: PAGE_PATHS.address },
  ];
  const whatsapp = whatsappHref(phones);
  const telegram = telegramHref(phones);
  const access = paragraphs(address.accessNotes);
  const map = mediaOf(clinic.maps?.staticMap);
  return (
    <div data-page-type="address">
      <PageHero
        titleSize={heroTitleSize(page.title)}
        breadcrumbs={<Breadcrumbs items={crumbs} />}
        title={page.title}
        summary={page.lead ?? undefined}
        actions={
          <>
            <ButtonLink
              size="lg"
              href={telHref(phones.landline)}
              iconStart={<Icon name="phone" size="sm" />}
              track={{ event: 'call_click', location: 'hero' }}
              data-call-sheet=""
            >
              {t('call.label')}
            </ButtonLink>
            {whatsapp ? (
              <ButtonLink
                variant="secondary"
                size="lg"
                href={whatsapp}
                iconStart={<Icon name="whatsapp" size="sm" />}
                track={{ event: 'whatsapp_click', location: 'hero' }}
              >
                {t('pages.whatsapp')}
              </ButtonLink>
            ) : null}
          </>
        }
        media={<HeroMedia media={page.heroMedia} photo="reception" />}
      />
      <Band id="contact" family="B" title={clinic.contactHeadline ?? undefined}>
        <div className="grid gap-12 md:grid-cols-[minmax(0,1fr)_16rem] lg:gap-16 xl:gap-24">
          <dl className="grid content-start gap-8 lg:grid-cols-2 lg:gap-x-16">
            <div className="grid content-start gap-2">
              <dt className="text-small font-semibold text-ink-muted">
                {t('pages.address.address')}
              </dt>
              <dd className="text-body-lg">{address.fullFa}</dd>
              <dd>
                <DirectionsLinks maps={clinic.maps} location="hero" />
              </dd>
            </div>
            <div className="grid content-start gap-2">
              <dt className="text-small font-semibold text-ink-muted">
                {t('pages.address.phones')}
              </dt>
              {(
                [
                  [t('pages.address.landline'), phones.landline],
                  [t('pages.address.mobile'), phones.mobile],
                ] as const
              ).map(([label, phone]) =>
                phone ? (
                  <dd
                    key={label}
                    className="flex items-center justify-between gap-4 text-ink-muted"
                  >
                    {label}
                    <PhoneNumber
                      e164={phone}
                      link
                      standalone
                      track={{ event: 'call_click', location: 'page' }}
                      className="-me-2 text-body-lg"
                    />
                  </dd>
                ) : null,
              )}
              {telegram ? (
                <dd>
                  <TextLink standalone href={telegram} className="-ms-2">
                    {t('pages.telegram')}
                  </TextLink>
                </dd>
              ) : null}
            </div>
            <div className="grid content-start gap-2 lg:col-start-2 lg:row-span-2 lg:row-start-1">
              <dt className="text-small font-semibold text-ink-muted">
                {t('pages.address.hours')}
              </dt>
              <dd>
                <HoursTable
                  hours={hours}
                  status={<LiveHours badges={hoursBadges()} />}
                  note={hoursTableNote(hours)}
                />
              </dd>
            </div>
          </dl>
          <figure className="grid grid-cols-[9rem_minmax(0,1fr)] items-end gap-4 md:block">
            <div>
              <ClinicPhoto
                photo="entrance"
                sizes="(min-width: 744px) 16rem, 9rem"
                className="w-full rounded-card"
              />
            </div>
            <figcaption className="text-small text-ink-muted md:mt-3">
              {t('pages.address.entrance')}
            </figcaption>
          </figure>
        </div>
      </Band>
      {access.length || map ? (
        <Band id="access" family="K" title={t('pages.address.access')} tone="soft" split>
          <div className="grid gap-8">
            {access.length ? (
              <div className="grid max-w-measure gap-4 text-body-lg">
                {access.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            ) : null}
            {map ? (
              <div className="relative aspect-[4/3] overflow-hidden rounded-card">
                <Picture media={map} sizes="(min-width: 1024px) 50rem, 100vw" />
              </div>
            ) : null}
          </div>
        </Band>
      ) : null}
      {access.length || map ? <SoftFoot /> : null}
      <PageBooking clinic={clinic} map={false} photo="room" />
      <JsonLd
        data={jsonLdGraph(breadcrumbNode(crumbs.map((c) => ({ name: c.label, path: c.href }))))}
      />
    </div>
  );
}
