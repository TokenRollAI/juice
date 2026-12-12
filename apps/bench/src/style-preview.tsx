import { useLayoutEffect, useRef, useState } from 'react';
import { JuiceProvider, ScrollArea, SegmentedControl, Switch, useJuiceMotion } from '@tokenroll/juice';
import RunTimelineExample from './studio/run-timeline.tsx';

const layouts = [
  { value: 'web', label: 'Web' },
  { value: 'mobile', label: 'Mobile' },
  { value: 'h5', label: 'H5' },
] as const;

type Layout = (typeof layouts)[number]['value'];

const specimens = [
  ['page', 'Inbox'],
  ['value', '1,284'],
  ['title', 'Customer feedback'],
  ['heading', 'Feature requests'],
  ['body', 'People asked for faster search.'],
  ['item', 'Review the shortlist'],
  ['label', 'Save changes'],
  ['compact', 'Shared with the team'],
  ['caption', 'Updated 2 minutes ago'],
  ['micro', '9 requests'],
  ['code', 'feedback.read'],
] as const;

function TypeScale({ layout }: { layout: Layout }) {
  const list = useRef<HTMLDListElement>(null);
  const [metrics, setMetrics] = useState<string[]>([]);

  // Read from the same elements visitors see, including the host root size.
  useLayoutEffect(() => {
    const el = list.current!;
    const measure = () => {
      const values = Array.from(el.querySelectorAll('dd'), sample => {
        const font = getComputedStyle(sample);
        return Number.parseFloat(font.fontSize) + 'px · ' + font.fontWeight;
      });
      setMetrics(old => old.every((value, i) => value === values[i]) && old.length === values.length ? old : values);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const sizes = new ResizeObserver(measure);
    sizes.observe(el);
    return () => sizes.disconnect();
  }, [layout]);

  return (
    <ScrollArea label="Type samples" style={{ height: 336 }}>
      <dl ref={list} data-juice-device={layout} className="site-type-samples">
        {specimens.map(([role, sample], i) => (
          <div key={role}>
            <dt><code>--juice-type-{role}</code><span>{metrics[i]}</span></dt>
            <dd data-role={role} style={{
              font: 'var(--juice-type-' + role + ')',
              letterSpacing: 'var(--juice-tracking-' + role + ')',
              fontVariantNumeric: role === 'value' ? 'tabular-nums' : undefined,
            }}>
              {sample}
            </dd>
          </div>
        ))}
      </dl>
    </ScrollArea>
  );
}

export function StylePreview() {
  const [layout, setLayout] = useState<Layout>(() =>
    typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse), (max-width: 600px)').matches ? 'mobile' : 'web',
  );
  const [motion, setMotion] = useState(true);
  const { active } = useJuiceMotion();

  return (
    <>
      <div className="site-style-preview">
        <div className="site-style-controls">
          <SegmentedControl<Layout> aria-label="Preview layout" role="group" value={layout} options={layouts} onChange={setLayout} />
          <Switch checked={motion && active} disabled={!active} onChange={setMotion} label="Motion" />
        </div>
        <div className="site-style-stage">
          <JuiceProvider device={layout} animate={motion}>
            <RunTimelineExample id="style-run-demo" />
          </JuiceProvider>
        </div>
      </div>
      <p className="site-doc-p">
        <strong>Open Read feedback.</strong> Press again before it finishes. The arrow and the next row reverse together.
        A step takes 340 ms to open and 270 ms to close. With reduced motion, the same step opens immediately.
      </p>
      <h2 className="site-doc-h2">Web, mobile and H5</h2>
      <p className="site-doc-p">
        Web controls start at 36 px. Touch layouts use 44 px for primary actions. For an embedded web view,
        set <code>device="h5"</code> on <code>JuiceProvider</code> or <code>JProvider</code>. This keeps the
        touch targets and trims the space around them. A host that already handles the bottom inset can set{' '}
        <code>--juice-safe-bottom</code> to <code>0px</code>.
      </p>
      <h2 className="site-doc-h2">Type scale</h2>
      <p className="site-doc-p">
        Each sample shows its size and weight in the selected layout. Use a title for the task, a medium label
        for the action and a quieter caption for time or supporting detail.
      </p>
      <TypeScale layout={layout} />
    </>
  );
}
