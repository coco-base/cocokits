// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { type ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { Label } from '@cocokits/react/label';
import { Autocomplete, ChipList, FormField, type ChipListProps } from '../src/index';
import { html, themed } from './helpers';

afterEach(cleanup);

const hosted = (list: Partial<ChipListProps> = {}, invalid = false): ReactElement => (
  <FormField size="lg" invalid={invalid} label={<Label>Fruits</Label>}>
    <Autocomplete.Root>
      <ChipList {...list} />
      <Autocomplete.Content>
        <Autocomplete.Item value="Apple">
          <Autocomplete.ItemText>Apple</Autocomplete.ItemText>
        </Autocomplete.Item>
      </Autocomplete.Content>
    </Autocomplete.Root>
  </FormField>
);

const dataAttributes = (element: Element): string[] =>
  element
    .getAttributeNames()
    .filter((name) => name.startsWith('data-'))
    .sort();

describe('theme chip list that hosts an autocomplete', () => {
  it.each<[string, Partial<ChipListProps>, boolean]>([
    ['enabled', {}, false],
    ['disabled', { disabled: true }, false],
    ['read-only', { readOnly: true }, false],
    ['required', { required: true }, false],
    ['invalid', {}, true],
  ])('gives the %s text box only data-state and data-multiple', (_state, list, invalid) => {
    render(themed(hosted(list, invalid)));
    expect(dataAttributes(screen.getByRole('combobox'))).toEqual(['data-multiple', 'data-state']);
  });

  it('puts no theme attribute on the text box in the server markup', () => {
    const server = document.createElement('div');
    server.innerHTML = html(hosted());
    const input = server.querySelector('input[role="combobox"]');
    expect(input && dataAttributes(input)).toEqual(['data-multiple', 'data-state']);
  });

  it('keeps data-size on a standalone Autocomplete input', () => {
    render(
      themed(
        <FormField size="lg">
          <Autocomplete.Root>
            <Autocomplete.Input aria-label="Fruit" />
          </Autocomplete.Root>
        </FormField>,
      ),
    );
    expect(screen.getByRole('combobox').getAttribute('data-size')).toBe('lg');
  });
});
