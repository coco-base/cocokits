// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Autocomplete } from '../../autocomplete';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { ChipList } from '../index';

describe('Chip list with suggestions on the server', () => {
  it('renders a closed combobox text box with the facts of the list and no aria-controls (23)', () => {
    const html = renderToString(
      <Autocomplete.Root>
        <FormField id="f" label={<Label>Fruits</Label>}>
          <ChipList defaultValue={['Apple']} required />
        </FormField>
        <Autocomplete.Content>
          <Autocomplete.Item value="Apple">Apple</Autocomplete.Item>
        </Autocomplete.Content>
      </Autocomplete.Root>,
    );
    const input = /<input[^>]*class="[^"]*cck-chip-list__input[^"]*"[^>]*>/.exec(html)?.[0] ?? '';
    expect(input).toContain('role="combobox"');
    expect(input).toContain('aria-expanded="false"');
    expect(input).toContain('id="f-control"');
    expect(input).toContain('aria-required="true"');
    expect(input).toContain('cck-autocomplete__input');
    expect(input).not.toContain('aria-controls');
    expect(html).not.toContain('role="listbox"');
  });
});
