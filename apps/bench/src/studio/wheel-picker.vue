<script setup lang="ts">
import { ref } from 'vue';
import { JWheelPicker } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';

const value = ref(24);
</script>

<template>
  <div style="width: 100%; max-width: 342px; margin-inline: auto; color: var(--fill-on)">
    <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; font: var(--juice-type-label)">
      <strong>Reading goal</strong>
      <span style="color: var(--juice-mute); font-variant-numeric: tabular-nums">{{ value * 7 }} per week</span>
    </div>
    <JWheelPicker id="wheel-picker" v-model="value" label="Reading goal" :min="1" :max="60" unit="pages a day" />
  </div>
</template>
