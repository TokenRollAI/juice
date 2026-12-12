<script setup lang="ts">
import { ref } from 'vue';
import { useJuiceAgentNode, JReactionButton } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';

const pressed = ref(false);

useJuiceAgentNode('reaction-button', 'ReactionButton', () => ({
  pressed: pressed.value, count: 29 + Number(pressed.value),
}), { toggle() { pressed.value = !pressed.value; } });
</script>

<template>
  <JReactionButton v-model="pressed" kind="heart" :base-count="29" />
</template>
