#!/usr/bin/env node
/**
 * Juice UI CLI (`npx @tokenroll/juice`)
 *
 * Zero external runtime dependencies (Node.js >= 22).
 */

import { accessSync, constants, existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, parse, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { CliError, MANAGERS, PACKAGES } from './inspect.mjs';
import { printReport, runProject } from './project.mjs';

const pkgRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { version: cliVersion } = JSON.parse(readFileSync(resolve(pkgRoot, 'package.json'), 'utf8'));
const srcDir = resolve(pkgRoot, 'src');
const distCssPath = resolve(pkgRoot, 'dist/styles.css');

const CORE_FILES = ['sound.ts', 'bridge.ts', 'motion-tokens.ts', 'track.ts', 'press.ts', 'accent.ts', 'react-compat.ts', 'motion-runtime.tsx', 'behaviors.tsx'];

const MODULES = [
  {
    id: 'tactile',
    aliases: ['core-blocks', 'components'],
    file: 'components.tsx',
    category: 'Core Primitives & Tactile Blocks',
    description: 'Kbd, Badge, SegmentedControl, Switch, Checkbox, RollingNumber, StateButton, ScrubPanel, SlideConfirm, DynamicIsland, MorphCard, MetricRibbon, Composer, ThinkingMorph, CommandPalette, ToastStack, SplitCompare',
  },
  {
    id: 'extended',
    aliases: ['workspace', 'direct-manipulation'],
    file: 'components-extended.tsx',
    category: 'Extended Workspace & Direct Manipulation',
    description: 'OtpField, PassStrength, TimeSlotPicker, RadialDial, SwipeCard, SelectionToolbar, DataGrid, TreeExplorer, ResizableSplit, FilterBar, DrawerSheet, TabsMorph, AudioWaveTrim, CodeDiffReveal, SkeletonMorph, TransferList',
  },
  {
    id: 'foundation-forms',
    aliases: ['forms', 'juice-button', 'button'],
    file: 'components-foundation-forms.tsx',
    category: 'Everyday Foundation · Forms',
    description: 'Button, IconButton, Link, TextField, Textarea, Select, RadioCard, NumberField, Slider + ButtonKit, InputFields, SelectCombobox, ChoiceCards, RangeNumberKit, TagCalendarKit, SettingsRows, FileDropzone',
  },
  {
    id: 'foundation-nav',
    aliases: ['nav', 'navigation'],
    file: 'components-foundation-nav.tsx',
    category: 'Everyday Foundation · Nav & Feedback',
    description: 'Breadcrumbs, Pagination, Alert, Skeleton, Spinner + DialogModal, DropdownMenuKit, PopoverTooltipKit, AccordionKit, NavPagination, AlertProgress, AvatarProfile, EmptyStateCard',
  },
  {
    id: 'composable',
    aliases: ['compound', 'dialog', 'sheet', 'popover', 'dropdown', 'radio-group', 'surface', 'card', 'tabs', 'toast', 'table', 'avatar', 'otp', 'accordion'],
    file: 'components-composable.tsx',
    category: 'Composable App & SaaS Primitives',
    description: 'Dialog, Sheet, Popover, DropdownMenu, RadioGroup, RadioGroupItem, Surface, Card, Tabs, Accordion, ToastProvider/ToastViewport/createToastManager, Table, Avatar, ChartTooltipContent, ChartLegendContent, OtpInput',
  },
  {
    id: 'workbench',
    aliases: ['ai-workbench', 'command-dialog', 'prompt-composer', 'diff-block'],
    file: 'components-workbench.tsx',
    category: 'Production AI Workbench Primitives',
    description: 'CommandDialog, CommandPalettePrimitive, AgentActionCard, AgentStepRow, AgentReasoningBlock, PromptComposer, DiffBlock',
  },
  {
    id: 'ai-kit',
    aliases: ['prompt-kit', 'chat-container', 'chat-message', 'chain-of-thought', 'tool-call-card', 'thinking-bar', 'prompt-suggestion', 'code-block', 'source-chip'],
    file: 'components-ai-kit.tsx',
    category: 'Composable AI Chat & Reasoning Primitives',
    description: 'ChatContainerRoot, ChatContainerContent, ChatContainerScrollAnchor, ScrollToBottomButton, useChatContainer, ChatMessage, MessageAvatar, MessageContent, MessageActions, MessageAction, FeedbackBar, ChainOfThought*, ToolCallCard, ThinkingBar, PromptSuggestion, CodeBlock*, SourceChip, SourceList',
  },
  {
    id: 'radix-primitives',
    aliases: ['radix'],
    file: 'components-radix-primitives.tsx',
    category: 'Radix WAI-ARIA Primitives',
    description: 'Separator, AspectRatio, Label, Collapsible, ContextMenu, Menubar, NavigationMenu, Toggle, Toolbar, ToggleGroup, AlertDialog, ScrollArea, DualRangeSlider + *Kit',
  },
  {
    id: 'base-ui',
    aliases: ['base'],
    file: 'components-base-ui.tsx',
    category: 'Base UI Compound Primitives',
    description: 'Form, Fieldset, Field, Meter, Progress, Autocomplete, CheckboxGroup (3-state), ScrubNumberField, PreviewCard + *Kit',
  },
  {
    id: 'portal-floating',
    aliases: ['portal', 'floating', 'studio'],
    file: 'components-portal-floating.tsx',
    category: 'Portal, Floating & Studio Primitives',
    description: 'placeFloating, FloatingPopover, CenterPopover, useTooltip, Tooltip, HoverPreviewList, BreadcrumbSelect, AdaptiveToolbar, SwatchGridPicker, InspectorSheet + *Kit',
  },
  {
    id: 'media-workbench',
    aliases: ['media', 'step-timeline'],
    file: 'components-media-workbench.tsx',
    category: 'Media, Timeline & Workbench Primitives',
    description: 'ProgressRing, CopySnippet, MediaTransport, StepTimeline, useIdleVisibility, IdleAutoHideBar, CornerSnapOrb, TaskProgressCard, MaskedSecretField, MaskedSecretInput + showcase blocks',
  },
  {
    id: 'ai-chat',
    aliases: ['chat'],
    file: 'components-ai-chat.tsx',
    category: 'Deep AI Chat Workflows',
    description: 'SlashMentionComposer, ModelEffortPicker, ContextBudgetMeter, GroundedAnswer, MessageBranchThread, ModelArenaCompare, VisionRegionAsk, VoiceOrbSession',
  },
  {
    id: 'ai-agents',
    aliases: ['agents', 'agent'],
    file: 'components-ai-agents.tsx',
    category: 'Deep AI Agent Workflows',
    description: 'ToolApprovalGate, SubagentSwarmBoard, AgentPlanChecklist, ArtifactCanvas, AgentMemoryStore, TerminalStreamCard, RateLimitBanner, McpServerRoster',
  },
  {
    id: 'web-blocks',
    aliases: ['website', 'header', 'footer', 'calendar', 'multiselect', 'wizard', 'carousel'],
    file: 'components-web-blocks.tsx',
    category: 'Website Navigation, Layout & Forms',
    description: 'SiteHeader, SiteFooter, CalendarRangePicker, MultiSelect, StepWizard, Carousel',
  },
  {
    id: 'web-content',
    aliases: ['content', 'richtext', 'comments', 'timeline', 'chart', 'notifications'],
    file: 'components-web-content.tsx',
    category: 'Website Content, Social & Data',
    description: 'RichTextEditor, CommentThread, ActivityTimeline, AreaChart, NotificationCenter',
  },
  {
    id: 'ambient-ai',
    aliases: ['ambient'],
    file: 'components-ambient-ai.tsx',
    category: 'Ambient AI & Voice',
    description: 'Beam, ThinkingOrb, VoiceGlow, VoiceWords, WorkingArc and their interactive showcases',
  },
  {
    id: 'app-patterns',
    aliases: ['input-button-group'],
    file: 'components-app-patterns.tsx',
    category: 'Application Patterns',
    description: 'Rating, ButtonGroup, InputGroup, RatingCard, SortableList, AppSidebar, Questionnaire, InputButtonGroupKit, AgentTrace',
  },
  {
    id: 'reading', aliases: ['article', 'on-this-page'], file: 'components-reading.tsx',
    category: 'Websites and documentation', description: 'Prose, PageOutline, Callout',
  },
  {
    id: 'library', aliases: ['resource-table', 'content-library'], file: 'components-library.tsx',
    category: 'Data and selection', description: 'ResourceTable with sorting, selection and recovery',
  },
  {
    id: 'settings', aliases: ['settings-form'], file: 'components-settings.tsx',
    category: 'Validation and saving', description: 'ErrorSummary and SaveBar',
  },
  {
    id: 'review', aliases: ['change-review'], file: 'components-review.tsx',
    category: 'Review and consent', description: 'ChangeReview with per-edit selection and optional undo',
  },
  {
    id: 'inbox', aliases: ['notification-bell', 'notification-badge'], file: 'components-inbox.tsx',
    category: 'Notifications', description: 'NotificationBell, NotificationBadge, NotificationCenter',
  },
  {
    id: 'delight', aliases: ['reaction-button', 'reaction-bar', 'hold-to-confirm', 'progress-button'], file: 'components-delight.tsx',
    category: 'Actions', description: 'ReactionButton, ReactionBar, HoldToConfirm, ProgressButton',
  },
  {
    id: 'analytics', aliases: ['metric-card', 'trend-chart'], file: 'components-workspace.tsx',
    category: 'Analytics', description: 'MetricCard, TrendChart',
  },
  {
    id: 'composer', aliases: ['message-input'], file: 'components-composer.tsx',
    category: 'Message input', description: 'Composer with context, draft editing and retry',
  },
  {
    id: 'toasts', aliases: ['toast-stack'], file: 'components-toasts.tsx',
    category: 'Feedback', description: 'ToastStack with dismiss and undo',
  },
  {
    id: 'swipe', aliases: ['swipe-card', 'swipe-row'], file: 'components-swipe.tsx',
    category: 'Row actions', description: 'SwipeRow and SwipeCard with keyboard and pointer actions',
  },
  {
    id: 'actions', aliases: ['quick-actions'], file: 'components-actions.tsx',
    category: 'Quick actions', description: 'QuickActions',
  },
  {
    id: 'stream', aliases: ['streaming-text'], file: 'components-stream.tsx',
    category: 'Streaming responses', description: 'StreamingText',
  },
  {
    id: 'wheel', aliases: ['wheel-picker', 'duration-picker'], file: 'components-wheel.tsx',
    category: 'Duration and wheel input', description: 'WheelPicker, DurationPicker',
  },
  {
    id: 'agent-run', aliases: ['run-timeline', 'run-checkpoint'], file: 'components-agent.tsx',
    category: 'Agent activity', description: 'AgentRun, RunTimeline, RunCheckpoint',
  },
];

function toKebab(name) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[_\s]+/g, '-')
    .toLowerCase();
}

