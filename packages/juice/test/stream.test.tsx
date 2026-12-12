import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { StreamingText } from '../src/components-stream.tsx';

describe('StreamingText', () => {
  it('renders the full, escaped text immediately and preserves complex characters', () => {
    const text = 'Café · e\u0301，中文 👩🏽‍💻\r\n<review> & مرحبا';
    const out = renderToStaticMarkup(<StreamingText text={text} dir="rtl" />);
    expect(out).toContain('Café · e\u0301，中文 👩🏽‍💻\n&lt;review&gt; &amp; مرحبا');
    expect(out).toContain('dir="rtl"');
    expect(out).toContain('aria-busy="false"');
    expect(out).not.toContain('data-caret');
  });

  it('waits for a split surrogate and only marks an active stream busy', () => {
    const out = renderToStaticMarkup(<StreamingText text={'Hi\ud83d'} status="streaming" />);
    expect(out).toContain('>Hi</span>');
    expect(out).toContain('aria-busy="true"');
    expect(out).toContain('data-caret="true"');
    const quiet = renderToStaticMarkup(<StreamingText text="Hi" status="streaming" caret={false} />);
    expect(quiet).not.toContain('data-caret');
    for (const status of ['idle', 'paused', 'stopped', 'error', 'done'] as const) {
      const html = renderToStaticMarkup(<StreamingText text="Keep me" status={status} />);
      expect(html).toContain('>Keep me</span>');
      expect(html).not.toContain('data-caret');
    }
  });
});
