<script setup lang="ts">
import { ref } from 'vue';
import { useJuiceAgentNode, JIconButton, JNotificationBell } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';

const count = ref(8);
const muted = ref(false);

function add() { if (count.value < 999) count.value++; }
function read() { if (count.value > 0) count.value--; }
function toggleMute() { muted.value = !muted.value; }
useJuiceAgentNode('notification-bell', 'NotificationBell', () => ({ count: count.value, muted: muted.value }), {
  add, read, toggleMute, clear() { count.value = 0; },
});
</script>

<template>
  <div style="display: grid; justify-items: center; gap: 18px; padding-block: 12px">
    <div style="display: flex; align-items: center; gap: 22px">
      <JIconButton size="lg" label="Read one notification" :disabled="!count" @click="read">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M2 8h12" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
        </svg>
      </JIconButton>
      <JNotificationBell :count="count" :muted="muted" :size="68"
        :label="muted ? 'Unmute notifications' : 'Mute notifications'"
        :title="muted ? 'Unmute notifications' : 'Mute notifications'" @click="toggleMute" />
      <JIconButton size="lg" label="New notification" :disabled="count === 999" @click="add">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M2 8h12M8 2v12" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
        </svg>
      </JIconButton>
    </div>
    <span role="status" style="font: var(--juice-type-caption); color: var(--juice-mute)">
      {{ muted ? 'Notifications muted' : count ? count + ' unread' : 'All caught up' }}
    </span>
  </div>
</template>
