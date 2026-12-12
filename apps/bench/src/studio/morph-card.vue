<script setup lang="ts">
import { ref } from 'vue';
import { JMorphCard } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';

const opened = ref(false);
</script>

<template>
    <JMorphCard id="morph-card" v-model:opened="opened" />
</template>
