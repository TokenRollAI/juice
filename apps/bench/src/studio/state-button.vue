<script setup lang="ts">
import { JStateButton } from '@tokenroll/juice-vue';
</script>

<template>
    <JStateButton id="confirm-send" title="Approve invoice" recipient="billing@example.com" :amount="1280" />
</template>
