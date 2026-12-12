// @vitest-environment node
import { createSSRApp, h, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { view } from '../../internal/tests/mount-helpers';
import { DatePickerRoot, DateRangePickerRoot } from '../index';

/** The server markup without the comments that mark slot fragments. */
async function markup(ui: () => VNode): Promise<string> {
  return (await renderToString(createSSRApp(view(ui)))).replace(/<!--[\s\S]*?-->/g, '');
}

const segmentTexts = (html: string): string[] =>
  [...html.matchAll(/<span[^>]*class="cck-date-picker__segment"[^>]*>([^<]*)<\/span>/g)].map((match) => match[1]);

describe('DatePicker on the server', () => {
  it('has no window or document, so the import and render prove no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders the root, the field, the trigger and the hidden input, and no content', async () => {
    const html = await markup(() =>
      h(DatePickerRoot, { 'aria-label': 'Visit', locale: 'en-US', defaultValue: '2026-12-05', name: 'v' }),
    );
    expect(html).toContain('class="cck-date-picker"');
    expect(html).toContain('data-state="closed"');
    expect(segmentTexts(html)).toEqual(['12', '/', '5', '/', '2026']);
    expect(html).toContain('cck-date-picker__trigger');
    expect(html).toContain('aria-label="Open calendar"');
    expect(html).not.toContain('cck-date-picker__content');
    expect(html).not.toContain('role="dialog"');
    expect(/<input[^>]*name="v"[^>]*>/.test(html)).toBe(true);
  });

  it('renders the segments of the minView, with no minview attribute', async () => {
    const month = await markup(() =>
      h(DatePickerRoot, { 'aria-label': 'Expiry', locale: 'en-US', minView: 'month', defaultValue: '2026-12-05' }),
    );
    expect(segmentTexts(month)).toEqual(['12', '/', '2026']);
    expect(month).not.toContain('minview');
    const year = await markup(() =>
      h(DatePickerRoot, { 'aria-label': 'Grad', locale: 'en-US', minView: 'year', defaultValue: '2026-12-05' }),
    );
    expect(segmentTexts(year)).toEqual(['2026']);
  });

  it('renders no content with defaultOpen: the popup appears after hydration', async () => {
    const html = await markup(() => h(DatePickerRoot, { 'aria-label': 'Visit', defaultOpen: true }));
    expect(html).not.toContain('cck-date-picker__content');
  });

  it('renders a range picker with two fields, a separator and two inputs', async () => {
    const html = await markup(() =>
      h(DateRangePickerRoot, {
        'aria-label': 'Trip',
        locale: 'en-US',
        defaultValue: { start: '2026-12-05', end: '2026-12-12' },
        startName: 'from',
        endName: 'to',
      }),
    );
    expect(html).toContain('data-position="start"');
    expect(html).toContain('data-position="end"');
    expect(html).toContain('cck-date-picker__separator');
    expect(html).toContain('name="from"');
    expect(html).toContain('name="to"');
  });

  it('renders Persian segments for fa-IR and the control id inside a FormField', async () => {
    expect(
      segmentTexts(
        await markup(() => h(DatePickerRoot, { 'aria-label': 'V', locale: 'fa-IR', defaultValue: '2026-12-05' })),
      ),
    ).toContain('۱۴۰۵');
    const html = await markup(() =>
      h(FormField, { id: 'visit' }, { label: () => h(Label, null, () => 'Visit'), default: () => h(DatePickerRoot) }),
    );
    expect(html).toContain('id="visit-control"');
  });
});
