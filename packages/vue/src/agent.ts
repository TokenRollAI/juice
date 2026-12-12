import { defineComponent, h, ref, Transition, watch, type PropType, type SlotsType, type VNodeChild } from 'vue';
import { observeContentHeight } from './internal/core.ts';
import { JButton, icon } from './forms.ts';
import { JSegmentedControl } from './primitives.ts';
import { pressEvents, useJuiceMotion, useModel } from './runtime.ts';

/** Use unknown for an unconfirmed outcome. Keep any retry gated by the host. */
export type AgentRunStatus = 'queued' | 'running' | 'paused' | 'waiting' | 'unknown' | 'failed' | 'done' | 'cancelled';
export type RunStepStatus = AgentRunStatus | 'skipped';
export type RunTool = {
  name: string;
  input?: string;
  output?: string;
  counts?: readonly { label: string; value: number }[];
  error?: string;
};
export type RunStep = {
  id: string;
  label: string;
  status: RunStepStatus;
  statusLabel?: string;
  meta?: string;
  tool?: RunTool;
  detail?: string;
};
export type RunCheckpointOption = { value: string; label: string; disabled?: boolean };

const runLabels = {
  queued: 'Queued', running: 'Running', paused: 'Paused', waiting: 'Needs review',
  unknown: 'Outcome unknown', failed: 'Failed', done: 'Done', cancelled: 'Cancelled', skipped: 'Skipped',
};
const paths = {
  queued: 'M12 6v6l4 2',
  running: 'M21 12a9 9 0 1 1-9-9',
  paused: 'M9 9v6M15 9v6',
  waiting: 'M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2M16 6a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  failed: 'M12 7v6M12 17v.1',
  unknown: 'M9 9a3 3 0 1 1 4 3l-1 1v1M12 17v.1',
  done: 'm5 12 4 4L19 6',
  cancelled: 'm6 6 12 12M18 6 6 18',
  skipped: 'M5 12h14',
};
function stateIcon(state: RunStepStatus) {
  const elements = [h('path', { d: paths[state], 'stroke-width': state === 'done' ? 2.6 : 2 })];
  if (['failed', 'queued', 'paused', 'unknown'].includes(state)) {
    elements.push(h('circle', { cx: 12, cy: 12, r: 10 }));
  }
  return icon(elements, 14);
}
function caret(size = 16) {
  return h('svg', {
    class: 'j-reveal-arrow', width: size, height: size, viewBox: '0 0 24 24',
    fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round',
    'stroke-linejoin': 'round', 'aria-hidden': true,
  }, h('path', { d: 'm6 9 6 6 6-6' }));
}

export const JAgentRun = defineComponent({
  name: 'JAgentRun',
  props: {
    id: String,
    title: { type: String, required: true },
    titleMeta: String,
    surface: String as PropType<'plain' | 'card'>,
    headingLevel: { type: Number as PropType<2 | 3 | 4 | 5 | 6>, default: 2 },
    status: { type: String as PropType<AgentRunStatus>, required: true },
    statusLabel: String,
    progress: Object as PropType<{ completed: number; total: number; label?: string }>,
  },
  setup(props, { slots }) {
    const { active } = useJuiceMotion();
    return () => {
      const { id, progress, title, status } = props;
      const total = progress && Number.isSafeInteger(progress.total) && progress.total > 0 &&
        Number.isFinite(progress.completed) ? progress.total : 0;
      const count = total && progress ? Math.max(0, Math.min(total, Math.floor(progress.completed))) : 0;
      return h('section', {
        id, class: ['j-agent-run', props.surface === 'card' && 'j-slab j-agent-card'], 'aria-label': props.titleMeta ? title + ' ' + props.titleMeta : title,
        'data-status': status, 'data-animate': active.value ? undefined : 'off',
      }, [
        h('header', { class: 'j-agent-header' }, [
          h('h' + props.headingLevel, { class: 'j-agent-title' }, [
            title, props.titleMeta && h('span', { class: 'j-agent-title-meta' }, props.titleMeta),
          ]),
          h('div', { class: 'j-agent-summary' }, [
            total > 0 && h('div', {
              role: 'progressbar', class: 'j-agent-progress', 'aria-label': title,
              'aria-valuetext': progress?.label ?? count + ' of ' + total + ' steps complete',
              'aria-valuenow': count, 'aria-valuemin': 0, 'aria-valuemax': total,
            }, [
              h('span', { class: 'j-agent-meter j-agent-meter-native', 'aria-hidden': true,
                style: props.surface === 'card' && total <= 8 ? { maskSize: (100 / total) + '% 100%' } : undefined },
                h('span', { style: { transform: 'scaleX(' + count / total + ')' } })),
              h('span', { 'aria-hidden': true }, count + ' / ' + total),
            ]),
            h('span', { role: 'status', class: 'j-agent-status', 'aria-atomic': true, 'data-status': status },
              [stateIcon(status), props.statusLabel ?? runLabels[status]]),
            slots.actions?.(),
          ]),
        ]),
        slots.default?.(),
      ]);
    };
  },
});

