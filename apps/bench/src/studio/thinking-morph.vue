<script setup lang="ts">
import { ref } from 'vue';
import { JThinkingMorph } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';

const step = ref(0);
</script>

<template>
    <JThinkingMorph id="thinking-morph" v-model:step="step" />
</template>
