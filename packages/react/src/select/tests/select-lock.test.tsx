// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField, type FormFieldProps } from '../../form-field';
import type { SelectRootProps } from '../select.types';
import { Dishes, gone, nextTask, Opt, reasonsOf, stubTopLayer, trigger } from './fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

interface LockRow {
  readonly name: string;
  readonly own?: Pick<SelectRootProps, 'disabled' | 'readOnly'>;
  readonly field?: Pick<FormFieldProps, 'disabled' | 'readOnly'>;
  readonly fieldset?: boolean;
}

const LOCKS: readonly LockRow[] = [
  { name: 'read-only by itself', own: { readOnly: true } },
  { name: 'disabled by itself', own: { disabled: true } },
  { name: 'read-only by its FormField', field: { readOnly: true } },
  { name: 'disabled by its FormField', field: { disabled: true } },
  { name: 'disabled by its fieldset', fieldset: true },
];

const list = (): HTMLElement | null => screen.queryByRole('listbox');

/** A Select in a FormField and a fieldset; `lock` locks one of the three. */
function Locked({ lock, ...root }: SelectRootProps & { readonly lock: LockRow | null }): ReactElement {
  return (
    <StrictMode>
      <fieldset disabled={lock?.fieldset ?? false}>
        <FormField {...lock?.field}>
          <Dishes {...root} {...lock?.own}>
            <Opt value="Cake">Cake</Opt>
            <Opt value="Steak">Steak</Opt>
          </Dishes>
        </FormField>
      </fieldset>
    </StrictMode>
  );
}

/** Renders {@link Locked}; the returned function sets the lock and waits for the fieldset report. */
async function mountLocked(
  root: SelectRootProps = {},
  initial: LockRow | null = null,
): Promise<(lock: LockRow | null) => Promise<void>> {
  const { rerender } = render(<Locked {...root} lock={initial} />);
  await act(nextTask);
  return async (lock) => {
    rerender(<Locked {...root} lock={lock} />);
    await act(nextTask);
  };
}

describe.each(LOCKS)('Select after a close by a lock: $name', (lock) => {
  it('stays closed when the lock goes away, reports nothing, and reports the next opening once', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const set = await mountLocked({ onOpenChange });
    await user.click(trigger());
    expect(list()).not.toBeNull();
    onOpenChange.mockClear();
    await set(lock);
    await gone();
    await set(null);
    expect(list()).toBeNull();
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(onOpenChange).not.toHaveBeenCalled();
    await user.click(trigger());
    expect(list()).not.toBeNull();
    expect(reasonsOf(onOpenChange)).toEqual([[true, 'trigger']]);
  });

  it('opens again for a controlled open that still says true, without a report', async () => {
    const onOpenChange = vi.fn();
    const set = await mountLocked({ open: true, onOpenChange });
    expect(list()).not.toBeNull();
    await set(lock);
    await gone();
    await set(null);
    expect(list()).not.toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('stays closed after the user opened it over a false open of the parent', async () => {
    const user = userEvent.setup();
    const set = await mountLocked({ open: false });
    await user.click(trigger());
    expect(list()).not.toBeNull();
    await set(lock);
    await gone();
    await set(null);
    expect(list()).toBeNull();
  });

  it('shows nothing for defaultOpen and reports nothing, also after the lock goes away', async () => {
    const onOpenChange = vi.fn();
    const set = await mountLocked({ defaultOpen: true, onOpenChange }, lock);
    expect(list()).toBeNull();
    await set(null);
    expect(list()).toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
