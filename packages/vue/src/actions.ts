import { computed, defineComponent, h, onMounted, ref, watch, type PropType, type SlotsType, type VNodeChild } from 'vue';
import { JButton, JIconButton, icon } from './forms.ts';
import { useJuiceMotion, useModel } from './runtime.ts';
import { quickActions } from './internal/core.ts';

const { focusEdge, moveAction, mountActions } = quickActions;
type Edge = quickActions.Edge;

export type QuickAction = {
  id: string;
  label: string;
  icon?: VNodeChild;
  disabled?: boolean;
  pressed?: boolean;
};

let generatedId = 0;

export const JQuickActions = defineComponent({
  name: 'JQuickActions',
  props: {
    id: String,
    actions: { type: Array as PropType<readonly QuickAction[]>, required: true },
    label: { type: String, default: 'Quick actions' },
    open: { type: Boolean, default: undefined },
    defaultOpen: Boolean,
    closeOnSelect: { type: Boolean, default: true },
    side: { type: String as PropType<'auto' | 'top' | 'bottom'>, default: 'auto' },
    disabled: Boolean,
  },
  emits: {
    'update:open': (_open: boolean) => true,
    action: (_id: string) => true,
  },
  slots: Object as SlotsType<{ icon?: (props: { action: QuickAction }) => VNodeChild }>,
  setup(props, { emit, slots }) {
    const expanded = useModel(() => props.open, props.defaultOpen, value => emit('update:open', value));
    const active = ref<string>();
    const root = ref<HTMLDivElement | null>(null);
    const panel = ref<HTMLDivElement | null>(null);
    const trigger = () => root.value?.querySelector<HTMLButtonElement>('.j-actions-trigger');
    let edge: Edge | undefined;
    const uid = ref<string>();
    const panelId = computed(() => props.id ? props.id + '-toolbar' : uid.value);
    const first = computed(() => props.actions.find(action => !action.disabled));
    const inactive = computed(() => props.disabled || !first.value);
    const shown = computed(() => expanded.value && !inactive.value);
    const tabStop = computed(() => props.actions.some(action => action.id === active.value && !action.disabled)
      ? active.value : first.value?.id);
    const motion = useJuiceMotion();

    function reveal(focus?: Edge) {
      if (inactive.value) return;
      if (shown.value) {
        if (focus && panel.value) focusEdge(panel.value, focus);
        return;
      }
      edge = focus;
      active.value = undefined;
      expanded.value = true;
    }
    function dismiss(restore: boolean) {
      if (restore) trigger()?.focus({ preventScroll: true });
      expanded.value = false;
    }

    onMounted(() => { uid.value = 'juice-actions-' + ++generatedId; });
    watch([shown, panel], ([visible, element], _, onCleanup) => {
      const anchor = trigger();
      if (!visible || !anchor || !element) return;
      onCleanup(mountActions(anchor, element, edge, dismiss));
      edge = undefined;
    }, { flush: 'post' });
    watch([inactive, expanded], ([off, open]) => {
      if (off && open) expanded.value = false;
    });

    return () => h('div', {
      class: 'j-actions', ref: root, id: props.id, 'data-animate': motion.active.value ? undefined : 'off',
    }, [
      h(JIconButton, {
        label: props.label, title: props.label, class: 'j-actions-trigger', disabled: inactive.value,
        'aria-expanded': shown.value, 'aria-controls': panelId.value,
        onClick: (event: MouseEvent) => shown.value ? dismiss(false) : reveal(event.detail === 0 ? 'first' : undefined),
        onKeydown: (event: KeyboardEvent) => {
          if (event.repeat && (event.key === ' ' || event.key === 'Enter')) event.preventDefault();
          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
          event.preventDefault();
          reveal(event.key === 'ArrowDown' ? 'first' : 'last');
        },
      }, () => h('span', { class: 'j-actions-dots', 'aria-hidden': true }, [h('i'), h('i'), h('i')])),
      h('div', {
        class: 'j-actions-panel', ref: panel, role: 'toolbar', 'aria-label': props.label,
        id: panelId.value, 'data-side': props.side, hidden: !shown.value, 'aria-hidden': !shown.value || undefined,
        'data-wide': props.actions.some(action => action.label.length > 14) || undefined,
        onKeydown: (event: KeyboardEvent) => moveAction(event.currentTarget as HTMLElement, event),
      }, props.actions.map(action => h(JButton, {
        key: action.id, variant: 'ghost', 'data-command': action.id, pressed: action.pressed, disabled: action.disabled,
        tabindex: shown.value && action.id === tabStop.value ? 0 : -1,
        onFocus: () => { active.value = action.id; },
        onClick: () => {
          if (!shown.value || action.disabled) return;
          if (props.closeOnSelect) dismiss(true);
          emit('action', action.id);
        },
      }, () => {
        const glyph = slots.icon?.({ action }) ?? action.icon;
        return [
          glyph != null && h('span', { class: 'j-actions-mark', 'aria-hidden': true },
            h('span', { class: 'j-actions-mark-inner' }, [glyph])),
          h('span', action.label),
          action.pressed && h('span', { class: 'j-actions-check', 'aria-hidden': true },
            icon([h('path', { d: 'M5 12l4 4L19 6' })], 12)),
        ];
      }))),
    ]);
  },
});
