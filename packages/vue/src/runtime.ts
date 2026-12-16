import {
  computed,
  defineComponent,
  h,
  inject,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  shallowRef,
  toValue,
  watch,
  type InjectionKey,
  type MaybeRefOrGetter,
  type PropType,
  type Ref,
  type WritableComputedRef,
} from 'vue';
import {
  handleJuicePress,
  isJuiceSoundEnabled,
  notifyJuiceAgentNode,
  playJuiceSound,
  registerJuiceAgentNode,
  setJuiceSoundEnabled,
  subscribeJuiceSound,
  syncJuicePalette,
  type JuiceFill,
  type JuiceSoundName,
  type JuiceTheme,
} from './internal/core.ts';

export function useModel<T>(
  readProp: () => T | undefined,
  initial: T,
  emit: (value: T) => void,
): WritableComputedRef<T> {
  const internal = shallowRef(initial);
  return computed({
    get: () => {
      // A controlled null explicitly clears a selection or an undo entry.
      const value = readProp();
      return value === undefined ? internal.value : value;
    },
    set(value: T) {
      if (readProp() === undefined) internal.value = value;
      emit(value);
    },
  });
}

export type JuiceConfig = {
  theme: Readonly<Ref<JuiceTheme>>;
  fill: Readonly<Ref<JuiceFill>>;
  sound: Readonly<Ref<boolean>>;
  animate: Readonly<Ref<boolean>>;
  setTheme: (value: JuiceTheme) => void;
  setFill: (value: JuiceFill) => void;
  setSound: (value: boolean) => void;
  setAnimate: (value: boolean) => void;
  playSound: (name: JuiceSoundName) => void;
};

const juiceKey: InjectionKey<JuiceConfig> = Symbol('Juice provider');
const reducedMotionKey: InjectionKey<Readonly<Ref<boolean>>> = Symbol('Juice motion preference');

export const pressEvents = {
  onPointerdownCapture: handleJuicePress,
  onKeydownCapture: handleJuicePress,
  onClickCapture: handleJuicePress,
};

function useSystemReducedMotion(): Readonly<Ref<boolean>> {
  const inherited = inject(reducedMotionKey, null);
  if (inherited) return inherited;

  const reduced = ref(false);
  let query: MediaQueryList | undefined;
  function update() {
    reduced.value = query?.matches ?? false;
  }
  onMounted(() => {
    if (typeof window === 'undefined') return;
    query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    update();
    query?.addEventListener?.('change', update);
  });
  onBeforeUnmount(() => query?.removeEventListener?.('change', update));
  return reduced;
}

/** Reactive motion policy for custom Vue controls. CSS should also use the media query before hydration. */
export function useJuiceMotion(): { active: Readonly<Ref<boolean>> } {
  const context = inject(juiceKey, null);
  const reduced = useSystemReducedMotion();
  return { active: computed(() => (context?.animate.value ?? true) && !reduced.value) };
}

function useSharedSound(initial = isJuiceSoundEnabled()) {
  const sound = ref(initial);
  let unsubscribe: (() => void) | undefined;
  onMounted(() => {
    sound.value = isJuiceSoundEnabled();
    unsubscribe = subscribeJuiceSound(() => {
      sound.value = isJuiceSoundEnabled();
    });
  });
  onBeforeUnmount(() => unsubscribe?.());
  return sound;
}

