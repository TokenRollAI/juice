import { describe, expect, it } from 'vitest';
import { createSSRApp, h, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { JCallout, JPageOutline, JProse } from '../src/reading.ts';

const sections = [
  { id: '开始', label: '开始' },
  { id: 'bounds', label: '边界', href: '?reading=bounds#/guide' },
  { id: 'settings', label: '阅读偏好' },
] as const;

const render = (view: () => VNode) => renderToString(createSSRApp({ render: view }));

describe('Vue reading', () => {
  it('preserves the author’s headings, language and a non-interrupting note', async () => {
    const html = await render(() =>
      h(JProse, { size: 'large', lang: 'zh-CN', 'aria-labelledby': 'guide' }, () => [
        h('h2', { id: 'guide' }, '动效指南'),
        h('h3', { id: '开始' }, '开始'),
        h(JCallout, { tone: 'info', class: 'example' }, () => h('p', '尝试切换选项。')),
      ]),
    );
    expect(html).toContain('<article');
    expect(html).toContain('lang="zh-CN"');
    expect(html).toContain('aria-labelledby="guide"');
    expect(html).toContain('data-size="large"');
    expect(html).toContain('<h2 id="guide">动效指南</h2><h3 id="开始">开始</h3>');
    expect(html).toContain('class="j-reading-callout example"');
    expect(html).toContain('role="note"');
    expect(html).toContain('data-tone="info"');
    expect(html).toContain('<p>尝试切换选项。</p>');
    expect(html).not.toContain('aria-live');
  });

  it('omits empty and short outlines unless the threshold is lowered', async () => {
    const items = sections.slice(0, 2);
    expect(await render(() => h(JPageOutline, { items: [], minItems: 0 }))).not.toContain('<nav');
    expect(await render(() => h(JPageOutline, { items }))).not.toContain('<nav');
    expect(await render(() => h(JPageOutline, { items, minItems: 2 }))).toContain('<nav');
  });

  it('shares one linked list between the rail and the disclosure before hydration', async () => {
    const html = await render(() =>
      h(JPageOutline, {
        id: 'guide',
        items: sections,
        label: '本页目录',
        scrollTarget: null,
      }),
    );
    expect(html).toContain('aria-label="本页目录"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls="guide-links"');
    expect(html).toContain('<ol id="guide-links"');
    expect(html).toContain('1 / 3');
    expect(html.match(/<a /g)).toHaveLength(3);
    expect(html).toContain(`href="#${encodeURIComponent('开始')}"`);
    expect(html).toContain('href="?reading=bounds#/guide"');
    expect(html).toContain('href="#settings"');
    for (const item of sections) expect(html).toContain(`aria-controls="${item.id}"`);
    expect(html.match(/aria-current="location"/g)).toHaveLength(1);
  });
});
