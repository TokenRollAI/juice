<script setup lang="ts">
import '@tokenroll/juice-vue/styles/examples.css';
import { ref } from 'vue';
import { JNumberField, JSlider, useJuiceAgentNode } from '@tokenroll/juice-vue';

const memory = ref(2048);
const instances = ref(8);
const memoryRange = { min: 512, max: 8192, step: 256 };
const instanceRange = { min: 1, max: 32, step: 1 };

function snap(value: number, { min, max, step }: typeof memoryRange) {
  return Math.min(max, Math.max(min, min + Math.round((value - min) / step) * step));
}

useJuiceAgentNode('range-number-kit', 'RangeNumberKit', () => ({
  instances: instances.value, memory: memory.value,
}), {
  setInstances(value: number) {
    if (!Number.isFinite(value)) return false;
    instances.value = snap(value, instanceRange);
  },
  setMemory(value: number) {
    if (!Number.isFinite(value)) return false;
    memory.value = snap(value, memoryRange);
  },
});
</script>

<template>
  <div id="range-number-kit" class="j-slab j-task-card j-compute-limits">
    <JSlider v-model="memory" v-bind="memoryRange" label="Memory" description="256 MB per step" unit="MB" />
    <JNumberField v-model="instances" v-bind="instanceRange" label="Max instances" />
  </div>
</template>
