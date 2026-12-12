<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, type PropType } from 'vue';
import {
  JButton,
  JIconButton,
  JMetricCard,
  JSegmentedControl,
  JTrendChart,
  useJuiceAgentNode,
  useJuiceMotion,
  type TrendRange,
} from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';
import {
  createWorkspace,
  difference,
  focusArticle,
  labels,
  moveMetric,
  number,
  periods,
  trackTable,
  units,
  type WorkspaceSession,
} from './workspace-model.ts';

const props = defineProps({ session: Object as PropType<WorkspaceSession> });
const model = props.session ?? createWorkspace();
const { actions } = model;
const { active } = useJuiceMotion();
const motionAttributes = computed(() => ({ 'data-animate': active.value ? undefined : 'off' }));
const current = shallowRef(model.read());
const peek = ref<string | null>(null);
const root = ref<HTMLElement>();
let stopTracking: (() => void) | undefined;
onMounted(() => {
  stopTracking = trackTable(root.value!, model.tablePosition);
});
const unsubscribe = model.subscribe(() => {
  const previous = current.value.state.article;
  if (previous && previous !== model.read().state.article && root.value?.querySelector('.j-workspace-detail :focus'))
    focusArticle(root.value, model, previous);
  peek.value = null;
  current.value = model.read();
});
onBeforeUnmount(() => {
  stopTracking?.();
  unsubscribe();
  if (!props.session) model.dispose();
});
const state = computed(() => current.value.state);
const result = computed(() => current.value.result);
const chart = computed(() => result.value.chart(peek.value));
useJuiceAgentNode('pattern-workspace', 'Analytics', () => current.value.snapshot, actions);

function previewArticle(e: PointerEvent | FocusEvent, id: string) {
  if (state.value.article) return;
  const node = e.currentTarget as HTMLElement;
  if ('pointerType' in e ? e.pointerType === 'mouse' : node.matches(':focus-visible')) peek.value = id;
}
function changeRange(value: TrendRange | null) {
  if (value) actions.selectRange(value);
  else actions.clearSelection();
}
async function revisit(id: string) {
  const origin = document.activeElement;
  actions.revisit(id);
  await nextTick();
  if (document.activeElement === origin || document.activeElement === document.body)
    focusArticle(root.value, model, id);
}
function remove(id: string) {
  focusArticle(root.value, model, id);
  actions.removeReview(id);
}
function closeArticle(event: KeyboardEvent, id: string) {
  if (id !== state.value.article || event.defaultPrevented) return;
  event.preventDefault();
  event.stopPropagation();
  focusArticle(root.value, model, id);
  actions.openArticle(null);
}
function detailAttributes(id: string) {
  const open = state.value.article === id;
  return { id: 'workspace-detail-' + id, 'data-open': open, 'aria-hidden': !open, inert: !open };
}
</script>

