// @vitest-environment node
import { createSSRApp, h, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { view } from '../../internal/tests/mount-helpers';
import { CalendarRoot, RangeCalendarRoot } from '../index';

/** The server markup without the comments that mark slot fragments. */
async function markup(ui: () => VNode): Promise<string> {
  return (await renderToString(createSSRApp(view(ui)))).replace(/<!--[\s\S]*?-->/g, '');
}

describe('Calendar on the server', () => {
  it('has no window or document, so the import and render prove no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
    expect(CalendarRoot).toBeDefined();
  });

  it('renders the month of the start date with its roles and one tab stop', async () => {
    const html = await markup(() => h(CalendarRoot, { 'aria-label': 'Date', defaultFocusedValue: '2026-12-06' }));
    expect(html).toContain('class="cck-calendar"');
    expect(html).toContain('role="group"');
    expect(html).toContain('>December 2026</span>');
    expect(html.match(/role="gridcell"/g)).toHaveLength(35);
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
    expect(html).toContain('aria-live="polite"');
  });

  it('renders data-range on the root of a Range calendar only', async () => {
    expect(await markup(() => h(RangeCalendarRoot, { 'aria-label': 'Trip' }))).toMatch(/<div[^>]*\sdata-range[\s>]/);
    expect(await markup(() => h(CalendarRoot, { 'aria-label': 'Date' }))).not.toContain('data-range');
  });

  it('marks no day as today before mount', async () => {
    const html = await markup(() => h(CalendarRoot, { 'aria-label': 'Date', defaultFocusedValue: '2026-12-06' }));
    expect(html).not.toContain('data-today');
    expect(html).not.toContain('aria-current');
  });

  it('renders the selected day and the range of the value', async () => {
    const single = await markup(() => h(CalendarRoot, { 'aria-label': 'Date', defaultValue: '2026-12-09' }));
    expect(single.match(/data-selected/g)).toHaveLength(1);
    const range = await markup(() =>
      h(RangeCalendarRoot, { 'aria-label': 'Trip', defaultValue: { start: '2026-12-08', end: '2026-12-10' } }),
    );
    expect(range.match(/data-selected/g)).toHaveLength(3);
    expect(range).toContain('aria-multiselectable="true"');
  });

  it('renders a disabled calendar with the native disabled buttons and no tab stop', async () => {
    const html = await markup(() =>
      h(CalendarRoot, { 'aria-label': 'Date', defaultFocusedValue: '2026-12-06', disabled: true }),
    );
    expect(html).toContain('data-disabled');
    expect(html).toMatch(/<button[^>]* disabled/);
    expect(html).not.toContain('tabindex="0"');
  });

  it.each([
    ['Calendar', (props: Record<string, unknown>): VNode => h(CalendarRoot, props)],
    ['Range calendar', (props: Record<string, unknown>): VNode => h(RangeCalendarRoot, props)],
  ])('renders a %s with autoFocus and writes no attribute for it', async (_name, make) => {
    const start = { 'aria-label': 'Date', defaultFocusedValue: '2026-12-06' };
    expect(await markup(() => make({ ...start, autoFocus: true }))).toBe(await markup(() => make(start)));
  });
});

describe('Calendar minView on the server', () => {
  it('renders the minView view', async () => {
    const html = await markup(() =>
      h(CalendarRoot, { 'aria-label': 'Month', defaultFocusedValue: '2026-12-06', minView: 'month' }),
    );
    expect(html).toContain('data-view="month"');
    expect(html).not.toContain('minview');
  });
});
