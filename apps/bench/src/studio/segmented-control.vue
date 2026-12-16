<script setup lang="ts">
import { ref } from 'vue';
import { JSegmentedControl, JRollingNumber } from '@tokenroll/juice-vue';

const reads: Record<string, number> = { day: 1820, week: 12806, month: 51482 };
const period = ref('day');
const periods = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];
</script>

<template>
  <div class="j-slab j-task-card j-period-example">
    <div class="j-kit-heading">
      <strong>Article reads</strong>
      <span role="status"><JRollingNumber :value="reads[period] ?? 0" /></span>
    </div>
    <JSegmentedControl
      id="segmented-control" v-model="period"
      role="group" aria-label="Time period" :options="periods"
    />
  </div>
</template>
