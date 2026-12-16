import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { Button, Link } from '../src/button.tsx';
import { Progress, ScrubNumberField } from '../src/components-base-ui.tsx';
import { RollingNumber, StateButton } from '../src/components.tsx';
import { NumberField, Slider } from '../src/components-foundation-forms.tsx';
import { DualRangeSlider } from '../src/components-radix-primitives.tsx';
import { progressReading } from '../src/feedback.ts';

it('keeps links navigable, selectable and inline in native browser markup', () => {
  const html = renderToStaticMarkup(
    <Link href="/tokens.json" download="tokens.json" className="docs" variant="quiet" aria-current="page">
      Design <strong>tokens</strong>
    </Link>,
  );
  expect(html).toMatch(/^<a [^>]*>Design <strong>tokens<\/strong><\/a>$/);
  expect(html).toContain('href="/tokens.json"');
  expect(html).toContain('download="tokens.json"');
  expect(html).toContain('class="j-link docs"');
  expect(html).toContain('data-variant="quiet"');
  expect(html).toContain('aria-current="page"');
  expect(html).not.toContain('role="button"');
});

it('keeps the action and replaces its trailing icon while pending', () => {
  const html = renderToStaticMarkup(<Button rightIcon={<span>→</span>} loading>Continue</Button>);
  expect(html).toContain('aria-busy="true"');
  expect(html).toContain('data-has-trailing="true"');
  expect(html).toContain('Continue');
  expect(html.match(/[ "]j-btn-spinner(?=[ "])/g)).toHaveLength(1);
});

it('keeps unknown work, progress, verification and the outcome distinct', () => {
  for (const value of [null, NaN, Infinity]) {
    const html = renderToStaticMarkup(<Progress label="Import" value={value} indeterminateLabel="Checking" />);
    expect(html).not.toContain('aria-valuenow');
    expect(html).toContain('aria-valuetext="Checking"');
  }
  expect(progressReading({ value: 10, min: 10, max: 10 }).percent).toBeNull();
  expect(progressReading({ value: 2, min: 1, max: 3 })).toMatchObject({ percent: 50, text: '50%' });
  expect(progressReading({ value: 99.99 }).text).toBe('99%');
  expect(progressReading({ value: 100, status: 'active' }).state).toBe('active');
  expect(progressReading({ value: 100 }).state).toBe('complete');
  expect(progressReading({ value: 110, status: 'error' })).toMatchObject({ state: 'error', text: 'Failed · 100%' });
  const paused = renderToStaticMarkup(<Progress label="Import" value={42} status="paused" />);
  expect(paused).toContain('aria-valuetext="Paused · 42%"');
  expect(paused).toContain('aria-valuenow="42"');
  const zero = renderToStaticMarkup(<Progress compact aria-label="Import" value={0} />);
  expect(zero).toContain('aria-valuenow="0"');
  expect(zero).not.toContain('data-indeterminate');
});

it('keeps reserved digits out of the reading in both modes', () => {
  for (const motion of ['step', 'roll'] as const) {
    const html = renderToStaticMarkup(<RollingNumber value={999} reserveDigits={4} motion={motion} suffix=" photos" />);
    expect(html).toContain('class="j-sr-only">999 photos');
    if (motion === 'step') expect(html).toContain('data-reserve="0,999"');
    else expect(html.match(/data-blank="true"/g)).toHaveLength(2);
  }
});

it('keeps the visible reading, spoken units and named form values consistent', () => {
  const html = renderToStaticMarkup(<form>
    <NumberField label="Seats" name="seats" min={2} max={30} step={2} />
    <DualRangeSlider min={0} max={1} step={.3} defaultValue={[.9, 1]} />
    <ScrubNumberField.Root min={0} max={1} step={.3} defaultValue={.6} suffix=" s">
      <ScrubNumberField.ScrubArea label="Time">Time</ScrubNumberField.ScrubArea>
      <ScrubNumberField.Group label="Time" />
    </ScrubNumberField.Root>
  </form>);
  expect(html).toContain('aria-label="Seats: 2"');
  expect(html).toMatch(/<input [^>]*name="seats"[^>]*value="2"/);
  expect(html).toContain('aria-valuenow="0.9"');
  expect(html).toContain('aria-valuenow="1"');
  expect(html).toContain('aria-valuetext="0.6 s"');
  expect(html).toContain('aria-label="0.6 s"');
});

it('lets a skin address content without owning focus, values or activation', () => {
  const button = renderToStaticMarkup(<Button>Next</Button>);
  expect(button).toContain('data-part="content"');
  const card = renderToStaticMarkup(<StateButton className="sample" stage="confirming" amount={1280} />);
  for (const part of ['amount', 'action', 'label', 'recipient', 'cancel']) {
    expect(card).toContain('data-part="' + part + '"');
  }
  expect(card).toContain('Confirm $1,280.00');
  const slider = renderToStaticMarkup(<Slider className="strength" label="Strength" value={15} max={30} onChange={() => {}} />);
  for (const part of ['track', 'fill', 'rail', 'ticks', 'thumb', 'grip', 'value']) {
    expect(slider).toContain('data-part="' + part + '"');
  }
  expect(slider).toContain('aria-valuenow="15"');
  expect(slider).toContain('strength');
});

it('exposes a measured progress position but never claims an unknown value is zero', () => {
  for (const compact of [true, false]) {
    const partial = renderToStaticMarkup(<Progress compact={compact} label="Import" value={32} max={64} />);
    expect(partial).toContain('data-part="track"');
    expect(partial).toContain('data-part="fill"');
    expect(partial).toContain('--juice-position:50%');
    const unknown = renderToStaticMarkup(<Progress compact={compact} value={null} label="Import" />);
    expect(unknown).not.toContain('--juice-position:');
  }
  const card = renderToStaticMarkup(<StateButton amount={NaN} stage="confirming" />);
  expect(card).toContain('aria-disabled="true"');
  expect(card).toContain('Amount unavailable');
  expect(card).not.toContain('Confirm $0');
});