type ToolLabels = Partial<Record<'input' | 'output' | 'error', string>>;
const toolLabels = { input: 'Input', output: 'Output', error: 'Error' };

// Observe only expanded fields so a long tool result can be scrolled from the keyboard.
const ToolValue = defineComponent({
  props: {
    text: { type: String, required: true },
    label: { type: String, required: true },
    open: Boolean,
  },
  setup(props) {
    const region = ref<HTMLPreElement>();
    const scrollable = ref(false);
    watch([region, () => props.open, () => props.text], ([element, open], _, cleanup) => {
      if (!element || !open) return;
      const measure = () => { scrollable.value = element.scrollHeight > element.clientHeight; };
      measure();
      const Observer = element.ownerDocument.defaultView?.ResizeObserver;
      if (!Observer) return;
      const observer = new Observer(measure);
      observer.observe(element);
      cleanup(() => observer.disconnect());
    }, { flush: 'post' });
    return () => {
      const focusable = props.open && scrollable.value;
      return h('pre', {
        ref: region, tabindex: focusable ? 0 : undefined, role: focusable ? 'group' : undefined,
        'aria-label': focusable ? props.label : undefined,
      }, props.text);
    };
  },
});

function toolEvidence(tool: RunTool, open: boolean, labels?: ToolLabels) {
  const counts = tool.counts?.filter(item => Number.isFinite(item.value) && item.value >= 0);
  const max = counts?.reduce((limit, item) => Math.max(limit, item.value), 0) || 1;
  return h('div', { class: 'j-agent-tool' }, [
    h('div', { class: 'j-agent-command' }, [
      icon([h('rect', { x: 3, y: 3, width: 18, height: 18, rx: 3 }), h('path', { d: 'm7 8 4 4-4 4M13 16h4' })], 15),
      h('code', tool.name),
    ]),
    h('dl', { class: 'j-agent-fields' }, (['input', 'output', 'error'] as const).map(key => tool[key] != null &&
      h('div', { key, 'data-kind': key }, [
        h('dt', labels?.[key] ?? toolLabels[key]),
        h('dd', h(ToolValue, { text: tool[key], open, label: tool.name + ' · ' + (labels?.[key] ?? toolLabels[key]) })),
      ]))),
    counts?.length ? h('dl', { class: 'j-agent-counts' }, counts.map(({ label, value }, i) =>
      h('div', { key: i + ':' + label }, [
        h('dt', label),
        h('dd', [
          h('span', { 'aria-hidden': true }, h('i', {
            'data-peak': value === max, style: { width: (value / max) * 100 + '%' },
          })),
          h('strong', String(value)),
        ]),
      ]),
    )) : null,
  ]);
}

function fold(id: string | undefined, open: boolean, children: VNodeChild) {
  return h('div', { id, class: 'j-agent-fold j-reveal', 'data-open': String(open), 'aria-hidden': !open, inert: open ? undefined : '' },
    h('div', h('div', { class: 'j-agent-fold-content' }, [children])));
}

