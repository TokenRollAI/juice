import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ErrorSummary, SaveBar, type SaveBarStatus } from '../src/components-settings.tsx';

describe('ErrorSummary', () => {
  it('omits empty summaries and links each message to its field in form order', () => {
    expect(renderToStaticMarkup(<ErrorSummary errors={[]} />)).toBe('');
    const html = renderToStaticMarkup(
      <ErrorSummary
        heading="请检查以下内容"
        errors={[
          { fieldId: 'team:name', message: '请输入工作区名称。' },
          { fieldId: 'team-address', message: '请用连字符替换空格。' },
        ]}
      />,
    );
    expect(html).toContain('role="alert"');
    expect(html).toMatch(/tabindex="-1"/i);
    expect(html).toContain('请检查以下内容');
    expect(html.match(/<a [^>]+>[^<]+<\/a>/g)).toEqual([
      '<a href="#team%3Aname">请输入工作区名称。</a>',
      '<a href="#team-address">请用连字符替换空格。</a>',
    ]);
  });
});

describe('SaveBar', () => {
  function markup(status: SaveBarStatus, disabled = false) {
    return renderToStaticMarkup(
      <SaveBar
        form="workspace"
        status={status}
        disabled={disabled}
        onDiscard={() => {}}
        onUndo={() => {}}
        labels={{ retry: '重新保存', saved: '已保存', undo: '撤销' }}
      />,
    );
  }

  it('keeps save and retry on the same native form and separates discard', () => {
    for (const status of ['dirty', 'error'] as const) {
      const html = markup(status);
      expect(html).toMatch(/<button[^>]*type="button"/);
      expect(html).toMatch(/<button(?=[^>]*type="submit")(?=[^>]*form="workspace")/);
      expect(html).not.toContain('disabled=');
    }
    expect(markup('error')).toContain('重新保存');
  });

  it('disables both mutations while idle, busy or explicitly disabled', () => {
    for (const html of [markup('idle'), markup('saving'), markup('dirty', true), markup('saved', true)]) {
      expect(html.match(/<button[^>]*disabled=/g)).toHaveLength(2);
    }
    expect(markup('saving')).toContain('aria-busy="true"');
  });

  it('announces success and offers only a non-submitting undo when supplied', () => {
    const html = markup('saved');
    expect(html).toContain('role="status"');
    expect(html).toContain('已保存');
    expect(html).toContain('撤销');
    expect(html).not.toContain('Discard');
    expect(html).toMatch(/<button(?=[^>]*type="submit")(?=[^>]*disabled=)/);
    expect(renderToStaticMarkup(<SaveBar status="saved" />)).not.toContain('Undo');
  });
});
