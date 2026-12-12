// @vitest-environment node
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { AutocompleteContent, AutocompleteItem, AutocompleteRoot } from '../../autocomplete';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { view } from '../../internal/tests/mount-helpers';
import { ChipList } from '../index';

describe('Chip list with suggestions on the server', () => {
  it('renders a closed combobox text box with the facts of the list and no aria-controls (23)', async () => {
    const app = createSSRApp(
      view(() =>
        h(AutocompleteRoot as never, null, () => [
          h(
            FormField,
            { id: 'f' },
            {
              label: () => h(Label, null, () => 'Fruits'),
              default: () => h(ChipList, { defaultValue: ['Apple'], required: true }),
            },
          ),
          h(AutocompleteContent, null, () => h(AutocompleteItem as never, { value: 'Apple' }, () => 'Apple')),
        ]),
      ),
    );
    const html = (await renderToString(app)).replace(/<!--[\s\S]*?-->/g, '');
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
