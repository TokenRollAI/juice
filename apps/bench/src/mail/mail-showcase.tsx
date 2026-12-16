import { lazy, Suspense, useContext, useLayoutEffect, useReducer, useRef, useState, type CSSProperties } from 'react';
import { Check, ChevronDown, Monitor, Moon, Radius, RotateCcw, Smartphone, Sun, Type } from 'lucide-react';
import {
  Button,
  DropdownMenu,
  IconButton,
  JuiceProvider,
  RadioGroup,
  Separator,
  Spinner,
  Surface,
  Tabs,
  Textarea,
  useJuice,
  useJuiceAgentNode,
} from '@tokenroll/juice';
import { JuiceSwap } from '@tokenroll/juice/motion';
import { ACCENTS, accentStyles, getAccentSpec, siteAccent, type Accent } from '../palette.ts';
import { instructions, springFor, type Tuning } from '../playground/recipes.ts';
import { reactInstallCommand } from '../example-source.ts';
import { projectSetup } from '../ui/install-mode.ts';
import { CopyAction } from '../ui/feedback.tsx';
import { Boundary } from '../ui/boundary.tsx';
import { PatternCache } from '../ui/pattern-cache.tsx';
import { initialMailbox, mailbox, notices, owner, type Device, type Look } from './mailbox.ts';
import './mail.css';

// Keep the embedded product and its photographs out of component and docs visits.
const MailWindow = lazy(() => import('./mail-window.tsx'));
const fonts = { Inter: 'Inter', Mono: '"JetBrains Mono", monospace', Serif: 'Georgia, serif' };
const radii = { Square: 4, Soft: 12, Round: 20 };

