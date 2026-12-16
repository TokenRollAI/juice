<script setup lang="ts">
import { ref } from 'vue';
import { JRollingNumber, JDurationPicker } from '@tokenroll/juice-vue';

const value = ref(90);
</script>

<template>
  <div class="j-slab j-task-card j-wheel-example">
    <div class="j-kit-heading">
      <strong>Remind me in</strong>
      <span role="status"><JRollingNumber :value="value" motion="step" /> min</span>
    </div>
    <JDurationPicker id="duration-picker" v-model="value" label="Remind me in" :min="5" :max="1435" :minute-step="5" />
  </div>
</template>
