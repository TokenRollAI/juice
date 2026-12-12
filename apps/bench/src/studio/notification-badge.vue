<script setup lang="ts">
import { ref } from 'vue';
import { useJuiceAgentNode, JButton, JNotificationBadge } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';

const count = ref(98);

function add() { if (count.value < 999) count.value++; }
function clear() { count.value = 0; }
useJuiceAgentNode('notification-badge', 'NotificationBadge', () => ({ count: count.value }), { add, clear });
</script>

<template>
  <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap; justify-content: center">
    <JButton variant="secondary" style="min-width: 102px" :disabled="!count" @click="clear">
      Inbox <JNotificationBadge :count="count" /><span class="j-sr-only">Mark all as read</span>
    </JButton>
    <JButton variant="outline" :disabled="count === 999" @click="add">Add message</JButton>
  </div>
</template>
