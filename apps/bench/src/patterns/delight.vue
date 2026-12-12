<script setup lang="ts">
import { computed, onBeforeUnmount, shallowRef, type PropType } from 'vue';
import { JHoldToConfirm, JProgressButton, JReactionBar, useJuiceAgentNode } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';
import { bytes, createDelight, describeDelight, note, reactions, type DelightSession } from './delight-model.ts';

const props = defineProps({ session: Object as PropType<DelightSession> });
const model = props.session ?? createDelight();
const state = shallowRef(model.read());
const { actions } = model;
const view = computed(() => describeDelight(state.value));
const unsubscribe = model.subscribe(() => {
  state.value = model.read();
});
onBeforeUnmount(() => {
  unsubscribe();
  if (!props.session) model.dispose();
});
useJuiceAgentNode('pattern-delight', 'ReleaseActions', () => view.value.snapshot, actions);
</script>

<template>
  <section class="j-pattern-surface j-delight-release" :aria-label="note.title">
    <header>
      <h2>{{ note.title }}</h2>
      <div class="j-delight-meta">
        <span>{{ note.version }}</span>
        <span aria-hidden="true">·</span>
        <span role="status">{{ state.archived ? 'Read-only' : 'Draft' }}</span>
      </div>
    </header>
    <h3>{{ note.headline }}</h3>
    <p>{{ note.paragraphs.join(' ') }}</p>
    <JReactionBar
      :items="reactions"
      :model-value="state.selected"
      @update:model-value="actions.react"
      :open="state.pickerOpen"
      @update:open="actions.setOpen"
      :disabled="state.archived"
    />
    <div class="j-delight-tools" @keydown.enter="$event.repeat && $event.preventDefault()">
      <JHoldToConfirm variant="secondary" :model-value="state.archived" @update:model-value="model.setArchived" />
      <span class="j-delight-file">
        {{ note.filename }}<span> · {{ bytes }} B</span>
      </span>
      <JProgressButton
        :status="state.status"
        :progress="state.progress"
        :labels="view.labels"
        @start="actions.prepare"
        @cancel="actions.cancel"
        @success-action="model.download"
        @retry="state.file ? model.download() : actions.prepare()"
      />
    </div>
  </section>
</template>
