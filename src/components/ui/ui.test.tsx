import { readFileSync } from 'node:fs';
import path from 'node:path';

import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Media } from '@/payload-types';

import { Alert } from './Alert';
import { ArticleMeta, Reading, SourceList } from './Article';
import { Badge, Tag } from './Badge';
import { CardRail, DentistCard, IndexList } from './Cards';
import { DirectionsLinks, PhoneNumber } from './Contact';
import { Fact, FactsRow, FaqList, NumberedSteps } from './Content';
import { EmptyState, PLACEHOLDER_SURFACE, SuccessCheck } from './Feedback';
import { hoursBadgeLabels } from './Hours';
import { HoursBadge } from './HoursBadge';
import { Alternating, heroTitleSize, PageHero, Section, SectionHeader } from './Layout';
import { MediaFrame, MediaPlaceholder } from './Media';
import { Niche } from './Niche';
import { Picture } from './Picture';
import { TestimonialCard } from './Testimonial';
import { TierComparison } from './Tiers';

// mediaPath reads the environment; the media origin is not under test here. MediaPlaceholder
// reads DEMO_CONTENT (the client preview).
const env = vi.hoisted(() => ({ demoContent: false }));
vi.mock('@/lib/env', () => ({
  readEnv: () => ({ mediaPublicOrigin: undefined, demoContent: env.demoContent }),
}));
function preview(on: boolean): void {
  env.demoContent = on;
  vi.stubEnv('DEMO_CONTENT', on ? '1' : '');
}
afterEach(() => {
  preview(false);
  vi.unstubAllEnvs();
});

const media = (sizes: Media['sizes'], extra: Partial<Media> = {}): Media => ({
  id: 1,
  alt: 'اتاق درمان',
  url: '/api/media/file/a.jpg',
  width: 4000,
  height: 2667,
  updatedAt: '',
  createdAt: '',
  sizes,
  ...extra,
});

const size = (name: string, width: number, height: number) => ({
  url: `http://localhost:3000/api/media/file/${name}`,
  width,
  height,
});

const VIDEO = {
  src: '/v.mp4',
  title: 'ویدیوی بیمار',
  captions: { src: '/v.fa.vtt', srclang: 'fa', label: 'فارسی' },
} as const;

