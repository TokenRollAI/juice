'use client';

import { useRef, useState } from 'react';
import { clsx } from 'clsx';
import { useControllableState, useIsomorphicLayoutEffect, useJuice, useJuiceAgentNode, resolveJuiceSpring, useJuiceMotionEnabled } from './behaviors.tsx';
import { rangeOf, durationRange, snap, indexOfValue, fieldValue, fieldBounds, wheelRows, wheelActions, columnLabel, connectWheel, type Range, type Column } from './wheel.ts';

type PickerBase = {
  /** Providing an id registers one node, even for the two-column duration. */
  id?: string;
  name?: string;
  className?: string;
  label?: string;
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
};

export type WheelPickerProps = PickerBase & {
  step?: number;
  unit?: string;
  formatValue?: (value: number) => string;
};

/** All public values are minutes. A step must be a positive divisor of 60. */
export type DurationPickerProps = PickerBase & {
  minuteStep?: number;
  hoursLabel?: string;
  minutesLabel?: string;
};

function Reel(config: Column) {
  const root = useRef<HTMLDivElement>(null);
  const latest = useRef(config);
  const binding = useRef<ReturnType<typeof connectWheel> | null>(null);
  const [position, setPosition] = useState(() => indexOfValue(config));
  useIsomorphicLayoutEffect(() => {
    const instance = connectWheel(root.current!, () => latest.current, setPosition);
    binding.current = instance;
    return () => { instance.dispose(); binding.current = null; };
  }, []);
  useIsomorphicLayoutEffect(() => {
    latest.current = config;
    binding.current?.sync();
  });
  const [min, max] = fieldBounds(config);
  const current = fieldValue(config.part, config.preview ?? config.value);
  const description = [config.format(config.preview ?? config.value), config.unit].filter(Boolean).join(' ');
  return (
    <div ref={root} className="j-wheel-column" data-part={config.part} data-unit={!!config.unit || undefined}>
      <div className="j-wheel-strip">
        <div aria-hidden="true" className="j-wheel-slots">
          {wheelRows(config, position).map(row => (
            <span key={row.index} className="j-wheel-row" style={row.style}>{row.text}</span>
          ))}
        </div>
        <input type="text" role="spinbutton" className="j-wheel-entry" autoComplete="off"
          inputMode={config.part === 'number' ? 'decimal' : 'numeric'}
          aria-label={config.label} aria-valuenow={current} aria-valuetext={description}
          aria-valuemin={min} aria-valuemax={max} aria-disabled={config.disabled || undefined}
          aria-description="Use the arrows or type a number. Enter confirms and Escape cancels."
          disabled={config.disabled} defaultValue={String(current)} />
      </div>
      {config.unit && <span className="j-wheel-unit" aria-hidden="true" title={config.unit}>{config.unit}</span>}
    </div>
  );
}

function usePicker(props: PickerBase, range: Range, duration: boolean) {
  const motionEnabled = useJuiceMotionEnabled();
  const { playSound } = useJuice();
  const spring = resolveJuiceSpring(motionEnabled ? 'bouncy' : 'instant', { bounded: true });
  const [stored, setStored] = useControllableState({
    value: props.value, defaultValue: props.defaultValue ?? range.min, onChange: props.onChange,
  });
  const value = snap(range, stored);
  const live = useRef(value);
  const committed = useRef(value);
  useIsomorphicLayoutEffect(() => { live.current = committed.current = value; });
  function change(next: number) {
    if (props.disabled) return;
    const normalized = snap(range, next);
    if (normalized === live.current) return;
    // Preserve a synchronous sequence of commands without assuming a
    // controlled host accepted them after the current batch.
    live.current = normalized;
    if (props.value !== undefined) queueMicrotask(() => { live.current = committed.current; });
    setStored(normalized);
  }
  const disabled = props.disabled ?? false;
  const actions = wheelActions(range, () => live.current, change, disabled);
  useJuiceAgentNode(props.id, duration ? 'DurationPicker' : 'WheelPicker', {
    value, min: range.min, max: range.max, disabled,
    ...(duration ? { hours: Math.floor(value / 60), minutes: value % 60, minuteStep: range.step } : { step: range.step }),
  }, actions);
  return {
    value, change,
    root: {
      id: props.id, className: clsx('j-wheel-root', props.className), 'data-duration': duration || undefined,
      'data-disabled': disabled || undefined, 'data-animate': motionEnabled ? undefined : 'off',
    },
    shared: {
      disabled, animate: motionEnabled, rate: 'stiffness' in spring ? Math.sqrt(spring.stiffness / spring.mass) : 0,
      tick: () => playSound('tick'),
    },
    field: props.name ? <input type="hidden" name={props.name} disabled={disabled} value={value} /> : null,
  };
}

export function WheelPicker(props: WheelPickerProps = {}) {
  const range = rangeOf(props.min, props.max, props.step);
  const { root, value, change, shared, field } = usePicker(props, range, false);
  return (
    <div {...root}>
      <Reel {...shared} part="number" label={props.label ?? (props.unit || 'Value')} unit={props.unit ?? ''}
        value={value} range={range} format={props.formatValue ?? String} onChange={change} />
      {field}
    </div>
  );
}

export function DurationPicker(props: DurationPickerProps = {}) {
  const range = durationRange(props.min, props.max, props.minuteStep);
  const { root, value, change, shared, field } = usePicker(props, range, true);
  const [preview, setPreview] = useState<number>();
  const shown = preview ?? value;
  return (
    <div {...root} role="group" aria-label={props.label ?? 'Duration'}>
      <Reel {...shared} part="hours" label={props.hoursLabel ?? 'Hours'}
        unit={columnLabel('hours', Math.floor(shown / 60), props.hoursLabel)} value={Math.floor(value / 60)}
        preview={preview === undefined ? undefined : Math.floor(preview / 60)}
        onPreview={n => setPreview(n === undefined ? undefined : snap(range, n * 60 + value % 60))}
        range={rangeOf(Math.floor(range.min / 60), Math.floor(range.max / 60))}
        format={String} onChange={next => change(next * 60 + value % 60)} />
      <Reel {...shared} part="minutes" label={props.minutesLabel ?? 'Minutes'}
        unit={columnLabel('minutes', shown % 60, props.minutesLabel)} value={value}
        preview={preview} onPreview={setPreview}
        range={range} format={v => String(v % 60).padStart(2, '0')} onChange={change} />
      {field}
    </div>
  );
}
