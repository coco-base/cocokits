// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { BlurInCommit, loseFocusToPage } from '../../internal/tests/focus-fixtures';
import { Autocomplete } from '../index';
import { Fruits, input, nextTask, Opt, stubTopLayer } from './fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const list = (): Element | null => document.querySelector('.cck-autocomplete__content');
const locks = ['disabled', 'readOnly', 'a disabled fieldset'] as const;
const modes = [false, true].flatMap((multiple) =>
  [false, true].flatMap((requireSelection) => locks.map((lock) => ({ multiple, requireSelection, lock }))),
);

describe.each(modes)(
  'a lock while the user types: multiple $multiple, requireSelection $requireSelection, $lock',
  ({ multiple, requireSelection, lock }) => {
    it.each(['banana', 'zzz'])('keeps the text "%s" and the value, and reports only the close', async (text) => {
      const onValueChange = vi.fn();
      const onInputValueChange = vi.fn();
      const onOpenChange = vi.fn();
      const view = (isLocked: boolean): ReactElement => (
        <StrictMode>
          <fieldset disabled={isLocked && lock === 'a disabled fieldset'}>
            <FormField>
              <Fruits
                name="fruit"
                multiple={multiple}
                requireSelection={requireSelection}
                defaultValue={multiple ? ['Apple'] : 'Apple'}
                disabled={isLocked && lock === 'disabled'}
                readOnly={isLocked && lock === 'readOnly'}
                onValueChange={onValueChange}
                onInputValueChange={onInputValueChange}
                onOpenChange={onOpenChange}
              >
                <Opt value="Apple">Apple</Opt>
                <Opt value="Banana">Banana</Opt>
                <Autocomplete.Empty>No fruit</Autocomplete.Empty>
              </Fruits>
            </FormField>
          </fieldset>
          <BlurInCommit when={isLocked && lock === 'a disabled fieldset'} />
        </StrictMode>
      );
      const { rerender, container } = render(view(false));
      const user = userEvent.setup();
      const sent = (): (string | undefined)[] =>
        [...container.querySelectorAll<HTMLInputElement>('[name="fruit"]')].map(({ value }) => value);
      await user.clear(input());
      await user.type(input(), text);
      expect(list()).not.toBeNull();
      const value = sent();
      for (const callback of [onValueChange, onInputValueChange, onOpenChange]) callback.mockClear();

      rerender(view(true));
      await act(nextTask);
      await loseFocusToPage();
      expect(list()).toBeNull();
      expect(onOpenChange.mock.calls).toEqual([[false]]);
      rerender(view(false));
      await act(nextTask);

      expect(input().value).toBe(text);
      expect(sent()).toEqual(value);
      expect(onValueChange).not.toHaveBeenCalled();
      expect(onInputValueChange).not.toHaveBeenCalled();
      expect(onOpenChange).toHaveBeenCalledOnce();
    });
  },
);