function normalizeKey(input) {
  return toKebab(input.trim()).replace(/[^a-z0-9-]/g, '');
}

function extractExports(fileName) {
  const txt = readFileSync(resolve(srcDir, fileName), 'utf8');
  const values = [...txt.matchAll(/^export\s+(?:function|const|class)\s+([A-Za-z0-9_]+)/gm)].map((m) => m[1]);
  const localDeps = [...txt.matchAll(/from\s+['"]\.\/([^'"]+)['"]/g)].map((m) => m[1]);
  const extDeps = [...txt.matchAll(/from\s+['"]([^./][^'"]+)['"]/g)].map((m) => {
    const raw = m[1];
    if (raw.startsWith('@')) return raw.split('/').slice(0, 2).join('/');
    return raw.split('/')[0];
  });
  if (fileName === 'components-foundation-forms.tsx') values.push('Button', 'IconButton', 'Link', 'Slider');
  return {
    values,
    localDeps: [...new Set(localDeps)],
    extDeps: [...new Set(extDeps)].filter((d) => d !== 'react' && d !== 'react-dom'),
  };
}

function buildRegistryIndex() {
  const byFile = new Map();
  const byToken = new Map();

  for (const mod of MODULES) {
    const meta = extractExports(mod.file);
    const entry = { ...mod, ...meta };
    byFile.set(mod.file, entry);

    for (const key of [mod.id, ...mod.aliases, mod.file.replace(/\.tsx?$/, '')]) {
      byToken.set(normalizeKey(key), { module: entry, symbol: null });
    }
    for (const sym of meta.values) {
      byToken.set(normalizeKey(sym), { module: entry, symbol: sym });
    }
  }

  return { byFile, byToken };
}

