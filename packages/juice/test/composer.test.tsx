import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Composer } from '../src/components-composer.tsx';

describe('Composer', () => {
  it('keeps a provided draft and context, including escaped text, without calling the transport', () => {
    const send = vi.fn();
    const html = renderToStaticMarkup(
      <Composer
        defaultValue={'\nReview <files>\nKeep line two'}
        models={[{ id: 'review', name: 'Reviewer' }]}
        defaultAttachments={[{ id: 'a', name: '<report>.txt' }]}
        sendMessage={send}
      />,
    );
    expect(html).toMatch(/<textarea[^>]*>\n\nReview &lt;files&gt;\nKeep line two/);
    expect(html).toContain('Remove &lt;report&gt;.txt');
    expect(html).toContain('currently Reviewer');
    expect(html).toContain('aria-keyshortcuts="Control+Enter Meta+Enter"');
    expect(html).not.toContain('CheckoutDrawer.tsx');
    expect(send).not.toHaveBeenCalled();
  });

  it('leaves blank messages unsendable and keeps demo data out of a connected composer', () => {
    const html = renderToStaticMarkup(<Composer onSend={() => {}} sendOnEnter />);
    expect(html).toMatch(/<button(?=[^>]*aria-label="Send prompt")(?=[^>]* disabled)[^>]*>/);
    expect(html).toContain('aria-keyshortcuts="Enter Control+Enter Meta+Enter"');
    expect(html).not.toContain('CheckoutDrawer.tsx');
    expect(html).not.toContain('type="file"');
  });

  it('renders a local example without hardcoding a context budget or leaking a request', () => {
    const html = renderToStaticMarkup(<Composer demo />);
    expect(html).toContain('Attach context');
    expect(html).toContain('CheckoutDrawer.tsx');
    expect(html).not.toContain('18% ctx');
    expect(html).not.toContain('Recall message');
  });
});
