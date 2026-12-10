// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { NumberField } from '../index';
import { Field } from './fixtures';

const inputOf = (html: string): string => /<input[^>]*class="cck-number-field__input"[^>]*>/.exec(html)?.[0] ?? '';

describe('NumberField on the server', () => {
  it('has no window or document, so the import and render prove no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders the formatted text for null, a plain number, a EUR price and a fa-IR number', () => {
    expect(inputOf(renderToString(<Field />))).toContain('value=""');
    expect(inputOf(renderToString(<Field defaultValue={1234.5} />))).toContain('value="1,234.5"');
    const price = inputOf(
      renderToString(<Field defaultValue={1234.5} formatOptions={{ style: 'currency', currency: 'EUR' }} />),
    );
    expect(price).toContain('value="€1,234.50"');
    expect(price).toContain('aria-valuetext="€1,234.50"');
    expect(inputOf(renderToString(<Field defaultValue={12} locale="fa-IR" />))).toContain('value="۱۲"');
  });

  it('renders the group, the roles, the buttons and the hidden input', () => {
    const html = renderToString(<Field defaultValue={2} name="q" min={0} max={9} required />);
    expect(html).toMatch(
      /<div[^>]*class="cck-number-field"[^>]*role="group"|<div[^>]*role="group"[^>]*class="cck-number-field"/,
    );
    const input = inputOf(html);
    expect(input).toContain('role="spinbutton"');
    expect(input).toContain('aria-valuenow="2"');
    expect(input).toContain('aria-valuemin="0"');
    expect(input).toContain('aria-required="true"');
    expect(input.toLowerCase()).toContain('inputmode="decimal"');
    expect(input).not.toContain('name=');
    expect(html).toContain('aria-label="Increase"');
    expect(html).toContain('aria-label="Decrease"');
    expect(html.match(/aria-hidden="true"[^>]*name="q"|name="q"[^>]*aria-hidden="true"/g)).toHaveLength(1);
  });

  it('renders the facts as data attributes on the root', () => {
    const html = renderToString(<Field defaultValue={1} disabled required />);
    const root = /<div[^>]*class="cck-number-field"[^>]*>/.exec(html)?.[0] ?? '';
    for (const fact of ['data-disabled', 'data-required', 'data-filled']) expect(root).toContain(fact);
  });

  it('gives the input the control id inside a field', () => {
    const html = renderToString(
      <FormField id="qty" label={<Label>Quantity</Label>}>
        <NumberField.Root>
          <NumberField.Input />
        </NumberField.Root>
      </FormField>,
    );
    expect(html).toContain('id="qty-control"');
  });
});
