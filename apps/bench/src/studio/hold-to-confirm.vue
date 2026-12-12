<script setup lang="ts">
import { ref } from 'vue';
import { useJuiceAgentNode, JHoldToConfirm } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';

const archived = ref(false);

// Only this local example allows the confirmation action.
useJuiceAgentNode('hold-to-confirm', 'HoldToConfirm', () => ({ confirmed: archived.value }), {
  confirm() {
    if (archived.value) return false;
    archived.value = true;
  },
  undo() {
    if (!archived.value) return false;
    archived.value = false;
  },
});
</script>

<template>
  <JHoldToConfirm v-model="archived" />
</template>
