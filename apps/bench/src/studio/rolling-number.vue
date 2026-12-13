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
  <div class="j-slab j-fnd-card">
    <span>Revenue</span>
    <JRollingNumber :value="revenue" prefix="$" />
    <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 14px">
      <JButton @click="adjust(240)">Record sale</JButton>
      <JButton variant="secondary" @click="reset">Reset</JButton>
    </div>
  </div>
</template>
