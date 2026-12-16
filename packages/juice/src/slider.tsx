"use client";
import { useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { clsx } from 'clsx';
import { useIsomorphicLayoutEffect, useJuice, useJuiceMotionEnabled, useScrubDrag } from './behaviors.tsx';
import { RollingNumber } from './components.tsx';
import { sliderRuler } from './track.ts';

// Keep the last origin in place through release. A new grab can start while
// the previous mark is still fading, so give each position its own opacity.
function SliderOrigin({ origin, atEnd }: { origin: number | null; atEnd: boolean }) {
  const [positions, setPositions] = useState<number[]>([]);
  useIsomorphicLayoutEffect(() => {
    if (origin !== null) setPositions(previous => [origin, ...previous.filter(p => p !== origin)].slice(0, 2));
  }, [origin]);

  return positions.map(position => (
    <span key={position} className="j-slider-origin"
      data-visible={position === origin && !atEnd || undefined}
      style={{ '--origin': position } as CSSProperties} />
  ));
}

export type SliderProps = {
  id?: string;
  className?: string;
  style?: CSSProperties;
  label: string;
  description?: ReactNode;
  name?: string;
  disabled?: boolean;
  getValueText?: (value: number) => string;
  /** A changed step on keydown or one final value after a completed drag. */
  onValueCommit?: (value: number) => void;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
};

export function Slider({
  label, description, value, min = 0, max = 100, step = 1, unit, onChange, onValueCommit,
  disabled = false, getValueText, name, id, className, style,
}: SliderProps) {
  const { playSound } = useJuice();
  const animate = useJuiceMotionEnabled();
  const labelId = useId();
  const thumbRef = useRef<HTMLDivElement>(null);
  const increment = Number.isFinite(step) && step > 0 ? step : 1;
  const lastTick = useRef(-Infinity);
  const scrub = useScrubDrag({
    value, min, max, step: increment, onChange, onValueCommit, disabled, panY: true, thumbRef,
    onScrubSound: () => {
      const now = performance.now();
      if (now - lastTick.current < 45) return;
      lastTick.current = now;
      playSound('tick');
    },
  });
  const position = scrub.dragPercent ?? scrub.percent;
  const reading = scrub.value;
  const format = scrub.formatValue;
  const { 'aria-valuemin': lower, 'aria-valuemax': upper } = scrub.scrubProps;
  const { intervals, ticks } = useMemo(() => {
    const ruler = sliderRuler(lower, upper, increment);
    return {
      intervals: ruler.intervals,
      ticks: ruler.ticks.map(({ index, major }) => (
        <i key={index} data-major={major || undefined} style={{ '--tick': index } as CSSProperties} />
      )),
    };
  }, [lower, upper, increment]);

  return (
    <div id={id} className={clsx('j-field j-slider', className)} style={style} data-animate={animate ? undefined : 'off'} data-dragging={scrub.held || undefined}
      data-disabled={scrub.scrubProps['aria-disabled']}>
      {name && <input type="hidden" name={name} value={reading} disabled={disabled} />}
      <div className="j-field-label-row j-number-row">
        <span>
          <span id={labelId}>{label}</span>
          {description && <span className="j-slider-description" id={labelId + '-description'}>{description}</span>}
        </span>
        <span className="j-slider-value" data-part="value" aria-hidden="true">
          <RollingNumber value={reading} format={format} motion="step"
            reserveDigits={lower >= 0 && Number.isInteger(increment) && Number.isSafeInteger(upper) ? String(upper).length : 0} />
          {unit && <span className="j-slider-unit" data-part="unit"> {unit}</span>}
        </span>
      </div>
      <div
        {...scrub.scrubProps}
        className="j-slider-track" data-part="track"
        data-following={scrub.dragPercent !== null || undefined}
        style={{ '--j-slider-position': position } as CSSProperties}
        aria-labelledby={labelId}
        aria-describedby={description ? labelId + '-description' : undefined}
        aria-valuetext={getValueText?.(reading) ?? (unit ? format(reading) + ' ' + unit : format(reading))}
        ref={(el) => { scrub.trackRef.current = el; }}
      >
        <div className="j-slider-rail" data-part="rail" aria-hidden="true">
          <div className="j-slider-fill" data-part="fill" />
        </div>
        <span className="j-slider-ticks" data-part="ticks" aria-hidden="true" style={{ '--intervals': intervals } as CSSProperties}>
          <SliderOrigin origin={scrub.originPercent} atEnd={scrub.percent === 0 || scrub.percent === 100} />
          {ticks}
        </span>
        <div ref={thumbRef} className="j-slider-thumb" data-part="thumb" aria-hidden="true">
          <span className="j-slider-grip" data-part="grip" />
        </div>
      </div>
      <div className="j-slider-limits" data-part="limits" aria-hidden="true" dir="ltr">
        <span>{format(lower)}{unit && ' ' + unit}</span>
        <span>{format(upper)}{unit && ' ' + unit}</span>
      </div>
    </div>
  );
}
