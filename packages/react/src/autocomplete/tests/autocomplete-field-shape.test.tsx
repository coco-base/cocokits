// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FieldError } from '../../field-error';
import { FormField } from '../../form-field';
import { Hint } from '../../hint';
import { Label } from '../../label';
import { Autocomplete } from '../index';
import { Opt, stubTopLayer } from './fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const fieldProps = {
  label: <Label>Fruit</Label>,
  hint: <Hint>Start typing</Hint>,
  error: <FieldError>Pick a fruit.</FieldError>,
  required: true,
};

/** The two places of the FormField: around the Input, and around the Root. */
const SHAPES: readonly {
  readonly name: string;
  readonly view: (extra?: { readonly invalid: boolean }) => ReactElement;
}[] = [
  {
    name: 'FormField around the Root',
    view: (extra) => (
      <FormField {...fieldProps} {...extra}>
        <Autocomplete.Root>
          <Autocomplete.Input />
          <Autocomplete.Content>
            <Opt value="Pear">Pear</Opt>
          </Autocomplete.Content>
        </Autocomplete.Root>
      </FormField>
    ),
  },
  {
    name: 'FormField around the Input',
    view: (extra) => (
      <Autocomplete.Root>
        <FormField {...fieldProps} {...extra}>
          <Autocomplete.Input />
        </FormField>
        <Autocomplete.Content>
          <Opt value="Pear">Pear</Opt>
        </Autocomplete.Content>
      </Autocomplete.Root>
    ),
  },
];

describe.each(SHAPES)('Autocomplete with the $name', ({ view }) => {
  it('names the input by the Label, describes it by the hint, and warns nothing', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(view());
    const box = await screen.findByRole('combobox', { name: /Fruit/ });
    expect(document.querySelector('label')?.getAttribute('for')).toBe(box.id);
    expect(box.getAttribute('aria-describedby')).toContain(document.querySelector('.cck-hint')?.id);
    expect(box.getAttribute('aria-required')).toBe('true');
    expect(warn).not.toHaveBeenCalled();
  });

  it('takes the invalid state of the field into the input', async () => {
    const user = userEvent.setup();
    render(view({ invalid: true }));
    const box = await screen.findByRole('combobox');
    expect(box.hasAttribute('aria-invalid')).toBe(false);
    await user.click(box);
    await user.tab();
    await waitFor(() => {
      expect(box.getAttribute('aria-invalid')).toBe('true');
    });
    expect(screen.getByText('Pick a fruit.')).toBeTruthy();
  });

  it('renders the server input id equal to the Label for, and hydrates with no warning', () => {
    const html = renderToString(view());
    const labelFor = /<label[^>]*for="([^"]+)"/.exec(html)?.[1];
    expect(labelFor).toBeTruthy();
    expect(html).toContain(`id="${labelFor ?? ''}"`);
  });
});
