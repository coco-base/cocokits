// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Autocomplete } from '../../autocomplete';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { ChipList } from '../index';

const around = (list: ReactElement): ReactElement => (
  <Autocomplete.Root>
    {list}
    <Autocomplete.Content>
      <Autocomplete.Item value="Apple">Apple</Autocomplete.Item>
    </Autocomplete.Content>
  </Autocomplete.Root>
);

const cases: readonly [string, ReactElement][] = [
  ['empty', around(<ChipList aria-label="Fruits" />)],
  ['with chips and a name', around(<ChipList aria-label="Fruits" name="t" defaultValue={['Apple', 'Pear']} />)],
  ['required and disabled', around(<ChipList aria-label="Fruits" required disabled />)],
  [
    'in a field',
    around(
      <FormField id="f" label={<Label>Fruits</Label>}>
        <ChipList defaultValue={['Apple']} />
      </FormField>,
    ),
  ],
];

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Chip list with suggestions, hydration (23)', () => {
  it.each(cases)('hydrates the server HTML without a mismatch: %s', (_name, ui) => {
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = renderToString(<StrictMode>{ui}</StrictMode>);
    const list = (): string | undefined => host.querySelector('.cck-chip-list')?.outerHTML;
    const before = list();
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<StrictMode>{ui}</StrictMode>, { container: host, hydrate: true });
    expect(error.mock.calls).toEqual([]);
    // The text box points at the Label of its field once the Label has mounted: the server cannot know it.
    expect(list()?.replace(' aria-labelledby="f-label"', '')).toBe(before);
    expect(before).toBeDefined();
  });
});
