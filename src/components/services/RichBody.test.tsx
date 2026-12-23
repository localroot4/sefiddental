import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { log } from '@/lib/log/logger';
import { lexicalFrom } from '@/seed/transforms';

import { ltr } from '@/components/ui/ltr';
import { RichBody } from './RichBody';
import { headingAnchors } from './view';

vi.mock('@/lib/log/logger', () => ({ log: { warn: vi.fn() } }));

describe('services rich text', () => {
  it('SE8 renders headings with their anchor ids and no inline style the CSP would block', () => {
    const data = lexicalFrom('## ترمیم VIP چیست؟\nمتن ساده\n\n- مورد اول\n- مورد دوم');
    const root = data.root as unknown as { children: Array<Record<string, unknown>> };
    // Formats the CSP-safe renderer must flatten: alignment, indent, a nested list item, a
    // strikethrough and an italic run.
    Object.assign(root.children[1]!, { format: 'center', indent: 2 });
    const list = root.children[2] as { children: Array<{ children: unknown[] }> };
    list.children[0]!.children.push({
      type: 'list',
      listType: 'bullet',
      tag: 'ul',
      version: 1,
      children: [],
    });
    const text = (root.children[1] as { children: Array<Record<string, unknown>> }).children[0]!;
    Object.assign(text, { format: 4 | 2 });
    const { ids } = headingAnchors([data]);
    const html = renderToStaticMarkup(<RichBody data={data as never} ids={ids} />);
    expect(html).toContain('<h2 id="ترمیم-vip-چیست">ترمیم <bdi dir="ltr">VIP</bdi> چیست؟</h2>');
    expect(html).toContain('<em>');
    expect(html).toContain('<li value="1">');
    expect(html).not.toMatch(/style=/);
  });

  it('SE10 internal links go to the public path; an unpublished or unpopulated target is plain text', () => {
    const link = (text: string, value: unknown) => ({
      type: 'link',
      version: 3,
      fields: { linkType: 'internal', newTab: false, doc: { relationTo: 'services', value } },
      children: [
        { type: 'text', version: 1, text, format: 0, detail: 0, mode: 'normal', style: '' },
      ],
    });
    const data = lexicalFrom('متن');
    const paragraph = (data.root as unknown as { children: Array<{ children: unknown[] }> })
      .children[0]!;
    paragraph.children = [
      link('لمینت', { id: 1, slug: 'لمینت-سرامیکی', _status: 'published' }),
      link('پیش‌نویس', { id: 2, slug: 'پیش-نویس', _status: 'draft' }),
      link('شناسه', 3),
    ];
    const html = renderToStaticMarkup(<RichBody data={data as never} ids={new Map()} />);
    expect(html).toContain('<a href="/خدمات/لمینت-سرامیکی">لمینت</a>');
    expect(html).toContain('پیش‌نویس');
    expect(html).toContain('شناسه');
    expect(html.match(/<a /g)).toHaveLength(1);
    expect(html).not.toContain('href="#"');
  });

  it('SE9 Latin runs become LTR islands; Persian-only text stays a string', () => {
    expect(renderToStaticMarkup(<p>{ltr('سطح VIP و CIP یا Sefid Dental')}</p>)).toBe(
      '<p>سطح <bdi dir="ltr">VIP</bdi> و <bdi dir="ltr">CIP</bdi> یا <bdi dir="ltr">Sefid Dental</bdi></p>',
    );
    expect(ltr('ترمیم دندان')).toBe('ترمیم دندان');
  });

  const blocks = (...fields: Array<Record<string, unknown>>) => {
    const data = lexicalFrom('متن');
    (data.root as unknown as { children: unknown[] }).children.push(
      ...fields.map((f, i) => ({
        type: 'block',
        version: 2,
        format: '',
        fields: { id: `${i}`, ...f },
      })),
    );
    return renderToStaticMarkup(<RichBody data={data as never} ids={new Map()} />);
  };

  it('SE11 a callout is a note with its text; a warning differs by its icon and its weight', () => {
    const info = blocks({ blockType: 'callout', tone: 'info', text: 'نکتهٔ VIP' });
    expect(info).toContain('role="note"');
    expect(info).toContain('نکتهٔ <bdi dir="ltr">VIP</bdi>');
    expect(info).not.toContain('font-semibold">نکتهٔ');
    const warning = blocks({ blockType: 'callout', tone: 'warning', text: 'هشدار' });
    expect(warning).toContain('<p class="font-semibold">هشدار</p>');
    expect(warning).toContain('text-warning');
    expect(info + warning).not.toMatch(/style=|role="(status|alert)"/);
  });

  it('SE12 a table has a caption and column headers and scrolls in its own focusable box', () => {
    const html = blocks({
      blockType: 'table',
      caption: 'مقایسه',
      head: ['سطح', 'دوام'],
      rows: [{ cells: ['VIP', 'یک'] }, { cells: ['معمولی', 'دو'] }],
    });
    expect(html).toMatch(
      /<div role="region" aria-label="مقایسه" tabindex="0" class="[^"]*overflow-x-auto[^"]*"><table/,
    );
    expect(html).toMatch(/<caption[^>]*>مقایسه<\/caption>/);
    expect(html.match(/<th scope="col"/g)).toHaveLength(2);
    expect(html.match(/<td/g)).toHaveLength(4);
    expect(html).not.toMatch(/style=/);
  });

  it('SE13 a video shows its poster and summary, and the summary alone without a poster', () => {
    const poster = { id: 1, alt: 'پوستر', url: '/api/media/file/p.jpg', width: 1280, height: 720 };
    const html = blocks({ blockType: 'video', video: 2, poster, summary: 'خلاصه' });
    expect(html).toMatch(/<figure[^>]*>.*<img src="\/api\/media\/file\/p\.jpg" alt="پوستر"/);
    expect(html).toContain('loading="lazy"');
    expect(html).toMatch(/<figcaption[^>]*>خلاصه<\/figcaption>/);
    expect(html).not.toMatch(/<video|style=/);
    for (const missing of [7, null, { ...poster, url: null }]) {
      const bare = blocks({ blockType: 'video', video: 2, poster: missing, summary: 'خلاصه' });
      expect(bare).toMatch(/<figure[^>]*><figcaption[^>]*>خلاصه/);
    }
  });

  it('SE14 an unknown block shows nothing and leaves one warning', () => {
    const html = blocks({ blockType: 'gallery' });
    expect(html).toContain('متن');
    expect(html).not.toContain('unknown node');
    expect(log.warn).toHaveBeenCalledOnce();
    expect(log.warn).toHaveBeenCalledWith(
      { node: 'block', block: 'gallery' },
      'rich text: no converter',
    );
  });
});
