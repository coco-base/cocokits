// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Calendar, RangeCalendar } from '../index';

describe('Calendar on the server', () => {
  it('has no window or document, so the import and render prove no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders the month of the start date with its roles and one tab stop', () => {
    const html = renderToString(<Calendar.Root aria-label="Date" defaultFocusedValue="2026-12-06" />);
    expect(html).toContain('class="cck-calendar"');
    expect(html).toContain('role="group"');
    expect(html).toContain('>December 2026</span>');
    expect(html.match(/role="gridcell"/g)).toHaveLength(35);
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
    expect(html).toContain('aria-live="polite"');
  });

  it('marks no day as today before mount', () => {
    const html = renderToString(<Calendar.Root aria-label="Date" defaultFocusedValue="2026-12-06" />);
    expect(html).not.toContain('data-today');
    expect(html).not.toContain('aria-current');
  });

  it('renders the selected day and the range of the value', () => {
    const single = renderToString(<Calendar.Root aria-label="Date" defaultValue="2026-12-09" />);
    expect(single.match(/data-selected/g)).toHaveLength(1);
    const range = renderToString(
      <RangeCalendar.Root aria-label="Trip" defaultValue={{ start: '2026-12-08', end: '2026-12-10' }} />,
    );
    expect(range.match(/data-selected/g)).toHaveLength(3);
    expect(range).toContain('aria-multiselectable="true"');
  });

  it('renders data-range on the root of a Range calendar only', () => {
    expect(renderToString(<RangeCalendar.Root aria-label="Trip" />)).toMatch(/<div[^>]*data-range=""[^>]*>/);
    expect(renderToString(<Calendar.Root aria-label="Date" />)).not.toContain('data-range=""');
    expect(renderToString(<Calendar.Root aria-label="Date" {...{ 'data-range': 'x' }} />)).not.toContain('data-range=');
  });

  it('renders a disabled calendar with the native disabled buttons and no tab stop', () => {
    const html = renderToString(<Calendar.Root aria-label="Date" defaultFocusedValue="2026-12-06" disabled />);
    expect(html).toContain('data-disabled');
    expect(html).not.toContain('tabindex="0"');
  });
});
