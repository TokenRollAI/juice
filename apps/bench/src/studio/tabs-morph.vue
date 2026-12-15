<script setup lang="ts">
import '@tokenroll/juice-vue/styles/examples.css';
import { ref } from 'vue';
import { JBadge, JRollingNumber, JTabs, useJuiceAgentNode } from '@tokenroll/juice-vue';

const tab = ref('overview');
const tabs = [
  { value: 'overview', label: 'Overview' },
  { value: 'bindings', label: 'Bindings' },
  { value: 'logs', label: 'Logs' },
];

useJuiceAgentNode('tabs-morph', 'TabsMorph', () => ({ tab: tab.value }), {
  setTab(value: string) {
    if (!tabs.some(item => item.value === value)) return false;
    tab.value = value;
  },
});
</script>

<template>
  <JTabs.Root id="tabs-morph" v-model="tab" class="j-slab j-tabs-card" keep-mounted>
    <JTabs.List aria-label="Service details">
      <JTabs.Trigger v-for="item in tabs" :key="item.value" :value="item.value">
        {{ item.label }}
      </JTabs.Trigger>
    </JTabs.List>
    <JTabs.Panel value="overview" class="j-tabs-panel">
      <div class="j-tabs-summary">Requests <JBadge tone="ok">99.98% SLA</JBadge></div>
      <div class="j-tabs-value"><JRollingNumber :value="48290" /> <span>req/s</span></div>
    </JTabs.Panel>
    <JTabs.Panel value="bindings" class="j-tabs-panel j-tabs-bindings">
      <div class="j-tabs-summary">D1 · MAIN_DB <JBadge tone="ok">Connected</JBadge></div>
      <div class="j-tabs-summary">KV · SESSION_STORE <JBadge tone="ok">Connected</JBadge></div>
    </JTabs.Panel>
    <JTabs.Panel value="logs" class="j-tabs-panel">
      <code>20:18:02 GET /api/bench 200 4ms</code>
      <code>20:18:04 POST /api/act 200 7ms</code>
    </JTabs.Panel>
  </JTabs.Root>
</template>
