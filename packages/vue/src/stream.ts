import { computed, defineComponent, h, ref, watch, type PropType } from 'vue';
import { useJuiceMotion } from './runtime.ts';
import { streaming } from './internal/core.ts';

const { displayText, patchText } = streaming;
export type StreamingTextStatus = streaming.StreamingTextStatus;

export type StreamingTextProps = { text: string; status?: StreamingTextStatus; caret?: boolean };

/** The host supplies cumulative plain text and owns playback, retries and scroll position. */
export const JStreamingText = defineComponent({
  name: 'JStreamingText',
  props: {
    text: { type: String, required: true },
    status: { type: String as PropType<StreamingTextStatus>, default: 'done' },
    caret: { type: Boolean, default: true },
  },
  setup(props) {
    const element = ref<HTMLSpanElement>();
    const { active } = useJuiceMotion();
    const visible = computed(() => displayText(props.text, props.status));
    const initial = visible.value;
    watch(visible, (text) => {
      if (element.value?.ownerDocument) patchText(element.value, text);
    }, { flush: 'post' });
    return () => h('span', {
      ref: element,
      class: 'j-stream-text',
      'data-status': props.status,
      'data-caret': props.caret && props.status === 'streaming' ? 'true' : undefined,
      'data-animate': active.value ? undefined : 'off',
      'aria-busy': props.status === 'streaming',
    }, initial);
  },
});
