<script setup lang="ts">
import { JTrendChart } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';

const saves = [
  { label: 'Monday', tick: 'Mon', value: 19, previous: 27 },
  { label: 'Tuesday', tick: 'Tue', value: 36, previous: 30 },
  { label: 'Wednesday', tick: 'Wed', value: 22, previous: 18 },
  { label: 'Thursday', tick: 'Thu', value: 43, previous: 32 },
  { label: 'Friday', tick: 'Fri', value: 65, previous: 38 },
  { label: 'Saturday', tick: 'Sat', value: 25, previous: 33 },
  { label: 'Sunday', tick: 'Sun', value: 33, previous: 27 },
];
</script>

<template>
  <div style="width: 100%; max-width: 580px; margin-inline: auto">
    <JTrendChart id="trend-chart" label="Saves" :data="saves" compare comparison-label="Last week" />
  </div>
</template>