<template>
  <section
    ref="root"
    class="j-pattern-surface j-workspace-demo"
    aria-label="Article performance"
    v-bind="motionAttributes"
  >
    <header class="j-workspace-header">
      <h2>Article performance</h2>
      <div class="j-workspace-controls">
        <JButton variant="secondary" size="sm" :pressed="state.compare" @click="actions.setCompare(!state.compare)">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M3 21v-2m6 2v-7m6 7v-5m6 5V10M3 13l6-6 6 4 6-8" />
          </svg>
          Compare
        </JButton>
        <JSegmentedControl
          :options="periods"
          aria-label="Report period"
          role="group"
          :model-value="String(state.period)"
          @update:model-value="actions.setPeriod(Number($event))"
        />
      </div>
      <p aria-live="polite" aria-atomic="true">{{ result.subtitle }}</p>
    </header>

    <div
      class="j-workspace-cards"
      role="group"
      aria-label="Metric"
      @keydown="moveMetric($event.currentTarget as HTMLElement, $event)"
    >
      <JMetricCard
        v-for="card in result.cards"
        :key="card.key"
        :label="labels[card.key]"
        :value="card.value"
        :previous="state.compare ? card.previous : undefined"
        :comparison-label="result.baseline"
        :trend="card.spark"
        :selected="state.metric === card.key"
        @update:selected="actions.setMetric(card.key)"
      />
    </div>

    <JTrendChart
      :label="labels[state.metric]"
      :data="chart.points"
      :compare="state.compare"
      :highlight-label="chart.highlight"
      :comparison-label="state.period === 7 ? 'Last week' : 'Prior 28 days'"
      :selection="state.selection"
      @update:selection="changeRange"
      :view="state.view"
      @update:view="actions.setView"
    />

    <section class="j-workspace-ranking" aria-label="Top articles">
      <header>
        <h3>Top articles</h3>
        <span aria-live="polite" aria-atomic="true">
          {{ units(result.total, state.metric)
          }}<small v-if="state.compare">
            · {{ difference(result.total, result.previous) }} vs {{ number(result.previous) }}</small
          >
        </span>
      </header>
      <p v-if="!result.ranking.length" class="j-workspace-prior-only">
        No {{ state.metric }} for {{ result.caption }}.
      </p>
      <ol>
        <li v-for="(item, index) in result.ranking" :key="item.id" @keydown.esc="closeArticle($event, item.id)">
          <JButton
            variant="ghost"
            class="j-workspace-article"
            :aria-expanded="item.id === state.article"
            :aria-controls="'workspace-detail-' + item.id"
            @pointerenter="previewArticle($event, item.id)"
            @pointerleave="peek = null"
            @focus="previewArticle($event, item.id)"
            @blur="peek = null"
            @click="actions.openArticle(item.id === state.article ? null : item.id)"
          >
            <span class="j-workspace-rank" aria-hidden="true">{{ index + 1 }}</span>
            <span class="j-workspace-name">{{ item.title }}</span>
            <span class="j-workspace-meter" aria-hidden="true"><i :style="{ width: item.share + '%' }" /></span>
            <span class="j-workspace-share">{{ item.share }}%</span>
            <span class="j-workspace-count">
              <strong>{{ number(item.value) }}</strong>
              <small v-if="state.compare">vs {{ number(item.previous) }}</small>
            </span>
            <svg
              class="j-reveal-arrow"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </JButton>
          <div class="j-reveal" v-bind="detailAttributes(item.id)">
            <div>
              <div class="j-workspace-panel" :class="{ 'j-workspace-detail': item.id === state.article }">
                <span
                  >{{ item.share }}% of {{ units(result.total, state.metric)
                  }}{{
                    state.compare ? ' · ' + difference(item.value, item.previous) + ' vs ' + result.baseline : ''
                  }}</span
                >
                <JButton
                  size="sm"
                  variant="secondary"
                  :aria-disabled="result.saved"
                  :tabindex="item.id === state.article ? undefined : -1"
                  @click="item.id === state.article && (result.review ? revisit(item.id) : actions.addReview())"
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path
                      :d="
                        result.saved
                          ? 'm4 12 5 5 11-11'
                          : result.review
                            ? 'M3 3v6h6M3 9a9 9 0 1 1 0 6'
                            : 'M5 4q0-2 2-2h10q2 0 2 2v17l-7-4-7 4ZM12 6v7m-3.5-3.5h7'
                      "
                    />
                  </svg>
                  {{ result.reviewLabel }}
                </JButton>
              </div>
            </div>
          </div>
        </li>
      </ol>
      <p v-for="item in state.compare ? result.priorOnly : []" :key="item.id" class="j-workspace-prior-only">
        {{ item.title }} · {{ units(item.previous, state.metric) }} on {{ result.baseline }}, none on
        {{ result.caption }}.
      </p>
    </section>

    <section v-if="state.reviews.length" class="j-workspace-queue" aria-label="Review queue">
      <h3>Review queue</h3>
      <div v-for="review in state.reviews" :key="review.id">
        <JButton variant="ghost" class="j-workspace-revisit" @click="revisit(review.id)">
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M3 3v6h6M3 9a9 9 0 1 1 0 6" />
          </svg>
          <span
            >{{ review.title }}<small>{{ review.detail }}</small></span
          >
        </JButton>
        <JIconButton variant="ghost" :label="'Remove from review queue: ' + review.title" @click="remove(review.id)">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <path d="M6 6 18 18M18 6 6 18" />
          </svg>
        </JIconButton>
      </div>
    </section>
  </section>
</template>
