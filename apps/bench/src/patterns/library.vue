<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, type PropType } from 'vue';
import { JButton, JResourceTable, JSegmentedControl, JTextField, useJuiceAgentNode } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';
import { articleTable, createLibrary, describeLibrary, type LibrarySession } from './library-model.ts';

const props = defineProps({ session: Object as PropType<LibrarySession> });
const model = props.session ?? createLibrary();
const { actions } = model;
const state = shallowRef(model.read());
const view = computed(() => describeLibrary(state.value));
const table = articleTable((_date, label) => label);
const count = ref<HTMLSpanElement | null>(null);
const undoButton = ref<{ focus(): void } | null>(null);
const result = ref<HTMLSpanElement | null>(null);
const unsubscribe = model.subscribe(() => {
  state.value = model.read();
});
onBeforeUnmount(unsubscribe);
useJuiceAgentNode('pattern-library', 'ContentLibrary', () => view.value.snapshot, actions);

function resetFilters() {
  model.resetFilters();
  // Announce the restored view without opening a touch keyboard.
  nextTick(() => count.value?.focus());
}
</script>

<template>
  <section class="j-pattern-surface j-library-demo">
    <div class="j-library-overview">
      <h2>Articles</h2>
      <span ref="count" tabindex="-1" role="status" aria-label="Articles" aria-atomic="true">
        {{ view.count }}
      </span>
    </div>
    <div class="j-library-tools">
      <JTextField
        :model-value="state.query"
        @update:model-value="actions.search"
        type="search"
        aria-label="Search articles"
        placeholder="Search articles"
        wrapper-class-name="j-library-search"
        clearable
        clear-label="Clear search"
      >
        <template #prefix>
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m17 17 4 4" />
          </svg>
        </template>
      </JTextField>
      <JSegmentedControl
        role="group"
        aria-label="Article status"
        class="j-library-filters"
        :options="table.options"
        :model-value="state.filter"
        @update:model-value="actions.filter"
      />
    </div>
    <JResourceTable
      :sort="state.sort"
      @update:sort="model.setSort"
      :selected-ids="state.selected"
      @update:selected-ids="actions.select"
      label="Articles"
      :rows="view.rows"
      :columns="table.columns"
      :get-row-id="table.rowId"
      :selection-label="table.selectionLabel"
      :labels="{ selectAll: 'Select all visible articles' }"
    >
      <template #cell-updated="{ row, value }">
        <time :datetime="row.updated">{{ value }}</time>
      </template>
      <template #actions>
        <JButton
          @click="
            actions.archive();
            nextTick(() => undoButton?.focus());
          "
        >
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
            <rect x="3" y="3" width="18" height="5" rx="1" />
            <path d="M5 8v12h14V8M10 12h4" />
          </svg>
          Archive
        </JButton>
      </template>
      <template #empty>
        <span>{{ view.empty }}</span>
        <JButton v-if="view.remaining" variant="secondary" @click="resetFilters">Reset filters</JButton>
      </template>
    </JResourceTable>
    <div v-if="view.notice" class="j-library-notice">
      <span ref="result" role="status" aria-atomic="true" tabindex="-1">
        {{ view.notice }}
        <span v-if="view.hidden">{{ view.hidden }} hidden by filters</span>
      </span>
      <JButton
        v-if="view.undoLabel"
        ref="undoButton"
        variant="secondary"
        @click="
          actions.undo();
          nextTick(() => result?.focus());
        "
      >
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
          <path d="M9 4 3 10l6 6M3 10h12a6 6 0 0 1 0 12h-2" />
        </svg>
        {{ view.undoLabel }}
      </JButton>
      <JButton v-else-if="view.hidden && view.rows.length" variant="secondary" @click="resetFilters">Show all</JButton>
    </div>
  </section>
</template>