function readBundledCss() {
  if (existsSync(distCssPath)) {
    return readFileSync(distCssPath, 'utf8');
  }
  return readFileSync(resolve(srcDir, 'styles.css'), 'utf8').replace(
    /^@import ['"]\.\/(styles-[\w-]+\.css)['"];/gm,
    (_, name) => readFileSync(resolve(srcDir, name), 'utf8'),
  );
}

function transformSourceForConsumer(source) {
  // Strip explicit .ts/.tsx extensions on relative local imports so files compile
  // cleanly in Next.js, Vite, Remix, Astro, and standard tsconfig setups.
  return source.replace(/(from\s+['"]\.\/[^'"]+?)\.tsx?(['"])/g, '$1$2');
}

function resolveTransitiveFiles(initialFiles) {
  const visited = new Set();
  const contents = new Map([['juice.css', readBundledCss()]]);

  function visit(fileName) {
    if (visited.has(fileName)) return;
    visited.add(fileName);
    const fullPath = resolve(srcDir, fileName);
    if (!/^[\w.-]+\.tsx?$/.test(fileName) || !existsSync(fullPath)) {
      throw new CliError('incomplete-source', 'A required source file is missing or invalid in the CLI package.',
        'Reinstall @tokenroll/juice and retry the source copy.');
    }
    const txt = readFileSync(fullPath, 'utf8');
    const deps = [...txt.matchAll(/from\s+['"]\.\/([^'"]+)['"]/g)].map((m) => m[1]);
    for (const dep of deps) {
      visit(dep);
    }
    contents.set(fileName, transformSourceForConsumer(txt));
  }

  for (const f of initialFiles) visit(f);
  // add also supplies standalone core helpers on a fresh install. An existing
  // helper outside the requested import graph belongs to the app, even with -f.
  const required = new Set(contents.keys());
  for (const f of CORE_FILES) visit(f);
  return { contents, required };
}

function collectPeerPackages(contents) {
  const pkgs = new Set(['motion@14']);
  for (const [file, txt] of contents) {
    if (file === 'juice.css') continue;
    for (const m of txt.matchAll(/from\s+['"]([^./][^'"]+)['"]/g)) {
      const raw = m[1];
      const pkg = raw.startsWith('@') ? raw.split('/').slice(0, 2).join('/') : raw.split('/')[0];
      if (pkg !== 'react' && pkg !== 'react-dom' && pkg !== 'motion') pkgs.add(pkg);
    }
  }
  return [...pkgs].sort();
}

// Check every existing component before following a path into the app.
// Return the directory where the first new entry would be created.
function sourceParent(cwd, targetDir) {
  if (!lstatSync(resolve(cwd), { throwIfNoEntry: false })?.isDirectory()) {
    throw new CliError('invalid-cwd', 'The source working directory is missing or is not a regular directory.',
      'Set --cwd to an existing application directory without a symlink.');
  }
  let parent = parse(targetDir).root;
  for (const part of targetDir.slice(parent.length).split(sep)) {
    const path = resolve(parent, part);
    const stat = lstatSync(path, { throwIfNoEntry: false });
    if (!stat) break;
    // macOS exposes temporary directories under /tmp and /var via system links.
    const systemLink = process.platform === 'darwin' && (path === '/tmp' || path === '/var');
    if (!stat.isDirectory() && !systemLink) {
      throw new CliError('invalid-source-directory', 'A file or symbolic link blocks the source directory.',
        'Check --cwd and --dir for files or symbolic links. No files were written.');
    }
    parent = path;
  }
  return parent;
}

function sourceFileStatus(dest, content, required, force) {
  try {
    const stat = lstatSync(dest, { throwIfNoEntry: false });
    if (!stat) return 'created';
    if (!required) return 'skipped';
    if (!stat.isFile() || stat.nlink > 1) return 'unsafe';
    const local = readFileSync(dest, 'utf8');
    if (local.replaceAll('\r\n', '\n') === content.replaceAll('\r\n', '\n')) return 'skipped';
    if (!force) return 'conflict';
    accessSync(dest, constants.W_OK);
    return 'overwritten';
  } catch {
    return 'inaccessible';
  }
}

function planSourceCopy(targetDir, { contents, required }, { cwd, force }) {
  const parent = sourceParent(cwd, targetDir);
  const results = Array.from(contents, ([file, content]) => ({
    file, status: sourceFileStatus(resolve(targetDir, file), content, required.has(file), force),
  }));
  const names = status => results.filter(r => r.status === status).map(r => r.file);
  const unsafe = names('unsafe');
  const inaccessible = names('inaccessible');
  const conflicts = names('conflict');
  const blocked = [...unsafe, ...inaccessible, ...conflicts];
  if (blocked.length) {
    const message = [
      unsafe.length && 'Cannot use links or non-regular files: ' + unsafe.join(', ') + '.',
      inaccessible.length && 'Check read/write permissions for: ' + inaccessible.join(', ') + '.',
      conflicts.length && 'Local files differ from Juice ' + cliVersion + ': ' + conflicts.join(', ') + '.',
      'No files were written.',
    ].filter(Boolean).join(' ');
    const error = new CliError('source-conflict', message,
      'Copy to an empty directory (e.g. --dir ./juice-next), then merge your edits. Upgrade the modules you use in one add command.'
      + (unsafe.length || inaccessible.length ? '' : ' To discard local differences, back up first and preview with --force --dry-run.'));
    error.check.files = blocked;
    throw error;
  }
  if (results.some(r => r.status === 'created')) {
    try {
      accessSync(parent, constants.W_OK | constants.X_OK);
    } catch {
      throw new CliError('invalid-source-directory', 'Cannot create files in the source directory.',
        'Check directory permissions or choose a writable location with --dir. No files were written.');
    }
  }
  return results;
}

const PROJECT_COMMANDS = ['info', 'doctor', 'init', 'upgrade'];
const COMMANDS = [...PROJECT_COMMANDS, 'add', 'list', 'find', 'show', 'help', 'version'];
const HELP = `Juice UI CLI ${cliVersion}

Run npx @tokenroll/juice@latest <command> inside an existing app.

  info [--json]                 Inspect the app and Juice versions
  doctor [--json]               Check compatibility and local installation
  init [--dry-run] [--agent]    Install the matching React or Vue package
  upgrade [--dry-run]           Upgrade Juice to this CLI version

Project options
  --cwd <dir>                   Choose an app inside a workspace
  --framework react|vue         Select a framework when both are present
  --pm npm|pnpm|yarn|bun        Choose a manager consistent with the lockfile
  --agent                       Create AGENTS.md during init if absent
  --dry-run                     Preview without writes or package manager calls
  --json                        Print machine-readable output

Bundled examples
  find <task> [--framework react|vue] [--json]
  show <id> [--framework react|vue] [--json]
  Try find "form validation" --framework vue, then show settings --framework vue.

Editable React source
  list [--json]                 List ${MODULES.length} source modules
  init --source                 Copy core files into src/components/juice
  init --dir <dir>              Copy core files into a custom directory
  add <name...> [--dir <dir>]   Copy modules, e.g. add button floating-popover

Source mode copies files without running an installer. Import the generated
juice.css once and install the printed dependencies including motion@14.
Use --dry-run to preview. Different required files block the entire copy.
To upgrade, copy all your modules together to a fresh --dir and merge edits.
Only source commands accept --force to replace differing regular files.
`;

function optionsFor(argv) {
  let values, positionals;
  try {
    ({ values, positionals } = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        cwd: { type: 'string', short: 'C' },
        framework: { type: 'string' },
        pm: { type: 'string' },
        agent: { type: 'boolean' },
        source: { type: 'boolean' },
        dir: { type: 'string', short: 'd' },
        force: { type: 'boolean', short: 'f' },
        'dry-run': { type: 'boolean' },
        json: { type: 'boolean' },
        version: { type: 'boolean', short: 'v' },
        help: { type: 'boolean', short: 'h' },
      },
    }));
  } catch {
    throw new CliError('invalid-options', 'Unknown option or missing option value.', 'Run juice --help for available commands and options.');
  }
  const [command = 'help', ...positional] = positionals;
  if (values.help || values.version) {
    return { ...values, command: values.help ? 'help' : 'version', positional: [], source: false, dryRun: false };
  }
  const source = command === 'add' || (command === 'init' && (values.source || values.dir !== undefined));
  const project = PROJECT_COMMANDS.includes(command) && !source;
  if (!COMMANDS.includes(command) || (positional.length && !['find', 'show', 'add'].includes(command))) {
    throw new CliError('invalid-command', 'Unknown command or unexpected argument.', 'Run juice --help. Select an application with --cwd <dir>.');
  }
  if (values.framework !== undefined && !Object.hasOwn(PACKAGES, values.framework)) {
    throw new CliError('invalid-framework', 'Unsupported framework.', 'Use --framework react or --framework vue.');
  }
  if (values.pm !== undefined && !MANAGERS.includes(values.pm)) {
    throw new CliError('invalid-manager', 'Unsupported package manager.', 'Use --pm npm, pnpm, yarn or bun.');
  }
  if ((values.cwd !== undefined && !values.cwd.trim()) || (values.dir !== undefined && !values.dir.trim())) {
    throw new CliError('invalid-directory', 'Empty directory option.', 'Pass an application with --cwd <dir> or a source destination with --dir <dir>.');
  }
  if ((!source && (values.force || values.source || values.dir)) || (values.source && command !== 'init')
    || (!project && values.pm) || (!project && !['find', 'show'].includes(command) && values.framework)
    || (values.agent && (command !== 'init' || source))
    || (values['dry-run'] && !['init', 'upgrade', 'add'].includes(command))) {
    throw new CliError('invalid-options', 'These options cannot be used together.', 'Use init for package installation or init --source for editable React files. See juice --help.');
  }
  return {
    ...values, command, positional, source,
    cwd: values.cwd ?? process.cwd(),
    dir: values.dir ?? 'src/components/juice',
    dryRun: values['dry-run'] ?? false,
  };
}

