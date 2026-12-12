<script setup lang="ts">
import { ref } from 'vue';
import { JMetricCard } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';

const reads = [1265, 1734, 1591, 1820, 2530, 1818, 2048];
const total = reads.reduce((sum, n) => sum + n, 0);
const previous = 11040;
const selected = ref(false);
</script>

<template>
  <div style="width: 100%; max-width: 340px; margin-inline: auto">
    <JMetricCard id="metric-card" v-model:selected="selected" label="Article reads" :value="total"
      :previous="previous" comparison-label="last week" :trend="reads" />
    <p role="status" style="margin: 12px 0 0; color: var(--juice-mute); font: var(--juice-type-caption); font-variant-numeric: tabular-nums; text-align: center">
      {{ selected ? (total - previous).toLocaleString('en-US') + ' more reads than last week' : 'This week · 7 days' }}
    </p>
  </div>
</template>
