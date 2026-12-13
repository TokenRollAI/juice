<script setup lang="ts">
import { ref } from 'vue';
import { JMorphCard } from '@tokenroll/juice-vue';

const opened = ref(false);
</script>

<template>
    <JMorphCard id="morph-card" v-model:opened="opened" />
</template>