function AppearanceMenu<T extends string>({
  name,
  options,
  value,
  change,
}: {
  name: 'Font' | 'Corners';
  options: Record<T, unknown>;
  value: T;
  change: (value: T) => void;
}) {
  const Glyph = name === 'Font' ? Type : Radius;
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button
          variant="ghost"
          className="mail-choose"
          aria-label={name + ', ' + value}
          title={name}
          leftIcon={<Glyph size={18} />}
          rightIcon={<ChevronDown size={14} />}
        >
          <JuiceSwap className="mail-choice" state={value}>
            {value}
          </JuiceSwap>
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content aria-label={name} placement="top">
          <DropdownMenu.Label>{name}</DropdownMenu.Label>
          <DropdownMenu.RadioGroup value={value} onValueChange={(v) => change(v as T)}>
            {Object.keys(options).map((option) => (
              <DropdownMenu.RadioItem value={option} key={option}>
                <span style={name === 'Font' ? { fontFamily: fonts[option as keyof typeof fonts] } : undefined}>
                  {option}
                </span>
                <DropdownMenu.ItemIndicator>
                  <Check size={15} />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function Appearance({ look, change }: { look: Required<Look>; change: (patch: Partial<Look>) => void }) {
  const dark = look.theme === 'dark';
  const switchTheme = dark ? 'Use light mail theme' : 'Use dark mail theme';
  return (
    <Surface variant="flat" padding="none" className="mail-dock" role="group" aria-label="Mail appearance">
      <RadioGroup.Root
        className="mail-accents"
        aria-label="Mail accent"
        orientation="horizontal"
        value={look.accent}
        onValueChange={(id) => {
          const color = ACCENTS.find((a) => a.id === id);
          if (color) change({ accent: color.id });
        }}
      >
        <span>Accent</span>
        {ACCENTS.map((a) => (
          <RadioGroup.Swatch
            key={a.id}
            label={a.label}
            value={a.id}
            color={dark ? a.dark : a.light}
            checkColor={dark ? (a.onSignalDark ?? a.onSignal) : a.onSignal}
          />
        ))}
      </RadioGroup.Root>
      <Separator className="mail-divider" orientation="vertical" />
      <AppearanceMenu name="Font" options={fonts} value={look.font} change={(font) => change({ font })} />
      <Separator className="mail-divider" orientation="vertical" />
      <AppearanceMenu name="Corners" options={radii} value={look.corners} change={(corners) => change({ corners })} />
      <Separator className="mail-divider" orientation="vertical" />
      <IconButton
        variant="ghost"
        label={switchTheme}
        title={switchTheme}
        onClick={() => change({ theme: dark ? 'light' : 'dark' })}
      >
        <JuiceSwap state={look.theme}>{dark ? <Sun size={19} /> : <Moon size={19} />}</JuiceSwap>
      </IconButton>
    </Surface>
  );
}

function appPrompt(look: Required<Look>, tuning: Tuning) {
  return [
    instructions(look.theme, look.accent === 'juice' ? 'citrus orange' : getAccentSpec(look.accent).label, tuning),
    projectSetup(reactInstallCommand()),
    'Build Juice Mail, a responsive local inbox for a travel magazine, in React 18 or 19. Use fictional data only. Never send a real email.',
    'Use Juice Tabs to switch between Web and Mobile previews. Give the Web mailbox the full stage with a sidebar, searchable list and reader. Center the phone preview. Start with Mobile on small screens and open messages in place with a back button.',
    'Use AppShell.Root and AppShell.Body for the layout. Compose Sidebar.Root with Sidebar.Header, Sidebar.Content, Sidebar.Group, Sidebar.GroupLabel and Sidebar.Footer. Give each Sidebar.Item an icon, an active state and a count where relevant. Collapse to an icon rail at medium widths and a DropdownMenu on narrow screens. Use the accent for the current folder and a tinted surface with an accent border for the selected message.',
    'Share stars, unread counts, archives, replies and drafts. Keep each device’s search and navigation independent. Include an undo action.',
    'Use JuiceProvider with Button, IconButton, Avatar, TextField, Textarea, DropdownMenu and Dialog. On mobile, swipe a SwipeRow to reveal Archive, then tap to confirm. Keep the same action in the reader. Include keyboard controls, named actions and focus return.',
    'Set the interface font to ' +
      fonts[look.font] +
      ' and control corner radius to ' +
      radii[look.corners] +
      'px. Frame the preview with a screen-printed coast scene featuring an orange sky, halftone mountains and turquoise water. Keep the artwork outside the inbox.',
    'Build the list with AppHeader, ScrollArea, Button and EmptyState. Use Toolbar for message actions, Form for drafts, and an inline Alert inside Collapsible for undo and dismissal.',
    'Place RadioGroup.Swatch choices, font and corner menus, and the theme switch in a Surface with vertical Separator elements. Scope appearance changes to the inbox.',
    accentStyles(look.accent),
  ].join('\n\n');
}

function useMailPreview() {
  const cache = useContext(PatternCache);
  const stage = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<'single' | 'rail' | 'full'>('full');
  const [preference, prefer] = useState<Device | undefined>(cache?.mailPreview);
  const preview = preference ?? (layout === 'single' ? 'phone' : 'desktop');

  // Measure the available stage, not the animated device inside it. Choosing a
  // tab pins that preview, even when rotating a phone or resizing an embed.
  useLayoutEffect(() => {
    const el = stage.current!;
    const measure = () => {
      const width = el.getBoundingClientRect().width / parseFloat(getComputedStyle(document.documentElement).fontSize);
      setLayout(width < 36 ? 'single' : width < 48 ? 'rail' : 'full');
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  function select(device: Device) {
    if (cache) cache.mailPreview = device;
    prefer(device);
  }
  return { stage, preview, layout, select };
}

export function MailShowcase({ tuning, accent }: { tuning: Tuning; accent: Accent }) {
  const { theme } = useJuice();
  const spring = springFor(tuning);
  const cache = useContext(PatternCache);
  const { stage, preview, layout, select } = useMailPreview();
  const [state, dispatch] = useReducer(mailbox, cache?.mail, (cached) => cached ?? initialMailbox());
  // A trip to the component docs should not throw away a half-written reply.
  useLayoutEffect(() => {
    if (cache) cache.mail = state;
  }, [cache, state]);
  const [manual, setManual] = useState(false);
  const promptField = useRef<HTMLTextAreaElement>(null);
  const copyButton = useRef<HTMLButtonElement>(null);
  const look = { ...state.look, accent: state.look.accent ?? accent, theme: state.look.theme ?? theme };
  const spec = getAccentSpec(look.accent);
  const prompt = appPrompt(look, tuning);
  const style = {
    ...siteAccent(spec),
    '--mail-radius': radii[look.corners] + 'px',
    '--mail-family': look.font === 'Inter' ? 'var(--juice-font-ui)' : fonts[look.font],
  } as CSSProperties;
  // The demo's public actions never expose or send a visitor's mail or search terms.
  const received = state.items.filter((m) => m.author !== owner);
  const target = (id: unknown) => received.find((m) => m.id === id);
  useJuiceAgentNode(
    'juice-mail',
    'MailShowcase',
    {
      ...look,
      preview: preview === 'phone' ? 'mobile' : 'web',
      inbox: received.filter((m) => m.folder === 'Inbox').map((m) => m.id),
      starred: received.filter((m) => m.starred).map((m) => m.id),
      unread: received.filter((m) => m.unread).map((m) => m.id),
    },
    {
      setPreview(value: unknown) {
        if (value !== 'web' && value !== 'mobile') return false;
        select(value === 'mobile' ? 'phone' : 'desktop');
        return true;
      },
      toggleStar(id: unknown) {
        const message = target(id);
        if (!message) return false;
        dispatch({ type: 'star', id: message.id });
        return true;
      },
      archive(id: unknown) {
        const message = target(id);
        if (!message || message.folder !== 'Inbox') return false;
        dispatch({ type: 'archive', id: message.id });
        return true;
      },
      undoArchive() {
        if (state.notice?.kind !== 'archive') return false;
        dispatch({ type: 'undo' });
        return true;
      },
      setAccent(id: unknown) {
        const entry = ACCENTS.find((a) => a.id === id);
        if (!entry) return false;
        dispatch({ type: 'look', patch: { accent: entry.id } });
        return true;
      },
    },
  );

  return (
    <Tabs.Root
      id="mail"
      role="region"
      aria-labelledby="mail-title"
      className="mail-showcase"
      style={style}
      tabIndex={-1}
      keepMounted
      value={preview}
      onValueChange={(value) => select(value === 'phone' ? 'phone' : 'desktop')}
    >
      <div className="mail-heading">
        <h2 id="mail-title">
          <span>
            One inbox. <em>Two screens.</em>
          </span>
          <span>Juice Mail</span>
        </h2>
        <p>
          <span>Star a message on Web, then switch to Mobile to find it.</span>
          <span>Your messages stay in sync.</span>
        </p>
        <Tabs.List className="mail-tabs juice-root" data-theme={theme} aria-label="Mail preview">
          <Tabs.Trigger value="desktop"><Monitor size={17} aria-hidden="true" /> Web</Tabs.Trigger>
          <Tabs.Trigger value="phone"><Smartphone size={17} aria-hidden="true" /> Mobile</Tabs.Trigger>
        </Tabs.List>
        <div className="mail-controls">
          <Button
            variant="ghost"
            title="Reset demo"
            aria-label="Reset demo"
            leftIcon={<RotateCcw size={16} />}
            onClick={() => {
              dispatch({ type: 'reset' });
              setManual(false);
            }}
          >
            <span>Reset demo</span>
          </Button>
          <CopyAction
            className="mail-copy"
            label="Copy app prompt"
            successLabel="Prompt copied"
            text={prompt}
            buttonRef={copyButton}
            onCopied={() => setManual(false)}
            onDenied={() => {
              setManual(true);
              requestAnimationFrame(() => {
                const field = promptField.current;
                field?.focus({ preventScroll: true });
                field?.select();
                field?.closest('.mail-manual')?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
              });
            }}
          />
        </div>
      </div>
      {manual && (
        <div className="mail-manual">
          <Textarea
            label="Select and copy the app prompt"
            id="mail-prompt"
            ref={promptField}
            readOnly
            value={prompt}
            onFocus={(event) => event.currentTarget.select()}
          />
          <Button
            variant="secondary"
            onClick={() => {
              setManual(false);
              copyButton.current?.focus();
            }}
          >
            Done
          </Button>
        </div>
      )}
      <span className="j-sr-only" role="status">
        {state.notice && notices[state.notice.kind]}
      </span>
      <div className="mail-stage">
        <JuiceProvider theme={look.theme}>
          <div className="mail-devices" ref={stage}>
            <div className="mail-frame" data-preview={preview}>
              {(['desktop', 'phone'] as const).map((device) => (
                <Tabs.Panel
                  key={device}
                  value={device}
                  className={'mail-' + device}
                  inert={device !== preview}
                  aria-hidden={device !== preview || undefined}
                >
                  <Boundary>
                    <Suspense fallback={<div className="mail-loading"><Spinner label="Opening Juice Mail" /></div>}>
                      <JuiceProvider device={device === 'phone' ? 'mobile' : 'web'}>
                        <MailWindow
                          device={device}
                          layout={layout}
                          state={state}
                          dispatch={dispatch}
                          spring={spring}
                        />
                      </JuiceProvider>
                    </Suspense>
                  </Boundary>
                </Tabs.Panel>
              ))}
            </div>
          </div>
          <Appearance look={look} change={(patch) => dispatch({ type: 'look', patch })} />
        </JuiceProvider>
      </div>
    </Tabs.Root>
  );
}
