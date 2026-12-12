<script setup lang="ts">
import { JStateButton } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';
</script>

<template>
    <JStateButton id="confirm-send" title="Approve invoice" recipient="billing@example.com" :amount="1280" />
</template>
