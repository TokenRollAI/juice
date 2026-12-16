<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, type PropType } from 'vue';
import { JAgentRun, JButton, JRunCheckpoint, JRunTimeline, JTextarea, useJuiceAgentNode } from '@tokenroll/juice-vue';
import { createRelease, describeRelease, limits, references, type ReleaseSession } from './agent-model.ts';

const props = defineProps({ session: Object as PropType<ReleaseSession> });
const model = props.session ?? createRelease();
const state = shallowRef(model.read());
const view = computed(() => describeRelease(state.value));
const { actions } = model;
const unsubscribe = model.subscribe(() => {
  const button = retryButton.value?.$el as HTMLButtonElement | undefined;
  if (model.read().link === 'verified' && button && button === button.ownerDocument.activeElement) {
    button.closest('.j-agent-step')?.querySelector<HTMLElement>('.j-agent-row')?.focus({ preventScroll: true });
  }
  state.value = model.read();
});
onBeforeUnmount(() => {
  unsubscribe();
  if (!props.session) model.dispose();
});
useJuiceAgentNode('pattern-agent', 'AgentRun', () => view.value.snapshot, actions);

type ButtonRef = InstanceType<typeof JButton>;
const draftTitle = ref<HTMLElement>();
const editButton = ref<ButtonRef>();
const restoreButton = ref<ButtonRef>();
const retryButton = ref<ButtonRef>();
const titleInput = ref<InstanceType<typeof JTextarea>>();
const summaryInput = ref<InstanceType<typeof JTextarea>>();
const titleAttributes = { enterkeyhint: 'done', 'aria-multiline': false, 'aria-keyshortcuts': 'Enter' } as const;
const composing = ref(false);

