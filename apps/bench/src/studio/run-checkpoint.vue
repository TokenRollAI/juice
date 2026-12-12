<script setup lang="ts">
import { ref } from 'vue';
import { useJuiceAgentNode, JRunCheckpoint } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';

const period = ref('week');
const options = [
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
];

const open = ref(false);
useJuiceAgentNode('run-checkpoint', 'RunCheckpoint', () => ({ value: period.value, open: open.value }), {
  select(key: string) {
    if (key !== 'week' && key !== 'month') return false;
    period.value = key;
  },
  toggle() { open.value = !open.value; },
});
</script>

<template>
  <JRunCheckpoint v-model:open="open" id="digest" v-model="period" title="Digest period" :options="options"
    :labels="{ showDetails: 'See breakdown', hideDetails: 'Hide breakdown' }">
    {{ period === 'week' ? 'Include 6 updates in the digest.' : 'Include 19 updates in the digest.' }}
    <template #details>
      {{ period === 'week' ? '4 bug fixes and 2 new features.' : '12 bug fixes and 7 new features.' }}
    </template>
  </JRunCheckpoint>
</template>