// Read the same generated examples as the website, including offline and in CI.
// find is intentionally compact. show only returns a single unambiguous record.
function cmdLookup({ command, positional, json, framework }) {
  const query = positional.join(' ').trim();
  if (!query) {
    throw new CliError('missing-query', 'A search query or ID is required.', 'Use juice ' + command + (command === 'find' ? ' <task>' : ' <id>') + ' [--json].');
  }

  function load(name, kind) {
    const data = readFileSync(resolve(pkgRoot, 'dist', name + '.json'), 'utf8');
    return JSON.parse(data).map(item => ({ kind, ...item }));
  }

  const entries = [...load('patterns','pattern'), ...load('components','component')];
  const vue = framework === 'vue';
  const supports = item => !framework || (item[framework]?.trim() && (vue ? item.vueInstall : item.install)?.trim());
  const url = item => vue ? item.vueUrl ?? item.url : item.url;
  const words = value => value.normalize('NFKC').replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const key = words(query);
  const flat = value => words(value).replaceAll(' ', '');
  const queryName = flat(key);
  const names = item => [item.id, item.title, ...(item.aliases ?? []), item.preview?.id].filter(Boolean);
  const symbols = item => [...(item.components ?? []), ...(item.vueComponents ?? [])];
  const contains = values => values.some(name => flat(name) === queryName);
  // Strip J only for an actual Vue export. The component ID is a stronger
  // match than a workflow with the same title or a demo importing a helper.
  const vueName = item => item.vueComponents?.some(symbol => /^J[A-Z]/.test(symbol) && flat(symbol) === queryName)
    ? queryName.slice(1) : null;
  const namedId = item => flat(item.id) === queryName || flat(item.id) === vueName(item);
  const namedExample = item => contains(names(item)) || names(item).some(name => flat(name) === vueName(item));

  if (command === 'show') {
    const exact = entries.find(item => item.id === query.toLowerCase());
    const ids = entries.filter(namedId);
    const primary = ids.length ? ids : entries.filter(namedExample);
    const candidates = exact ? [exact] : primary.length ? primary : entries.filter(item => contains(symbols(item)));
    const matches = candidates.filter(supports);
    if (candidates.length && !matches.length) {
      throw new CliError('unsupported-example', 'No ' + (vue ? 'Vue' : 'React') + ' example for this entry.',
        'Search available examples with juice find <task> --framework ' + framework + '.');
    }
    if (matches.length !== 1) {
      throw matches.length
        ? new CliError('ambiguous-id', 'Multiple examples matched.', 'Use a unique id from ' + matches.map(item => item.id).join(', ') + '.')
        : new CliError('unknown-id', 'No example found.', 'Use juice find <task> to search.');
    }
    const item = matches[0];
    // Keep the original complete record for existing --json consumers.
    const example = {
      kind: item.kind, id: item.id, title: item.title, summary: item.summary,
      framework: framework ?? 'react', components: vue ? item.vueComponents : item.components,
      url: url(item), install: vue ? item.vueInstall : item.install,
      code: vue ? item.vue : item.react, preview: item.preview,
    };
    console.log(json ? JSON.stringify(framework ? example : item, null, 2)
      : [example.title, example.summary, example.url, example.install, example.code].join('\n\n'));
    return;
  }

  function score(item) {
    if (!key) return 0;
    if (namedId(item)) return 5;
    if (namedExample(item)) return 4;
    if (contains(symbols(item))) return 3.5;
    const tags = [...names(item), ...symbols(item), ...(item.keywords ?? [])].map(words);
    if (tags.some(tag => tag.includes(key))) return 3;
    const tokens = key.split(' ');
    if (tokens.every(token => tags.some(tag => tag.includes(token)))) return 2;
    const full = words([...tags, item.category, item.summary, item.kind].join(' '));
    return Number(tokens.every(token => full.includes(token)));
  }

  const results = entries.filter(supports).map(item => ({ item, score:score(item) })).filter(hit => hit.score)
    .sort((a,b) => b.score - a.score).map(({item}) => ({
      kind:item.kind, id:item.id, title:item.title, summary:item.summary, url:url(item),
      frameworks:item.vue ? ['react','vue'] : ['react'],
      actions:[...new Set(item.preview?.actions?.map(step=>step.action))],
    }));
  if (json) console.log(JSON.stringify(results,null,2));
  else console.log(results.map(row => row.id + ' · ' + row.title + ' (' + row.frameworks.join(', ') + ')\n  ' + row.summary).join('\n') || 'No examples found.');
}


