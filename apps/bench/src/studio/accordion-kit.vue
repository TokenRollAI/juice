<script setup lang="ts">
import '@tokenroll/juice-vue/styles/examples.css';
import { ref } from 'vue';
import { JAccordion, JButton, useJuiceAgentNode } from '@tokenroll/juice-vue';

const items = [
  { id: 'tokens', title: 'Token Architecture', content: 'Shared tokens define the palette, spacing and corner radii for every control.' },
  { id: 'audio', title: 'Procedural Web Audio', content: 'Short Web Audio cues acknowledge gestures and confirmations without loading audio files.' },
  { id: 'bridge', title: 'Agent Bridge Contract', content: 'The bridge exposes component state and named actions so a host can inspect and drive the same UI.' },
];
const openItems = ref(['tokens']);

function toggleAll() {
  openItems.value = openItems.value.length === items.length ? [] : items.map(item => item.id);
}

useJuiceAgentNode('accordion-kit', 'AccordionKit', () => ({ openItems: openItems.value }), {
  openItem(id: string) {
    if (!items.some(item => item.id === id)) return false;
    if (!openItems.value.includes(id)) openItems.value = [...openItems.value, id];
  },
  toggleAll,
});
</script>

<template>
  <div id="accordion-kit" class="j-slab j-fnd-card">
    <div class="j-ai-header">
      <span class="j-ai-title">Implementation notes</span>
      <JButton size="sm" variant="ghost" @click="toggleAll">
        {{ openItems.length === items.length ? 'Collapse all' : 'Expand all' }}
      </JButton>
    </div>
    <JAccordion.Root id="notes" v-model="openItems" type="multiple" class="j-acc-list">
      <JAccordion.Item v-for="item in items" :key="item.id" :value="item.id">
        <JAccordion.Header>
          <JAccordion.Trigger>{{ item.title }}</JAccordion.Trigger>
        </JAccordion.Header>
        <JAccordion.Panel>{{ item.content }}</JAccordion.Panel>
      </JAccordion.Item>
    </JAccordion.Root>
  </div>
</template>
