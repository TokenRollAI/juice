import { describe, expect, expectTypeOf, it } from 'vitest';
import { h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { JErrorSummary, JSaveBar, type SaveBarStatus } from '../src/settings.ts';

describe('JErrorSummary', () => {
  it('allows typed focus and keeps caller attributes on the alert', async () => {
    expectTypeOf<InstanceType<typeof JErrorSummary>['focus']>().toBeCallableWith({ preventScroll: true });
    const html = await renderToString(
      h(JErrorSummary, {
        id: 'form-summary',
        lang: 'zh-CN',
        autoFocus: false,
        errors: [{ fieldId: 'team#%name', message: '请输入名称，不能包含 < 或 >。' }],
      }),
    );
    expect(html).toContain('lang="zh-CN"');
    expect(html).toContain('href="#team%23%25name"');
    expect(html).toContain('请输入名称，不能包含 &lt; 或 &gt;。');
  });

  it('omits empty summaries and associates the alert with its heading and ordered field links', async () => {
    const empty = await renderToString(h(JErrorSummary, { id: 'issues', errors: [] }));
    expect(empty).not.toContain('role="alert"');
    const html = await renderToString(
      h(JErrorSummary, {
        id: 'issues',
        heading: '请检查以下内容',
        errors: [
          { fieldId: 'team:name', message: '请输入名称。' },
          { fieldId: 'team-address', message: '请用连字符替换空格。' },
        ],
      }),
    );
    expect(html).toContain('role="alert"');
    expect(html).toContain('tabindex="-1"');
    expect(html).toContain('aria-labelledby="issues-heading"');
    expect(html).toContain('aria-describedby="issues-errors"');
    expect(html).toContain('<h3 id="issues-heading">请检查以下内容</h3>');
    expect(html).toContain('<ul id="issues-errors">');
    expect(html.match(/<a [^>]*>[^<]+<\/a>/g)).toEqual([
      '<a href="#team%3Aname">请输入名称。</a>',
      '<a href="#team-address">请用连字符替换空格。</a>',
    ]);
  });
});

describe('JSaveBar', () => {
  function render(status: SaveBarStatus, disabled = false) {
    return renderToString(
      h(JSaveBar, {
        status,
        form: 'workspace',
        disabled,
        onDiscard() {},
        onUndo() {},
        labels: { retry: '重新保存', saved: '已保存', undo: '撤销' },
      }),
    );
  }

  it('routes save and retry to the owning form while discard stays a regular button', async () => {
    for (const status of ['dirty', 'error'] as const) {
      const html = await render(status);
      expect(html).toMatch(/<button[^>]*type="button"/);
      expect(html).toMatch(/<button(?=[^>]*type="submit")(?=[^>]*form="workspace")/);
      expect(html).not.toMatch(/<button[^>]*\sdisabled\b/);
      expect(html).toContain(status === 'error' ? '重新保存' : 'Save changes');
      expect(html).toContain('Discard');
    }
  });

  it('locks mutations while idle, saving or disabled and announces the busy state', async () => {
    const states = await Promise.all([render('idle'), render('saving'), render('dirty', true), render('saved', true)]);
    for (const html of states) {
      expect(html.match(/<button[^>]*\sdisabled\b/g)).toHaveLength(2);
    }
    expect(states[1]).toContain('aria-busy="true"');
  });

  it('announces success and offers undo only when provided', async () => {
    const html = await render('saved');
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-atomic="true"');
    expect(html).toContain('已保存');
    expect(html).toContain('撤销');
    expect(html).not.toContain('Discard');
    expect(html).toMatch(/<button(?=[^>]*type="submit")(?=[^>]*\sdisabled\b)/);
    expect(html).not.toMatch(/<button(?=[^>]*type="button")(?=[^>]*\sdisabled\b)/);
    const minimal = await renderToString(h(JSaveBar, { id: 'save-result', status: 'saved' }));
    expect(minimal).toContain('id="save-result"');
    expect(minimal.match(/<button\b/g)).toHaveLength(1);
    expect(minimal).not.toContain('Undo');
  });
});
