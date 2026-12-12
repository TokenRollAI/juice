<script setup lang="ts">
import { ref } from 'vue';
import { JScrubPanel } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';

const tension = ref(72);
const radius = ref(14);
</script>

<template>
    <JScrubPanel id="scrub-panel" v-model:tension="tension" v-model:radius="radius" />
</template>
