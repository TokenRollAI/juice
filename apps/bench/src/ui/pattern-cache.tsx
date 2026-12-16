import { createContext, useEffect, useState, type ReactNode } from 'react';
import type { PatternSessions } from '../pattern-sessions.ts';
import type { SpotlightValues } from '../visual-examples.tsx';
import type { Category } from '../playground/collection.tsx';
import type { WorkflowId } from '../playground/workflow-samples.tsx';
import type { Device, Mailbox } from '../mail/mailbox.ts';

// Keep one set of data per open playground. The models themselves stay in
// the lazy workflow chunk. No draft, selection or history goes into storage.
type Cache = {
  spotlight: SpotlightValues;
  sessions?: PatternSessions;
  workflow?: WorkflowId;
  filter?: Category;
  bell?: { count: number; muted: boolean };
  mail?: Mailbox;
  mailPreview?: Device;
};
export const PatternCache = createContext<Cache | null>(null);

export function PatternProvider({ children }: { children: ReactNode }) {
  const [cache] = useState<Cache>(() => ({ spotlight: {} }));
  useEffect(() => () => cache.sessions?.dispose(), [cache]);
  return <PatternCache.Provider value={cache}>{children}</PatternCache.Provider>;
}
