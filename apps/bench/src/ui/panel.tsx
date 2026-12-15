import { lazy, Suspense, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { m, useIsPresent } from 'motion/react';
import { ArrowUpRight, X } from 'lucide-react';
import { JUICE_EASE, SegmentedControl, useJuiceMotion, type JuiceSpring } from '@tokenroll/juice';
import { exhibits, studioTitles, type Exhibit } from '../playground/recipes.ts';
import { reactInstallCommand, VUE_INSTALL } from '../example-source.ts';
import { Snippet } from '../code-highlight.tsx';
import { exampleSetup, INIT_COMMAND } from './install-mode.ts';
import { useCopyField } from './feedback.tsx';
import { Boundary } from './boundary.tsx';
import './panel.css';

export const preloadSearch = () => import('./search.tsx');
const StudioPanel = lazy(() => import('./studio-panel.tsx'));
const Search = lazy(preloadSearch);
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
  const ref = useRef<HTMLDialogElement>(null);
  const { active } = useJuiceMotion();
  const present = useIsPresent();
  useLayoutEffect(() => {
    const dialog = ref.current!;
    const trigger = document.activeElement;
    const origin = location.hash;
    dialog.showModal();
    return () => {
      dialog.close();
      if (location.hash !== origin) document.getElementById('main-content')?.focus({ preventScroll: true });
      else if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    if (!present) {
      // Chromium can keep sending keys to an inert input until the next paint.
      const focused = dialog.ownerDocument.activeElement;
      if (focused instanceof HTMLElement && dialog.contains(focused)) focused.blur();
      return;
    }
    // A shortcut can reverse the exit without remounting the drawer.
    const target = dialog.querySelector<HTMLElement>('.finder input') ?? dialog.querySelector<HTMLElement>('.sheet-head button');
    target?.focus({ preventScroll: true });
  }, [present]);
  const offset = active ? (side === 'right' ? '100%' : '-100%') : '0%';
  return (
    <m.dialog
      className="drawer"
      ref={ref}
      aria-label={heading}
      data-side={side}
      data-present={present}
      inert={!present}
      initial={{ x: offset }}
      animate={{ x: '0%' }}
      exit={{ x: offset }}
      transition={{ duration: active ? (present ? 0.32 : 0.2) : 0, ease: JUICE_EASE }}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.currentTarget !== e.target) return;
        const rect = e.currentTarget.getBoundingClientRect();
        if (e.clientX < rect.left || e.clientX > rect.right) close();
      }}
    >
      <div className="row sheet-head">
        <h2>{heading}</h2>
        <button className="icon" aria-label="Close panel" onClick={close}>
          <X size={21} />
        </button>
      </div>
      <div className="sheet-body">
        <Boundary>{children}</Boundary>
      </div>
    </m.dialog>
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
        <a className="inline-link" href="#/docs/installation" onClick={close}>
          Installation guide <ArrowUpRight size={15} />
        </a>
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
          <Suspense fallback={<p role="status">Opening search…</p>}>
            <Search close={close} toggleTheme={toggleTheme} />
          </Suspense>
        ) : panel === 'setup' ? (
          <QuickStart close={close} />
        ) : panel === 'ai' ? (
          <>
            <p>Give your coding assistant the setup, theme and spring you’re using here.</p>
            <Snippet label="Project instructions" code={prompt} />
            <h3>Install the Juice skill</h3>
            <Snippet label="Terminal" code="npx skills add TokenRollAI/juice" />
            <a className="inline-link" href="#/patterns/review" onClick={close}>
              Review AI suggestions <ArrowUpRight size={15} />
            </a>
            <a className="inline-link" href="#/docs/agent-bridge-joplo" onClick={close}>
              Try the agent bridge <ArrowUpRight size={15} />
            </a>
          </>
        ) : Object.hasOwn(studioTitles, panel) ? (
          <Suspense fallback={<p role="status">Opening example…</p>}>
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
