// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { Checkbox } from '../../checkbox';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { must } from '../../internal/tests/choice-helpers';
import { mountView } from '../../internal/tests/mount-helpers';
import { CheckboxGroup } from '../index';

afterEach(cleanup);

describe('CheckboxGroup required', () => {
  it.each([
    ['its own required', true, false, false],
    ['the field required', false, true, false],
    ['both', true, true, false],
    ['neither', false, false, false],
    ['its own required, one checked', true, false, true],
    ['the field required, one checked', false, true, true],
    ['neither, one checked', false, false, true],
  ])('%s', (_name, own, field, checked) => {
    mountView(() =>
      h(
        FormField,
        { id: 'f', required: field },
        {
          label: () => h(Label, null, () => 'Toppings'),
          default: () =>
            h(CheckboxGroup, { required: own, defaultValue: checked ? ['a'] : [] }, () =>
              h(Checkbox, { value: 'a' }, () => 'A'),
            ),
        },
      ),
    );
    const group = must(document.querySelector<HTMLElement>('.cck-checkbox-group'));
    const required = own || field;
    expect(group.hasAttribute('data-required')).toBe(required);
    expect(group.hasAttribute('data-invalid')).toBe(required && !checked);
    expect(group.hasAttribute('required')).toBe(false);
    expect(group.hasAttribute('aria-required')).toBe(false);
  });
});
