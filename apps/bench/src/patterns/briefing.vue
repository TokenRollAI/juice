<script setup lang="ts">
import '@tokenroll/juice-vue/styles/briefing.css';
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch, type PropType } from 'vue';
import {
  JButton,
  JDurationPicker,
  JMetricCard,
  JQuickActions,
  JStreamingText,
  JTextarea,
  useJuiceAgentNode,
} from '@tokenroll/juice-vue';
import {
  createBriefing,
  describeBrief,
  moveTopic,
  reminderLabel,
  reports,
  type BriefingSession,
} from './briefing-model.ts';

const props = defineProps({ session: Object as PropType<BriefingSession> });
const model = props.session ?? createBriefing();
const actions = model.actions;
const state = shallowRef(model.read());
const unsubscribe = model.subscribe(() => {
  state.value = model.read();
});
onBeforeUnmount(() => {
  unsubscribe();
  if (!props.session) model.dispose();
});
const view = computed(() => describeBrief(state.value));
const panel = ref<HTMLElement>();
const recap = ref<HTMLElement>();
const manual = ref<InstanceType<typeof JTextarea>>();
useJuiceAgentNode('pattern-briefing', 'WeeklyBriefing', () => model.snapshot(state.value), actions);

watch(
  () => view.value.done,
  (done) => {
    if (done && recap.value?.querySelector('.j-brief-finish') === document.activeElement) {
      recap.value?.querySelector<HTMLElement>('.j-brief-replay')?.focus({ preventScroll: true });
    }
  },
);

function reminderAction(action: () => void) {
  const previous = document.activeElement;
  const keyboard = previous?.matches(':focus-visible');
  action();
  void nextTick(() => {
    if (document.activeElement !== previous && document.activeElement !== document.body) return;
    const target = keyboard ? '[role="spinbutton"]' : '.j-brief-editor';
    panel.value?.querySelector<HTMLElement>(target + ', .j-brief-primary')?.focus();
  });
}
async function choose(id: string) {
  if (id === 'remind') return reminderAction(actions.editReminder);
  const trigger = document.activeElement;
  await model.choose(id);
  // An unavailable clipboard can fail twice without remounting the field.
  if (id === 'copy') {
    await nextTick();
    if (document.activeElement === trigger) manual.value?.focus();
  }
}
function play() {
  if (view.value.done) actions.replay();
  else if (state.value.phase === 'paused') actions.resume();
  else actions.pause();
}
function reminderKey(event: KeyboardEvent) {
  if (event.repeat && event.key === 'Enter') event.preventDefault();
  if (state.value.editing && event.key === 'Escape' && !event.defaultPrevented) {
    event.stopPropagation();
    reminderAction(actions.cancel);
  }
}
</script>

<template>
  <section class="j-pattern-surface j-brief" aria-label="Article activity">
    <header class="j-brief-head">
      <div>
        <h2>Article activity</h2>
        <p>Dec 7–13, 2026</p>
      </div>
      <JQuickActions
        label="Quick actions"
        :open="state.open"
        :actions="view.tools"
        @update:open="actions.setOpen"
        @action="choose"
      >
        <template #icon="{ action }">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path :d="view.tools.find((tool) => tool.id === action.id)?.path" />
          </svg>
        </template>
      </JQuickActions>
    </header>

    <div
      class="j-brief-stats"
      role="group"
      aria-label="Recap topic"
      @keydown="moveTopic($event.currentTarget as HTMLElement, $event)"
    >
      <JMetricCard
        v-for="row in reports"
        :key="row.topic"
        :label="row.label"
        :value="row.total"
        :trend="row.trend"
        :selected="row === view.report"
        @update:selected="actions.select(row.topic)"
      />
    </div>
    <div ref="recap" class="j-brief-recap">
      <div class="j-brief-head">
        <h3 aria-live="polite">{{ view.report.heading }}</h3>
        <JButton class="j-brief-replay" size="sm" variant="secondary" @click="play">{{ view.playback }}</JButton>
      </div>
      <div :key="state.topic" class="j-brief-message">
        <span aria-hidden="true">{{ view.report.message }}</span>
        <JTextarea
          v-if="state.clipboard === 'manual'"
          ref="manual"
          aria-label="Copy recap manually"
          aria-describedby="recap-copy-status"
          :model-value="view.report.message"
          :rows="3"
          readonly
          @focus="manual?.select()"
          @keyup.tab="manual?.select()"
        />
        <JStreamingText v-else :text="view.text" :status="state.phase" />
      </div>
      <div class="j-brief-foot">
        <span id="recap-copy-status" role="status">{{
          state.clipboard === 'copied'
            ? 'Recap copied'
            : state.clipboard === 'manual'
              ? 'Copy failed. Use your device’s Copy command.'
              : view.report.baseline
        }}</span>
        <JButton
          v-if="view.pin"
          size="sm"
          variant="ghost"
          :aria-disabled="view.pin === view.report"
          @click="actions.select(view.pin.topic)"
          >Pinned · {{ view.pin.label }}</JButton
        >
        <JButton v-if="!view.done" class="j-brief-finish" size="sm" variant="ghost" @click="actions.finish"
          >Show all</JButton
        >
      </div>
    </div>

    <div class="j-brief-reminder" ref="panel" @keydown="reminderKey">
      <div v-if="state.editing" class="j-brief-editor" tabindex="-1" role="group" aria-label="Calendar reminder">
        <div>
          <h3>Remind me in</h3>
          <p>Review this week’s {{ state.editing }}.</p>
        </div>
        <div class="j-brief-wheel">
          <JDurationPicker
            label="Remind me in"
            :model-value="state.minutes"
            @update:model-value="actions.setMinutes"
            :min="5"
            :max="1435"
            :minute-step="5"
          />
        </div>
        <div class="j-brief-buttons">
          <JButton @click="reminderAction(actions.prepare)">Prepare reminder</JButton>
          <JButton variant="ghost" @click="reminderAction(actions.cancel)">Cancel</JButton>
        </div>
      </div>
      <div v-else-if="state.reminder" class="j-brief-ready">
        <div role="status">
          <h3>Review {{ state.reminder.topic }} · {{ reminderLabel(state.reminder) }}</h3>
          <p v-if="state.downloadError" role="alert">Download failed. Try again to save the calendar file.</p>
          <p v-else>Import the file into your calendar to get a reminder.</p>
        </div>
        <div class="j-brief-buttons">
          <JButton class="j-brief-primary" @click="model.download">Download .ics</JButton>
          <JButton variant="ghost" @click="reminderAction(actions.editReminder)">Edit</JButton>
          <JButton variant="ghost" @click="reminderAction(actions.remove)">Remove</JButton>
        </div>
      </div>
      <div v-else class="j-brief-ready">
        <h3>Review {{ view.report.high ? view.report.day + '’s ' : '' }}{{ state.topic }}</h3>
        <JButton class="j-brief-primary" @click="reminderAction(actions.editReminder)">Remind me</JButton>
      </div>
    </div>
  </section>
</template>
