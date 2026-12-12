import { computed, defineComponent, h, type PropType } from 'vue';
import { JButton, JCheckbox } from './forms.ts';
import { useJuiceMotion, useModel } from './runtime.ts';

export type ReviewChange = {
  id: string;
  label: string;
  before: string;
  after: string;
  note?: string;
  disabled?: boolean;
};

export type ChangeReviewLabels = {
  before?: string;
  after?: string;
  selected?: (count: number, total: number) => string;
  apply?: string;
  applying?: string;
  applied?: (count: number) => string;
  undo?: string;
  empty?: string;
};

export const JChangeReview = defineComponent({
  name: 'JChangeReview',
  props: {
    id: { type: String, required: true },
    label: { type: String, required: true },
    changes: { type: Array as PropType<readonly ReviewChange[]>, required: true },
    modelValue: Array as PropType<readonly string[]>,
    defaultSelected: { type: Array as PropType<readonly string[]>, default: () => [] },
    status: { type: String as PropType<'pending' | 'applying' | 'applied' | 'error'>, default: 'pending' },
    canUndo: Boolean,
    error: String,
    labels: { type: Object as PropType<ChangeReviewLabels>, default: () => ({}) },
  },
  emits: {
    'update:modelValue': (_ids: string[]) => true,
    apply: (_ids: string[]) => true,
    undo: () => true,
  },
  setup(props, { emit }) {
    const { active } = useJuiceMotion();
    const selected = useModel(
      () => props.modelValue,
      props.defaultSelected,
      (ids) => emit('update:modelValue', [...ids]),
    );
    const enabled = computed(() => props.changes.filter((change) => !change.disabled));
    const chosen = computed(() => {
      const ids = new Set(selected.value);
      return enabled.value.filter((change) => ids.has(change.id)).map((change) => change.id);
    });
    return () => {
      const { label, labels, status } = props;
      const done = status === 'applied';
      const saving = status === 'applying';
      const locked = done || saving;
      const current = labels.before ?? 'Current';
      const suggested = labels.after ?? 'Suggested';
      const count = chosen.value.length;
      const total = enabled.value.length;
      const summary = done
        ? (labels.applied?.(count) ?? (count === 1 ? '1 change applied' : count + ' changes applied'))
        : (labels.selected?.(count, total) ?? count + ' of ' + total + ' selected');

      return h(
        'div',
        {
          class: 'j-review',
          id: props.id,
          role: 'group',
          'aria-label': label,
          'data-status': status,
          'data-animate': active.value ? undefined : 'off',
          'aria-busy': saving,
        },
        !props.changes.length
          ? [h('p', { role: 'status' }, labels.empty ?? 'No changes to review')]
          : [
              h(
                'div',
                { class: 'j-review-head', 'aria-hidden': true },
                [label, current, suggested].map((text) => h('span', text)),
              ),
              h(
                'ul',
                { class: 'j-review-list' },
                props.changes.map((change, i) => {
                  const checked = chosen.value.includes(change.id);
                  const textId = props.id + '-description-' + i;
                  return h('li', { key: change.id, class: 'j-review-row', 'data-field': change.id, 'data-chosen': checked }, [
                    h('div', { class: 'j-review-choice' }, [
                      h(JCheckbox, {
                        label: change.label,
                        modelValue: checked,
                        'aria-describedby': textId,
                        disabled: locked || change.disabled,
                        'onUpdate:modelValue': (on: boolean) => {
                          if (locked || change.disabled) return;
                          selected.value = on
                            ? [...chosen.value, change.id]
                            : chosen.value.filter((id) => id !== change.id);
                        },
                      }),
                    ]),
                    h('div', { class: 'j-review-comparison', id: textId }, [
                      h('div', { class: 'j-review-old' }, [h('span', current), change.before]),
                      h('div', { class: 'j-review-new' }, [h('span', suggested), change.after]),
                      change.note && h('div', { class: 'j-review-note' }, change.note),
                    ]),
                  ]);
                }),
              ),
              status === 'error' &&
                h(
                  'p',
                  { role: 'alert', class: 'j-review-error' },
                  props.error ?? 'Could not apply changes. Your selection is preserved.',
                ),
              h('div', { class: 'j-review-footer' }, [
                h('div', { role: 'status', 'aria-atomic': 'true' }, [
                  h('span', { key: status, class: 'j-review-summary' }, [
                    done &&
                      h(
                        'svg',
                        {
                          width: 16,
                          height: 16,
                          viewBox: '0 0 24 24',
                          fill: 'none',
                          stroke: 'currentColor',
                          'stroke-width': 2,
                          'aria-hidden': true,
                        },
                        h('path', { d: 'm5 12 4 4L19 6' }),
                      ),
                    summary,
                  ]),
                ]),
                done
                  ? props.canUndo &&
                    h(JButton, { variant: 'secondary', onClick: () => emit('undo') }, () => labels.undo ?? 'Undo')
                  : h(
                      JButton,
                      {
                        loading: saving,
                        disabled: !count,
                        onClick: () => {
                          if (count && !saving) emit('apply', [...chosen.value]);
                        },
                      },
                      () => (saving ? labels.applying : undefined) ?? labels.apply ?? 'Apply selected',
                    ),
              ]),
            ],
      );
    };
  },
});
