import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { JuiceProvider, ScrollArea, SegmentedControl, Slider, StateButton, Switch, Tabs, useJuiceMotion } from '@tokenroll/juice';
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

function RoleExample({ layout, motion, children, roles, instruction }: {
  layout: Layout;
  motion: boolean;
  children: ReactNode;
  roles: [string, string][];
  instruction: ReactNode;
}) {
  return (
    <>
      <div className="site-style-stage">
        <JuiceProvider device={layout} animate={motion}>{children}</JuiceProvider>
      </div>
      <p className="site-doc-p">{instruction}</p>
      <dl className="site-content-roles">
        {roles.map(([role, use]) => (
          <div key={role}>
            <dt><code>content/{role}</code></dt>
            <dd>{use}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

export function StylePreview() {
  const [layout, setLayout] = useState<Layout>(() =>
    typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse), (max-width: 600px)').matches ? 'mobile' : 'web',
  );
  const [motion, setMotion] = useState(true);
  const [memory, setMemory] = useState(2048);
  const { active } = useJuiceMotion();

  return (
    <>
      <Tabs.Root className="site-style-preview" defaultValue="slider" variant="line">
        <div className="site-style-controls">
          <Tabs.List aria-label="Content examples">
            <Tabs.Trigger value="slider">Slider</Tabs.Trigger>
            <Tabs.Trigger value="transfer">State Button</Tabs.Trigger>
            <Tabs.Trigger value="timeline">Timeline</Tabs.Trigger>
          </Tabs.List>
          <div className="site-style-options">
            <SegmentedControl<Layout> aria-label="Preview layout" role="group" value={layout} options={layouts} onChange={setLayout} />
            <Switch checked={motion && active} disabled={!active} onChange={setMotion} label="Motion" />
          </div>
        </div>
        <Tabs.Panel value="slider">
          <RoleExample layout={layout} motion={motion}
            instruction={<><strong>Drag away from the current value.</strong> The number follows your choice.
              A diamond marks where you started. Press Esc during a drag to restore that value.</>}
            roles={[
              ['subject', 'Memory names the setting. Keep it visible while the value changes.'],
              ['value', 'Give the current amount the most weight. Align the digits as they change.'],
              ['unit', 'Keep MB on the same baseline and in the same place.'],
              ['hint', '256 MB per step explains how much one adjustment changes.'],
              ['reference', 'The endpoints stay visible. The starting mark fades when you release.'],
            ]}>
            <div className="j-slab site-memory-example">
              <Slider label="Memory" description="256 MB per step" unit="MB"
                min={512} max={8192} step={256} value={memory} onChange={setMemory} />
            </div>
          </RoleExample>
        </Tabs.Panel>
        <Tabs.Panel value="transfer">
          <RoleExample layout={layout} motion={motion}
            instruction={<><strong>Try the simulated transfer.</strong> Check the recipient before confirming.
              The amount stays visible as the action changes. Set <code>--juice-feature-value-size: 1em</code>
              {' '}to use the regular value size. No money moves.</>}
            roles={[
              ['value', 'Keep the amount in place through review, submission and settlement.'],
              ['identifier', 'Show the complete address so the recipient can be verified.'],
              ['status', 'Sending describes work in progress. Only a confirmed result can say Settled.'],
              ['action', 'Name the next step. Repeat the amount on the confirmation button.'],
            ]}>
            <StateButton id="style-transfer-demo" amount={320} />
          </RoleExample>
        </Tabs.Panel>
        <Tabs.Panel value="timeline">
          <RoleExample layout={layout} motion={motion}
            instruction={<><strong>Open Read feedback.</strong> Press again before it finishes.
              The arrow and the next row reverse together. Steps open in 340 ms and close in 270 ms.
              With reduced motion they change immediately.</>}
            roles={[
              ['subject', 'Start with the step name. It stays in place when the details open.'],
              ['metadata', '12 replies gives context. Keep the count quieter than the step name.'],
              ['body', 'Use sentences for the findings. Let them wrap at narrow widths.'],
              ['status', 'Your turn identifies the step waiting for a decision.'],
            ]}>
            <RunTimelineExample id="style-run-demo" />
          </RoleExample>
        </Tabs.Panel>
      </Tabs.Root>
      <p className="site-doc-p">
        In CSS, pair <code>--juice-content-value-font</code> with <code>--juice-content-value-tracking</code>
        {' '}and <code>--juice-content-value-ink</code>. Replace <code>value</code> with a role above.
        Actions take their text color from the button surface.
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
