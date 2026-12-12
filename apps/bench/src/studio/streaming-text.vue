<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { JButton, JStreamingText, useJuiceAgentNode, type StreamingTextStatus } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';

const id = 'streaming-text';
const chunks = [
  'Friday led the week with 65 saves. Readers saved 243 articles in all, up 38 from last week.',
  '\n\nThe most ', 'shared guide ', 'was “快速搜索”', ' (Quick Search).', ' It showed ', 'how to find ',
  'a note ', 'without leaving ', 'the editor.', ' Across all ', 'articles, ', 'readers shared ',
  '98 links ', 'from 12,806 reads.', '\n\nFor next week, ', 'add the ', 'search shortcut ',
  'to the first ', 'paragraph ', 'of the guide.', ' Then compare ', 'how often ', 'readers save ',
  'the updated ', 'version ', 'with this week’s ', 'results.',
];
type Progress = { status: StreamingTextStatus; received: number };
const labels = { idle: 'Ready', streaming: 'Writing', paused: 'Paused', stopped: 'Stopped', error: 'Disconnected', done: 'Complete' };
const state = ref<Progress>({ status: 'streaming', received: 1 });
const viewport = ref<HTMLDivElement>();
const controls = ref<HTMLDivElement>();
const primaryButton = ref<InstanceType<typeof JButton>>();
const following = ref(true);
const status = computed(() => state.value.status);
const writing = computed(() => status.value === 'streaming');
const text = computed(() => chunks.slice(0, state.value.received).join(''));

function update(next: Progress) {
  const bar = controls.value;
  const returnFocus = next.status !== 'streaming' && bar?.contains(bar.ownerDocument.activeElement);
  state.value = next;
  if (returnFocus) void nextTick(() => primaryButton.value?.focus({ preventScroll: true }));
  return true;
}

watch(state, (now, _, cleanup) => {
  if (!writing.value || typeof window === 'undefined') return;
  const wait = now.received === 1 ? 900 : /[.,]$/.test(text.value) ? 360 : 170;
  const timer = setTimeout(() => {
    if (state.value !== now) return;
    const next = now.received + 1;
    update({ received: next, status: next === chunks.length ? 'done' : 'streaming' });
  }, wait);
  cleanup(() => clearTimeout(timer));
}, { immediate: true });

function follow() {
  const el = viewport.value;
  if (el) following.value = el.scrollHeight - el.clientHeight - el.scrollTop < 4;
}
watch([text, following], async () => {
  await nextTick();
  const el = viewport.value;
  if (!el || !following.value) return;
  const selection = el.ownerDocument.getSelection();
  if (selection && !selection.isCollapsed && selection.containsNode(el, true)) follow();
  else el.scrollTop = el.scrollHeight;
});

function move(from: StreamingTextStatus[], next: StreamingTextStatus) {
  return from.includes(status.value) && update({ ...state.value, status: next });
}
const pause = () => move(['streaming'], 'paused');
const resume = () => move(['paused', 'stopped'], 'streaming');
const stop = () => move(['streaming', 'paused'], 'stopped');
const disconnect = () => move(['streaming', 'paused'], 'error');
const retry = () => move(['error'], 'streaming');
function restart() {
  following.value = true;
  return update({ received: 1, status: 'streaming' });
}
function jump(end: boolean) {
  const el = viewport.value;
  if (!el) return false;
  el.scrollTop = end ? el.scrollHeight : 0;
  follow();
  if (el.parentElement?.contains(el.ownerDocument.activeElement)) el.focus({ preventScroll: true });
  return true;
}
const latest = () => jump(true);
const readFromTop = () => status.value === 'done' && jump(false);
useJuiceAgentNode(id, 'StreamingText', () => ({
  status: status.value, received: state.value.received, total: chunks.length, following: following.value,
}), { pause, resume, stop, disconnect, retry, restart, latest, readFromTop });
const primary = computed(() => writing.value ? pause : status.value === 'done' ? restart : status.value === 'error' ? retry : resume);
const action = computed(() => writing.value ? 'Pause' : status.value === 'done' ? 'Replay' : status.value === 'error' ? 'Retry' : 'Continue');
const stoppable = computed(() => writing.value || status.value === 'paused');
</script>

<template>
  <section :id="id" class="j-slab j-stream-demo" aria-label="Weekly briefing">
    <div class="j-stream-head">
      <strong>Weekly briefing</strong>
      <span role="status" :class="'j-stream-' + status">{{ labels[status] }}</span>
    </div>
    <div ref="viewport" class="j-stream-reader" role="region" aria-label="Briefing text" :tabindex="0" @scroll="follow">
      <JStreamingText :text="text" :status="status" />
    </div>
    <div ref="controls" class="j-stream-actions">
      <JButton v-if="!following" variant="ghost" size="sm" @click="latest">Latest</JButton>
      <JButton v-else-if="status === 'done'" variant="ghost" size="sm" @click="readFromTop">Read from top</JButton>
      <JButton v-else-if="stoppable" variant="ghost" size="sm" title="Simulate a lost connection" @click="disconnect">Disconnect</JButton>
      <div class="j-stream-playback">
        <JButton v-if="status !== 'done'" variant="secondary" size="sm" @click="stoppable ? stop() : restart()">
          {{ stoppable ? 'Stop' : 'From start' }}
        </JButton>
        <JButton ref="primaryButton" class="j-stream-primary" size="sm" @click="primary()">{{ action }}</JButton>
      </div>
    </div>
  </section>
</template>