function interact(action: () => boolean) {
  if (action === actions.save && composing.value) return;
  const accepted = action();
  const next = model.read();
  if (!accepted && !next.invalid) return;
  void nextTick(() => {
    if (next !== model.read()) return;
    const title = draftTitle.value;
    if (action === actions.save && title && title.getBoundingClientRect().top < 90) {
      title.focus({ preventScroll: true });
      title.scrollIntoView({ block: 'start', behavior: 'instant' });
      return;
    }
    const target =
      next.invalid === 'summary' ? summaryInput : next.editor ? titleInput : next.previous ? restoreButton : editButton;
    target.value?.focus();
  });
}
function onEditorKey(event: KeyboardEvent, field: 'title' | 'summary') {
  if (composing.value || event.isComposing || event.keyCode === 229) return;
  if (event.key === 'Escape') {
    event.stopPropagation();
    event.preventDefault();
    interact(actions.cancel);
  }
  if (event.key === 'Enter' && (field === 'title' || event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    if (!event.repeat && !event.shiftKey && !event.altKey) interact(actions.save);
  }
}
function onTitleInput(value: string) {
  model.input('title', value.replace(/[\r\n\u2028\u2029]/g, ' '));
}
</script>

<template>
  <section class="j-pattern-surface j-agent-pattern">
    <JAgentRun
      title="Release notes"
      title-meta="v2.4"
      :status="view.status"
      :status-label="view.statusLabel"
      :progress="{ completed: view.completed, total: view.steps.length }"
    >
      <div class="j-release-workspace">
        <JRunTimeline
          id="release-steps"
          :expanded="state.expanded"
          :steps="view.steps"
          @update:expanded="actions.inspect"
        >
          <template #detail-changes>
            <ul class="j-release-list">
              <li v-for="item in references" :key="item.id">
                <span>#{{ item.id }}</span
                >{{ item.label }}
              </li>
            </ul>
          </template>
          <template #detail-date>Confirmed against the v2.4 milestone.</template>
          <template #detail-sources>
            <div class="j-release-history">
              <span>#184 and #191 verified on the first check.</span>
              <span v-if="state.scope === 'all'"
                >#203 timed out.{{ view.verified ? ' Verified on retry.' : view.checking ? ' Retrying…' : '' }}</span
              >
            </div>
          </template>
          <template v-if="!view.verified" #content-sources>
            <JButton ref="retryButton" class="j-agent-retry" size="sm" :loading="view.checking" @click="actions.retry">
              <template #leading>
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  fill="none"
                  aria-hidden="true"
                >
                  <path d="M3 4v6h6M3 10a9 9 0 1 1 1 7" />
                </svg>
              </template>
              {{ view.checking ? 'Checking' : 'Retry link' }}
            </JButton>
          </template>
        </JRunTimeline>

        <JRunCheckpoint
          id="release-review"
          :title="view.heading"
          :options="view.choices"
          :model-value="state.scope"
          @update:model-value="actions.select"
          :open="state.showOriginal"
          @update:open="actions.compare"
          :labels="{ showDetails: 'See changes', hideDetails: 'Hide changes', choice: 'Choose a draft' }"
        >
          <form
            v-if="state.editor"
            id="release-editor"
            class="j-agent-editor"
            novalidate
            @compositionstart="composing = true"
            @compositionend="composing = false"
            @submit.prevent="interact(actions.save)"
          >
            <div class="j-release-field">
              <div class="j-release-label">
                <label for="release-title">Title</label>
                <span aria-hidden="true">{{ state.editor.title.length }} / {{ limits.title }}</span>
              </div>
              <div class="j-agent-title-field">
                <span aria-hidden="true">{{ state.editor.title + '\u200b' }}</span>
                <JTextarea
                  id="release-title"
                  ref="titleInput"
                  :model-value="state.editor.title"
                  :rows="1"
                  :maxlength="limits.title"
                  required
                  v-bind="titleAttributes"
                  :error="state.invalid === 'title' ? 'Enter a title to save this version.' : undefined"
                  @update:model-value="onTitleInput"
                  @keydown="onEditorKey($event, 'title')"
                />
              </div>
            </div>
            <div class="j-release-field">
              <div class="j-release-label">
                <label for="release-summary">Summary</label>
                <span aria-hidden="true">{{ state.editor.summary.length }} / {{ limits.summary }}</span>
              </div>
              <JTextarea
                id="release-summary"
                ref="summaryInput"
                :model-value="state.editor.summary"
                :rows="3"
                :maxlength="limits.summary"
                required
                aria-keyshortcuts="Control+Enter Meta+Enter"
                :error="state.invalid === 'summary' ? 'Enter a summary to save this version.' : undefined"
                @update:model-value="model.input('summary', $event)"
                @keydown="onEditorKey($event, 'summary')"
              />
            </div>
          </form>
          <div v-else :key="state.scope" class="j-agent-draft">
            <strong ref="draftTitle" :tabindex="-1">{{ view.draft.title }}</strong>
            <p>{{ view.draft.summary }}</p>
            <div class="j-release-sources" role="group" aria-label="Draft sources">
              <span>Sources</span>
              <JButton
                v-for="item in view.sources"
                :key="item.id"
                size="xs"
                variant="secondary"
                :pressed="item.id === view.source?.id"
                :aria-label="'#' + item.id + ' ' + item.label"
                :title="item.label"
                @click="actions.source(item.id === view.source?.id ? null : item.id)"
              >
                #{{ item.id }}
              </JButton>
            </div>
            <div v-if="view.source" :key="view.source.id" class="j-release-reference" role="status">
              <strong>{{ view.source.label }}</strong>
              {{ view.source.detail }}
            </div>
          </div>
          <template #details>
            <div class="j-agent-before">
              <span>{{ state.restored ? 'Restored draft' : 'Original draft' }}</span>
              <strong>{{ view.before.title }}</strong>
              <p>{{ view.before.summary }}</p>
            </div>
          </template>
          <template #actions>
            <JButton v-if="view.applied" ref="restoreButton" variant="secondary" @click="interact(actions.restore)">
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                fill="none"
                aria-hidden="true"
              >
                <path d="m9 4-6 6 6 6M3 10h12a5 5 0 1 1 0 10h-3" />
              </svg>
              Restore original
            </JButton>
            <template v-else-if="state.editor">
              <JButton
                variant="ghost"
                @click="
                  composing = false;
                  interact(actions.cancel);
                "
                >Cancel</JButton
              >
              <JButton type="submit" form="release-editor">Save edits</JButton>
            </template>
            <template v-else>
              <JButton ref="editButton" variant="secondary" @click="interact(actions.edit)">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linejoin="round"
                  fill="none"
                  aria-hidden="true"
                >
                  <path d="M3 21l1-5L16 4a2.8 2.8 0 1 1 4 4L8 20l-5 1ZM14 6l4 4" />
                </svg>
                Edit
              </JButton>
              <JButton
                :disabled="!view.verified"
                :title="view.verified ? undefined : 'Verify the CSV link first'"
                @click="interact(actions.apply)"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  fill="none"
                  aria-hidden="true"
                >
                  <path d="m5 12 4 4L19 6" />
                </svg>
                Apply locally
              </JButton>
            </template>
          </template>
        </JRunCheckpoint>
      </div>
    </JAgentRun>
  </section>
</template>
