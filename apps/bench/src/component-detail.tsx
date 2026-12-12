import { usePreviewHeight } from './ui/preview-height.ts';
import { useInstallMode, modes } from './ui/install-mode.ts';
import { componentSource } from './ui/component-source.ts';
import { AgentActions } from './ui/agent-actions.tsx';
import BlockView from './block-view.tsx';
import { lazy, Suspense, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight } from 'lucide-react';
import { CopySnippet, JuiceProvider, SegmentedControl, Tabs, usePrefersReducedMotion } from '@tokenroll/juice';
import { ORDERED_COMPONENTS, buildVueExampleCode, type EnrichedComponentEntry } from './component-meta.ts';
import { ExampleCode } from './code-highlight.tsx';
import { useCopyField } from './ui/feedback.tsx';
import { Boundary } from './ui/boundary.tsx';

const VueExample = lazy(() => import('./vue-example.tsx'));

function Stage({ children, visible, animate }: { children: ReactNode; visible: boolean; animate: boolean }) {
  const content = usePreviewHeight(visible && animate);
  return (
    <div className="site-comp-preview-frame">
      <div ref={content} className="site-comp-stage-inner">
        <div className="site-comp-stage-canvas">{children}</div>
      </div>
    </div>
  );
}

// Short imports wrap with the card. Longer snippets get their own Tab stop
// only when there is more code to scroll to.
function ImportLine({ text }: { text: string }) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const code = ref.current!;
    const update = () => {
      if (code.scrollHeight > code.clientHeight + 1) code.tabIndex = 0;
      else code.removeAttribute('tabindex');
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(code);
    return () => observer.disconnect();
  }, [text]);
  return <code ref={ref} className="enter">{text}</code>;
}

