// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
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

  it('renders an open model as closed content, reads no clock and asks optionConfig nothing', () => {
    const now = vi.fn();
    // A proxy keeps `instanceof Date` true for every date; only reading the clock is counted.
    vi.stubGlobal(
      'Date',
      new Proxy(Date, {
        construct(target, args: unknown[], newTarget) {
          if (args.length === 0) now();
          return Reflect.construct(target, args, newTarget) as object;
        },
        get(target, key, receiver) {
          if (key === 'now') now();
          return Reflect.get(target, key, receiver) as unknown;
        },
      }),
    );
    const optionConfig = vi.fn(() => ({ disabled: false }));
    const html = renderToString(
      <TimePicker.Root aria-label="Start" locale="de-DE" defaultOpen optionConfig={optionConfig} />,
    );
    vi.unstubAllGlobals();
    expect(now).not.toHaveBeenCalled();
    expect(optionConfig).not.toHaveBeenCalled();
    expect(html).toContain('data-state="open"');
    expect(html).not.toContain('role="listbox"');
    expect(html).not.toContain('role="option"');
  });

  it.each([
    { name: 'a bound open and an empty array', props: { open: true, options: [] } },
    { name: 'defaultOpen and an empty array', props: { defaultOpen: true, options: [] } },
    { name: 'only an option without a time', props: { open: true, options: [{ value: 'noon', label: 'Noon' }] } },
  ])('renders a picker that has no option as closed: $name', ({ props }) => {
    const optionConfig = vi.fn(() => ({ disabled: false }));
    const html = renderToString(<TimePicker.Root aria-label="Start" {...props} optionConfig={optionConfig} />);
    expect(html).toContain('data-state="closed"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('data-state="open"');
    expect(optionConfig).not.toHaveBeenCalled();
  });

  it('renders an open picker that has an option as open', () => {
    const options = [{ value: '09:00', label: 'Nine' }];
    const html = renderToString(<TimePicker.Root aria-label="Start" open options={options} />);
    expect(html).toContain('data-state="open"');
    expect(html).toContain('aria-expanded="true"');
  });
});
