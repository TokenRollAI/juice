<script setup lang="ts">
import { ref } from 'vue';
import { JRollingNumber, JWheelPicker } from '@tokenroll/juice-vue';

const value = ref(24);
</script>

<template>
  <div class="j-slab j-task-card j-wheel-example">
    <div class="j-kit-heading">
      <strong>Reading goal</strong>
      <span role="status"><JRollingNumber :value="value * 7" motion="step" /> per week</span>
    </div>
    <JWheelPicker id="wheel-picker" v-model="value" label="Reading goal" :min="1" :max="60" unit="pages a day" />
  </div>
</template>
