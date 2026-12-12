<script setup lang="ts">
import { ref } from 'vue';
import { JDurationPicker } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';

const value = ref(90);
</script>

<template>
  <div style="width: 100%; max-width: 342px; margin-inline: auto; color: var(--fill-on)">
    <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; font: var(--juice-type-label)">
      <strong>Remind me in</strong>
      <span style="color: var(--juice-mute); font-variant-numeric: tabular-nums">{{ value }} min</span>
    </div>
    <JDurationPicker id="duration-picker" v-model="value" label="Remind me in" :min="5" :max="1435" :minute-step="5" />
  </div>
</template>
