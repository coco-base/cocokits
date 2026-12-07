// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { Autocomplete } from '../src/index';
import { html } from './helpers';

describe('theme autocomplete on the server', () => {
  it('has no window or document, so the import and render prove no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders the size on the input, the text of the default value, the clear button and no list', () => {
    const markup = html(
      <Autocomplete.Root size="lg" defaultValue="Apple" indicator="checkbox">
        <Autocomplete.Input aria-label="Fruit" />
        <Autocomplete.Clear />
        <Autocomplete.Content>
          <Autocomplete.Item value="Apple">
            <Autocomplete.ItemText>Apple</Autocomplete.ItemText>
          </Autocomplete.Item>
        </Autocomplete.Content>
      </Autocomplete.Root>,
    );
    const input = /<input[^>]*>/.exec(markup)?.[0] ?? '';
    expect(input).toContain('data-size="lg"');
    expect(input).toContain('cck-autocomplete__input');
    expect(input).toContain('value="Apple"');
    expect(markup).toContain('cck-autocomplete__clear');
    expect(markup).not.toContain('role="listbox"');
    expect(markup).not.toContain('data-indicator');
  });
});
