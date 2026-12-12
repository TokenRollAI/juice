<script setup lang="ts">
import { ref } from 'vue';
import { JNotificationCenter, type InboxNotification } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';

const items = ref<InboxNotification[]>([
  { id: 'n1', kind: 'mention', title: 'You were mentioned', detail: 'Can you check the focus order in the reader?', time: '2m', unread: true },
  { id: 'n2', kind: 'release', title: 'Reader 2.4 is live', detail: 'The new version is available on the web.', time: '1h', unread: true },
  { id: 'n3', kind: 'reply', title: 'New reply on your review', detail: 'The keyboard shortcuts are ready to test.', time: '3h', unread: false },
]);
</script>

<template>
  <JNotificationCenter id="notification-center" title="Inbox" v-model:notifications="items" />
</template>
