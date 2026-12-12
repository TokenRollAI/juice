import { describe, expect, it, vi } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { JAgentRun, JRunCheckpoint, JRunTimeline, type RunStep } from '../src/agent.ts';
import { JProvider } from '../src/runtime.ts';

describe('Vue agent run', () => {
  it('keeps zero counts legible and drops invalid values on static mobile cards', async () => {
    const steps: RunStep[] = [{
      id: 'topics', label: 'Topics', status: 'done',
      tool: { name: 'topics.count', counts: [
        { label: 'Search', value: 0 }, { label: 'Invalid', value: -1 }, { label: 'Missing', value: Infinity },
      ] },
    }];
    const html = await renderToString(createSSRApp({
      render: () => h(JProvider, { device: 'mobile', animate: false }, () =>
        h(JAgentRun, { title: 'Feedback', surface: 'card', status: 'waiting' }, () =>
          h(JRunTimeline, { id: 'group', steps, expanded: ['topics'] }))),
    }));
    expect(html).toContain('data-juice-device="mobile"');
    expect(html).toContain('data-animate="off"');
    expect(html).toContain('j-agent-card');
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('<dt>Search</dt>');
    expect(html).toContain('<strong>0</strong>');
    expect(html).not.toMatch(/data-peak="true"|Missing|NaN|Invalid|Infinity/);
  });

  it('bounds progress and leaves unknown totals out of the accessibility tree', async () => {
    const render = (completed: number, total: number) => renderToString(createSSRApp({
      render: () => h(JAgentRun, { title: 'Review', status: 'waiting', progress: { completed, total } }),
    }));
    expect(await render(7, 4)).toContain('aria-valuenow="4"');
    expect(await render(-1, 4)).toContain('aria-valuenow="0"');
    expect(await render(3, 0)).not.toContain('progressbar');
    expect(await render(NaN, 4)).not.toContain('progressbar');
    expect(await render(3, 4)).toContain('3 of 4 steps complete');
  });

  it('keeps tool details and persistent content in separate, labelled regions', async () => {
    const steps: RunStep[] = [
      { id: 'read', label: 'Read notes', status: 'done', tool: { name: 'read', output: '<b>untrusted</b>' } },
      { id: 'save', label: 'Save', status: 'unknown' },
      { id: 'wait', label: 'Review', status: 'waiting' },
    ];
    const html = await renderToString(createSSRApp({
      render: () => h(JRunTimeline, { id: 'run', steps, expanded: ['save'], defaultExpanded: ['read'] }, {
        'detail-save': () => 'Check the local copy.',
        'content-wait': () => h('button', 'Compare'),
      }),
    }));
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
    expect(html).toContain('data-status="unknown" aria-current="step"');
    expect(html).toContain('Outcome unknown');
    expect(html).toContain('&lt;b&gt;untrusted&lt;/b&gt;');
    expect(html).not.toContain('Retry');
    expect(html).toContain('inert');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('<button>Compare</button>');
    for (const [, id] of html.matchAll(/aria-controls="([^"]+)"/g)) expect(html).toContain('id="' + id + '"');
  });

  it('keeps a controlled choice independent of an application decision', async () => {
    const choose = vi.fn();
    const html = await renderToString(createSSRApp({
      render: () => h(JRunCheckpoint, {
        id: 'choice', title: 'Scope', modelValue: 'b', 'onUpdate:modelValue': choose,
        options: [{ value: 'a', label: 'First' }, { value: 'b', label: 'Second' }],
      }, { details: () => 'More' }),
    }));
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html).toContain('Show details');
    expect(html).not.toMatch(/Approve|Apply|Publish/);
    expect(choose).not.toHaveBeenCalled();
    expect(await renderToString(createSSRApp({
      render: () => h(JRunTimeline, { steps: [], empty: '尚未开始' }),
    }))).toContain('尚未开始');
  });
});
