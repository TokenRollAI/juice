import { createContext, useEffect, useState, type ReactNode } from 'react';
import type { PatternSessions } from '../pattern-sessions.ts';
import type { WorkflowId } from '../playground/workflow-samples.tsx';
import type { Device, Mailbox } from '../mail/mailbox.ts';

// Keep one set of data per open playground. The models themselves stay in
// the lazy workflow chunk. No draft, selection or history goes into storage.
type Cache = { sessions?: PatternSessions; workflow?: WorkflowId; mail?: Mailbox; mailPreview?: Device };
export const PatternCache = createContext<Cache | null>(null);

export function PatternProvider({ children }: { children: ReactNode }) {
  const [cache] = useState<Cache>(() => ({}));
  useEffect(() => () => cache.sessions?.dispose(), [cache]);
  return <PatternCache.Provider value={cache}>{children}</PatternCache.Provider>;
}
