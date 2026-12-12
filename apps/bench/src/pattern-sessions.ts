import { useContext, useEffect, useState } from 'react';
import { PatternCache } from './ui/pattern-cache.tsx';
import { createRelease } from './patterns/agent-model.ts';
import { createBriefing } from './patterns/briefing-model.ts';
import { createDelight } from './patterns/delight-model.ts';
import { createInbox } from './patterns/inbox-model.ts';
import { createLibrary } from './patterns/library-model.ts';
import { createReading } from './patterns/reading-model.ts';
import { createReview } from './patterns/review-model.ts';
import { createSettings } from './patterns/settings-model.ts';
import { createWorkspace } from './patterns/workspace-model.ts';

export type PatternSession = { reset(): void; dispose(): void };

// Retain data separately from the renderer. Only the visible scene registers with the bridge.
export function createPatternSessions() {
  const sessions = {
    agent: createRelease(),
    briefing: createBriefing(),
    delight: createDelight(),
    inbox: createInbox(),
    library: createLibrary(),
    reading: createReading(),
    review: createReview(),
    settings: createSettings(),
    workspace: createWorkspace(),
  };
  return {
    models: sessions,
    forPattern: (id: string) => sessions[id as keyof typeof sessions],
    guideSteps: new Map<string, number>(),
    dispose: () => Object.values(sessions).forEach((session) => session.dispose()),
  };
}

export type PatternSessions = ReturnType<typeof createPatternSessions>;

export function usePatternSessions() {
  const cache = useContext(PatternCache);
  const [sessions] = useState(() => (cache ? (cache.sessions ??= createPatternSessions()) : createPatternSessions()));
  useEffect(() => (cache ? undefined : sessions.dispose), [cache, sessions]);
  return sessions;
}
