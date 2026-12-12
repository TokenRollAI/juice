<script setup lang="ts">
import { ref, onBeforeUnmount } from 'vue';
import { useJuiceAgentNode, JProgressButton, type ProgressButtonStatus } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';

const lines = ['# Release notes', '## Review', 'Compare drafts.', '## Export', 'Save notes as Markdown.'];
const status = ref<ProgressButtonStatus>('idle');
const progress = ref(0);
let timer: number | undefined;
let file: Blob | undefined;

function start() {
  if (timer !== undefined || file) return;
  status.value = 'pending';
  progress.value = 0;
  const parts: string[] = [];
  timer = window.setInterval(() => {
    try {
      parts.push(lines[parts.length]! + '\n');
      progress.value = 100 * parts.length / lines.length;
      if (parts.length < lines.length) return;
      file = new Blob(parts, { type: 'text/markdown' });
      status.value = 'success';
    } catch {
      status.value = 'error';
    }
    window.clearInterval(timer);
    timer = undefined;
  }, 240);
}
function cancel() {
  if (timer !== undefined) window.clearInterval(timer);
  timer = undefined;
  progress.value = 0;
  status.value = 'idle';
}
function download() {
  if (!file) return;
  const href = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = href;
  link.download = 'release-notes.md';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
  file = undefined;
  cancel();
}
onBeforeUnmount(cancel);

useJuiceAgentNode('progress-button', 'ProgressButton', () => ({ status: status.value, progress: progress.value }), {
  start: () => timer !== undefined || file ? false : start(),
  cancel: () => timer === undefined ? false : cancel(),
});
</script>

<template>
  <JProgressButton :status="status" :progress="progress" :labels="{ success: 'Download .md' }"
    @start="start" @cancel="cancel" @success-action="download" />
</template>
