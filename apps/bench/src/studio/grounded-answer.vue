<script setup lang="ts">
import { ref } from 'vue';
import { JGroundedAnswer } from '@tokenroll/juice-vue';

const citation = ref(1);
</script>

<template>
    <JGroundedAnswer id="grounded-answer" v-model:active-citation="citation" />
</template>
