import { useLayoutEffect, useState } from 'react';
import { MetricCard, SegmentedControl, Slider, Surface, Switch, type JuiceSpring } from '@tokenroll/juice';
import './visual-language.css';

const views = {
  Day: [580, 978, 1104, 1235, 962, 1422, 1820],
  Week: [4760, 7923, 6102, 9572, 8127, 11040, 12806],
  Month: [25408, 17664, 32199, 28541, 42311, 53892, 51482],
};
type Period = keyof typeof views;
export type SpotlightValues = { period?: Period; ram?: number; gb?: boolean };
type ExampleProps = { spring?: JuiceSpring; remember?: SpotlightValues };

const periods = (Object.keys(views) as Period[]).map(value => ({ label: value, value }));

export function Readership({ spring, remember }: ExampleProps) {
  const [period, setPeriod] = useState<Period>(remember?.period ?? 'Week');
  useLayoutEffect(() => {
    if (remember) remember.period = period;
  }, [remember, period]);
  const series = views[period];
  return (
    <Surface className="j-slab j-task-card visual-reads">
      <MetricCard className="visual-count" label="Article reads" trend={series}
        value={series.at(-1)!} previous={series.at(-2)!} comparisonLabel={'last ' + period.toLowerCase()} />
      <SegmentedControl role="group" aria-label="Reading period" spring={spring} value={period} onChange={setPeriod} options={periods} />
    </Surface>
  );
}

export function Memory({ spring, remember }: ExampleProps) {
  const [ram, setRam] = useState(remember?.ram ?? 3584);
  const [gb, setUnit] = useState(remember?.gb ?? false);
  useLayoutEffect(() => {
    if (remember) Object.assign(remember, { ram, gb });
  }, [remember, ram, gb]);
  const scale = gb ? 1024 : 1;
  return (
    <Surface className="j-slab j-task-card visual-memory">
      <Slider
        label="Memory"
        description={gb ? '0.25 GB per step' : '256 MB per step'}
        unit={gb ? 'GB' : 'MB'}
        min={512 / scale}
        max={8192 / scale}
        step={256 / scale}
        value={ram / scale}
        onChange={next => setRam(Math.round(next * scale))}
      />
      <div className="visual-unit">
        <Switch label="Show in GB" checked={gb} onChange={setUnit} spring={spring} />
      </div>
    </Surface>
  );
}
