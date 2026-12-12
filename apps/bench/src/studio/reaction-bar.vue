<script setup lang="ts">
import { ref } from 'vue';
import { useJuiceAgentNode, JReactionBar, type ReactionKind } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';

const selected = ref<ReactionKind[]>(['clap']);
const items = [
  { kind: 'heart', baseCount: 24 }, { kind: 'clap', baseCount: 5 },
  { kind: 'spark' }, { kind: 'fire' }, { kind: 'smile' },
] as const;

const open = ref(false);
useJuiceAgentNode('reaction-bar', 'ReactionBar', () => ({ selected: [...selected.value], open: open.value }), {
  toggle(payload: string) {
    const kind = items.find(item => item.kind === payload)?.kind;
    if (!kind) return false;
    selected.value = selected.value.includes(kind)
      ? selected.value.filter(item => item !== kind) : [...selected.value, kind];
    open.value = false;
  },
  setOpen(value: boolean) {
    if (typeof value !== 'boolean') return false;
    open.value = value;
  },
});
</script>

<template>
  <JReactionBar v-model:open="open" v-model="selected" :items="items" />
</template>
