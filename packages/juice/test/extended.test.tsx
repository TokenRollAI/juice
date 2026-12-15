import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { PassStrength, RadialDial, SelectionToolbar, TimeSlotPicker, TreeExplorer } from '../src/components-extended.tsx';

describe('Extended interactive controls', () => {
  it('gives the day and time one keyboard entry each and rejects invalid defaults', () => {
    const html = renderToStaticMarkup(<TimeSlotPicker defaultDay="unknown" defaultSlot="25:00" />);
    expect(html.match(/role="radiogroup"/g)).toHaveLength(2);
    expect(html.match(/role="radio" aria-checked="true" tabindex="0"/gi)).toHaveLength(2);
    expect(html.match(/role="radio" aria-checked="false" tabindex="-1"/gi)).toHaveLength(7);
    expect(html).toContain('Wed, Nov 20');
    expect(html).toContain('14:00');
  });

  it('separates the rotary slider from its three independently operable presets', () => {
    const html = renderToStaticMarkup(<RadialDial id="pressure" defaultValue={32} />);
    const slider = html.match(/<div [^>]*role="slider"[^>]*>[\s\S]*?<\/div>/)?.[0];
    expect(slider).toContain('aria-valuenow="32"');
    expect(slider).toContain('aria-describedby="pressure-hint"');
    expect(slider).not.toContain('<button');
    expect(html).toContain('role="group" aria-label="Pressure presets"');
    expect(html.match(/<button\b/g)).toHaveLength(3);
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
  });

  it('bounds both initial and controlled pressure without writing back on render', () => {
    const onChange = vi.fn();
    for (const [value, expected] of [[-2, 0], [103, 100], [NaN, 0], [31.6, 32]] as const) {
      const html = renderToStaticMarkup(<RadialDial value={value} defaultValue={68} onChange={onChange} />);
      expect(html).toContain(`aria-valuenow="${expected}"`);
      expect(html).not.toMatch(/NaN|Infinity/);
    }
    expect(renderToStaticMarkup(<RadialDial defaultValue={-1} />)).toContain('aria-valuenow="0"');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps the path outside the tree, associates the folder and group, and provides one Tab stop', () => {
    const html = renderToStaticMarkup(<TreeExplorer id="project" />);
    expect(html.indexOf('role="status"')).toBeLessThan(html.indexOf('role="tree"'));
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('aria-owns="project-files"');
    expect(html).toContain('id="project-files" role="group"');
    expect(html).not.toContain('<button');
    expect(html.match(/role="treeitem"/g)).toHaveLength(5);
    expect(html.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(html.match(/tabindex="0"/gi)).toHaveLength(1);
  });

  it('names every tool, including the icon-only link, and exposes only the format toggles as pressed', () => {
    const html = renderToStaticMarkup(<SelectionToolbar />);
    const tools = html.match(/<button\b[^>]*>/g) ?? [];
    expect(tools.map((tool) => tool.match(/aria-label="([^"]+)"/)?.[1])).toEqual(['Bold', 'Code', 'Link', 'Rewrite']);
    expect(html.match(/aria-pressed=/g)).toHaveLength(3);
    expect(html.match(/tabindex="0"/gi)).toHaveLength(1);
    expect(html).toContain('<strong>');
  });

  it('uses native masking and keeps the visible reveal command in the accessible name', () => {
    const onRevealedChange = vi.fn();
    for (const revealed of [false, true]) {
      const html = renderToStaticMarkup(
        <PassStrength id="key" revealed={revealed} defaultRevealed={!revealed} onRevealedChange={onRevealedChange} />,
      );
      const command = revealed ? 'Hide' : 'Show';
      expect(html).toContain(`type="${revealed ? 'text' : 'password'}"`);
      expect(html).toContain(`aria-label="${command} password"`);
      expect(html).toContain(`>${command}</span>`);
      expect(html).toContain('aria-controls="key-input"');
      expect(html).toContain('for="key-input"');
    }
    expect(onRevealedChange).not.toHaveBeenCalled();
  });

  it('reports the count of satisfied rules without implying a security guarantee', () => {
    for (const [value, score] of [['', 0], ['Short', 1], ['Ab1!', 3], ['Abcdefg12!', 4]] as const) {
      const html = renderToStaticMarkup(<PassStrength value={value} />);
      expect(html).toContain('role="meter"');
      expect(html).toContain(`aria-valuenow="${score}"`);
      expect(html.match(/data-met="true"/g) ?? []).toHaveLength(score);
    }
  });
});