describe('ui components: content, media, cards', () => {
  it('UX1 no style attribute anywhere in server HTML (the public CSP blocks it)', () => {
    const html = renderToStaticMarkup(
      <>
        <Alert tone="danger" title="t">
          b
        </Alert>
        <Badge tone="oak">b</Badge>
        <Tag href="/x">t</Tag>
        <IndexList items={[{ key: 'a', href: '/x', title: 't', line: 'l' }]} />
        <Niche name="cosmetic" sizes="1rem" sill />
        <DentistCard name="n" councilNumber="۱۲" councilLabel="l" media={<i />} href="/x" />
        <PhoneNumber e164="+982155101054" link standalone />
        <DirectionsLinks maps={{ neshanUrl: 'https://neshan.org/x' }} />
        <FactsRow facts={[{ value: 'v', caption: 'c' }]} />
        <FaqList items={[{ question: 'q', answer: 'a', open: true }]} />
        <NumberedSteps items={[{ title: 't', text: 'x' }]} />
        <EmptyState action={<a href="/x">a</a>}>e</EmptyState>
        <SuccessCheck compact />
        <Section labelledBy="s">
          <SectionHeader id="s" title="t" lead="l" action={<a href="/x">a</a>} />
        </Section>
        <PageHero
          title="t"
          summary="s"
          actions={<a href="/x">a</a>}
          media={
            <MediaFrame>
              <MediaPlaceholder caption="c" />
            </MediaFrame>
          }
        />
        <TierComparison
          label="l"
          tiers={[{ key: 'a', name: 'n', rows: [{ term: 't', value: 'v' }] }]}
        />
        <TestimonialCard label="l" consent="c" video={VIDEO} />
        <ArticleMeta updatedAt="2026-10-12T08:00:00Z" readingMinutes={4} />
        <SourceList items={[{ label: 'NHS', href: 'https://www.nhs.uk' }]} />
        <Reading
          toc={[
            { id: 'a', label: 'a' },
            { id: 'b', label: 'b' },
          ]}
        >
          x
        </Reading>
        <Picture
          media={media(
            { w640: size('a-640.webp', 640, 427) },
            { blurDataURL: 'data:image/webp;base64,AA' },
          )}
          sizes="100vw"
        />
      </>,
    );
    expect(html).not.toMatch(/\sstyle=/);
  });

  it('UM1 Picture: AVIF then WebP sources from Payload sizes, site-relative, lazy over the blur', () => {
    const html = renderToStaticMarkup(
      <Picture
        media={media(
          {
            w640: size('a-640.webp', 640, 427),
            w640Avif: size('a-640.avif', 640, 427),
            w1280: size('a-1280.webp', 1280, 853),
            w1280Avif: size('a-1280.avif', 1280, 853),
          },
          { blurDataURL: 'data:image/webp;base64,AA' },
        )}
        sizes="(min-width: 1024px) 40vw, 100vw"
      />,
    );
    expect(html.indexOf('type="image/avif"')).toBeLessThan(html.indexOf('type="image/webp"'));
    expect(html).toContain(
      'srcSet="/api/media/file/a-640.avif 640w, /api/media/file/a-1280.avif 1280w"',
    );
    expect(html).toContain('src="/api/media/file/a-1280.webp"');
    expect(html).toContain('width="1280" height="853"');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('alt="اتاق درمان"');
    expect(html).toMatch(/<img src="data:image\/webp;base64,AA" alt="" aria-hidden="true"/);
  });

  it('UM2 Picture priority: eager, fetchpriority high, no blur; portrait crop uses the 4:5 sizes', () => {
    const html = renderToStaticMarkup(
      <Picture
        priority
        crop="portrait"
        media={media(
          { p828: size('a-p828.webp', 828, 1035), w640: size('a-640.webp', 640, 427) },
          { blurDataURLPortrait: 'data:x' },
        )}
        sizes="100vw"
      />,
    );
    expect(html).toContain('loading="eager"');
    expect(html).toContain('fetchPriority="high"');
    expect(html).not.toContain('data:x');
    expect(html).toContain('a-p828.webp 828w');
    expect(html).not.toContain('a-640.webp');
  });

  it('UM3 Picture without sizes falls back to the original; without any URL renders nothing', () => {
    expect(renderToStaticMarkup(<Picture media={media(undefined)} sizes="100vw" />)).toContain(
      'src="/api/media/file/a.jpg"',
    );
    expect(
      renderToStaticMarkup(<Picture media={media(undefined, { url: null })} sizes="100vw" />),
    ).toBe('');
  });

  it('UM4 on the client preview (DEMO_CONTENT) placeholders name the missing photo with the «جای عکس:» prefix; elsewhere no caption reaches the page', () => {
    preview(true);
    const { container, unmount } = render(<MediaPlaceholder caption="پرترهٔ پزشک" />);
    expect(container.textContent).toBe('جای عکس: پرترهٔ پزشک');
    unmount();
    preview(false);
    const live = render(<MediaPlaceholder caption="پرترهٔ پزشک" />).container.firstElementChild!;
    expect(live.textContent).toBe('');
    expect(live.getAttribute('data-photo-slot')).toBe('پرترهٔ پزشک');
  });

  it('UM5 the placeholder is a neutral panel over its frame with a photo glyph, no outline', () => {
    const { container } = render(<MediaPlaceholder caption="پرترهٔ پزشک" />);
    const panel = container.firstElementChild!;
    expect(PLACEHOLDER_SURFACE).toBe('bg-surface-sunken');
    expect(panel.className).toContain(PLACEHOLDER_SURFACE);
    expect(panel.className).toContain('absolute inset-0');
    expect(panel.className).not.toMatch(/dashed|border/);
    const glyph = panel.querySelector('svg')!;
    expect(glyph.getAttribute('aria-hidden')).toBe('true');
    expect(glyph.querySelector('use')!.getAttribute('href')).toMatch(/#image$/);
  });

  it('UM5b a demo portrait shows on the client preview only, without the caption; elsewhere the placeholder', () => {
    preview(true);
    const { container, unmount } = render(<MediaPlaceholder caption="جای یک" demo="dentist-1" />);
    const picture = container.querySelector('picture')!;
    expect(picture.dataset.demoPhoto).toBe('dentist-1');
    expect(picture.className).toContain('absolute inset-0');
    expect(container.textContent).toBe('');
    const img = picture.querySelector('img')!;
    expect(img.getAttribute('src')).toBe('/demo-photos/dentist-1-p1080.webp');
    // Width and height give the ratio before it loads (CLS 0).
    expect([img.getAttribute('width'), img.getAttribute('height')]).toEqual(['1080', '1350']);
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(img.getAttribute('alt')).toMatch(/عکس نمایشی$/);
    unmount();
    preview(false);
    const live = renderToStaticMarkup(<MediaPlaceholder caption="جای یک" demo="dentist-1" />);
    expect(live).not.toContain('demo-photos');
    expect(live).toContain('data-photo-slot="جای یک"');
  });

  it('UN1 a niche is a decorative picture in the arch: AVIF, then WebP, lazy unless it is the first view', () => {
    const niche = (priority: boolean) => {
      const root = document.createElement('div');
      root.innerHTML = renderToStaticMarkup(
        <Niche name="implant" sizes="10rem" priority={priority} />,
      );
      return root;
    };
    const root = niche(false);
    expect(root.querySelector('source')!.getAttribute('type')).toBe('image/avif');
    const img = root.querySelector('img')!;
    expect(img.getAttribute('src')).toMatch(/^\/niche\/implant-\d+\.webp\?v=\w{8}$/);
    expect(img.getAttribute('alt')).toBe('');
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(niche(true).querySelector('img')!.getAttribute('loading')).toBe('eager');
  });

  it('UM6 the empty state shares the placeholder panel: a glyph, one sentence, one action, no outline', () => {
    const { container } = render(<EmptyState action={<a href="/x">a</a>}>e</EmptyState>);
    const panel = container.firstElementChild!;
    expect(panel.className).toContain(PLACEHOLDER_SURFACE);
    expect(panel.className).not.toMatch(/dashed|border/);
    expect([...panel.children].map((child) => child.tagName)).toEqual(['svg', 'P', 'A']);
  });

  it('UC1 empty content renders nothing: facts, FAQ, steps, tiers, sources; a short text gets no contents list', () => {
    const html = renderToStaticMarkup(
      <>
        <FactsRow facts={[]} />
        <FaqList items={[]} />
        <NumberedSteps items={[]} />
        <TierComparison label="l" tiers={[]} />
        <SourceList items={[]} />
      </>,
    );
    expect(html).toBe('');
    const short = renderToStaticMarkup(<Reading toc={[{ id: 'a', label: 'a' }]}>x</Reading>);
    expect(short).not.toContain('data-toc');
  });

  it('UC2 facts: a cell per fact (no empty cells), number variant', () => {
    const three = renderToStaticMarkup(
      <FactsRow facts={[{ value: 'a' }, { value: 'b' }, { value: 'c' }]} />,
    );
    expect(three).toContain('lg:grid-cols-3');
    expect(three.match(/<li/g)).toHaveLength(3);
    const fact = renderToStaticMarkup(<Fact value="۱۲" number />);
    expect(fact).toContain('text-display-2');
  });

  it('UC3 alerts: danger is an alert, the other tones a status', () => {
    render(
      <>
        <Alert tone="danger" title="ارسال انجام نشد." />
        <Alert tone="info" title="درخواست شما قبلاً ثبت شده است." />
      </>,
    );
    expect(screen.getByRole('alert').textContent).toContain('ارسال انجام نشد.');
    expect(screen.getByRole('status').textContent).toContain('درخواست شما قبلاً ثبت شده است.');
  });

  it('UC4 the article meta: Jalali date with a UTC datetime and Persian reading time', () => {
    const html = renderToStaticMarkup(
      <ArticleMeta updatedAt="2026-10-12T08:00:00Z" readingMinutes={4} reviewer="ن" />,
    );
    expect(html).toContain('<time dateTime="2026-10-12T08:00:00.000Z">دوشنبه ۲۰ مهر ۱۴۰۵</time>');
    expect(html).toContain('زمان مطالعه: ۴ دقیقه');
    expect(renderToStaticMarkup(<ArticleMeta updatedAt="not a date" />)).not.toContain('<time');
  });

  it('UK1 index rows: the title link is the one control and stretches over the row, with its focus ring', () => {
    render(<IndexList items={[{ key: 'a', href: '/x', title: 'لمینت سرامیکی', line: 'یک خط' }]} />);
    const links = screen.getAllByRole('link');
    expect(links.map((a) => a.textContent)).toEqual(['لمینت سرامیکی']);
    expect(links[0]!.closest('h3')).not.toBeNull();
    for (const cls of [
      'after:absolute',
      'focus-visible:outline-none',
      'focus-visible:after:outline-2',
      'focus-visible:after:outline-focus',
    ]) {
      expect(links[0]!.className.split(' ')).toContain(cls);
    }
    // The ring never needs a :has() rule on the row (globals.css, scripts/check-has.mjs).
    expect(links[0]!.closest('li')!.className).toMatch(/\brelative\b/);
    expect(links[0]!.closest('li')!.className).not.toContain('has-');
  });

  it('UK1c a rail of one card takes the row up to 24rem; more cards peek (no :has())', () => {
    const card = (key: string) => <DentistCard key={key} name={key} media={<i />} />;
    const rail = (children: ReactNode) =>
      render(<CardRail label="r">{children}</CardRail>)
        .getAllByRole('region')
        .at(-1)!
        .className.split(' ');
    const one = rail([card('a')]);
    expect(one).toContain('auto-cols-[min(100%,24rem)]');
    expect(one).not.toContain('auto-cols-[min(84%,20rem)]');
    const two = rail([card('a'), card('b')]);
    expect(two).toContain('auto-cols-[min(84%,20rem)]');
    expect(two).not.toContain('auto-cols-[min(100%,24rem)]');
  });

  it('UK3 dentist card: council number as an LTR island, no link without a profile', () => {
    const { container } = render(
      <DentistCard
        name="ن"
        councilLabel="شمارهٔ نظام پزشکی:"
        councilNumber="۱۲۳۴۵"
        media={<i />}
      />,
    );
    expect(container.querySelector('bdi[dir="ltr"]')?.textContent).toBe('۱۲۳۴۵');
    expect(container.querySelector('a')).toBeNull();
  });

  it('UK4 tier comparison: a focusable named scroller; only the selected tier has the oak border and its badge', () => {
    render(
      <TierComparison
        label="سطح‌های ترمیم"
        selectedKey="vip"
        selectedLabel="انتخاب‌شده"
        tiers={[
          { key: 'standard', name: 'معمولی', rows: [] },
          { key: 'vip', name: 'VIP', rows: [{ term: 'مواد', value: 'م' }] },
        ]}
      />,
    );
    const region = screen.getByRole('region', { name: 'سطح‌های ترمیم' });
    expect(region.getAttribute('tabindex')).toBe('0');
    const vip = screen.getByRole('heading', { name: 'VIP' }).closest('article')!;
    expect(vip.className).toContain('border-oak');
    expect(vip.textContent).toContain('انتخاب‌شده');
    expect(
      screen.getByRole('heading', { name: 'معمولی' }).closest('article')!.className,
    ).not.toContain('border-oak');
  });

  it('UK5 phone numbers: Persian digits in an LTR island, dialing E.164', () => {
    render(<PhoneNumber e164="+982155101054" link />);
    const link = screen.getByRole('link', { name: '۰۲۱ ۵۵۱۰ ۱۰۵۴' });
    expect(link.getAttribute('href')).toBe('tel:+982155101054');
    expect(link.getAttribute('dir')).toBe('ltr');
  });

  it('UK6 directions: only the links the clinic filled in, tracked; none hides the block', () => {
    render(
      <DirectionsLinks
        maps={{ neshanUrl: 'https://neshan.org/x', wazeUrl: null }}
        location="block"
      />,
    );
    const links = screen.getAllByRole('link');
    expect(links.map((a) => a.textContent)).toEqual(['نشان']);
    expect(links[0]!.getAttribute('data-track')).toBe('directions_click');
    expect(links[0]!.getAttribute('data-location')).toBe('block');
    expect(renderToStaticMarkup(<DirectionsLinks maps={null} />)).toBe('');
  });

  it('UK1d two cards share the row from 744 px, four stand four across', () => {
    const rail = (n: number) =>
      renderToStaticMarkup(
        <CardRail label="r">
          {Array.from({ length: n }, (_, i) => (
            <i key={i} />
          ))}
        </CardRail>,
      );
    expect(rail(2)).toContain('md:grid-cols-2');
    expect(rail(3)).toContain('lg:grid-cols-3');
    expect(rail(4)).toContain('lg:grid-cols-4');
  });

  it('UK7b a soft last band runs on under the rounded corners of the booking ground', () => {
    const section = (tone: string) => <i>{tone}</i>;
    const html = (n: number) =>
      renderToStaticMarkup(<Alternating sections={Array.from({ length: n }, () => section)} />);
    expect(html(2)).toMatch(/<i>soft<\/i><div aria-hidden="true" class="[^"]*bg-brand-soft/);
    expect(html(3)).not.toContain('bg-brand-soft');
    expect(html(0)).toBe('');
  });

  it('UK7 page hero: one H1; the text and its actions come before the media; compact drops the media', () => {
    const { container } = render(
      <PageHero title="عنوان" actions={<a href="/x">a</a>} media={<i />} />,
    );
    expect([...container.querySelectorAll('h1, a, i')].map((el) => el.tagName)).toEqual([
      'H1',
      'A',
      'I',
    ]);
    const compact = render(<PageHero compact title="عنوان" media={<i />} />).container;
    expect(compact.querySelector('h1')!.className).toContain('text-display-2');
    expect(compact.querySelector('i')).toBeNull();
  });

  it('UK7b page hero: a long H1 takes the smaller display size, so it stays on two lines', () => {
    expect(heroTitleSize('ب'.repeat(34))).toBe('display-1');
    expect(heroTitleSize('ترمیم دندان در سه سطح: معمولی، VIP و CIP')).toBe('display-2');
    const size = (props: { titleSize?: 'display-2' }) =>
      render(<PageHero title="عنوان" {...props} />).container.querySelector('h1')!.className;
    expect(size({ titleSize: 'display-2' })).toContain('text-display-2');
    expect(size({})).toContain('text-display-1');
  });

  it('UK8 testimonial video: Persian captions on by default, streams only on play', () => {
    const { container } = render(<TestimonialCard label="l" consent="c" video={VIDEO} />);
    const video = container.querySelector('video')!;
    expect(video.getAttribute('preload')).toBe('none');
    expect(video.getAttribute('aria-label')).toBe('ویدیوی بیمار');
    const track = video.querySelector('track')!;
    expect(track.getAttribute('kind')).toBe('captions');
    expect(track.hasAttribute('default')).toBe(true);
    expect(track.getAttribute('srclang')).toBe('fa');
    expect(track.getAttribute('src')).toBe('/v.fa.vtt');
    expect(track.getAttribute('label')).toBe('فارسی');
  });

  it('UK10 island-safe components carry no icon or message code: glyphs arrive as nodes (F2)', () => {
    for (const file of ['CompareSlider.tsx', 'HoursBadge.tsx']) {
      const source = readFileSync(path.resolve('src/components/ui', file), 'utf8');
      expect(source, file).not.toMatch(/from '(\.\/Icon|\.\/icons|@\/i18n\/fa)'/);
    }
    const html = renderToStaticMarkup(
      <HoursBadge state="open" labels={hoursBadgeLabels()} icon={<svg data-glyph="clock" />} />,
    );
    expect(html).toContain('data-glyph="clock"');
  });
});