function cmdList({ json }) {
  const { byFile } = buildRegistryIndex();
  const modules = MODULES.map((m) => {
    const info = byFile.get(m.file);
    return {
      id: m.id,
      aliases: m.aliases,
      file: m.file,
      category: m.category,
      exports: info.values,
      peerDeps: info.extDeps,
    };
  });

  if (json) {
    console.log(JSON.stringify({ core: CORE_FILES, modules }, null, 2));
    return;
  }

  const totalExports = modules.reduce((acc, m) => acc + m.exports.length, 0);
  console.log(`\nJuice UI Registry · ${modules.length} modules · ${totalExports} component exports\n`);
  for (const m of modules) {
    console.log(`  ${m.id.padEnd(18)} ${m.category} (${m.exports.length} exports)`);
    console.log(`    ${m.exports.slice(0, 8).join(', ')}${m.exports.length > 8 ? `, +${m.exports.length - 8} more` : ''}`);
  }
  console.log(`\nAdd by module or any component name (kebab-case or PascalCase):`);
  console.log(`  npx @tokenroll/juice add tool-approval-gate floating-popover\n`);
}

function selectSourceFiles(positional) {
  if (positional.length === 0) {
    throw new CliError('missing-component', 'Specify a component or module name, or "all".', 'Run juice list to see available modules.');
  }
  const { byToken } = buildRegistryIndex();
  const modules = new Set();
  let sample;
  for (const name of positional) {
    const key = normalizeKey(name);
    if (key === 'all') {
      for (const m of MODULES) modules.add(m.file);
      continue;
    }
    const hit = byToken.get(key);
    if (!hit) throw new CliError('unknown-component', 'Unknown Juice component or module.', 'Run juice list to check available names.');
    modules.add(hit.module.file);
    if (hit.symbol && !sample) sample = { symbol: hit.symbol, file: hit.module.file };
  }
  return { modules, sample };
}

