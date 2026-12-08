// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, type VNode } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FieldError } from '../../field-error';
import { FormField } from '../../form-field';
import { Hint } from '../../hint';
import { Label } from '../../label';
import { mountView, pick } from '../../internal/tests/mount-helpers';
import { DateFieldRoot } from '../index';
import { group, segment, spinbuttons } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** A field with a label, a hint and an error; `own` goes on the FormField. */
function field(own: Record<string, unknown> = {}): VNode {
  return h(
    FormField,
    { id: 'birth', 'data-testid': 'field', ...own },
    {
      label: () => h(Label, null, () => 'Birthday'),
      default: () => h(DateFieldRoot, { locale: 'en-US' }),
      hint: () => h(Hint, null, () => 'Day, month and year.'),
      error: () => h(FieldError, null, () => 'Pick a date.'),
    },
  );
}

describe('DateField in a FormField', () => {
  it('names the group with the Label, which has no for', async () => {
    mountView(() => field());
    await nextTick();
    expect(screen.getByRole('group', { name: 'Birthday' })).toBe(group());
    expect(screen.getByText('Birthday').hasAttribute('for')).toBe(false);
    expect(group().id).toBe('birth-control');
    expect(segment('month').getAttribute('aria-label')).toBe('month');
    expect(segment('month').getAttribute('aria-labelledby')).toBe('birth-control-month birth-label');
  });

  it('describes the first segment by the hint, and every segment while the invalid state shows', async () => {
    const user = userEvent.setup();
    mountView(() => field({ invalid: true }));
    await nextTick();
    const [first, second] = spinbuttons() as [HTMLElement, HTMLElement];
    expect(first.getAttribute('aria-describedby')).toContain('birth-hint-1');
    expect(second.hasAttribute('aria-describedby')).toBe(false);
    await user.click(segment('month'));
    await user.tab();
    await user.tab();
    await user.tab();
    await user.tab();
    expect(second.getAttribute('aria-describedby')).toContain('birth-hint-1');
    expect(first.getAttribute('aria-invalid')).toBe('true');
  });

  it('focuses the first segment on a press on the box outside a segment', async () => {
    const user = userEvent.setup();
    mountView(() => field());
    await nextTick();
    await user.click(pick(document.body, '.cck-form-field__input-wrapper'));
    expect(document.activeElement).toBe(segment('month'));
  });

  it('keeps the focus on the segment that is pressed', async () => {
    const user = userEvent.setup();
    mountView(() => field());
    await nextTick();
    await user.click(segment('year'));
    expect(document.activeElement).toBe(segment('year'));
  });

  it('takes the facts of the field: disabled and required reach the root', async () => {
    mountView(() => field({ disabled: true, required: true }));
    await nextTick();
    expect(group().hasAttribute('data-disabled')).toBe(true);
    expect(group().hasAttribute('data-required')).toBe(true);
  });
});
