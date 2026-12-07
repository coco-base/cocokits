// @vitest-environment node
import { createSSRApp, h, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { view } from '../../internal/tests/mount-helpers';
import { DateFieldRoot } from '../index';

/** The server markup without the comments that mark slot fragments. */
async function markup(ui: () => VNode): Promise<string> {
  return (await renderToString(createSSRApp(view(ui)))).replace(/<!--[\s\S]*?-->/g, '');
}

const segmentTexts = (html: string): string[] =>
  [...html.matchAll(/<span[^>]*class="cck-date-field__segment"[^>]*>([^<]*)<\/span>/g)].map((match) => match[1]);

describe('DateField on the server', () => {
  it('has no window or document, so the import and render prove no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
    expect(DateFieldRoot).toBeDefined();
  });

  it('renders the segments of the value in the order of the locale', async () => {
    const html = await markup(() =>
      h(DateFieldRoot, { 'aria-label': 'Day', locale: 'de-DE', defaultValue: '2026-12-05' }),
    );
    expect(html).toContain('class="cck-date-field"');
    expect(html).toContain('role="group"');
    expect(segmentTexts(html)).toEqual(['5', '.', '12', '.', '2026']);
    expect(html).toContain('aria-valuetext="12, Dezember"');
  });

  it('renders the label texts of an empty field and the hidden input', async () => {
    const html = await markup(() => h(DateFieldRoot, { 'aria-label': 'Day', locale: 'en-US', name: 'day' }));
    expect(segmentTexts(html)).toEqual(['mm', '/', 'dd', '/', 'yyyy']);
    expect(html).toMatch(/ data-placeholder[ =>]/);
    const input = /<input[^>]*>/.exec(html)?.[0] ?? '';
    expect(input).toContain('name="day"');
    expect(input).toContain('aria-hidden="true"');
  });

  it('renders a Persian field with Persian digits and unit names from the locale', async () => {
    const html = await markup(() =>
      h(DateFieldRoot, { 'aria-label': 'Day', locale: 'fa-IR', defaultValue: '2026-12-05' }),
    );
    expect(segmentTexts(html)).toContain('۱۴۰۵');
    expect(html).not.toContain('aria-label="year, Day"');
  });

  it('renders the facts as data attributes on the root', async () => {
    const html = await markup(() =>
      h(DateFieldRoot, { 'aria-label': 'Day', defaultValue: '2026-12-05', disabled: true, required: true }),
    );
    const root = /<div[^>]*class="cck-date-field"[^>]*>/.exec(html)?.[0] ?? '';
    for (const fact of ['data-disabled', 'data-required', 'data-filled']) expect(root).toContain(fact);
  });

  it('gives the field the control id inside a FormField', async () => {
    const html = await markup(() =>
      h(FormField, { id: 'birth' }, { label: () => h(Label, null, () => 'Birthday'), default: () => h(DateFieldRoot) }),
    );
    expect(html).toContain('id="birth-control"');
    expect(html).toContain('id="birth-control-month"');
  });
});
