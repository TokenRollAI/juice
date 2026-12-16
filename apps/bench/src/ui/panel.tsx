import { lazy, Suspense, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { usePresence } from 'motion/react';
import { ArrowUpRight, X } from 'lucide-react';
import { IconButton, Link, SegmentedControl, Sheet, Spinner, type JuiceSpring } from '@tokenroll/juice';
import { exhibits, studioTitles, type Exhibit } from '../playground/recipes.ts';
import { reactInstallCommand, VUE_INSTALL } from '../example-source.ts';
import { Snippet } from '../code-highlight.tsx';
import { exampleSetup, INIT_COMMAND } from './install-mode.ts';
import { useCopyField } from './feedback.tsx';
import { Boundary } from './boundary.tsx';
import Search from './search.tsx';
import './panel.css';

export { preloadSearch } from './search.tsx';
const StudioPanel = lazy(() => import('./studio-panel.tsx'));
const sources = import.meta.glob<string>('../playground/examples/*.{tsx,css}', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const titles = { ...studioTitles, setup: 'Get started', ai: 'For AI', search: 'Components & docs' };
export type PanelId = keyof typeof titles | Exhibit;

export function Drawer({
  heading,
  children,
  close,
  side = 'right',
}: {
  heading: string;
  children: ReactNode;
  close: () => void;
  side?: 'left' | 'right';
}) {
  const [present, safeToRemove] = usePresence();
  const [surface, setSurface] = useState<HTMLDivElement | null>(null);
  const origin = useRef(location.hash);
  // The outer AnimatePresence owns the route. Sheet owns its own exit,
  // including instant dismissal and a shortcut that reverses the slide.
  useLayoutEffect(() => {
    if (!present && !surface) safeToRemove?.();
  }, [present, surface, safeToRemove]);
  return (
    <Sheet.Root side={side} open={present} onOpenChange={(open) => { if (!open) close(); }}>
      <Sheet.Overlay className="drawer-overlay" />
      <Sheet.Content
        className="drawer"
        ref={setSurface}
        onCloseAutoFocus={(event) => {
          if (location.hash === origin.current) return;
          event.preventDefault();
          document.getElementById('main-content')?.focus({ preventScroll: true });
        }}
      >
        <Sheet.Header className="sheet-head">
          <Sheet.Title>{heading}</Sheet.Title>
          <Sheet.Close asChild>
            <IconButton label="Close panel" variant="ghost" size="md">
              <X size={21} />
            </IconButton>
          </Sheet.Close>
        </Sheet.Header>
        <Sheet.Body className="sheet-body">
          <Boundary key={heading}>{children}</Boundary>
        </Sheet.Body>
      </Sheet.Content>
    </Sheet.Root>
  );
}

function QuickStart({ close }: { close: () => void }) {
  const [lang, setLang] = useState<'react' | 'vue'>('react');
  const vue = lang === 'vue';
  return (
    <>
      <p>Run this in your React 18/19 or Vue 3.4+ app with Node.js 22+. Juice detects your framework and package manager.</p>
      <Snippet label="Terminal" code={INIT_COMMAND} />
      <SegmentedControl
        role="group"
        aria-label="Framework"
        value={lang}
        onChange={setLang}
        options={[
          { value: 'react', label: 'React' },
          { value: 'vue', label: 'Vue 3' },
        ]}
      />
      <div key={lang} className="enter">
        <p>Or install manually with <code>{vue ? VUE_INSTALL : reactInstallCommand()}</code>.</p>
        <Snippet label={vue ? 'Settings.vue' : 'Settings.tsx'} code={vue ? vueExample : reactExample} />
        <p>Your bundler includes styles and motion. No provider or plugin needed.</p>
        <Link className="inline-link" href="#/docs/installation" onClick={close}>
          Installation guide <ArrowUpRight size={15} />
        </Link>
      </div>
    </>
  );
}

function Example({ name, spring, prompt }: { name: Exhibit; spring: JuiceSpring; prompt: string }) {
  const prefix = '../playground/examples/' + name;
  const source = sources[prefix + '.tsx']!;
  const css = sources[prefix + '.css']!;
  const example =
    source.trim() +
    '\n\nexport default function Example() {\n  return <' +
    name +
    ' spring={' +
    JSON.stringify(spring) +
    '} />\n}';
  const install = reactInstallCommand(source);
  const { copyButton, manualCopy } = useCopyField(
    [prompt, exampleSetup('npm', install), 'Example.tsx', example, name + '.css', css].join('\n\n'),
  );
  return (
    <>
      <p>These files use your current spring and speed. Save them in the same folder.</p>
      {copyButton}
      {manualCopy}
      <Snippet label="Terminal" code={install} />
      <Snippet label="Example.tsx" code={example} />
      <Snippet label={name + '.css'} code={css} />
    </>
  );
}

export function Panel({
  panel,
  prompt,
  spring,
  close,
  toggleTheme,
}: {
  panel: PanelId;
  prompt: string;
  spring: JuiceSpring;
  close: () => void;
  toggleTheme: () => void;
}) {
  const heading = panel in exhibits ? exhibits[panel as Exhibit].title : titles[panel as keyof typeof titles];
  return (
    <Drawer heading={heading} close={close}>
      <div className={'panel-view enter is-' + panel} key={panel}>
        {panel === 'search' ? (
          <Search close={close} toggleTheme={toggleTheme} />
        ) : panel === 'setup' ? (
          <QuickStart close={close} />
        ) : panel === 'ai' ? (
          <>
            <p>Give your coding assistant the setup, theme and spring you’re using here.</p>
            <Snippet label="Project instructions" code={prompt} />
            <h3>Install the Juice skill</h3>
            <Snippet label="Terminal" code="npx skills add TokenRollAI/juice" />
            <Link className="inline-link" href="#/patterns/review" onClick={close}>
              Review AI suggestions <ArrowUpRight size={15} />
            </Link>
            <Link className="inline-link" href="#/docs/agent-bridge-joplo" onClick={close}>
              Try the agent bridge <ArrowUpRight size={15} />
            </Link>
          </>
        ) : Object.hasOwn(studioTitles, panel) ? (
          <Suspense fallback={<Spinner label="Opening example…" />}>
            <StudioPanel id={panel as keyof typeof studioTitles} prompt={prompt} />
          </Suspense>
        ) : (
          <Example name={panel as Exhibit} spring={spring} prompt={prompt} />
        )}
      </div>
    </Drawer>
  );
}

const reactExample = `'use client';

import { Switch } from '@tokenroll/juice';

export default function Settings() {
  return <Switch defaultChecked label="Notifications" />;
}`;

const vueExample = `<script setup lang="ts">
import { ref } from 'vue';
import { JSwitch } from '@tokenroll/juice-vue';

const on = ref(true);
</script>

<template>
  <JSwitch v-model="on" aria-label="Notifications" />
</template>`;
