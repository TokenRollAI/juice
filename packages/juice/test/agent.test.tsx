import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { AgentRun, RunCheckpoint, RunTimeline, type RunStep } from '../src/components-agent.tsx';
import { JuiceProvider } from '../src/behaviors.tsx';

describe('Agent run', () => {
  it('keeps evidence readable on a static embedded card, including zero and tied counts', () => {
    const steps: RunStep[] = [{
      id: 'group', label: 'Group replies', status: 'done',
      tool: { name: 'replies.group', counts: [
        { label: 'Search', value: 2 }, { label: 'Sharing', value: 2 }, { label: 'Export', value: 0 },
        { label: 'Missing', value: NaN }, { label: 'Invalid', value: -1 },
      ] },
    }];
    const html = renderToStaticMarkup(
      <JuiceProvider device="h5" animate={false}>
        <AgentRun title="Feedback" surface="card" status="waiting" progress={{ completed: 1, total: 2 }}>
          <RunTimeline steps={steps} expanded={['group']} />
        </AgentRun>
      </JuiceProvider>,
    );
    expect(html).toContain('data-juice-device="h5"');
    expect(html).toContain('data-animate="off"');
    expect(html).toContain('j-agent-card');
    expect(html).toContain('aria-expanded="true"');
    expect(html.match(/data-peak="true"/g)).toHaveLength(2);
    expect(html).toContain('<dt>Export</dt>');
    expect(html).toContain('<strong>0</strong>');
    expect(html).not.toMatch(/Missing|NaN|Invalid|Infinity/);
  });

  it('renders a bounded count and omits a meter for unknown totals', () => {
    const render = (completed: number, total: number) => renderToStaticMarkup(
      <AgentRun title="Review" status="waiting" progress={{ completed, total }} />,
    );
    expect(render(8, 4)).toContain('aria-valuenow="4"');
    expect(render(-1, 4)).toContain('aria-valuenow="0"');
    expect(render(0, 0)).not.toContain('progressbar');
    expect(render(NaN, 4)).not.toContain('progressbar');
    expect(render(3, 4)).toContain('3 of 4 steps complete');
  });

  it('keeps one current step, escapes tool output and distinguishes unconfirmed outcomes', () => {
    const steps: RunStep[] = [
      { id: 'read', label: 'Read notes', status: 'done', tool: { name: 'read', output: '<b>untrusted</b>' } },
      { id: 'save', label: 'Save', status: 'unknown', detail: 'Check the local copy.' },
      { id: 'wait', label: 'Review', status: 'waiting', content: <button>Compare</button> },
    ];
    const html = renderToStaticMarkup(<RunTimeline steps={steps} expanded={['save']} defaultExpanded={['read']} />);
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
    expect(html).toContain('data-status="unknown" aria-current="step"');
    expect(html).toContain('Outcome unknown');
    expect(html).toContain('&lt;b&gt;untrusted&lt;/b&gt;');
    expect(html).not.toContain('Retry');
    expect(html).toContain('inert=""');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('<button>Compare</button>');
    for (const [, id] of html.matchAll(/aria-controls="([^"]+)"/g)) expect(html).toContain('id="' + id + '"');
  });

  it('renders the controlled choice without firing a decision or inventing actions', () => {
    const choose = vi.fn();
    const html = renderToStaticMarkup(
      <RunCheckpoint title="Scope" details="More" value="b" onValueChange={choose}
        options={[{ value: 'a', label: 'First' }, { value: 'b', label: 'Second' }]} />,
    );
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html).toContain('Show details');
    expect(html).not.toMatch(/Approve|Apply|Publish/);
    expect(choose).not.toHaveBeenCalled();
    expect(renderToStaticMarkup(<RunTimeline steps={[]} empty="尚未开始" />)).toContain('尚未开始');
  });
});
