import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { HoldToConfirm, ProgressButton, ReactionBar, ReactionButton } from '../src/components-delight.tsx';

describe('Release actions', () => {
  it('counts my vote once and includes the visible count in the name', () => {
    const html = renderToStaticMarkup(<ReactionButton label="有帮助" baseCount={9} defaultPressed />);
    expect(html).toContain('aria-label="有帮助 10"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('>10</span>');
    const unselected = renderToStaticMarkup(<ReactionButton baseCount={-3} defaultPressed pressed={false} />);
    expect(unselected).toContain('aria-pressed="false"');
    expect(unselected).toContain('>0</span>');
  });

  it('keeps a chosen extra reaction reachable and collapses the chooser when disabled', () => {
    const html = renderToStaticMarkup(<ReactionBar value={['spark']} disabled defaultOpen />);
    expect(html).toContain('aria-label="Brilliant 1"');
    expect(html).toContain('aria-expanded="false"');
    expect(html.match(/<button /g)).toHaveLength(4);
    expect(html).not.toContain('class="j-delight-picker"');
  });

  it('keeps confirmed actions inert when undo is unavailable', () => {
    const onConfirmedChange = vi.fn();
    const html = renderToStaticMarkup(
      <HoldToConfirm confirmed allowUndo={false} onConfirmedChange={onConfirmedChange} />,
    );
    expect(html).toContain('data-phase="confirmed"');
    expect(html).toContain('data-variant="primary"');
    expect(renderToStaticMarkup(<HoldToConfirm variant="secondary" />)).toContain('data-variant="secondary"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).not.toContain('j-delight-undo');
    expect(onConfirmedChange).not.toHaveBeenCalled();
  });

  it('leaves completion to the task and provides a separate cancel target', () => {
    const start = vi.fn();
    const html = renderToStaticMarkup(
      <ProgressButton status="pending" progress={120} onStart={start} onCancel={vi.fn()} />,
    );
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('aria-valuenow="100"');
    expect(html).toMatch(/<\/button><button [^>]*aria-label="Cancel export"/);
    expect(start).not.toHaveBeenCalled();
    const unknown = renderToStaticMarkup(<ProgressButton status="pending" progress={NaN} onStart={start} />);
    expect(unknown).toContain('role="progressbar"');
    expect(unknown).not.toContain('aria-valuenow');
    expect(unknown).not.toContain('NaN');
  });
});
