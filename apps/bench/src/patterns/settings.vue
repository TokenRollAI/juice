<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, type PropType } from 'vue';
import { JErrorSummary, JSaveBar, JSwitch, JTextField, useJuiceAgentNode } from '@tokenroll/juice-vue';
import '@tokenroll/juice-vue/styles.css';
import { createSettings, describeSettings, type SettingsSession } from './settings-model.ts';

const props = defineProps({ session: Object as PropType<SettingsSession> });
const model = props.session ?? createSettings();
const { actions, edit } = model;
const editor = shallowRef(model.read());
const view = computed(() => describeSettings(editor.value, 'workspace'));
const manualAttempt = ref<number>();
const nameField = ref<{ focus(): void } | null>(null);

const unsubscribe = model.subscribe(() => {
  editor.value = model.read();
});
onBeforeUnmount(() => {
  unsubscribe();
  if (!props.session) model.dispose();
});
useJuiceAgentNode('pattern-settings', 'WorkspaceSettings', () => view.value.snapshot, actions);

function submit() {
  // Only a submission in this form should move focus to the summary.
  if (actions.save()) manualAttempt.value = model.read().attempt;
}

function restore(action: () => boolean) {
  if (action()) nameField.value?.focus();
}
</script>

<template>
  <section class="j-pattern-surface j-settings-workspace">
    <form
      class="j-settings-form"
      aria-label="Workspace settings"
      novalidate
      autocomplete="off"
      @submit.prevent="submit"
    >
      <h2>General</h2>
      <JTextField
        id="workspace-name"
        ref="nameField"
        name="name"
        label="Workspace name"
        required
        :model-value="editor.draft.name"
        :readonly="view.saving"
        :error="editor.errors.name"
        @update:model-value="edit({ name: $event })"
      />
      <JTextField
        id="workspace-address"
        name="address"
        label="Workspace address"
        required
        :hint="view.hint"
        autocapitalize="none"
        autocorrect="off"
        spellcheck="false"
        :model-value="editor.draft.address"
        :readonly="view.saving"
        :error="editor.errors.address"
        @update:model-value="edit({ address: $event })"
      />
      <label class="j-settings-digest">
        Weekly digest
        <JSwitch
          :model-value="editor.draft.digest"
          :disabled="view.saving"
          @update:model-value="edit({ digest: $event })"
        />
      </label>
      <JErrorSummary
        id="workspace-summary"
        :heading="view.heading"
        :errors="view.summary"
        :focus-key="editor.attempt"
        :auto-focus="editor.attempt === manualAttempt"
      />
      <JSaveBar
        :status="editor.status"
        @discard="restore(actions.discard)"
        @undo="restore(actions.undo)"
        :labels="view.labels"
      />
    </form>
  </section>
</template>
