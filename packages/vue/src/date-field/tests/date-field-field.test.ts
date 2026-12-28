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

/** A field with a label, a hint and an error; `own` goes on the FormField, `control` on the DateField. */
function field(own: Record<string, unknown> = {}, control: Record<string, unknown> = {}): VNode {
  return h(
    FormField,
    { id: 'birth', 'data-testid': 'field', ...own },
    {
      label: () => h(Label, null, () => 'Birthday'),
      default: () => h(DateFieldRoot, { locale: 'en-US', ...control }),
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

  it('shows the focus of a read-only segment after a press on the box', async () => {
    const user = userEvent.setup();
    mountView(() => field({ readonly: true }));
    await nextTick();
    const focus = vi.spyOn(segment('month'), 'focus');
    await user.click(pick(document.body, '.cck-form-field__input-wrapper'));
    expect(document.activeElement).toBe(segment('month'));
    expect(focus.mock.calls).toEqual([[{ focusVisible: true }]]);
  });

  it.each([{ selected: false }, { selected: true }])(
    'stays in the field on a press on the box from the second segment, its text selected: $selected',
    async ({ selected }) => {
      const user = userEvent.setup();
      const events = { onFocus: vi.fn(), onBlur: vi.fn() };
      const prevented: boolean[] = [];
      const onMousedown = (event: Event): void => {
        prevented.push(event.defaultPrevented);
      };
      mountView(() => h('div', { onMousedown }, [field({}, events)]));
      await nextTick();
      segment('day').focus();
      if (selected) document.getSelection()?.selectAllChildren(segment('day'));
      await user.click(pick(document.body, '.cck-form-field__input-wrapper'));
      await nextTick();
      expect(prevented).toEqual([true]);
      expect(document.activeElement).toBe(segment('month'));
      expect(group().hasAttribute('data-touched')).toBe(false);
      expect(events.onFocus).toHaveBeenCalledTimes(1);
      expect(events.onBlur).not.toHaveBeenCalled();
      document.getSelection()?.removeAllRanges();
    },
  );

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
