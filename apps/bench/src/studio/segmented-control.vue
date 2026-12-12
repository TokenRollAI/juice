<script setup lang="ts">
import { ref } from 'vue';
import { JSegmentedControl } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';

const period = ref('day');
const periods = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];
</script>

<template>
    <JSegmentedControl
      id="segmented-control" v-model="period"
      role="group" aria-label="Time period" :options="periods"
    />
</template>
