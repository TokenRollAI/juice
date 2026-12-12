import Bell from '../studio/notification-bell.tsx';
import Hold from '../studio/hold-to-confirm.tsx';
import Reactions from '../studio/reaction-bar.tsx';
import Export from '../studio/progress-button.tsx';
import Metric from '../studio/metric-card.tsx';
import Checkpoint from '../studio/run-checkpoint.tsx';

// Import the same examples that people copy from the component pages.
const demos = {
  'notification-bell': Bell,
  'hold-to-confirm': Hold,
  'reaction-bar': Reactions,
  'progress-button': Export,
  'metric-card': Metric,
  'run-checkpoint': Checkpoint,
};

export type StudioId = keyof typeof demos;

export default function StudioSample({ id }: { id: StudioId }) {
  const Demo = demos[id];
  return <Demo />;
}
