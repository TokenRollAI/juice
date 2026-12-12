import { defineComponent, h, ref, watch, type HTMLAttributes, type PropType } from 'vue';
import { icon, JButton } from './forms.ts';
import { useJuiceMotion } from './runtime.ts';

// Include native root attributes and exposed methods in strict template types.
type WithDivAttrs<C extends new () => { $props: object }, Handle = unknown> = C &
  (new () => InstanceType<C> &
    Handle & {
      $props: InstanceType<C>['$props'] & Omit<HTMLAttributes, keyof InstanceType<C>['$props']>;
    });

type SummaryHandle = { focus(options?: FocusOptions): void };

export type ErrorSummaryItem = {
  /** The input's id, without a leading #. */
  fieldId: string;
  message: string;
};

const ErrorSummary = defineComponent({
  name: 'JErrorSummary',
  props: {
    id: { type: String, required: true },
    errors: { type: Array as PropType<readonly ErrorSummaryItem[]>, required: true },
    heading: { type: String, default: 'There is a problem' },
    autoFocus: { type: Boolean, default: true },
    /** Change on each invalid submit, never on individual keystrokes. */
    focusKey: [String, Number],
  },
  setup(props, { expose }) {
    const { active } = useJuiceMotion();
    const summary = ref<HTMLDivElement | null>(null);
    const focus = (options?: FocusOptions) => summary.value?.focus(options);
    expose<SummaryHandle>({ focus });
    // The root appears with the first error. Editing the list must not steal focus.
    watch(
      [summary, () => props.autoFocus, () => props.focusKey],
      () => {
        if (props.autoFocus) focus();
      },
      { flush: 'post' },
    );

    return () => {
      if (!props.errors.length) return null;
      const heading = `${props.id}-heading`;
      const list = `${props.id}-errors`;
      return h(
        'div',
        {
          ref: summary,
          id: props.id,
          class: 'j-settings-summary',
          'data-animate': active.value ? undefined : 'off',
          role: 'alert',
          tabindex: -1,
          'aria-labelledby': heading,
          'aria-describedby': list,
        },
        [
          h('h3', { id: heading }, props.heading),
          h(
            'ul',
            { id: list },
            props.errors.map(({ fieldId, message }) =>
              h('li', { key: fieldId }, [
                h(
                  'a',
                  {
                    href: `#${encodeURIComponent(fieldId)}`,
                    onClick(event: MouseEvent) {
                      // Keep hash routers and browser history untouched.
                      event.preventDefault();
                      summary.value?.ownerDocument.getElementById(fieldId)?.focus();
                    },
                  },
                  message,
                ),
              ]),
            ),
          ),
        ],
      );
    };
  },
});

export const JErrorSummary = ErrorSummary as WithDivAttrs<typeof ErrorSummary, SummaryHandle>;

export type SaveBarStatus = 'idle' | 'dirty' | 'saving' | 'error' | 'saved';
export type SaveBarLabels = Record<SaveBarStatus | 'save' | 'retry' | 'discard' | 'undo', string>;

const defaultLabels: SaveBarLabels = {
  idle: 'No changes',
  dirty: 'Unsaved changes',
  saving: 'Saving…',
  error: 'Changes not saved',
  saved: 'Changes saved',
  save: 'Save changes',
  retry: 'Retry save',
  discard: 'Discard',
  undo: 'Undo',
};

const SaveBar = defineComponent({
  name: 'JSaveBar',
  props: {
    status: { type: String as PropType<SaveBarStatus>, required: true },
    form: String,
    disabled: Boolean,
    labels: Object as PropType<Partial<SaveBarLabels>>,
    onDiscard: Function as PropType<() => void>,
    onUndo: Function as PropType<() => void>,
  },
  setup(props) {
    const bar = ref<HTMLDivElement | null>(null);
    const { active } = useJuiceMotion();

    // Move focus before disabling the submitter, but leave text fields alone.
    watch(
      () => props.status,
      (status) => {
        const el = bar.value;
        if (status === 'saving' && el?.contains(el.ownerDocument.activeElement)) {
          el.focus({ preventScroll: true });
        }
      },
    );

    return () => {
      const { status, disabled, form, onUndo, onDiscard } = props;
      const labels = { ...defaultLabels, ...props.labels };
      const canSave = !disabled && (status === 'dirty' || status === 'error');
      const undo = status === 'saved' && onUndo;
      const secondary = undo || onDiscard;
      return h('div', { ref: bar, class: 'j-settings-bar', 'data-status': status, 'data-animate': active.value ? undefined : 'off', tabindex: -1 }, [
        h('span', { class: 'j-settings-status', role: 'status', 'aria-atomic': 'true' }, [
          status === 'saved' &&
            h('span', { class: 'j-settings-check', 'aria-hidden': 'true' }, [
              h(
                'svg',
                {
                  width: 16,
                  height: 16,
                  viewBox: '0 0 24 24',
                  fill: 'none',
                  stroke: 'currentColor',
                  'stroke-width': 2.25,
                  'stroke-linecap': 'round',
                  'stroke-linejoin': 'round',
                },
                [h('path', { d: 'M5 12l4 4L19 6' })],
              ),
            ]),
          labels[status],
        ]),
        h('div', { class: 'j-settings-actions' }, [
          secondary &&
            h(
              JButton,
              {
                type: 'button',
                variant: 'secondary',
                disabled: undo ? disabled : !canSave,
                onClick: () => secondary(),
              },
              () => h('span', { key: undo ? 'undo' : 'discard' }, undo ? labels.undo : labels.discard),
            ),
          h(
            JButton,
            {
              type: 'submit',
              form,
              loading: status === 'saving',
              disabled: !canSave,
            },
            {
              leading: () => icon([h('path', { d: 'M3 5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM7 3v6h9V3M7 21v-8h10v8' })], 15),
              default: () => (status === 'error' ? labels.retry : labels.save),
            },
          ),
        ]),
      ]);
    };
  },
});

/** Save and retry submit the owning form. Discard and undo are optional local actions. */
export const JSaveBar = SaveBar as WithDivAttrs<typeof SaveBar>;
