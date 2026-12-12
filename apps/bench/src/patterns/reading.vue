<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch, type PropType } from 'vue';
import {
  JButton,
  JCallout,
  JPageOutline,
  JProse,
  JSegmentedControl,
  useJuiceAgentNode,
  useJuiceMotion,
  type PageOutlineHandle,
} from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';
import { createReading, readingSections, ranges, type ReadingSession } from './reading-model.ts';

const props = defineProps({ session: Object as PropType<ReadingSession> });
const model = props.session ?? createReading();
const state = shallowRef(model.read());
const viewport = ref<HTMLDivElement | null>(null);
const outline = ref<PageOutlineHandle | null>(null);
const { active: animate } = useJuiceMotion();
const route = ref<string>();
const items = computed(() => readingSections('reading', route.value));
const reader = model.controls(
  () => viewport.value,
  (key) => outline.value?.goTo('reading-' + key, false),
);
const { setStarred, setTextSize, setRange } = reader.actions;
const unsubscribe = model.subscribe(() => {
  state.value = model.read();
});
let stop: (() => void) | undefined;
onMounted(async () => {
  if (window.location.hash.startsWith('#/')) route.value = window.location.href;
  await nextTick();
  stop = reader.mount();
});
onBeforeUnmount(() => {
  stop?.();
  unsubscribe();
});
watch(
  () => state.value.textSize,
  () => model.restore(viewport.value),
  { flush: 'post' },
);
useJuiceAgentNode('pattern-reading', 'Reading', () => ({ ...state.value }), reader.actions);

// Keep focus on the compact toggle until a link activates, including in Safari.
function focusOutlineToggle(event: MouseEvent) {
  if (event.button !== 0 || !(event.target instanceof Element)) return;
  const toggle = event.target.closest('button');
  if (toggle || (event.currentTarget instanceof HTMLElement && event.currentTarget.dataset.open === 'true')) {
    event.preventDefault();
  }
  toggle?.focus({ preventScroll: true });
}
// Land before a second action (such as text zoom) can interrupt the jump.
function followOutlineLink(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0 || !(event.target instanceof HTMLAnchorElement)) return;
  const id = event.target.getAttribute('aria-controls');
  if (id && outline.value?.goTo(id)) event.preventDefault();
}
</script>

<template>
  <div class="j-pattern-surface j-reading-guide">
    <div class="j-reading-layout">
      <div class="j-reading-tools">
        <JPageOutline
          ref="outline"
          :items="items"
          :scroll-target="viewport"
          @active-change="reader.active"
          @mousedown="focusOutlineToggle"
          @click.capture.exact="followOutlineLink"
        />
        <JButton
          class="j-reading-size"
          variant="ghost"
          :pressed="state.textSize === 'large'"
          aria-label="Larger text"
          title="Larger text"
          @click="setTextSize(state.textSize === 'large' ? 'regular' : 'large')"
        >
          <svg
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M2 18 7.5 5 13 18M4 13.5h7M14 18l3.5-8L21 18M15.5 15h4" />
          </svg>
          <span class="j-reading-size-text">Larger text</span>
        </JButton>
      </div>
      <div ref="viewport" class="j-reading-viewport" role="region" tabindex="0" aria-labelledby="reading-title">
        <JProse :size="state.textSize">
          <h2 id="reading-title">Motion that stays on track</h2>
          <h3 :id="items[0]!.id" tabindex="-1">{{ items[0]!.label }}</h3>
          <p>A star has room to bounce. A switch thumb needs to stop at the edge of its track.</p>
          <JCallout class="j-reading-example">
            <JButton
              variant="secondary"
              size="icon-lg"
              :pressed="state.starred"
              aria-label="Star this guide"
              @click="setStarred(!state.starred)"
            >
              <span
                class="j-reading-star"
                :style="{
                  transform: state.starred ? 'scale(1.25)' : 'scale(1)',
                  transition: animate ? 'transform var(--juice-release)' : 'none',
                }"
              >
                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  :fill="state.starred ? 'currentColor' : 'none'"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="m12 2 3.1 6.4 7 1-5.1 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5.1-5 7-1Z" />
                </svg>
              </span>
            </JButton>
            <span>
              <strong>Try the star.</strong> The <code>--juice-release</code> curve moves the icon without shifting this
              text.
            </span>
          </JCallout>

          <h3 :id="items[1]!.id" tabindex="-1">{{ items[1]!.label }}</h3>
          <p>Select Month, then Day before the highlight settles. Watch it change direction inside the track.</p>
          <JSegmentedControl
            class="j-reading-range"
            role="group"
            aria-label="Time range"
            :options="ranges"
            :model-value="state.range"
            @update:model-value="setRange"
          />
          <p>
            A bounded spring slows the highlight as it approaches the selected label. For a custom indicator, use
            <code>--juice-travel</code> to ease into place without overshooting.
          </p>
          <pre><code>const { active } = useJuiceMotion()
const transition = computed(() =&gt;
  active.value
    ? 'transform var(--juice-travel)'
    : 'none'
)</code></pre>

          <h3 :id="items[2]!.id" tabindex="-1">{{ items[2]!.label }}</h3>
          <p>
            When a reader requests reduced motion, <code>active.value</code> becomes false. Check that the change still
            makes sense without movement.
          </p>
          <ol>
            <li>
              Turn on reduced motion in your system settings and try the star again. Its fill still tells you whether
              the guide is starred.
            </li>
            <li>
              Focus the time range and press <kbd>←</kbd> or <kbd>→</kbd>. Check that the selected label and focus ring
              remain clear without the slide.
            </li>
          </ol>
        </JProse>
      </div>
    </div>
  </div>
</template>
