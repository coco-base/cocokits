// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, type VNode } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FieldError } from '../../field-error';
import { FormField } from '../../form-field';
import { Hint } from '../../hint';
import { mountView } from '../../internal/tests/mount-helpers';
import { Label } from '../../label';
import { Toggle } from '../../toggle';
import { ToggleGroup } from '../index';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const sizes = (props: Record<string, unknown> = {}): VNode =>
  h(ToggleGroup, props, () => [h(Toggle, { value: 's' }, () => 'S'), h(Toggle, { value: 'm' }, () => 'M')]);

const inField = (fieldProps: Record<string, unknown>, groupProps: Record<string, unknown> = {}): (() => VNode) => {
  return () =>
    h(
      FormField,
      { id: 'f', ...fieldProps },
      {
        label: () => h(Label, null, () => 'Size'),
        default: () => sizes(groupProps),
        hint: () => h(Hint, null, () => 'Pick one.'),
        error: () => h(FieldError, null, () => 'Size is required.'),
      },
    );
};

const group = (): HTMLElement => screen.getByRole('radiogroup');

describe('ToggleGroup in a FormField', () => {
  it('is named by the Label through aria-labelledby and described by the hint', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mountView(inField({}));
    await nextTick();
    const label = screen.getByText('Size');
    expect(label.hasAttribute('for')).toBe(false);
    expect(group().getAttribute('aria-labelledby')).toBe(label.id);
    expect(group().id).toBe('f-control');
    expect(group().getAttribute('aria-describedby')).toContain(screen.getByText('Pick one.').id);
    expect(screen.getByRole('radiogroup', { name: 'Size' })).toBe(group());
    expect(warn).not.toHaveBeenCalled();
  });

  it('takes the disabled and required facts of the field', async () => {
    mountView(inField({ disabled: true, required: true }));
    await nextTick();
    expect(group().getAttribute('aria-disabled')).toBe('true');
    expect(group().getAttribute('aria-required')).toBe('true');
    for (const item of document.querySelectorAll<HTMLButtonElement>('.cck-toggle')) expect(item.disabled).toBe(true);
  });

  it('shows the invalid state of the field only after the user left or submitted', async () => {
    mountView(() => [inField({ invalid: true })(), h('button', 'after')]);
    await nextTick();
    expect(group().hasAttribute('data-invalid')).toBe(false);
    document.querySelector<HTMLElement>('.cck-toggle')?.focus();
    await userEvent.tab();
    await nextTick();
    expect(group().getAttribute('aria-invalid')).toBe('true');
  });

  it('keeps an aria-label of the author over the Label', async () => {
    mountView(inField({}, { 'aria-label': 'Mine' }));
    await nextTick();
    expect(group().hasAttribute('aria-labelledby')).toBe(false);
    expect(group().getAttribute('aria-label')).toBe('Mine');
  });
});
