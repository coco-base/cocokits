// @vitest-environment node
import { createSSRApp, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { view } from '../../internal/tests/mount-helpers';
import { NumberFieldRoot } from '../index';
import { inField, numberField } from './fixtures';

/** The server markup without the comments that mark slot fragments. */
async function markup(ui: () => VNode): Promise<string> {
  return (await renderToString(createSSRApp(view(ui)))).replace(/<!--[\s\S]*?-->/g, '');
}

describe('NumberField on the server', () => {
  it('imports in plain Node without window or document', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
    expect(NumberFieldRoot).toBeDefined();
  });

  it('renders null, a plain number, a EUR price and fa-IR digits', async () => {
    expect(await markup(() => numberField())).not.toContain('value="');
    expect(await markup(() => numberField({ defaultValue: 5 }))).toContain('value="5"');
    const price = await markup(() =>
      numberField({ defaultValue: 1234.5, locale: 'de-DE', formatOptions: { style: 'currency', currency: 'EUR' } }),
    );
    expect(price).toContain('aria-valuetext="1.234,50\u00a0€"');
    expect(await markup(() => numberField({ defaultValue: 12, locale: 'fa-IR' }))).toContain('value="۱۲"');
  });

  it('renders the group, the spinbutton attributes, the buttons and the hidden input', async () => {
    const html = await markup(() =>
      numberField({
        defaultValue: 3,
        min: 1,
        max: 9,
        name: 'q',
        required: true,
        formatOptions: { maximumFractionDigits: 0 },
      }),
    );
    expect(html).toContain('class="cck-number-field"');
    expect(html).toContain('role="group"');
    expect(html).toContain('role="spinbutton"');
    expect(html).toContain('aria-valuenow="3"');
    expect(html).toContain('aria-valuemin="1"');
    expect(html).toContain('inputmode="numeric"');
    expect(html.match(/<button/g)).toHaveLength(2);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('name="q"');
  });

  it('resolves every IDREF of a field in the server HTML', async () => {
    const html = await markup(() => inField({}, { defaultValue: 2 }));
    expect(html).toContain('id="f-control"');
    expect(html).toContain('for="f-control"');
    const ids = [...html.matchAll(/aria-describedby="([^"]+)"/g)].flatMap((match) => match[1].split(' '));
    for (const idref of ids) expect(html, idref).toContain(`id="${idref}"`);
  });
});
