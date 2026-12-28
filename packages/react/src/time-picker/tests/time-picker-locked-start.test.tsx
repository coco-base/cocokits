// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { nextTask, strict } from '../../internal/tests/choice-fixtures';
import type { TimePickerRootProps } from '../index';
import { activeText, Picker, stubTopLayer } from './fixtures';
import { at } from './harness';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

type Lock = 'own disabled' | 'own readOnly' | 'a disabled FormField' | 'a disabled fieldset' | 'no option';

const locks: readonly Lock[] = [
  'own disabled',
  'own readOnly',
  'a disabled FormField',
  'a disabled fieldset',
  'no option',
];
const starts: readonly { readonly value: Date | null; readonly active: string }[] = [
  { value: at(10, 0), active: '10:00 AM' },
  { value: null, active: '9:00 AM' },
];

describe('a TimePicker that starts locked with open', () => {
  const list = (): HTMLElement | null => screen.queryByRole('listbox');

  it.each(locks.flatMap((lock) => starts.map((start) => ({ ...start, lock }))))(
    'shows no list with $lock, and opens it on $active when the lock ends, without a report',
    async ({ lock, value, active }) => {
      // An empty list of options logs that the picker has nothing to choose from.
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const onOpenChange = vi.fn();
      const view = (locked: boolean): ReactElement => {
        const own: Partial<TimePickerRootProps> = {
          disabled: lock === 'own disabled' && locked,
          readOnly: lock === 'own readOnly' && locked,
          options: lock === 'no option' && locked ? [] : undefined,
        };
        return strict(
          <fieldset disabled={lock === 'a disabled fieldset' && locked}>
            <FormField disabled={lock === 'a disabled FormField' && locked}>
              <Picker open min="09:00" max="11:00" defaultValue={value} onOpenChange={onOpenChange} {...own} />
            </FormField>
          </fieldset>,
        );
      };
      const { rerender } = render(view(true));
      // The picker hears of its fieldset from a mutation observer.
      await act(nextTask);
      expect(list()).toBeNull();
      expect(activeText()).toBeUndefined();
      rerender(view(false));
      await act(nextTask);
      expect(list()).not.toBeNull();
      expect(activeText()).toBe(active);
      expect(onOpenChange).not.toHaveBeenCalled();
    },
  );
});
