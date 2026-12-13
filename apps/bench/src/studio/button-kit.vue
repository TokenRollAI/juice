<script setup lang="ts">
import '@tokenroll/juice-vue/styles/examples.css';
import { computed, ref } from 'vue';
import { JButton, JSegmentedControl, JSwitch, useJuiceAgentNode } from '@tokenroll/juice-vue';

const variants = ['primary', 'secondary', 'signal', 'outline', 'ghost', 'danger', 'link'] as const;
const sizes = ['xs', 'sm', 'md', 'lg'] as const;
const variant = ref<(typeof variants)[number]>('primary');
const size = ref<(typeof sizes)[number]>('md');
const variantOptions = variants.map(value => ({ value, label: value[0]!.toUpperCase() + value.slice(1) }));
const sizeOptions = sizes.map(value => ({ value, label: value.toUpperCase() }));
const loading = ref(false);
const presses = ref(0);
const saved = computed(() => presses.value % 2 === 1);
const target = ref<InstanceType<typeof JButton>>();

function setVariant(value: string) {
  const next = variants.find(v => v === value);
  if (!next) return false;
  variant.value = next;
}
function setSize(value: string) {
  const next = sizes.find(v => v === value);
  if (!next) return false;
  size.value = next;
}
useJuiceAgentNode('button-kit', 'ButtonKit', () => ({
  variant: variant.value, size: size.value, loading: loading.value, presses: presses.value, saved: saved.value,
}), {
  setVariant, setSize,
  toggleLoading() { loading.value = !loading.value; },
  triggerPress() {
    if (loading.value || !target.value) return false;
    target.value.$el.click();
  },
});
</script>

<template>
  <div class="j-slab j-fnd-card j-button-kit">
    <div class="j-ai-header">
      <span class="j-ai-title">Reading list</span>
      <span class="j-ai-sub j-button-swap" role="status" aria-atomic="true">
        <span :aria-hidden="saved">0 articles</span>
        <span :aria-hidden="!saved">1 article</span>
      </span>
    </div>
    <div class="j-ai-surface">
      <div class="j-button-preview">
        <JButton ref="target" :variant="variant" :size="size" :loading="loading" :pressed="saved" @click="presses++">
          <template #leading>
            <span class="j-button-swap" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 24 24" :aria-hidden="saved">
                <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1" fill="none"
                  stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
              </svg>
              <svg width="15" height="15" viewBox="0 0 24 24" :aria-hidden="!saved">
                <path d="m5 12 4 4 10-10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
              </svg>
            </span>
          </template>
          <span class="j-button-swap">
            <span :aria-hidden="saved">Save article</span>
            <span :aria-hidden="!saved">Saved to list</span>
          </span>
        </JButton>
      </div>
      <JSegmentedControl class="j-button-variants" :options="variantOptions" :model-value="variant"
        aria-label="Button variant" @update:model-value="setVariant" />
      <div class="j-field-label-row">
        <span>Size</span>
        <JSegmentedControl :options="sizeOptions" :model-value="size" aria-label="Button size"
          @update:model-value="setSize" />
      </div>
      <label class="j-field-label-row" style="cursor: pointer; min-height: 32px">
        Loading
        <JSwitch v-model="loading" aria-label="Loading" />
      </label>
    </div>
  </div>
</template>
