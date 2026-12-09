// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { NumberField } from '../index';
import { Field } from './fixtures';

const cases: readonly [string, ReactElement][] = [
  ['null', <Field />],
  ['a plain number', <Field defaultValue={1234.5} min={0} max={9999} />],
  ['a EUR price', <Field defaultValue={1234.5} name="p" formatOptions={{ style: 'currency', currency: 'EUR' }} />],
  ['a fa-IR number', <Field defaultValue={12} locale="fa-IR" />],
  ['required and empty', <Field name="q" required />],
  ['disabled', <Field defaultValue={3} disabled />],
  [
    'in a field',
    <FormField id="f" label={<Label>Quantity</Label>}>
      <NumberField.Root defaultValue={2}>
        <NumberField.Input />
        <NumberField.Increment />
      </NumberField.Root>
    </FormField>,
  ],
];

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('NumberField hydration', () => {
  it.each(cases)('hydrates the server HTML without a mismatch: %s', (_name, ui) => {
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = renderToString(<StrictMode>{ui}</StrictMode>);
    // The field root shows the facts of its control after mount, so the field is compared on its own.
    const group = (): string | undefined => host.querySelector('.cck-number-field')?.outerHTML;
    const before = group();
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<StrictMode>{ui}</StrictMode>, { container: host, hydrate: true });
    expect(error.mock.calls).toEqual([]);
    expect(group()).toBe(before);
    expect(before).toBeDefined();
  });
});
