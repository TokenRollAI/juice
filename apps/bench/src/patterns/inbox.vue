<script setup lang="ts">
import { onBeforeUnmount, ref, shallowRef, type PropType } from 'vue';
import { JNotificationCenter } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';
import { createInbox, describeInbox, type InboxSession } from './inbox-model.ts';

const props = defineProps({ session: Object as PropType<InboxSession> });
const model = props.session ?? createInbox();
const state = shallowRef(model.read());
const { actions } = model;
const panel = ref<HTMLDivElement>();
const unsubscribe = model.subscribe(() => {
  state.value = model.read();
});
onBeforeUnmount(() => {
  unsubscribe();
  if (!props.session) model.dispose();
});

function receive() {
  panel.value?.querySelector('.j-inbox-list')?.scrollTo(0, 0);
  actions.receive();
}
</script>

<template>
  <div
    ref="panel"
    class="j-pattern-surface j-inbox-example"
    :class="{ 'j-inbox-mentions': state.filter === 'mentions' }"
  >
    <JNotificationCenter
      id="pattern-inbox"
      title="Activity"
      embedded
      :labels="describeInbox(state)"
      :notifications="state.items"
      @update:notifications="actions.setItems"
      :undo-entry="state.undoEntry"
      @update:undo-entry="actions.setUndo"
      :filter="state.filter"
      @update:filter="actions.setFilter"
      :muted="state.muted"
      @update:muted="actions.setMuted"
      :on-receive="receive"
    />
  </div>
</template>
