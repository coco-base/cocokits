// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TimePicker } from '../index';

const segmentTexts = (html: string): string[] =>
  [...html.matchAll(/<span[^>]*class="cck-time-picker__segment"[^>]*>([^<]*)<\/span>/g)].map((match) => match[1]);

describe('TimePicker on the server', () => {
  it('renders the root, the field, the segments, the trigger and the hidden input, and no list', () => {
    const html = renderToString(
      <TimePicker.Root aria-label="Start" locale="en-US" defaultValue="2026-12-05T14:35" name="t" />,
    );
    expect(segmentTexts(html)).toEqual(['2', ':', '35', ' ', 'PM']);
    expect(html).toContain('class="cck-time-picker"');
    expect(html).toContain('class="cck-time-picker__field"');
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('name="t"');
    expect(html).not.toContain('aria-controls');
    expect(html).not.toContain('role="listbox"');
  });

  it('renders an open model as closed content and reads no clock', () => {
    const html = renderToString(<TimePicker.Root aria-label="Start" locale="de-DE" defaultOpen />);
    expect(html).toContain('data-state="open"');
    expect(html).not.toContain('role="listbox"');
    expect(html).not.toContain('role="option"');
  });
});
