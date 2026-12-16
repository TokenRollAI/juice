import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { JuiceProvider } from '../src/behaviors.tsx';
import { Accordion } from '../src/components-composable.tsx';
import { AlertDialog, Collapsible } from '../src/components-radix-primitives.tsx';
import { Tooltip } from '../src/components-portal-floating.tsx';
import { Select } from '../src/components-foundation-forms.tsx';

describe('Control composition', () => {
  it.each([true, false])('keeps the trigger type when tooltip disabled is %s', (disabled) => {
    const html = renderToStaticMarkup(
      <form>
        <Tooltip.Root disabled={disabled}>
          <Tooltip.Trigger asChild><button>Help</button></Tooltip.Trigger>
        </Tooltip.Root>
        <Tooltip.Root disabled={disabled}>
          <Tooltip.Trigger asChild><button type="submit">Send</button></Tooltip.Trigger>
        </Tooltip.Root>
      </form>,
    );
    expect(html).toMatch(/<button[^>]*type="button"[^>]*>Help<\/button>/);
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*>Send<\/button>/);
  });

  it('connects accordion triggers to retained panels and only exposes the open one', () => {
    const html = renderToStaticMarkup(
      <Accordion.Root defaultValue="a">
        <Accordion.Item value="a">
          <Accordion.Trigger>Heading</Accordion.Trigger>
          <Accordion.Panel>First</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="b">
          <Accordion.Trigger><span>Custom heading</span></Accordion.Trigger>
          <Accordion.Panel><input defaultValue="Saved" /></Accordion.Panel>
        </Accordion.Item>
      </Accordion.Root>,
    );
    const panels = [...html.matchAll(/aria-controls="([^"]+)"/g)].map(([, id]) => id);
    expect(panels).toHaveLength(2);
    for (const id of panels) expect(html).toContain(`id="${id}"`);
    expect(html.match(/j-reveal-arrow/g)).toHaveLength(1);
    expect(html).toMatch(/<button[^>]+aria-expanded="true"[^>]+aria-disabled="true"/);
    expect(html.match(/ inert=""/g)).toHaveLength(1);
    expect(html).toMatch(/aria-hidden="true" inert=""[^>]+data-open="false"/);
    expect(html).toContain('value="Saved"');
  });

  it('keeps a collapsible preview outside the hidden subtree and preserves slotted controls', () => {
    const html = renderToStaticMarkup(
      <JuiceProvider animate={false}>
        <Collapsible.Root disabled>
          <Collapsible.Trigger asChild><button type="button" id="custom">Details</button></Collapsible.Trigger>
          <Collapsible.Content preview="Summary" id="owner"><input defaultValue="Draft" /></Collapsible.Content>
        </Collapsible.Root>
      </JuiceProvider>,
    );
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).toContain('id="custom"');
    expect(html).toContain('disabled=""');
    expect(html).not.toContain('j-reveal-arrow');
    expect(html).toContain('id="owner"');
    expect(html).toContain('Summary');
    expect(html).toContain('value="Draft"');
    expect(html.indexOf('Summary')).toBeLessThan(html.indexOf(' inert=""'));
    expect(html).toContain(`id="${html.match(/aria-controls="([^"]+)"/)?.[1]}"`);
  });

  it('omits closed inline layers while preserving the selected label and form value', () => {
    const html = renderToStaticMarkup(
      <JuiceProvider animate={false}>
        <Select.Root defaultValue="a" name="region">
          <Select.Trigger><Select.Value /></Select.Trigger>
          <Select.Content><Select.Item value="a">Tokyo</Select.Item></Select.Content>
        </Select.Root>
        <AlertDialog.Root>
          <AlertDialog.Trigger>Check</AlertDialog.Trigger>
          <AlertDialog.Content><AlertDialog.Action>Confirm</AlertDialog.Action></AlertDialog.Content>
        </AlertDialog.Root>
      </JuiceProvider>,
    );
    expect(html).toContain('Tokyo');
    expect(html).toContain('name="region" value="a"');
    expect(html).not.toContain('role="listbox"');
    expect(html).not.toContain('role="alertdialog"');
    expect(html).not.toContain('Confirm');
  });
});
