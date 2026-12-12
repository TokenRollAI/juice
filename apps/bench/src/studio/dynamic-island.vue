<script setup lang="ts">
import { ref } from 'vue';
import { JDynamicIsland, type IslandMode } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';

const mode = ref<IslandMode>('active');
</script>

<template>
    <JDynamicIsland id="dynamic-island" v-model:mode="mode" />
</template>
