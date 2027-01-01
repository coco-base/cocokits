// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { useState, type ReactElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Dialog } from '../../dialog';
import { nextTask, strict } from '../../internal/tests/choice-fixtures';
import type { TimePickerRootProps } from '../index';
import { activeText, Picker, root, segment, stubTopLayer, trigger } from './fixtures';
import { at, outside } from './harness';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const list = (): HTMLElement | null => screen.queryByRole('listbox');

interface Setup {
  readonly user: UserEvent;
  /** Each request to open or close: the new state, the reason and the type of the event. */
  readonly asked: string[];
  /** The values and the chosen options, in order. */
  readonly reports: (readonly [name: string, value: Date | null])[];
}

/** Renders a picker at 10:00 with the list from 9:00 to 11:00, whose parent cancels some requests. */
function setup(
  isRefused: (open: boolean, reason: string) => boolean,
  props: Partial<TimePickerRootProps> = {},
  wrap: (ui: ReactNode) => ReactElement = (ui) => <>{ui}</>,
): Setup {
  const asked: string[] = [];
  const reports: Setup['reports'] = [];
  render(
    strict(
      wrap(
        <>
          <Picker
            min="09:00"
            max="11:00"
            defaultValue={at(10, 0)}
            onOpenChange={(open, details) => {
              asked.push(`${open ? 'open' : 'close'} ${details.reason} ${details.event?.type ?? 'none'}`);
              if (isRefused(open, details.reason)) details.cancel();
            }}
            onValueChange={(value) => reports.push(['value', value])}
            onOptionSelected={({ value }) => reports.push(['optionSelected', value])}
            {...props}
          />
          <button type="button">Outside</button>
        </>,
      ),
    ),
  );
  return { user: userEvent.setup(), asked, reports };
}

const refuseClose = (open: boolean): boolean => !open;

/** Opens the list with the focus on the trigger or on a segment, moves the highlight and forgets the requests. */
async function openOn(on: 'the trigger' | 'a segment', { user, asked }: Setup): Promise<HTMLElement> {
  await user.click(trigger());
  await user.keyboard('{ArrowDown}');
  if (on === 'a segment') {
    act(() => {
      segment('minute').focus();
    });
  }
  expect(activeText()).toBe('10:30 AM');
  asked.length = 0;
  return on === 'a segment' ? segment('minute') : trigger();
}

/** A tap: the focus moves before the click, where the list hears of the press. */
const tap = async (user: UserEvent, target: HTMLElement): Promise<void> => {
  await user.pointer({ keys: '[TouchA]', target });
  await act(nextTask);
};

