<script setup lang="ts">
import { computed, reactive } from 'vue';
import { JQuickActions, useJuiceAgentNode } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';

const tools = [
  { id: 'pin', key: 'pinned', label: 'Pin', status: 'Pinned', path: 'M8 3h8m-7 0v6l-4 5v1h14v-1l-4-5V3m-3 12v6' },
  { id: 'save', key: 'saved', label: 'Save', status: 'Saved', path: 'M7 3h10q2 0 2 2v16l-7-4-7 4V5q0-2 2-2Z' },
  { id: 'mute', key: 'muted', label: 'Mute', status: 'Muted', path: 'm3 3 18 18M7 7c-1 2-1 4-1 6l-2 4h13M10 4a6 6 0 0 1 8 6v2m-8 8q2 3 4 0' },
] as const;
const state = reactive({ open: false, pinned: false, saved: false, muted: false });
const actions = computed(() => tools.map(tool => ({
  id: tool.id, label: tool.label, pressed: state[tool.key],
})));
const status = computed(() => tools.filter(tool => state[tool.key]).map(tool => tool.status).join(' · ') || 'Version 2.4');
function setOpen(open: unknown) {
  if (typeof open !== 'boolean') return false;
  state.open = open;
}
function activate(action: unknown) {
  const tool = tools.find(item => item.id === action);
  if (!tool) return false;
  state[tool.key] = !state[tool.key];
  state.open = false;
}
useJuiceAgentNode('quick-actions', 'QuickActions', () => ({ ...state }), { setOpen, activate });
</script>

<template>
  <div class="j-actions-example">
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M6 2.5h8L20 9v10.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2ZM14 3v6h6M8 12h8m-8 4h5" />
    </svg>
    <div>
      <strong>Release notes</strong>
      <span role="status">{{ status }}</span>
    </div>
    <JQuickActions id="quick-actions" v-model:open="state.open" :actions="actions" @action="activate">
      <template #icon="{ action }">
        <svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none"
          stroke-linecap="round" stroke-linejoin="round">
          <path :d="tools.find(tool => tool.id === action.id)?.path" />
        </svg>
      </template>
    </JQuickActions>
  </div>
</template>