function cmdSource({ command, positional, cwd, dir, force, dryRun, json }) {
  const { modules, sample } = command === 'add' ? selectSourceFiles(positional) : { modules: CORE_FILES };
  const targetDir = resolve(cwd, dir);
  const source = resolveTransitiveFiles(modules);
  const dependencies = collectPeerPackages(source.contents);
  const results = planSourceCopy(targetDir, source, { cwd, force });
  const writes = results.filter(r => r.status !== 'skipped');
  const changed = !dryRun && writes.length > 0;
  if (changed) {
    mkdirSync(targetDir, { recursive: true });
    for (const { file, status } of writes) {
      const flag = status === 'created' ? 'wx' : constants.O_WRONLY | constants.O_TRUNC | constants.O_NOFOLLOW;
      writeFileSync(resolve(targetDir, file), source.contents.get(file), { flag });
    }
  }

  if (json) {
    console.log(JSON.stringify({
      schemaVersion: 1, command, cliVersion, ok: true, mode: 'source', dryRun,
      changed, files: results, dependencies,
    }, null, 2));
    return;
  }
  const relDir = relative(cwd, targetDir).replaceAll('\\', '/');
  const prefix = relDir ? (relDir.startsWith('../') ? relDir : './' + relDir) + '/' : './';
  console.log(`Juice React source${dryRun ? ' (dry-run)' : ''}\n`);
  for (const r of results) {
    const tag = r.status === 'created' ? '+' : r.status === 'overwritten' ? '~' : '=';
    console.log(`  ${tag} ${prefix}${r.file} (${r.status})`);
  }
  console.log(`\nInstall these packages with your app’s package manager\n  ${dependencies.join(' ')}`);
  console.log(`\nImport juice.css once in your app entry\n  import '${prefix}juice.css';`);
  if (sample) {
    console.log(`  import { ${sample.symbol} } from '${prefix}${sample.file.replace(/\.tsx?$/, '')}';`);
  } else if (command === 'init') {
    console.log(`\nAdd components with npx @tokenroll/juice add button --dir ${JSON.stringify(relDir || '.')}`);
  }
}

