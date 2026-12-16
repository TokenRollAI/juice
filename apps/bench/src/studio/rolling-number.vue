<script setup lang="ts">
import '@tokenroll/juice-vue/styles/examples.css';
import { ref } from 'vue';
import { JButton, JRollingNumber, useJuiceAgentNode } from '@tokenroll/juice-vue';

const initial = 148920;
const revenue = ref(initial);
function adjust(delta: number) {
  const next = revenue.value + delta;
  if (!Number.isSafeInteger(next) || next < 0) return false;
  revenue.value = next;
}
function reset() { revenue.value = initial; }
useJuiceAgentNode('rolling-odometer', 'RollingNumber', () => ({ value: revenue.value }), { adjust, reset });
</script>

<template>
  <div class="j-slab j-task-card">
    <div class="j-kit-heading"><strong>Recurring revenue</strong></div>
    <div class="j-revenue" role="status"><JRollingNumber :value="revenue" prefix="$" /></div>
    <div class="j-revenue-actions">
      <JButton @click="adjust(240)">Record sale</JButton>
      <JButton variant="secondary" @click="reset">Reset</JButton>
    </div>
  </div>
</template>
