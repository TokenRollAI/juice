<script setup lang="ts">
import { ref } from 'vue';
import { JContextBudgetMeter } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';

const compacted = ref(false);
</script>

<template>
    <JContextBudgetMeter id="context-budget-meter" v-model:compacted="compacted" />
</template>
