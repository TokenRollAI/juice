<script setup lang="ts">
import '@tokenroll/juice-vue/styles/examples.css';
import { ref } from 'vue';
import { useJuiceAgentNode, JTextField } from '@tokenroll/juice-vue';

const address = ref('my-studio');

useJuiceAgentNode('input-fields', 'InputFields', () => ({
  valid: /^[a-z]+(-[a-z]+)*$/.test(address.value),
  length: address.value.length,
}), {
  triggerError() { address.value = 'Invalid address'; },
  resetValid() { address.value = 'my-studio'; },
  setSlug(value: string) {
    if (typeof value !== 'string') return false;
    address.value = value;
  },
});
</script>

<template>
    <div class="j-slab j-task-card"><JTextField id="address" v-model="address" label="Workspace address"
      hint="Use lowercase letters and hyphens." clearable
      :error="/^[a-z]+(-[a-z]+)*$/.test(address) ? '' : 'Enter a valid address.'" /></div>
</template>
