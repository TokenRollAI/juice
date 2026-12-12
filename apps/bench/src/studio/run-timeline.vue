<script setup lang="ts">
import { ref } from 'vue';
import { useJuiceAgentNode, JAgentRun, JRunTimeline, type RunStep } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';

const steps: RunStep[] = [
  {
    id: 'read', label: 'Read feedback', status: 'done', meta: '12 replies',
    tool: { name: 'feedback.read', input: 'Inbox · last 7 days', output: '9 requests, 3 bug reports' },
  },
  {
    id: 'group', label: 'Group requests', status: 'done', meta: '3 topics',
    tool: {
      name: 'topics.group', input: '9 feature requests',
      counts: [
        { label: 'Search', value: 4 },
        { label: 'Exports', value: 3 },
        { label: 'Sharing', value: 2 },
      ],
    },
  },
  {
    id: 'review', label: 'Review the shortlist', status: 'waiting', statusLabel: 'Your turn',
    detail: 'Search led with 4 of 9 requests. Exports came next with 3, followed by sharing with 2.',
  },
];

const expanded = ref(['group']);
useJuiceAgentNode('run-timeline', 'RunTimeline', () => ({ expanded: [...expanded.value] }), {
  toggle(key: string) {
    if (!steps.some(step => step.id === key)) return false;
    expanded.value = steps.map(step => step.id).filter(id =>
      id === key ? !expanded.value.includes(id) : expanded.value.includes(id),
    );
  },
});
</script>

<template>
  <JAgentRun title="Customer feedback" surface="card" status="waiting"
    :progress="{ completed: steps.filter(step => step.status === 'done').length, total: steps.length }">
    <JRunTimeline id="feedback" label="Review feedback" :steps="steps" v-model:expanded="expanded" />
  </JAgentRun>
</template>