describe('TimePicker onOpenChange with a canceled close', () => {
  it.each(['the trigger', 'a segment'] as const)(
    'stays open with the same highlight after Escape on %s, and is asked once',
    async (on) => {
      const host = setup(refuseClose);
      const element = await openOn(on, host);
      await host.user.keyboard('{Escape}');
      expect(list()).not.toBeNull();
      expect(activeText()).toBe('10:30 AM');
      expect(document.activeElement).toBe(element);
      expect(trigger().getAttribute('aria-expanded')).toBe('true');
      expect(host.asked).toEqual(['close escape keydown']);
      await host.user.keyboard('{Escape}');
      expect(host.asked).toHaveLength(2);
    },
  );

  it.each([
    { how: 'a mouse', press: (user: UserEvent) => user.click(outside()) },
    { how: 'touch', press: (user: UserEvent) => tap(user, outside()) },
  ])('stays open after a press outside with $how, and is asked once', async ({ press }) => {
    const host = setup(refuseClose);
    await openOn('the trigger', host);
    await press(host.user);
    expect(list()).not.toBeNull();
    expect(activeText()).toBe('10:30 AM');
    expect(document.activeElement).toBe(trigger());
    expect(host.asked).toHaveLength(1);
    expect(host.asked[0]).toMatch(/^close outside-press /);
  });

  it('closes on an accepted press with touch, with the reason of the press', async () => {
    const onBlur = vi.fn();
    const host = setup(() => false, { onBlur });
    await openOn('the trigger', host);
    await tap(host.user, outside());
    expect(list()).toBeNull();
    expect(document.activeElement).toBe(outside());
    expect(host.asked).toHaveLength(1);
    expect(host.asked[0]).toMatch(/^close outside-press /);
    expect(onBlur).toHaveBeenCalledOnce();
    expect(root().hasAttribute('data-touched')).toBe(true);
  });

  it('keeps a Dialog around it open after a refused Escape', async () => {
    // jsdom has no modal `dialog`.
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
    const onDialog = vi.fn();
    function InDialog({ children }: { readonly children: ReactNode }): ReactElement {
      const [open, setOpen] = useState(true);
      return (
        <Dialog.Root
          open={open}
          onOpenChange={(next) => {
            onDialog(next);
            setOpen(next);
          }}
        >
          <Dialog.Content aria-label="Visit">{children}</Dialog.Content>
        </Dialog.Root>
      );
    }
    const host = setup(refuseClose, {}, (ui) => <InDialog>{ui}</InDialog>);
    await openOn('the trigger', host);
    await host.user.keyboard('{Escape}');
    expect(list()).not.toBeNull();
    // The document hears an Escape that no control of the picker had.
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(list()).not.toBeNull();
    expect(host.asked).toHaveLength(2);
    expect(onDialog).not.toHaveBeenCalled();
  });

  it('always closes when the focus leaves', async () => {
    const host = setup(refuseClose);
    await openOn('the trigger', host);
    await host.user.tab();
    expect(document.activeElement).toBe(outside());
    expect(list()).toBeNull();
    expect(host.asked).toHaveLength(1);
    expect(host.asked[0]).toMatch(/^close blur /);
  });

  it('reports the choice and stays open after a refused choice, and a second choice works', async () => {
    const host = setup(refuseClose);
    await openOn('the trigger', host);
    await host.user.click(screen.getByRole('option', { name: '9:30 AM' }));
    expect(list()).not.toBeNull();
    expect(activeText()).toBe('9:30 AM');
    await host.user.keyboard('{ArrowDown}{Enter}');
    expect(list()).not.toBeNull();
    expect(host.reports).toEqual([
      ['value', at(9, 30)],
      ['optionSelected', at(9, 30)],
      ['value', at(10, 0)],
      ['optionSelected', at(10, 0)],
    ]);
    expect(host.asked).toHaveLength(2);
  });

  it('stays open after a refused press on the trigger', async () => {
    const host = setup(refuseClose);
    await openOn('the trigger', host);
    await host.user.click(trigger());
    expect(list()).not.toBeNull();
    expect(activeText()).toBe('10:30 AM');
    expect(host.asked).toEqual(['close trigger click']);
  });

  it('closes on a lock that the parent cancels', async () => {
    const onOpenChange = vi.fn<NonNullable<TimePickerRootProps['onOpenChange']>>((_, details) => {
      details.cancel();
    });
    const view = (disabled: boolean): ReactElement =>
      strict(<Picker defaultOpen disabled={disabled} onOpenChange={onOpenChange} />);
    const { rerender } = render(view(false));
    expect(list()).not.toBeNull();
    rerender(view(true));
    await act(nextTask);
    expect(list()).toBeNull();
    expect(onOpenChange).toHaveBeenCalledOnce();
  });
});

describe('TimePicker onOpenChange with a canceled open', () => {
  it.each([
    { how: 'a press on the trigger', from: trigger, keys: null },
    { how: 'Enter on the trigger', from: trigger, keys: '{Enter}' },
    { how: 'Alt+ArrowDown on a segment', from: () => segment('minute'), keys: '{Alt>}{ArrowDown}{/Alt}' },
  ])('shows no list and no highlight after $how', async ({ from, keys }) => {
    const { user, asked } = setup((open) => open);
    if (keys === null) await user.click(from());
    else {
      act(() => {
        from().focus();
      });
      await user.keyboard(keys);
    }
    expect(list()).toBeNull();
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(activeText()).toBeUndefined();
    expect(document.activeElement).toBe(from());
    expect(asked).toHaveLength(1);
    expect(asked[0]).toMatch(/^open trigger /);
  });
});

it('does not hold back a press outside when Escape has just closed the list', async () => {
  const host = setup(() => false);
  await openOn('the trigger', host);
  // Both before the next render: the press finds a list that Escape closed.
  await act(async () => {
    trigger().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    outside().dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'mouse' }));
    const mouseDown = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    outside().dispatchEvent(mouseDown);
    expect(mouseDown.defaultPrevented).toBe(false);
    await nextTask();
  });
  expect(list()).toBeNull();
  expect(host.asked).toEqual(['close escape keydown']);
});
