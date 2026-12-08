// @vitest-environment node
import '@angular/compiler';
import { Component } from '@angular/core';
import { CckAutocompleteImports } from '@cocokits/angular/autocomplete';
import { describe, expect, it } from 'vitest';
import { CckAutocompleteContentTheme, CckAutocompleteTheme } from '../src/index';
import { renderThemedApp } from './ssr-helpers';

@Component({
  selector: 'app-root',
  imports: [CckAutocompleteImports, CckAutocompleteTheme, CckAutocompleteContentTheme],
  template: `<input [cckAutocomplete]="auto" aria-label="Fruit" size="lg" [value]="'Apple'" />
    <button [cckAutocompleteClearFor]="auto"></button>
    <cck-autocomplete #auto="cckAutocomplete" indicator="checkbox">
      <cck-autocomplete-option [value]="fruit">Apple</cck-autocomplete-option>
    </cck-autocomplete>`,
})
class Root {
  protected readonly fruit = 'Apple';
}

describe('theme autocomplete on the server', () => {
  it('has no window access and renders the size on the input and the clear button', async () => {
    expect(typeof window).toBe('undefined');
    const html = await renderThemedApp(Root, true);
    const input = /<input[^>]*>/.exec(html)?.[0] ?? '';
    expect(input).toContain('data-size="lg"');
    expect(input).toContain('cck-autocomplete__input');
    expect(html).toContain('cck-autocomplete__clear');
    expect(html).not.toContain('role="listbox"');
    expect(html).not.toContain('data-indicator');
  });

  it('renders no theme attribute without a provider', async () => {
    const html = await renderThemedApp(Root, false);
    expect(/<input[^>]*>/.exec(html)?.[0] ?? '').not.toContain('data-size');
  });
});
