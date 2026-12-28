import { signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckTimePickerImports } from '../index';
import { activeText, root, stubOverlay } from './fixtures';
import { at } from './harness';

beforeEach(() => {
  stubOverlay();
});
afterEach(() => {
  vi.restoreAllMocks();
});

const locks = [
  { lock: 'own disabled', picker: '[disabled]="locked()"' },
  { lock: 'own readonly', picker: '[readonly]="locked()"' },
  { lock: 'a disabled FormField', field: '[disabled]="locked()"' },
  { lock: 'a disabled fieldset', fieldset: '[disabled]="locked()"' },
  { lock: 'no option', picker: '[options]="locked() ? [] : undefined"' },
];
const starts = [
  { value: at(10, 0), active: '10:00 AM' },
  { value: null, active: '9:00 AM' },
];

describe('a Time picker that starts locked with opened', () => {
  it.each(locks.flatMap((lock) => starts.map((start) => ({ picker: '', field: '', fieldset: '', ...lock, ...start }))))(
    'shows no list with $lock; after the lock, `opened` opens it on $active once it was false, without a report',
    async ({ picker, field, fieldset, value, active }) => {
      // An empty list of options logs that the picker has nothing to choose from.
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const [locked, isOpen] = [signal(true), signal(true)];
      const onOpened = vi.fn();
      const { fixture } = await render(
        `<fieldset ${fieldset}><cck-form-field ${field}>
          <cck-time-picker aria-label="Start" locale="en-US" min="09:00" max="11:00" [value]="value"
            [(opened)]="isOpen" (openedChange)="onOpened($event)" ${picker} />
        </cck-form-field></fieldset>`,
        {
          imports: [...CckTimePickerImports, ...CckFormFieldImports],
          componentProperties: { locked, isOpen, onOpened, value },
        },
      );
      // The picker hears of its fieldset from a mutation observer.
      const settle = async (): Promise<void> => {
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
      };
      const expectClosed = (): void => {
        expect(root().dataset.state).toBe('closed');
        expect(screen.queryByRole('listbox')).toBeNull();
        expect(activeText()).toBe('');
      };
      await settle();
      expectClosed();
      locked.set(false);
      await settle();
      expectClosed();
      expect(isOpen()).toBe(true);
      isOpen.set(false);
      await settle();
      isOpen.set(true);
      await settle();
      expect(screen.queryByRole('listbox')).not.toBeNull();
      expect(activeText()).toBe(active);
      expect(onOpened).not.toHaveBeenCalled();
    },
  );
});
