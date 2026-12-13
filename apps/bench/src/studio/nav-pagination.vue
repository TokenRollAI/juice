<script setup lang="ts">
import '@tokenroll/juice-vue/styles/examples.css';
import { computed, ref } from 'vue';
import { JBreadcrumbs, JPagination, useJuiceAgentNode } from '@tokenroll/juice-vue';

const path = ['Workspace', 'Packages', '@juice-ui', 'react'];
const current = ref(path.length - 1);
const total = 96;
const pageSize = 20;
const pageCount = Math.ceil(total / pageSize);
const page = ref(1);
const first = computed(() => (page.value - 1) * pageSize + 1);
const last = computed(() => Math.min(page.value * pageSize, total));

function navigate(index: number) {
  if (index === current.value) return;
  current.value = index;
  page.value = 1;
}
function setPage(value: number) {
  if (!Number.isFinite(value)) return false;
  page.value = Math.min(pageCount, Math.max(1, Math.round(value)));
}

useJuiceAgentNode('nav-pagination', 'NavPagination', () => ({
  page: page.value, current: path[current.value], first: first.value, last: last.value, total,
}), { setPage, nextPage: () => setPage(page.value + 1), prevPage: () => setPage(page.value - 1) });
</script>

<template>
  <div id="nav-pagination" class="j-slab j-fnd-card">
    <div class="j-ai-header">
      <span class="j-ai-title">Package directory</span>
      <span class="j-ai-sub">{{ total }} items</span>
    </div>
    <JBreadcrumbs :segments="path" :current="current" @navigate="navigate" />
    <div class="j-ai-surface" style="display: grid; justify-items: center; gap: 6px">
      <JPagination v-model="page" :page-count="pageCount" />
      <span role="status" style="font: var(--juice-type-caption); font-variant-numeric: tabular-nums">
        {{ first }}–{{ last }} of {{ total }}
      </span>
    </div>
  </div>
</template>
