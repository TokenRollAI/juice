import { usePatternSessions, type PatternSessions } from '../pattern-sessions.ts';
import Briefing from '../patterns/briefing.tsx';
import Analytics from '../patterns/workspace.tsx';
import Agent from '../patterns/agent.tsx';
import Inbox from '../patterns/inbox.tsx';
import Release from '../patterns/delight.tsx';

type Models = PatternSessions['models'];
const demos = {
  workspace: (models: Models) => <Analytics session={models.workspace} />,
  briefing: (models: Models) => <Briefing session={models.briefing} />,
  agent: (models: Models) => <Agent session={models.agent} />,
  inbox: (models: Models) => <Inbox session={models.inbox} />,
  delight: (models: Models) => <Release session={models.delight} />,
};
export type WorkflowId = keyof typeof demos;

export default function WorkflowSample({ id }: { id: WorkflowId }) {
  const { models } = usePatternSessions();
  return demos[id](models);
}
