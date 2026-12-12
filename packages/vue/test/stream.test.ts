import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { JStreamingText, type StreamingTextProps } from '../src/stream.ts';

const render = (props: StreamingTextProps) =>
  renderToString(createSSRApp({ render: () => h(JStreamingText, { ...props, dir: 'rtl' }) }));

describe('JStreamingText', () => {
  it('renders mixed language plain text without parsing markup', async () => {
    const out = await render({ text: 'Café · e\u0301，中文 👩🏽‍💻\r\n<review> & مرحبا' });
    expect(out).toContain('Café · e\u0301，中文 👩🏽‍💻\n&lt;review&gt; &amp; مرحبا');
    expect(out).toContain('dir="rtl"');
    expect(out).toContain('aria-busy="false"');
    expect(out).not.toContain('data-caret');
  });

  it('defers a split surrogate and keeps partial output when interrupted', async () => {
    const out = await render({ text: 'Hi\ud83d', status: 'streaming' });
    expect(out).toContain('>Hi</span>');
    expect(out).toContain('aria-busy="true"');
    expect(out).toContain('data-caret="true"');
    expect(await render({ text: 'Hi', status: 'streaming', caret: false })).not.toContain('data-caret');
    for (const status of ['idle', 'paused', 'stopped', 'error', 'done'] as const) {
      const html = await render({ text: 'Keep me', status });
      expect(html).toContain('>Keep me</span>');
      expect(html).not.toContain('data-caret');
    }
  });
});
