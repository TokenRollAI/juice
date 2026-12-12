import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Callout, PageOutline, Prose } from '../src/components-reading.tsx';

const sections = [
  { id: '开始', label: '开始' },
  { id: 'limits', label: '边界' },
  { id: 'preferences', label: '阅读偏好' },
] as const;

describe('Reading', () => {
  it('keeps heading ranks, language and a non-interrupting note in the server HTML', () => {
    const html = renderToStaticMarkup(
      <Prose lang="zh-CN" size="large" aria-labelledby="guide">
        <h2 id="guide">动效指南</h2>
        <h3 id="开始">开始</h3>
        <Callout tone="info">
          <p>尝试切换选项。</p>
        </Callout>
      </Prose>,
    );
    expect(html).toContain('<article lang="zh-CN"');
    expect(html).toContain('aria-labelledby="guide"');
    expect(html).toContain('data-size="large"');
    expect(html).toContain('<h2 id="guide">动效指南</h2><h3 id="开始">开始</h3>');
    expect(html).toContain('role="note"');
    expect(html).not.toContain('aria-live');
  });

  it('omits short outlines and supports a different threshold for long chapters', () => {
    const items = sections.slice(0, 2);
    expect(renderToStaticMarkup(<PageOutline items={items} />)).toBe('');
    expect(renderToStaticMarkup(<PageOutline items={[]} minItems={0} />)).toBe('');
    expect(renderToStaticMarkup(<PageOutline items={items} minItems={2} />)).toContain('<nav');
  });

  it('links to real local ids, preserves a supplied route and marks a single current section', () => {
    const html = renderToStaticMarkup(
      <PageOutline
        label="本页内容"
        items={[sections[0], { ...sections[1], href: '?reading=limits#/guide' }, sections[2]]}
      />,
    );
    expect(html).toContain('aria-label="本页内容"');
    expect(html).toContain(`href="#${encodeURIComponent('开始')}"`);
    expect(html).toContain('href="?reading=limits#/guide"');
    expect(html).toContain('href="#preferences"');
    for (const item of sections) expect(html).toContain(`aria-controls="${item.id}"`);
    expect(html.match(/aria-current="location"/g)).toHaveLength(1);
  });
});
