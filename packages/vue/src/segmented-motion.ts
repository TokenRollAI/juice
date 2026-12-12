import { onBeforeUnmount, onMounted, onUpdated, ref, watch, type Ref } from 'vue';
import { attachSegmentIndicator } from './internal/core.ts';

export function useSegmentedIndicator(
  rail: Ref<HTMLElement | null>,
  pill: Ref<HTMLElement | null>,
  buttons: ReadonlyMap<string, HTMLButtonElement>,
  selected: Readonly<Ref<string | undefined>>,
  animate: Readonly<Ref<boolean>>,
) {
  const ready = ref(false);
  let track: ReturnType<typeof attachSegmentIndicator> | undefined;
  function sync() {
    track?.sync(selected.value, animate.value);
  }
  onMounted(() => {
    if (!rail.value?.ownerDocument?.defaultView || !pill.value) return;
    track = attachSegmentIndicator(rail.value, pill.value, buttons, (value) => {
      ready.value = value;
    });
    sync();
  });
  onUpdated(sync);
  watch(animate, sync, { flush: 'post' });
  onBeforeUnmount(() => track?.dispose());
  return ready;
}
