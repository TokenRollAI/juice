<script setup lang="ts">
import { onBeforeUnmount, shallowRef, type PropType } from 'vue';
import { JChangeReview, useJuiceAgentNode } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';
import { createReview, type ReviewSession } from './review-model.ts';

const props = defineProps({ session: Object as PropType<ReviewSession> });
const model = props.session ?? createReview();
const { actions } = model;
const review = shallowRef(model.read());
const unsubscribe = model.subscribe(() => {
  review.value = model.read();
});
onBeforeUnmount(() => {
  unsubscribe();
  if (!props.session) model.dispose();
});
useJuiceAgentNode('pattern-review', 'ChangeReview', () => review.value.snapshot, actions);
</script>

<template>
  <section class="j-pattern-surface j-review-example">
    <h2>Article details</h2>
    <p>{{ review.message }}</p>
    <JChangeReview
      id="article-edits"
      label="Field"
      can-undo
      :model-value="review.selected"
      :changes="review.changes"
      :status="review.status"
      :labels="review.labels"
      @update:model-value="actions.choose"
      @apply="actions.apply"
      @undo="actions.undo"
    />
  </section>
</template>