const argv = process.argv.slice(2);
const json = argv.includes('--json');
let command = argv.find(arg => COMMANDS.includes(arg)) ?? null;
let options;
try {
  options = optionsFor(argv);
  command = options.command;
  if (command === 'help' || command === 'version') {
    const answer = command === 'help' ? HELP : cliVersion;
    console.log(json ? JSON.stringify({ command, ok: true, cliVersion, [command]: answer }) : answer);
  } else if (command === 'list') cmdList(options);
  else if (command === 'find' || command === 'show') cmdLookup(options);
  else if (options.source) cmdSource(options);
  else {
    const report = runProject(options, cliVersion);
    if (!report.ok) process.exitCode = 1;
    if (json) console.log(JSON.stringify(report, null, 2));
    else printReport(report);
  }
} catch (error) {
  process.exitCode = 1;
  const check = error instanceof CliError ? error.check : {
    code: 'io-error', status: 'error', message: 'Could not complete the command.',
    fix: 'Check the package installation, project files and directory permissions.',
  };
  const report = { schemaVersion: 1, command, cliVersion, ok: false, checks: [check] };
  if (options?.source && error instanceof CliError) {
    Object.assign(report, { mode: 'source', dryRun: options.dryRun, changed: false });
  } else if (error instanceof CliError && (command === 'init' || command === 'upgrade')) {
    Object.assign(report, {
      dryRun: argv.includes('--dry-run'), changed: false,
      plan: { action: 'blocked', command: null, agent: null },
    });
  }
  if (json) {
    // Existing lookup callers depend on empty stdout for a failed lookup.
    const legacyLookup = (command === 'show' || command === 'find') && !argv.some(arg => arg === '--framework' || arg.startsWith('--framework='));
    const write = legacyLookup ? console.error : console.log;
    write(JSON.stringify(report, null, 2));
  } else printReport(report);
}
