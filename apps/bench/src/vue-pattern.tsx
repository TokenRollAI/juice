import { useLayoutEffect, useRef } from 'react';
import type { PatternSession } from './pattern-sessions.ts';
import { createApp, type Component } from 'vue';

const demos = import.meta.glob<Component>('./patterns/*.vue', { eager: true, import: 'default' });

// Only load Vue when its preview is selected. Both frameworks use one agent registry
// and stylesheet, so unmount the previous example before registering the next one.
export default function VuePattern({ id, session }: { id: string; session?: PatternSession }) {
  const element = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const demo = demos['./patterns/' + id + '.vue'];
    if (!demo) throw new Error('Missing Vue pattern ' + id);
    const app = createApp(demo, session ? { session } : undefined);
    app.mount(element.current!);
    return () => app.unmount();
  }, [id, session]);
  return <div ref={element} data-framework="vue" />;
}
