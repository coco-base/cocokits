// @vitest-environment jsdom
import { act, render } from '@testing-library/react';
import { StrictMode } from 'react';
import { describe, expect, it } from 'vitest';
import { TimePicker } from '../../time-picker';
import { must } from './choice-fixtures';
import { loseFocusToPage } from './focus-fixtures';
import { closed, names, settle, setup, table } from './lock-close-fixtures';
import { stubLockEnvironment } from './lock-close-hooks';

stubLockEnvironment();

describe('a disabled element of the author in a Time picker', () => {
  it.each([
    { kind: 'button', element: <button type="button" disabled /> },
    { kind: 'input', element: <input disabled aria-label="Note" /> },
  ])('does not lock it: $kind', async ({ element }) => {
    render(
      <StrictMode>
        <TimePicker.Root defaultOpen min="09:00" max="10:00" {...names}>
          {element}
          <TimePicker.Field />
          <TimePicker.Trigger />
          <TimePicker.Content />
        </TimePicker.Root>
      </StrictMode>,
    );
    await settle();
    expect(document.querySelector('[role="listbox"]')).not.toBeNull();
  });
});

// Firefox and WebKit take the focus before the control hears of its fieldset. They never take it from a div, but
// the page can move it then.
describe.each(table.filter(({ lock, name }) => lock === 'fieldset' && !name.startsWith('Date')))(
  'the blur before the lock is known: $name',
  (row) => {
    it('reports the close once, as the close by the lock', async () => {
      const { reports, values, isShown, openByUser } = await setup(row);
      await openByUser();
      reports.length = 0;
      act(() => {
        must(document.querySelector('fieldset')).disabled = true;
      });
      await loseFocusToPage();
      await settle();
      expect(isShown()).toBe(false);
      expect(values).toEqual([]);
      expect(reports).toEqual([closed(row)]);
    });

    it('counts as the report of the lock: a later opening is answered at the end', async () => {
      const { reports, isShown, openByUser, setOpen } = await setup(row, {
        open: false,
        answer: (open, set) => {
          set(open);
        },
      });
      await openByUser();
      reports.length = 0;
      const fieldset = must(document.querySelector('fieldset'));
      act(() => {
        fieldset.disabled = true;
      });
      await loseFocusToPage();
      await settle();
      await setOpen(true);
      expect(isShown()).toBe(false);
      expect(reports).toEqual([closed(row)]);
      fieldset.disabled = false;
      await settle();
      expect(isShown()).toBe(false);
      expect(reports).toEqual([closed(row), closed(row)]);
    });
  },
);
