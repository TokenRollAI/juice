<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useJuiceAgentNode, JAgentRun, JButton } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';

const completed = ref(2);
const total = 5;
const running = ref(false);
const status = computed(() => completed.value === total ? 'done' : running.value ? 'running' : 'paused');

watch([completed, running], (_, __, cleanup) => {
  if (status.value !== 'running') return;
  const timer = setTimeout(() => completed.value++, 480);
  cleanup(() => clearTimeout(timer));
});

function toggle() {
  if (status.value === 'done') {
    running.value = false;
    completed.value = 0;
  } else {
    running.value = !running.value;
  }
}

useJuiceAgentNode('agent-run', 'AgentRun', () => ({ status: status.value, completed: completed.value }), {
  resume: () => status.value === 'paused' ? toggle() : false,
  pause: () => status.value === 'running' ? toggle() : false,
  restart: () => status.value === 'done' ? toggle() : false,
});
</script>

<template>
  <JAgentRun title="Check references" :status="status" :progress="{ completed, total }">
    <p style="margin: 0 0 14px; color: var(--juice-soft)">
      {{ status === 'done' ? 'All five sources are linked.' : 'Reference ' + (completed + 1) + ' of 5 is next.' }}
    </p>
    <JButton @click="toggle">{{ status === 'done' ? 'Reset check' : running ? 'Pause' : 'Resume' }}</JButton>
  </JAgentRun>
</template>
