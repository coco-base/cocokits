// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/vue';
import { renderToString } from 'vue/server-renderer';
import { createSSRApp, h, type Component, type VNode } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { Label } from '@cocokits/vue/label';
import {
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteItemText,
  AutocompleteRoot,
  ChipList,
  FormField,
} from '../src/index';
import { themed } from './helpers';

afterEach(cleanup);

const Root = AutocompleteRoot as Component;
const Item = AutocompleteItem as Component;
const List = ChipList as Component;

const hosted = (list: Record<string, unknown> = {}, invalid = false): VNode =>
  h(
    FormField,
    { size: 'lg', invalid },
    {
      label: () => h(Label, null, () => 'Fruits'),
      default: () =>
        h(Root, null, () => [
          h(List, list),
          h(AutocompleteContent, null, () =>
            h(Item, { value: 'Apple' }, () => h(AutocompleteItemText, null, () => 'Apple')),
          ),
        ]),
    },
  );

const dataAttributes = (element: Element): string[] =>
  element
    .getAttributeNames()
    .filter((name) => name.startsWith('data-'))
    .sort();

describe('theme chip list that hosts an autocomplete', () => {
  it.each<[string, Record<string, unknown>, boolean]>([
    ['enabled', {}, false],
    ['disabled', { disabled: true }, false],
    ['read-only', { readonly: true }, false],
    ['required', { required: true }, false],
    ['invalid', {}, true],
  ])('gives the %s text box only data-state and data-multiple', (_state, list, invalid) => {
    render(themed(() => hosted(list, invalid)));
    const input = screen.getByRole('combobox');
    expect(dataAttributes(input)).toEqual(['data-multiple', 'data-state']);
    expect(input.classList.contains('cck-autocomplete__input')).toBe(true);
  });

  it('puts no theme attribute on the text box in the server markup', async () => {
    const server = document.createElement('div');
    server.innerHTML = await renderToString(createSSRApp(themed(() => hosted())));
    const input = server.querySelector('input[role="combobox"]');
    expect(input && dataAttributes(input)).toEqual(['data-multiple', 'data-state']);
  });

  it('keeps data-size on a standalone Autocomplete input', () => {
    render(
      themed(() =>
        h(FormField, { size: 'lg' }, () => h(Root, null, () => h(AutocompleteInput, { 'aria-label': 'Fruit' }))),
      ),
    );
    expect(screen.getByRole('combobox').getAttribute('data-size')).toBe('lg');
  });
});
