import { describe, expect, it, vi } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { JComposer } from '../src/composer.ts';

describe('JComposer', () => {
  it('renders the selected model and multiline draft as text, without emitting or sending', async () => {
    const send = vi.fn();
    const html = await renderToString(createSSRApp({
      render: () => h(JComposer, {
        modelValue: '\nReview <files>\nKeep line two',
        model: 'review',
        models: [{ id: 'review', name: 'Reviewer' }],
        attachments: [{ id: 'a', name: '<report>.txt' }],
        sendMessage: send,
      }),
    }));
    expect(html).toMatch(/<textarea[^>]*>\n\nReview &lt;files&gt;\nKeep line two/);
    expect(html).toContain('Remove &lt;report&gt;.txt');
    expect(html).toContain('currently Reviewer');
    expect(html).toContain('aria-keyshortcuts="Control+Enter Meta+Enter"');
    expect(html).not.toContain('CheckoutDrawer.tsx');
    expect(send).not.toHaveBeenCalled();
  });

  it('keeps legacy @send blank until the user types', async () => {
    const send = vi.fn();
    const html = await renderToString(createSSRApp({
      render: () => h(JComposer, { onSend: send, sendOnEnter: true }),
    }));
    expect(html).toMatch(/<button(?=[^>]*aria-label="Send prompt")(?=[^>]* disabled)[^>]*>/);
    expect(html).toContain('aria-keyshortcuts="Enter Control+Enter Meta+Enter"');
    expect(html).not.toContain('CheckoutDrawer.tsx');
    expect(html).not.toContain('type="file"');
    expect(send).not.toHaveBeenCalled();
  });

  it('offers the same illustrative context with no service attached', async () => {
    const html = await renderToString(createSSRApp({ render: () => h(JComposer, { demo: true }) }));
    expect(html).toContain('Attach context');
    expect(html).toContain('CheckoutDrawer.tsx');
    expect(html).not.toContain('Recall message');
  });
});
