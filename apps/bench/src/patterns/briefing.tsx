'use client';

import '@tokenroll/juice/styles/briefing.css';
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import {
  Button,
  DurationPicker,
  MetricCard,
  QuickActions,
  StreamingText,
  Textarea,
  useJuiceAgentNode,
} from '@tokenroll/juice';
import {
  createBriefing,
  describeBrief,
  moveTopic,
  reminderLabel,
  reports,
  type BriefingSession,
} from './briefing-model.ts';

export default function Example({ session }: { session?: BriefingSession } = {}) {
  const [model] = useState(() => session ?? createBriefing());
  const state = useSyncExternalStore(model.subscribe, model.read, model.read);
  const actions = model.actions;
  const { done, report, pin, text, tools, playback } = describeBrief(state);
  const { reminder, phase, clipboard } = state;
  const panel = useRef<HTMLDivElement>(null);
  const replay = useRef<HTMLButtonElement>(null);
  const finish = useRef<HTMLButtonElement>(null);
  const manual = useRef<HTMLTextAreaElement>(null);
  const copyStatus = useId();
  useJuiceAgentNode('pattern-briefing', 'WeeklyBriefing', model.snapshot(state), actions);

  useEffect(() => (session ? undefined : model.dispose), [model, session]);
  useEffect(
    () =>
      model.subscribe(() => {
        if (model.read().phase === 'done' && document.activeElement === finish.current) {
          replay.current?.focus({ preventScroll: true });
        }
      }),
    [model],
  );

  async function choose(id: string) {
    if (id === 'remind') return reminderAction(actions.editReminder);
    const trigger = document.activeElement;
    await model.choose(id);
    // An unavailable clipboard can fail twice without remounting the field.
    if (id === 'copy') {
      requestAnimationFrame(() => {
        if (document.activeElement === trigger) manual.current?.focus();
      });
    }
  }

  function reminderAction(action: () => void) {
    const previous = document.activeElement;
    const keyboard = previous?.matches(':focus-visible');
    action();
    requestAnimationFrame(() => {
      if (document.activeElement !== previous && document.activeElement !== document.body) return;
      const target = keyboard ? '[role="spinbutton"]' : '.j-brief-editor';
      panel.current?.querySelector<HTMLElement>(target + ', .j-brief-primary')?.focus();
    });
  }

  return (
    <section className="j-pattern-surface j-brief" aria-label="Article activity">
      <header className="j-brief-head">
        <div>
          <h2>Article activity</h2>
          <p>Dec 7–13, 2026</p>
        </div>
        <QuickActions
          label="Quick actions"
          open={state.open}
          onOpenChange={actions.setOpen}
          onAction={choose}
          actions={tools.map(({ path, ...tool }) => ({
            ...tool,
            icon: (
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={path} />
              </svg>
            ),
          }))}
        />
      </header>

      <div
        className="j-brief-stats"
        role="group"
        aria-label="Recap topic"
        onKeyDown={(e) => moveTopic(e.currentTarget, e.nativeEvent)}
      >
        {reports.map((row) => (
          <MetricCard
            key={row.topic}
            label={row.label}
            value={row.total}
            trend={row.trend}
            selected={row === report}
            onSelectedChange={() => actions.select(row.topic)}
          />
        ))}
      </div>
      <div className="j-brief-recap">
        <div className="j-brief-head">
          <h3 aria-live="polite">{report.heading}</h3>
          <Button
            ref={replay}
            className="j-brief-replay"
            size="sm"
            variant="secondary"
            onClick={done ? actions.replay : phase === 'paused' ? actions.resume : actions.pause}
          >
            {playback}
          </Button>
        </div>
        <div className="j-brief-message" key={report.topic}>
          <span aria-hidden="true">{report.message}</span>
          {clipboard === 'manual' ? (
            <Textarea
              ref={manual}
              aria-label="Copy recap manually"
              aria-describedby={copyStatus}
              value={report.message}
              rows={3}
              readOnly
              onFocus={(e) => e.currentTarget.select()}
              onKeyUp={(e) => {
                // WebKit restores a caret after focus when tabbing back to a readonly field.
                if (e.key === 'Tab') e.currentTarget.select();
              }}
            />
          ) : (
            <StreamingText text={text} status={phase} />
          )}
        </div>
        <div className="j-brief-foot">
          <span id={copyStatus} role="status">
            {clipboard === 'copied'
              ? 'Recap copied'
              : clipboard === 'manual'
                ? 'Copy failed. Use your device’s Copy command.'
                : report.baseline}
          </span>
          {pin && (
            <Button size="sm" variant="ghost" aria-disabled={pin === report} onClick={() => actions.select(pin.topic)}>
              Pinned · {pin.label}
            </Button>
          )}
          {!done && (
            <Button ref={finish} size="sm" variant="ghost" onClick={actions.finish}>
              Show all
            </Button>
          )}
        </div>
      </div>

      <div
        className="j-brief-reminder"
        ref={panel}
        onKeyDown={(event) => {
          if (event.repeat && event.key === 'Enter') event.preventDefault();
          if (state.editing && event.key === 'Escape' && !event.defaultPrevented) {
            event.stopPropagation();
            reminderAction(actions.cancel);
          }
        }}
      >
        {state.editing ? (
          <div className="j-brief-editor" tabIndex={-1} role="group" aria-label="Calendar reminder">
            <div>
              <h3>Remind me in</h3>
              <p>Review this week’s {state.editing}.</p>
            </div>
            <div className="j-brief-wheel">
              <DurationPicker
                label="Remind me in"
                value={state.minutes}
                onChange={actions.setMinutes}
                min={5}
                max={1435}
                minuteStep={5}
              />
            </div>
            <div className="j-brief-buttons">
              <Button onClick={() => reminderAction(actions.prepare)}>Prepare reminder</Button>
              <Button variant="ghost" onClick={() => reminderAction(actions.cancel)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : reminder ? (
          <div className="j-brief-ready">
            <div role="status">
              <h3>
                Review {reminder.topic} · {reminderLabel(reminder)}
              </h3>
              {state.downloadError ? (
                <p role="alert">Download failed. Try again to save the calendar file.</p>
              ) : (
                <p>Import the file into your calendar to get a reminder.</p>
              )}
            </div>
            <div className="j-brief-buttons">
              <Button className="j-brief-primary" onClick={model.download}>
                Download .ics
              </Button>
              <Button variant="ghost" onClick={() => reminderAction(actions.editReminder)}>
                Edit
              </Button>
              <Button variant="ghost" onClick={() => reminderAction(actions.remove)}>
                Remove
              </Button>
            </div>
          </div>
        ) : (
          <div className="j-brief-ready">
            <h3>
              Review {report.high ? report.day + '’s ' : ''}
              {state.topic}
            </h3>
            <Button className="j-brief-primary" onClick={() => reminderAction(actions.editReminder)}>
              Remind me
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