export const JProvider = defineComponent({
  name: 'JProvider',
  props: {
    theme: String as PropType<JuiceTheme>,
    device: String as PropType<'web' | 'mobile' | 'h5'>,
    fill: String as PropType<JuiceFill>,
    sound: { type: Boolean, default: undefined },
    animate: { type: Boolean, default: undefined },
    defaultTheme: String as PropType<JuiceTheme>,
    defaultFill: String as PropType<JuiceFill>,
    defaultSound: { type: Boolean, default: undefined },
    defaultAnimate: { type: Boolean, default: true },
  },
  emits: ['update:theme', 'update:fill', 'update:sound', 'update:animate'],
  setup(props, { emit, slots }) {
    const parent = inject(juiceKey, null);
    const localTheme = useModel(
      () => props.theme,
      props.defaultTheme,
      (value) => emit('update:theme', value),
    );
    const localFill = useModel(
      () => props.fill,
      props.defaultFill,
      (value) => emit('update:fill', value),
    );
    const localAnimate = useModel(
      () => props.animate,
      props.defaultAnimate,
      (value) => emit('update:animate', value),
    );
    const theme = computed(() => localTheme.value ?? parent?.theme.value ?? 'light');
    const fill = computed(() => localFill.value ?? parent?.fill.value ?? 'slab');
    const root = shallowRef<HTMLElement | null>(null);
    watch([theme, fill], () => syncJuicePalette(root.value), { flush: 'post' });
    const animate = computed(() => (parent?.animate.value ?? true) && localAnimate.value);
    const reduced = useSystemReducedMotion();
    const sharedSound = useSharedSound(props.defaultSound ?? parent?.sound.value ?? false);
    const sound = computed(() => props.sound ?? sharedSound.value);

    onMounted(() => {
      if (props.sound !== undefined) setJuiceSoundEnabled(props.sound);
      else if (props.defaultSound !== undefined || !parent) setJuiceSoundEnabled(props.defaultSound ?? false);
    });
    watch(
      () => props.sound,
      (value) => {
        if (value !== undefined) setJuiceSoundEnabled(value);
      },
    );

    provide(juiceKey, {
      theme,
      fill,
      sound,
      animate,
      setTheme: (value) => {
        localTheme.value = value;
      },
      setFill: (value) => {
        localFill.value = value;
      },
      setSound: (value) => {
        if (props.sound === undefined) setJuiceSoundEnabled(value);
        emit('update:sound', value);
      },
      setAnimate: (value) => {
        localAnimate.value = value;
      },
      playSound: (name) => {
        if (sound.value) playJuiceSound(name);
      },
    });
    provide(reducedMotionKey, reduced);

    return () =>
      h(
        'div',
        {
          class: 'juice-root',
          ref: root,
          ...pressEvents,
          'data-theme': theme.value,
          'data-juice-device': props.device,
          'data-fill': fill.value === 'solid' ? 'dark' : theme.value,
          'data-tone': fill.value,
          'data-animate': animate.value && !reduced.value ? 'on' : 'off',
        },
        slots.default?.(),
      );
  },
});

export function useJuice(): JuiceConfig {
  const context = inject(juiceKey, null);
  if (context) return context;
  return {
    theme: ref('light'),
    fill: ref('slab'),
    sound: useSharedSound(),
    animate: ref(true),
    setTheme: () => {},
    setFill: () => {},
    setSound: setJuiceSoundEnabled,
    setAnimate: () => {},
    playSound: playJuiceSound,
  };
}

export function useJuiceAgentNode(
  id: MaybeRefOrGetter<string | undefined>,
  type: string,
  getState: () => Record<string, unknown>,
  actions: MaybeRefOrGetter<Record<string, (payload?: any) => unknown>>,
): void {
  let stop: (() => void) | undefined;
  let registeredId: string | undefined;
  let publishedState: Record<string, unknown> = {};
  onMounted(() => {
    stop = watch(
      () => toValue(id),
      (nodeId, _, onCleanup) => {
        registeredId = nodeId;
        if (!nodeId) return;
        publishedState = { ...getState() };
        onCleanup(
          registerJuiceAgentNode({
            id: nodeId,
            type,
            getState,
            getActions: () => Object.keys(toValue(actions)),
            act(action, payload) {
              const available = toValue(actions);
              if (!Object.hasOwn(available, action) || typeof available[action] !== 'function') return false;
              return available[action](payload) !== false;
            },
          }),
        );
      },
      { immediate: true },
    );
  });
  // State may be consumed only in a child slot. Observe the reactive values
  // themselves, after Vue commits, independent of the parent's render cycle.
  watch(
    () => (toValue(id) ? { ...getState() } : {}),
    (next: Record<string, unknown>) => {
      if (!registeredId) return;
      const keys = Object.keys(next);
      if (
        keys.length === Object.keys(publishedState).length &&
        keys.every((key) => Object.hasOwn(publishedState, key) && Object.is(publishedState[key], next[key]))
      )
        return;
      publishedState = next;
      notifyJuiceAgentNode(registeredId);
    },
    { flush: 'post' },
  );
  onBeforeUnmount(() => stop?.());
}
