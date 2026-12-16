<script setup lang="ts">
import '@tokenroll/juice-vue/styles/examples.css';
import { ref } from 'vue';
import { JRollingNumber, JSwitch, useJuiceAgentNode } from '@tokenroll/juice-vue';

const settings = ref([
  { id: 'preview-comments', title: 'Preview comments', enabled: true },
  { id: 'release-notes', title: 'Release notes', enabled: false },
  { id: 'weekly-digest', title: 'Weekly digest', enabled: true },
]);
useJuiceAgentNode('settings-rows', 'SettingsRows', () => ({
  enabled: settings.value.filter(item => item.enabled).map(item => item.id),
}), {
  toggleSetting(id: string) {
    const row = settings.value.find(item => item.id === id);
    if (!row) return false;
    row.enabled = !row.enabled;
  },
  enableAll() {
    settings.value.forEach(item => { item.enabled = true; });
  },
});
</script>

<template>
  <div class="j-slab j-task-card">
    <div class="j-kit-heading">
      <strong>Notifications</strong>
      <span role="status"><JRollingNumber :value="settings.filter(item => item.enabled).length" motion="step" />/{{ settings.length }} active</span>
    </div>
    <label v-for="item in settings" :key="item.id" class="j-field-label-row" style="min-height: 40px; cursor: pointer">
      {{ item.title }}
      <JSwitch v-model="item.enabled" :aria-label="item.title" />
    </label>
  </div>
</template>
