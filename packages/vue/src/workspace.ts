import {
  computed, defineComponent, h, ref, shallowRef, watch, type PropType, type VNodeChild,
} from 'vue';
import { JButton, JIconButton } from './forms.ts';
import { pressEvents, useJuiceAgentNode, useJuiceMotion, useModel } from './runtime.ts';
import { JRollingNumber } from './primitives.ts';
import { trends } from './internal/core.ts';

const { isReading, formatReading, difference, inBounds, validRange, orderedRange, sameRange, rangeText, chartScale, hasPart, tickLayout } = trends;
export type TrendPoint = trends.TrendPoint;
export type TrendRange = trends.TrendRange;
export type TrendView = trends.TrendView;
type ChartGesture = trends.ChartGesture;

function glyph(path: string, size = 16) {
  return h('svg', {
    width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true,
    fill: 'none', stroke: 'currentColor', 'stroke-width': 2,
    'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  }, [h('path', { d: path })]);
}

export const JMetricCard = defineComponent({
  name: 'JMetricCard',
  props: {
    id: String,
    label: { type: String, required: true },
    value: { type: [Number, null] as PropType<number | null>, required: true },
    previous: Number as PropType<number | null>,
    comparisonLabel: { type: String, default: 'previous period' },
    trend: Array as PropType<readonly (number | null)[]>,
    formatValue: { type: Function as PropType<(value: number) => string>, default: formatReading },
    better: { type: String as PropType<'up' | 'down' | 'neutral'>, default: 'up' },
    selectable: { type: Boolean, default: undefined },
    selected: { type: Boolean, default: undefined },
    defaultSelected: { type: Boolean, default: undefined },
    disabled: Boolean,
  },
  emits: { 'update:selected': (_value: boolean) => true },
  setup(props, { emit }) {
    const { active } = useJuiceMotion();
    const selected = useModel(() => props.selected, props.defaultSelected ?? false, next => emit('update:selected', next));
    const interactive = computed(() => props.selectable ?? (props.selected !== undefined || props.defaultSelected !== undefined));
    function select(next: unknown) {
      if (props.disabled || !interactive.value || typeof next !== 'boolean') return false;
      if (next !== selected.value) selected.value = next;
    }
    useJuiceAgentNode(() => props.id, 'MetricCard', () => ({
      value: isReading(props.value) ? props.value : null, previous: isReading(props.previous) ? props.previous : null, selected: selected.value,
    }), (): Record<string, typeof select> => interactive.value ? { setSelected: select } : {});

    return () => {
      const { label, value, previous, trend, formatValue, better, comparisonLabel } = props;
      const amount = isReading(value) ? formatValue(value) : '—';
      const baseline = isReading(previous) ? formatValue(previous) : null;
      const delta = isReading(value) && isReading(previous) ? value - previous : null;
      const direction = delta === null || !delta ? 'flat' : delta > 0 ? 'up' : 'down';
      const change = isReading(value) && isReading(previous) ? difference(value, previous) : null;
      const tone = better === 'neutral' || direction === 'flat' ? 'neutral' : direction === better ? 'good' : 'bad';
      const comparison = baseline === null || delta === null ? '' : (change === null
        ? (delta > 0 ? '+' : '−') + formatValue(Math.abs(delta)) : (delta > 0 ? '+' : delta < 0 ? '−' : '') + change);
      const high = trend?.reduce<number>((max, n) => isReading(n) ? Math.max(max, n) : max, 0) ?? 0;
      const low = trend?.reduce<number>((min, n) => isReading(n) ? Math.min(min, n) : min, 0) ?? 0;
      const span = high - low || 1;
      const visibleChange = direction === 'flat' || change === null ? comparison : change;
      const movement = direction === 'flat' ? 'unchanged' : direction;
      const description = comparison ? `${label} ${amount} ${visibleChange} vs ${baseline}, ${movement} from ${comparisonLabel}` : `${label} ${amount}`;
      const attributes = {
        id: props.id, class: 'j-workspace-metric', 'aria-label': description,
        'data-selected': selected.value || undefined, 'data-animate': active.value ? undefined : 'off',
      };
      const content = h('span', { class: 'j-workspace-metric-body', 'aria-hidden': true }, [
        h('span', { class: 'j-workspace-metric-label' }, label), ' ',
        h('span', { class: 'j-workspace-metric-line' }, [
          h('strong', { class: 'j-workspace-value' }, isReading(value)
            ? [h(JRollingNumber, { value, motion: 'step', format: formatValue })] : amount),
          trend && trend.length > 0 && h('span', { class: 'j-workspace-spark', style: { '--j-points': trend.length } },
            trend.map((n, index) => h('span', { key: index }, [
              isReading(n) && h('i', { style: {
                bottom: (Math.min(0, n) - low) / span * 100 + '%',
                height: Math.abs(n) / span * 100 + '%',
              } }),
            ]))),
        ]), ' ',
        comparison && h('span', { class: 'j-workspace-compare-line' }, [
          h('span', { class: 'j-workspace-change', 'data-tone': tone }, [
            direction === 'up' && glyph('M5 19 19 5M5 5h14v14', 14),
            direction === 'down' && glyph('m5 5 14 14M5 19h14V5', 14),
            visibleChange,
          ]), ' ',
          h('span', { class: 'j-workspace-baseline' }, 'vs ' + baseline),
        ]),
      ]);
      return interactive.value
        ? h('button', {
          ...attributes, ...pressEvents, type: 'button', disabled: props.disabled, 'aria-pressed': selected.value,
          onClick: () => select(!selected.value),
        }, [content])
        : h('div', { ...attributes, role: 'group' }, [content]);
    };
  },
});

export type MetricCardProps = InstanceType<typeof JMetricCard>['$props'];

export const JTrendChart = defineComponent({
  name: 'JTrendChart',
  props: {
    id: String,
    label: { type: String, required: true },
    data: { type: Array as PropType<readonly TrendPoint[]>, required: true },
    compare: Boolean,
    comparisonLabel: { type: String, default: 'Previous' },
    highlightLabel: { type: String, default: 'Contribution' },
    formatValue: { type: Function as PropType<(value: number) => string>, default: formatReading },
    selection: Array as unknown as PropType<TrendRange | null>,
    defaultSelection: Array as unknown as PropType<TrendRange | null>,
    view: String as PropType<TrendView>,
    defaultView: { type: String as PropType<TrendView>, default: 'chart' },
    emptyLabel: { type: String, default: 'No readings in this period.' },
  },
  emits: {
    'update:selection': (_range: TrendRange | null) => true,
    'update:view': (_view: TrendView) => true,
  },
  setup(props, { emit }) {
    const { active: animate } = useJuiceMotion();
    const plot = ref<HTMLDivElement | null>(null);
    let gesture: ChartGesture | null = null;
    const local = shallowRef<TrendRange | null>(props.defaultSelection ?? null);
    const view = useModel(() => props.view, props.defaultView, value => emit('update:view', value));
    const count = computed(() => props.data.length);
    // Explicit null is a controlled clear, distinct from an omitted prop.
    const selection = computed(() => {
      const stored = props.selection === undefined ? local.value : props.selection;
      return validRange(stored, count.value) ? orderedRange(...stored) : null;
    });
    const comparing = computed(() => props.compare && props.data.some(p => isReading(p.previous)));
    const split = computed(() => props.data.some(hasPart));
    const scale = computed(() => chartScale(props.data, comparing.value));
    const preview = ref<number | null>(null);
    const draft = shallowRef<TrendRange | null>(null);
    const picking = ref(false);
    const start = ref<number | null>(null);
    const cursor = computed(() => inBounds(preview.value, count.value) ? preview.value : null);
    const focused = computed(() => validRange(draft.value, count.value) ? draft.value
      : inBounds(start.value, count.value) ? orderedRange(start.value, cursor.value ?? start.value) : selection.value);
    const active = computed(() => cursor.value ?? selection.value?.[1] ?? Math.max(0, scale.value.peak));
    const selectedAt = (i: number) => !!focused.value && i >= focused.value[0] && i <= focused.value[1];
    const format = (value: unknown) => isReading(value) ? props.formatValue(value) : '—';
    const read = (p: TrendPoint) => p.label + ', ' + format(p.value)
      + (comparing.value ? ', ' + props.comparisonLabel + ' ' + format(p.previous) : '')
      + (hasPart(p) ? ', ' + props.highlightLabel + ' ' + format(p.highlight) : '');

    function release() {
      const drag = gesture;
      gesture = null;
      if (drag && plot.value?.hasPointerCapture(drag.id)) plot.value.releasePointerCapture(drag.id);
      draft.value = null;
    }
    function resetPreview() {
      release();
      preview.value = null;
      start.value = null;
      picking.value = false;
    }
    function commit(next: TrendRange | null) {
      resetPreview();
      if (sameRange(next, selection.value)) return;
      if (props.selection === undefined) local.value = next;
      emit('update:selection', next);
    }
    function selectRange(payload: unknown) {
      if (!validRange(payload, count.value) || scale.value.peak < 0) return false;
      commit(orderedRange(...payload));
    }
    function changeView(next: unknown) {
      if (next !== 'chart' && next !== 'table') return false;
      if (next !== view.value) { resetPreview(); view.value = next; }
    }
    function choose(index: number, shift = false) {
      const saved = selection.value;
      if (start.value !== null) commit(orderedRange(start.value, index));
      else if (picking.value) { start.value = index; preview.value = index; }
      else if (shift && saved) commit(orderedRange(saved[0], index));
      else commit(saved?.[0] === index && saved[1] === index ? null : [index, index]);
    }
    function escape() {
      if (gesture || picking.value) resetPreview();
      else commit(null);
    }
    watch([count, view, () => props.label], () => {
      resetPreview();
      if (props.selection === undefined && local.value !== null && !validRange(local.value, count.value)) {
        local.value = null;
        emit('update:selection', null);
      }
    });
    function blur() { release(); preview.value = null; }
    watch(plot, (node, _, onCleanup) => {
      const win = node?.ownerDocument.defaultView;
      win?.addEventListener('blur', blur);
      onCleanup(() => win?.removeEventListener('blur', blur));
    }, { flush: 'post' });
    useJuiceAgentNode(() => props.id, 'TrendChart', () => ({
      count: count.value, selection: selection.value, view: view.value, compare: comparing.value,
    }), { selectRange, clearSelection: () => commit(null), setView: changeView });

    function indexAt(e: PointerEvent) {
      const bounds = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
      const x = bounds.width ? (e.clientX - bounds.left) / bounds.width : 0;
      return Math.max(0, Math.min(count.value - 1, Math.floor(x * count.value)));
    }
    function begin(e: PointerEvent) {
      if (gesture || e.button !== 0 || !e.isPrimary) return;
      const index = indexAt(e);
      const anchor = start.value ?? (e.shiftKey && selection.value ? selection.value[0] : index);
      gesture = { id: e.pointerId, index, anchor, x: e.clientX, y: e.clientY, moved: false };
      plot.value?.setPointerCapture(e.pointerId);
      preview.value = index;
      draft.value = orderedRange(anchor, index);
    }
    function move(e: PointerEvent) {
      if (!e.isPrimary) return;
      const drag = gesture;
      if (!drag) {
        if (e.pointerType !== 'touch' && !e.buttons) preview.value = indexAt(e);
        return;
      }
      if (drag.id !== e.pointerId) return;
      const dx = Math.abs(e.clientX - drag.x), dy = Math.abs(e.clientY - drag.y);
      if (!drag.moved && e.pointerType === 'touch' && dy > dx && dy > 6) {
        blur();
        return;
      }
      if (!drag.moved && dx < (e.pointerType === 'touch' ? 6 : 2)) return;
      drag.moved = true;
      const index = indexAt(e);
      preview.value = index;
      draft.value = orderedRange(drag.anchor, index);
    }
    function finish(e: PointerEvent) {
      const drag = gesture;
      if (!drag || e.pointerId !== drag.id) return;
      const index = drag.moved ? indexAt(e) : drag.index;
      release();
      if (drag.moved && index !== drag.index) commit(orderedRange(drag.anchor, index));
      else choose(index, e.shiftKey);
    }
    function cancel(e: PointerEvent) {
      if (e.pointerId === gesture?.id) blur();
    }
    function navigate(e: KeyboardEvent) {
      if (e.altKey || e.metaKey || e.ctrlKey || e.isComposing) return;
      const index = active.value;
      const step = Math.max(1, Math.round(count.value / 10));
      const targets: Record<string, number> = {
        ArrowLeft: index - 1, ArrowDown: index - 1, ArrowRight: index + 1, ArrowUp: index + 1,
        Home: 0, End: count.value - 1, PageUp: index + step, PageDown: index - step,
      };
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!e.repeat) choose(index);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        escape();
      } else if (Object.hasOwn(targets, e.key)) {
        e.preventDefault();
        const next = Math.min(count.value - 1, Math.max(0, targets[e.key]!));
        if (e.shiftKey) {
          const saved = selection.value;
          const anchor = saved && index === saved[1] ? saved[0] : saved && index === saved[0] ? saved[1] : index;
          commit(orderedRange(start.value ?? anchor, next));
        }
        preview.value = next;
      }
    }

    function bar(value: number, previous: boolean, part?: number) {
      const edge = scale.value.position(value);
      return h('span', {
        key: previous ? 'previous' : 'current',
        class: previous ? 'j-workspace-before' : 'j-workspace-bar',
        'data-zero': value === 0 || undefined, 'data-ceiling': value === 0 && scale.value.zero === 100 || undefined,
        style: { height: Math.abs(edge - scale.value.zero) + '%', bottom: Math.min(edge, scale.value.zero) + '%' },
      }, previous ? [] : [
        h('span', { class: 'j-workspace-part', style: { height: (value > 0 && part ? part / value * 100 : 0) + '%' } }),
      ]);
    }

    function table() {
      const { data, label, comparisonLabel, highlightLabel } = props;
      return h('div', {
        class: 'j-workspace-table-scroll', tabindex: 0, role: 'region', 'aria-label': label + ' data',
        onKeydown: (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); escape(); } },
      }, [
        h('table', { 'aria-label': label }, [
          h('thead', [h('tr', [
            h('th', { scope: 'col' }, 'Date'), h('th', { scope: 'col' }, label),
            comparing.value && h('th', { scope: 'col' }, comparisonLabel),
            split.value && h('th', { scope: 'col' }, highlightLabel),
          ])]),
          h('tbody', data.map((entry, i) => h('tr', { key: i, 'data-selected': selectedAt(i) || undefined }, [
            h('th', { scope: 'row' }, [
              h('button', {
                type: 'button', ...pressEvents, class: 'j-workspace-date j-press-row',
                disabled: scale.value.peak < 0, 'aria-pressed': selectedAt(i),
                onClick: (e: MouseEvent) => choose(i, e.shiftKey),
              }, entry.label),
            ]),
            h('td', { 'data-label': label }, format(entry.value)),
            comparing.value && h('td', { 'data-label': comparisonLabel }, format(entry.previous)),
            split.value && h('td', { 'data-label': highlightLabel }, hasPart(entry) ? format(entry.highlight) : '—'),
          ]))),
        ]),
      ]);
    }

    function tip(point: TrendPoint) {
      const { label, comparisonLabel, highlightLabel } = props;
      const percent = (active.value + .5) / count.value * 100;
      const delta = isReading(point.value) && isReading(point.previous) ? difference(point.value, point.previous) : null;
      return h('span', {
        'aria-hidden': true, class: 'j-workspace-tip', 'data-side': percent > 50 ? 'left' : 'right',
        'data-wide': point.label.length > 20 || label.length > 15 || comparisonLabel.length > 16 || undefined,
        style: { '--j-workspace-x': percent + '%' },
      }, [
        h('span', { class: 'j-workspace-tip-title' }, point.label),
        h('span', [h('i'), label, h('b', format(point.value))]),
        comparing.value && h('span', [h('i'), comparisonLabel, h('b', format(point.previous))]),
        split.value && h('span', { class: 'j-workspace-key' }, [h('i'), highlightLabel,
          h('b', hasPart(point) ? format(point.highlight) : '—')]),
        comparing.value && delta !== null && h('span', { class: 'j-workspace-delta' }, ['Change',
          h('b', (point.value! > point.previous! ? '+' : point.value! < point.previous! ? '−' : '') + delta)]),
      ]);
    }

    function chart(point: TrendPoint) {
      const { data, label } = props;
      const { ticks, position, peak } = scale.value;
      const range = focused.value;
      const n = count.value;
      return h('div', { class: 'j-workspace-chart' }, [
        h('div', { class: 'j-workspace-axis', 'aria-hidden': true },
          ticks.map((v, i) => h('span', { key: i, style: { bottom: position(v) + '%' } }, format(v)))),
        h('div', {
          ref: plot, role: 'slider', 'aria-orientation': 'horizontal', tabindex: 0, class: 'j-workspace-plot',
          'aria-label': label + ' by date', 'aria-valuemin': 0, 'aria-valuemax': n - 1, 'aria-valuenow': active.value,
          'aria-valuetext': read(point),
          'aria-description': 'Use the arrow keys, Home or End to explore. Enter focuses a date. Shift and arrows extend the selection. Escape clears it. You can also drag across dates or choose Select range.',
          'data-exploring': cursor.value !== null || undefined, 'data-dragging': draft.value !== null || undefined,
          onPointerdown: begin, onPointermove: move, onPointerup: finish, onPointercancel: cancel,
          onLostpointercapture: cancel, onPointerleave: () => { if (!gesture) preview.value = null; },
          onFocus: () => { if (plot.value?.matches(':focus-visible')) preview.value = active.value; },
          onBlur: blur, onKeydown: navigate,
        }, [
          ...ticks.map((v, i) => h('span', { key: 'grid' + i, class: 'j-workspace-grid',
            'data-baseline': v === 0 || undefined, style: { bottom: position(v) + '%' } })),
          cursor.value !== null && h('span', { key: 'guide', class: 'j-workspace-guide',
            style: { left: (cursor.value + .5) / n * 100 + '%' } }),
          range && h('span', { class: 'j-workspace-band', key: 'range', style: {
            left: range[0] / n * 100 + '%', width: (range[1] - range[0] + 1) / n * 100 + '%',
          } }),
          ...data.map((entry, i) => h('span', {
            key: i, class: 'j-workspace-bin', 'data-selected': selectedAt(i) || undefined,
            'data-active': cursor.value === i || undefined, 'data-peak': !range && cursor.value === null && peak === i || undefined,
          }, [
            comparing.value && isReading(entry.previous) && bar(entry.previous, true),
            isReading(entry.value) && bar(entry.value, false, hasPart(entry) ? entry.highlight : undefined),
          ])),
          cursor.value !== null && tip(point),
        ]),
        ...[7, n > 7 ? 3 : 4].map((limit, i) =>
          h('div', { key: limit, class: 'j-workspace-ticks', 'aria-hidden': true, 'data-compact': i === 1 },
            tickLayout(n, limit).map(({ index, style }) => h('span', {
              key: index, style, 'data-selected': selectedAt(index) || cursor.value === index || undefined,
            }, data[index]!.tick ?? data[index]!.label)))),
      ]);
    }

    return () => {
      const { data, label, comparisonLabel, highlightLabel } = props;
      const peak = scale.value.peak;
      const point = data[active.value];
      const hasSamples = peak >= 0;
      const rangeMode = picking.value ? (start.value === null ? 'Choose start' : 'Choose end') : 'Select range';
      const viewLabel = view.value === 'chart' ? 'Show data table' : 'Show chart';
      const readingRange = draft.value && draft.value[0] !== draft.value[1] ? rangeText(data, draft.value) : null;
      const status = readingRange ?? (picking.value ? rangeMode : selection.value ? rangeText(data, selection.value)
        : count.value === 1 ? '1 date' : 'All ' + count.value + ' dates');
      const actions: VNodeChild[] = [];
      if (hasSamples && count.value > 1) actions.push(h(JButton, {
        variant: 'ghost', size: 'sm', class: 'j-workspace-pick', pressed: picking.value, 'aria-label': rangeMode,
        title: picking.value ? 'Cancel range selection' : 'Select a start and end without dragging',
        onClick: () => { const next = !picking.value; resetPreview(); picking.value = next; },
      }, () => [glyph('M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3'),
        h('span', rangeMode)]));
      if (count.value > 0) actions.push(h(JIconButton, {
        variant: 'ghost', size: 'md', label: viewLabel, title: viewLabel,
        onClick: () => changeView(view.value === 'chart' ? 'table' : 'chart'),
      }, () => view.value === 'chart' ? glyph('M3 4H21V20H3ZM3 9H21M3 15H21M12 9V20') : glyph('M3 3V21H21M8 16V9M13 16V5M18 16V11')));
      return h('section', {
        id: props.id, class: 'j-workspace-trend', 'aria-label': label, 'data-renderer': 'vue',
        'data-animate': animate.value ? undefined : 'off', 'data-comparing': comparing.value || undefined,
        'data-dense': count.value > 14 || undefined, 'data-split': split.value || undefined,
        onKeydown: (e: KeyboardEvent) => {
          if (e.key === 'Escape' && picking.value) { e.stopPropagation(); resetPreview(); }
        },
      }, [
        h('div', { class: 'j-workspace-tools' }, [
          h('div', { class: 'j-workspace-legend' }, [
            h('span', [h('i'), label]),
            comparing.value && h('span', [h('i'), comparisonLabel]),
            split.value && h('span', { class: 'j-workspace-key' }, [h('i'), highlightLabel]),
          ]),
          actions.length > 0 && h('div', { class: 'j-workspace-actions' }, actions),
        ]),
        view.value === 'table' && count.value > 0 ? table()
          : !hasSamples || !point ? h('p', { class: 'j-workspace-empty' }, props.emptyLabel) : chart(point),
        hasSamples && h('div', { class: 'j-workspace-focus' }, [
          h('span', { 'aria-live': draft.value ? 'off' : 'polite', 'aria-atomic': true }, status),
          selection.value || picking.value ? h(JButton, {
            variant: 'ghost', size: 'sm', onClick: () => {
              if (picking.value) resetPreview(); else commit(null);
              plot.value?.focus({ preventScroll: true });
            },
          }, () => [glyph('M6 6 18 18M18 6 6 18', 14), picking.value ? 'Cancel' : 'Clear focus'])
          : h(JButton, { variant: 'ghost', size: 'sm', onClick: () => choose(peak) },
            () => 'Peak · ' + (data[peak]!.tick ?? data[peak]!.label) + ' · ' + format(data[peak]!.value)),
        ]),
      ]);
    };
  },
});

export type TrendChartProps = InstanceType<typeof JTrendChart>['$props'];
