import { signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckDialogImports } from '@cocokits/angular/dialog';
import { CckDatePickerImports, type DatePickerOpenChangeDetails, type DatePickerOpenChangeReason } from '../index';
import { content, dayButton, frames, must, root, stubOverlayApis, trigger } from './fixtures';

const imports = [...CckDatePickerImports, ...CckDialogImports];

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe.each([
  { tag: 'cck-date-picker', days: ['2026-12-10'] },
  { tag: 'cck-date-range-picker', days: ['2026-12-10', '2026-12-12'] },
])('$tag: a refused close', ({ tag, days }) => {
  /** Opens the popup and forgets the report of the open. `refuse` lists the reasons the predicate refuses. */
  const setup = async (attrs: string, refuse: readonly DatePickerOpenChangeReason[] = []) => {
    const [isOpen, locked] = [signal(false), signal(false)];
    const [onOpened, onChange] = [vi.fn(), vi.fn()];
    const mayClose = vi.fn((details: DatePickerOpenChangeDetails) => !refuse.includes(details.reason));
    const { fixture } = await render(
      `<${tag} aria-label="Visit" locale="en-US" defaultFocusedValue="2026-12-05" [opened]="isOpen()"
        [readonly]="locked()" (openedChange)="onOpened($event)" (valueChangeDetails)="onChange($event)" ${attrs} />
       <p>page</p>`,
      { imports, componentProperties: { isOpen, locked, onOpened, onChange, mayClose } },
    );
    const user = userEvent.setup();
    const show = async (): Promise<void> => {
      await fixture.whenStable();
      await frames();
    };
    const pick = async (): Promise<void> => {
      for (const day of days) await user.click(dayButton(day));
      await frames();
    };
    return { isOpen, locked, onOpened, onChange, mayClose, user, show, pick };
  };
  const openByUser = async ({ user, onOpened }: Awaited<ReturnType<typeof setup>>): Promise<void> => {
    await user.click(trigger());
    await frames();
    onOpened.mockClear();
  };

  it('disableClose keeps the popup open on Escape', async () => {
    const view = await setup('disableClose');
    await openByUser(view);
    const focused = document.activeElement;
    await view.user.keyboard('{Escape}');
    await frames();
    expect(content()).not.toBeNull();
    expect(document.activeElement).toBe(focused);
    expect(view.onOpened).not.toHaveBeenCalled();
  });

  it('disableClose keeps the popup open on a press outside', async () => {
    const view = await setup('disableClose');
    await openByUser(view);
    await view.user.click(screen.getByText('page'));
    await frames();
    expect(content()).not.toBeNull();
    expect(view.onOpened).not.toHaveBeenCalled();
  });

  it('a pick closes the popup with disableClose', async () => {
    const view = await setup('disableClose');
    await openByUser(view);
    await view.pick();
    expect(content()).toBeNull();
    expect(view.onOpened.mock.calls).toEqual([[false]]);
  });

  it('disableClose comes before closePredicate', async () => {
    const view = await setup('disableClose [closePredicate]="mayClose"');
    await openByUser(view);
    await view.user.keyboard('{Escape}');
    await frames();
    expect(view.mayClose).not.toHaveBeenCalled();
  });

  it('closePredicate refuses Escape, and the Dialog around stays open too', async () => {
    const mayClose = vi.fn().mockReturnValueOnce(false).mockReturnValue(true);
    await render(
      `<button [cckDialogTriggerFor]="dialog" [modal]="false">Order</button>
       <ng-template #dialog><dialog cckDialogContent aria-label="Order">
         <${tag} aria-label="Visit" locale="en-US" [closePredicate]="mayClose" />
       </dialog></ng-template>`,
      { imports, componentProperties: { mayClose } },
    );
    const user = userEvent.setup();
    await user.click(screen.getByText('Order'));
    await frames();
    // jsdom does not show a dialog, so its content has no role.
    await user.click(must(root().querySelector('button')));
    await frames();
    const shown = async (): Promise<unknown> => {
      await user.keyboard('{Escape}');
      await frames();
      return { popup: content() !== null, dialog: document.querySelector('dialog') !== null };
    };
    expect(await shown()).toEqual({ popup: true, dialog: true });
    expect(mayClose).toHaveBeenCalledTimes(1);
    expect(await shown()).toEqual({ popup: false, dialog: true });
    expect(await shown()).toEqual({ popup: false, dialog: false });
  });

  it('closePredicate refuses the close of a pick, and the value is written and reported', async () => {
    const view = await setup('[closePredicate]="mayClose"', ['select']);
    await openByUser(view);
    await view.pick();
    expect(content()).not.toBeNull();
    expect(root().hasAttribute('data-filled')).toBe(true);
    expect(view.onChange).toHaveBeenCalledTimes(1);
    expect(view.onOpened).not.toHaveBeenCalled();
  });

  it('closePredicate is asked once for each attempt, with the reason and the event', async () => {
    const view = await setup('[closePredicate]="mayClose"', ['escape', 'outside-press', 'select']);
    await openByUser(view);
    expect(view.mayClose).not.toHaveBeenCalled();
    await view.user.keyboard('{Escape}');
    await view.user.click(screen.getByText('page'));
    await view.pick();
    const asked = view.mayClose.mock.calls.map(([{ reason, event }]) => [reason, event instanceof Event]);
    expect(asked).toEqual([
      ['escape', true],
      ['outside-press', true],
      ['select', true],
    ]);
  });

  it('a pick with closeOnSelect off does not ask', async () => {
    const view = await setup('[closePredicate]="mayClose" [closeOnSelect]="false"');
    await openByUser(view);
    await view.pick();
    expect(view.mayClose).not.toHaveBeenCalled();
    expect(content()).not.toBeNull();
  });

  it('opened set to false and a lock close without asking', async () => {
    const view = await setup('disableClose [closePredicate]="mayClose"', ['select']);
    view.isOpen.set(true);
    await view.show();
    expect(content()).not.toBeNull();
    view.isOpen.set(false);
    await view.show();
    expect(content()).toBeNull();
    view.isOpen.set(true);
    await view.show();
    expect(content()).not.toBeNull();
    view.locked.set(true);
    await view.show();
    expect(content()).toBeNull();
    expect(view.mayClose).not.toHaveBeenCalled();
    // Only the close by the lock is reported.
    expect(view.onOpened.mock.calls).toEqual([[false]]);
  });
});