export function ComponentDetail({
  entry,
  prompt,
  usingVue = false,
}: {
  entry: EnrichedComponentEntry;
  prompt: string;
  usingVue?: boolean;
}) {
  const [view, setView] = useState('preview');
  const [version, reset] = useState(0);
  const lang = usingVue ? 'vue' : 'react';
  const [preference, chooseMode] = useInstallMode();
  const [fill, setFill] = useState<'slab' | 'solid'>('slab');
  const [motion, setMotion] = useState<'spring' | 'static'>('spring');
  const reduced = usePrefersReducedMotion();
  const animate = motion === 'spring' && !reduced;
  const { block } = entry;
  const index = ORDERED_COMPONENTS.indexOf(entry);
  const prev = ORDERED_COMPONENTS[index - 1],
    next = ORDERED_COMPONENTS[index + 1];
  const { mode, example, filename, install, hint, agentId, context, supportsVue } = componentSource(
    entry,
    prompt,
    usingVue,
    preference,
  );
  const importLine =
    !usingVue && mode === 'npm'
      ? entry.importLine
      : (
          example.match(
            /import\s*\{[^}]+\}\s*from ['"](?:@tokenroll\/juice-vue|\.\/components\/juice\/[^'"]+)['"];/g,
          ) ?? []
        )
          .map((line) => line.replace(/\s+/g, ' '))
          .join('\n');
  const { copyButton, manualCopy } = useCopyField(context);
  const imports = useCopyField(importLine, 'Copy import statement');
  const controls = !!block.agentActions.length && (
    <AgentActions
      key={lang}
      id={agentId}
      actions={block.agentActions}
      reveal={() => setView('preview')}
      reset={() => reset((value) => value + 1)}
    />
  );
  const componentLink = (next: EnrichedComponentEntry) =>
    '#/components/' + next.block.id + (usingVue && buildVueExampleCode(next).supported ? '?framework=vue' : '');
  return (
    <article className="site-comp-article">
      <header className="site-comp-header">
        <nav className="site-comp-breadcrumb" aria-label="Breadcrumb">
          <a href="#/components/overview">Components</a>
          <ChevronRight size={13} />
          <span>{entry.pillarLabel}</span>
        </nav>
        <div className="site-detail-title">
          <h1 className="site-comp-h1">{entry.title}</h1>
          {copyButton}
        </div>
        {manualCopy}
        <p className="site-comp-lead">{block.summary}</p>
        {importLine && (
          <div className="site-import-chip">
            <ImportLine key={importLine} text={importLine} />
            {imports.copyButton}
          </div>
        )}
        {imports.manualCopy}
      </header>

      <Tabs.Root className="site-comp-section" aria-label="Example" value={view} onValueChange={setView} variant="line">
        <div className="site-stage-toolbar">
          <Tabs.List aria-label="Example view">
            <Tabs.Trigger value="preview">Preview</Tabs.Trigger>
            <Tabs.Trigger value="code">Code</Tabs.Trigger>
          </Tabs.List>
          {supportsVue && (
            <SegmentedControl
              className="site-stage-language"
              role="group"
              aria-label="Code language"
              value={lang}
              onChange={(language) => {
                location.hash = '/components/' + block.id + (language === 'vue' ? '?framework=vue' : '');
              }}
              options={[
                { value: 'react', label: 'React' },
                { value: 'vue', label: 'Vue 3' },
              ]}
            />
          )}
          <div className="site-stage-controls enter" key={view}>
            {view === 'preview' ? (
              <>
                <SegmentedControl
                  role="group"
                  aria-label="Surface"
                  value={fill}
                  onChange={setFill}
                  options={[
                    { value: 'slab', label: 'Slab' },
                    { value: 'solid', label: 'Solid' },
                  ]}
                />
                <SegmentedControl
                  role="group"
                  aria-label="Motion"
                  value={animate ? 'spring' : 'static'}
                  onChange={setMotion}
                  options={[
                    {
                      value: 'spring',
                      label: 'Spring',
                      disabled: reduced,
                      title: reduced ? 'Reduced motion enabled' : undefined,
                    },
                    { value: 'static', label: 'Static' },
                  ]}
                />
              </>
            ) : (
              <>
                {!usingVue && (
                  <SegmentedControl
                    role="group"
                    aria-label="Imports for"
                    value={mode}
                    onChange={chooseMode}
                    options={modes.filter((option) => option.value !== 'shadcn' || entry.shadcnItem)}
                  />
                )}
              </>
            )}
          </div>
        </div>
        <Tabs.Panel value="preview" keepMounted className="enter">
          <Stage visible={view === 'preview'} animate={animate}>
            <JuiceProvider fill={fill} animate={animate}>
              <Boundary key={lang + version}>
                {usingVue ? (
                  <Suspense
                    fallback={
                      <div className="site-loading" role="status">
                        Opening Vue preview…
                      </div>
                    }
                  >
                    <VueExample id={block.id} />
                  </Suspense>
                ) : (
                  <BlockView block={block} />
                )}
              </Boundary>
            </JuiceProvider>
          </Stage>
        </Tabs.Panel>
        <Tabs.Panel value="code" className="site-comp-code-frame enter">
          <ExampleCode key={mode + lang} code={example} filename={filename} />
        </Tabs.Panel>
      </Tabs.Root>

      {view === 'preview' && controls}
      <section className="site-comp-section" aria-label="Installation">
        <div className="site-comp-section-head">
          <h2 className="site-comp-h2">Installation</h2>
          {!usingVue && (
            <SegmentedControl
              role="group"
              aria-label="Installation method"
              value={mode}
              options={modes.filter((option) => option.value !== 'shadcn' || entry.shadcnItem)}
              onChange={chooseMode}
            />
          )}
        </div>
        <div className="site-comp-install-pane enter" key={install}>
          <CopySnippet label="Terminal" copyLabel="Copy install command" code={install} />
          <p className="site-comp-install-note">{hint}</p>
        </div>
      </section>

      {view === 'code' && controls}
      <nav className="site-comp-pager" aria-label="Component pagination">
        {prev ? (
          <a className="site-comp-pager-card" href={componentLink(prev)}>
            <span className="site-comp-pager-dir">
              <ArrowLeft size={14} />
              Previous
            </span>
            <span className="site-comp-pager-title">{prev.title}</span>
          </a>
        ) : (
          <span />
        )}
        {next ? (
          <a className="site-comp-pager-card site-comp-pager-card-next" href={componentLink(next)}>
            <span className="site-comp-pager-dir">
              Next
              <ArrowRight size={14} />
            </span>
            <span className="site-comp-pager-title">{next.title}</span>
          </a>
        ) : (
          <span />
        )}
      </nav>
    </article>
  );
}
