<script setup lang="ts">
import '@tokenroll/juice-vue/styles/examples.css';
import { ref } from 'vue';
import { useJuiceAgentNode, JCheckbox } from '@tokenroll/juice-vue';

const alerts = ref(true);
const updates = ref(false);

function selectAll(value: boolean) {
  alerts.value = value;
  updates.value = value;
}

useJuiceAgentNode('checkbox-group-kit', 'CheckboxGroup', () => ({
  read: alerts.value, write: updates.value,
}), {
  toggleParent() { selectAll(!(alerts.value && updates.value)); },
  togglePermission(value: string) {
    if (value === 'write') updates.value = !updates.value;
    else if (value === 'read') alerts.value = !alerts.value;
    else return false;
  },
  selectSubset() { alerts.value = true; updates.value = false; },
});
</script>

<template>
    <fieldset class="j-slab j-task-card" style="display: grid; gap: 14px; border: 0">
      <legend>Project permissions</legend>
      <JCheckbox :model-value="alerts && updates" :indeterminate="alerts !== updates"
        @update:model-value="selectAll" label="Select all" />
      <JCheckbox v-model="alerts" name="alerts" label="Read" />
      <JCheckbox v-model="updates" name="updates" label="Write" />
    </fieldset>
</template>
