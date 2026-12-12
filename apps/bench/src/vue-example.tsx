import { useLayoutEffect, useRef } from 'react';
import { createApp, h, shallowReactive, type Component } from 'vue';
import { useJuice, useJuiceMotion } from '@tokenroll/juice';
import { JProvider } from '@tokenroll/juice-vue';

// The SFC copied from Code is the one running here. The host only supplies
// the current appearance, so changing the surface doesn't reset the example.
const examples = import.meta.glob<Component>('./studio/*.vue', { eager: true, import: 'default' });

export default function VueExample({ id }: { id: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const { theme, fill, sound } = useJuice();
  const { active } = useJuiceMotion();
  const config = useRef(shallowReactive({ theme, fill, sound, animate: active }));
  useLayoutEffect(() => {
    Object.assign(config.current, { theme, fill, sound, animate: active });
  }, [theme, fill, sound, active]);
  useLayoutEffect(() => {
    const demo = examples['./studio/' + id + '.vue'];
    if (!demo) throw new Error('Missing Vue example ' + id);
    const props = id === 'tool-approval-gate' ? { localPreview: true } : {};
    const app = createApp({
      render: () => h(JProvider, { ...config.current }, { default: () => h(demo, props) }),
    });
    app.mount(frame.current!);
    return () => app.unmount();
  }, [id]);

  return <div ref={frame} className="site-vue-canvas enter" data-framework="vue" />;
}
