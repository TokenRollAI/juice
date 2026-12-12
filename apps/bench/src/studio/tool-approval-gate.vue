<script setup lang="ts">
import { JToolApprovalGate } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';
// Decisions are manual by default. Only the isolated, local preview opts in.
defineProps<{ localPreview?: boolean }>();
</script>

<template>
    <JToolApprovalGate :allow-agent-decision="localPreview" id="tool-approval-gate" tool="reports.preview" command="Preview the weekly usage report" />
</template>