// Named slots bind persistent controls to a stable step id. A disclosure never contains its own actions.
export const JRunTimeline = defineComponent({
  name: 'JRunTimeline',
  props: {
    id: String,
    label: { type: String, default: 'Run steps' },
    steps: { type: Array as PropType<readonly RunStep[]>, required: true },
    currentStepId: String,
    expanded: Array as PropType<readonly string[]>,
    defaultExpanded: { type: Array as PropType<readonly string[]>, default: () => [] },
    labels: Object as PropType<ToolLabels>,
    empty: { type: String, default: 'No steps yet' },
  },
  slots: Object as SlotsType<{
    [name: `content-${string}`]: { step: RunStep };
    [name: `detail-${string}`]: { step: RunStep };
    empty?: () => VNodeChild;
  }>,
  emits: { 'update:expanded': (_ids: string[]) => true },
  setup(props, { slots, emit }) {
    const { active } = useJuiceMotion();
    const opened = useModel(() => props.expanded, props.defaultExpanded, next => emit('update:expanded', [...next]));

    function canInspect(step: RunStep) {
      return step.tool != null || step.detail != null || Boolean(slots[`detail-${step.id}`]);
    }
    function toggle(id: string) {
      const next = new Set(opened.value);
      if (!next.delete(id)) next.add(id);
      opened.value = props.steps.filter(step => next.has(step.id) && canInspect(step)).map(step => step.id);
    }
    return () => {
      if (!props.steps.length) {
        return h('div', { id: props.id, class: 'j-agent-empty', role: 'status' }, slots.empty?.() ?? props.empty);
      }
      const current = props.currentStepId ?? props.steps.find(step =>
        ['waiting', 'failed', 'running', 'paused', 'unknown'].includes(step.status))?.id;
      return h('ol', {
        id: props.id, class: 'j-agent-timeline', role: 'list', 'aria-label': props.label,
        'data-animate': active.value ? undefined : 'off',
      }, props.steps.map((step, index) => {
        const { id, status } = step;
        const bodyId = props.id ? props.id + '-detail-' + index : undefined;
        const inspect = canInspect(step);
        const open = opened.value.includes(id);
        const content = slots[`content-${id}`];
        const row = [
          h('span', { class: 'j-agent-node', 'aria-hidden': true }, [
            h(Transition, { name: 'j-agent-mark', css: active.value }, () => h('span', { key: status }, stateIcon(status))),
          ]),
          h('span', { class: 'j-agent-label' }, step.label),
          h('span', { key: status, class: 'j-agent-meta' }, [
            step.meta != null && h('span', step.meta),
            h('span', { class: status === 'done' && !step.statusLabel ? 'j-agent-sr' : 'j-agent-state' },
              step.statusLabel ?? runLabels[status]),
          ]),
          inspect && h('span', { class: 'j-agent-caret', 'aria-hidden': true }, caret(18)),
        ];
        return h('li', {
          key: id, class: 'j-agent-step', 'data-step': id, 'data-status': status, 'aria-current': id === current ? 'step' : undefined,
        }, [
          inspect ? h('button', {
            type: 'button', class: 'j-agent-row j-press-row', ...pressEvents,
            'aria-expanded': open, 'aria-controls': bodyId, onClick: () => toggle(id),
          }, row) : h('div', { class: 'j-agent-row' }, row),
          inspect && fold(bodyId, open, [
            step.tool && toolEvidence(step.tool, open, props.labels),
            slots[`detail-${id}`]?.({ step }) ?? step.detail,
          ]),
          content && h('div', { class: 'j-agent-content' }, content({ step })),
        ]);
      }));
    };
  },
});

export const JRunCheckpoint = defineComponent({
  name: 'JRunCheckpoint',
  props: {
    id: String,
    title: { type: String, required: true },
    description: String,
    options: Array as PropType<readonly RunCheckpointOption[]>,
    modelValue: String,
    defaultValue: String,
    open: { type: Boolean, default: undefined },
    defaultOpen: Boolean,
    labels: Object as PropType<{ showDetails?: string; hideDetails?: string; choice?: string }>,
  },
  emits: { 'update:modelValue': (_value: string) => true, 'update:open': (_open: boolean) => true },
  setup(props, { emit, slots }) {
    const { active } = useJuiceMotion();
    const preview = ref<HTMLDivElement>();
    watch([preview, active], ([body, enabled], _, cleanup) => {
      if (body && enabled) {
        const stop = observeContentHeight(body, { clip: true, immediate: true });
        if (stop) cleanup(stop);
      }
    }, { flush: 'post' });
    const open = useModel(() => props.open, props.defaultOpen, next => emit('update:open', next));
    return () => {
      const { id, title, description, options, labels } = props;
      const detailsId = id ? id + '-details' : undefined;
      const descriptionId = id && description ? id + '-description' : undefined;
      return h('div', {
        id, class: 'j-agent-checkpoint', role: 'group', 'aria-label': title, 'aria-describedby': descriptionId,
        'data-animate': active.value ? undefined : 'off',
      }, [
        h('div', { class: 'j-agent-checkpoint-head' }, [
          h('strong', title),
          options && options.length > 0 && h(JSegmentedControl, {
            role: 'group', 'aria-label': labels?.choice ?? title,
            options, modelValue: props.modelValue, defaultValue: props.defaultValue,
            'onUpdate:modelValue': (value: string) => emit('update:modelValue', value),
          }),
        ]),
        slots.default && h('div', { class: 'j-agent-preview' }, [
          h('div', { class: 'j-agent-body', ref: preview }, slots.default()),
        ]),
        slots.details && fold(detailsId, open.value, slots.details()),
        description && h('p', { id: descriptionId, class: 'j-agent-description' }, description),
        (slots.details || slots.actions) && h('div', { class: 'j-agent-footer' }, [
          slots.details && h(JButton, {
            variant: 'ghost', size: 'sm', 'aria-controls': detailsId, 'aria-expanded': open.value,
            onClick: () => { open.value = !open.value; },
          }, () => [caret(), open.value ? (labels?.hideDetails ?? 'Hide details') : (labels?.showDetails ?? 'Show details')]),
          slots.actions && h('div', { class: 'j-agent-actions' }, slots.actions()),
        ]),
      ]);
    };
  },
});
