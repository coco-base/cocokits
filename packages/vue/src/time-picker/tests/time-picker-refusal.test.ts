// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from '@testing-library/vue';
import { h, nextTick, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DialogContent, DialogRoot, DialogTitle } from '../../dialog';
import { stubOverlayBrowser } from '../../internal/tests/stub-overlay-browser';
import { TimePickerContent, TimePickerField, TimePickerTrigger } from '../index';
import { activeText, root, segment, trigger } from './fixtures';
import { at, focused, listGone, openFromTrigger, outside, renderPicker, type Host } from './harness';

beforeEach(() => {
  stubOverlayBrowser();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const prevent = (event: Event): void => {
  event.preventDefault();
};
/** Lets the next tasks run, in which a press ends. */
const settle = async (): Promise<void> => {
  for (let round = 0; round < 3; round += 1) await new Promise((resolve) => setTimeout(resolve, 5));
};
const list = (): HTMLElement | null => screen.queryByRole('listbox');

interface Listening {
  readonly host: Host;
  readonly escapes: ReturnType<typeof vi.fn>;
  readonly presses: ReturnType<typeof vi.fn>;
}

/** A picker at 10:00 whose list tells every dismissal to a listener. */
function renderListening(
  listener: (event: Event) => void,
  { props, wrap }: { props?: Record<string, unknown>; wrap?: (picker: () => VNode) => VNode } = {},
): Listening {
  const escapes = vi.fn(listener);
  const presses = vi.fn(listener);
  const slot = (): VNode[] => [
    h(TimePickerField),
    h(TimePickerTrigger),
    h(TimePickerContent, { onEscapeKeyDown: escapes, onPointerDownOutside: presses }),
  ];
  return { host: renderPicker({ value: at(10, 0), props, wrap, slot }), escapes, presses };
}

/** Opens the list and moves the highlight to 10:30. */
async function openAndMove(host: Host): Promise<void> {
  await openFromTrigger(host);
  await host.user.keyboard('{ArrowDown}');
  host.log.length = 0;
}

/** What a touch does: the pointer goes down, the browser moves the focus, then the click follows. */
async function touch(target: HTMLElement): Promise<void> {
  await fireEvent.pointerDown(target, { pointerType: 'touch' });
  target.focus();
  await nextTick();
  await fireEvent.click(target);
  await settle();
}

const places = [
  { name: 'the trigger', place: trigger },
  { name: 'a segment', place: () => segment('hour') },
];

describe('TimePicker that refuses a dismissal', () => {
  it.each(places)('keeps the list, the highlight and the focus on $name after Escape', async ({ place }) => {
    const { host, escapes } = renderListening(prevent);
    await openAndMove(host);
    place().focus();
    await host.user.keyboard('{Escape}');
    await settle();
    expect(list()).not.toBeNull();
    expect(activeText()).toBe('10:30 AM');
    expect(focused()).toBe(place());
    expect(host.log).toEqual([]);
    expect(escapes).toHaveBeenCalledTimes(1);
    expect(escapes.mock.calls[0]?.[0]).toBeInstanceOf(KeyboardEvent);
  });

  it('keeps the list, the highlight and the focus after a mouse press outside', async () => {
    const { host, presses } = renderListening(prevent);
    await openAndMove(host);
    await host.user.click(outside());
    await settle();
    expect(list()).not.toBeNull();
    expect(activeText()).toBe('10:30 AM');
    expect(focused()).toBe(trigger());
    expect(host.log).toEqual([]);
    expect(presses).toHaveBeenCalledTimes(1);
    const press = presses.mock.calls[0]?.[0] as CustomEvent<{ originalEvent: Event }>;
    expect(press.detail.originalEvent.type).toBe('pointerdown');
  });

  it('keeps the list and the highlight after a touch outside, and gives the focus back to the trigger', async () => {
    const events = { onFocus: vi.fn(), onBlur: vi.fn() };
    const { host, presses } = renderListening(prevent, { props: events });
    await openAndMove(host);
    await touch(outside());
    expect(list()).not.toBeNull();
    expect(activeText()).toBe('10:30 AM');
    expect(host.log).toEqual([]);
    expect(presses).toHaveBeenCalledTimes(1);
    expect(focused()).toBe(trigger());
    // The focus left the picker and came back: that visit has ended and a new one goes on.
    expect(root().hasAttribute('data-touched')).toBe(true);
    expect(events.onBlur).toHaveBeenCalledTimes(1);
    expect(events.onFocus).toHaveBeenCalledTimes(2);
  });

  it.each(places)('keeps the Dialog around it open after Escape on $name', async ({ place }) => {
    const onDialog = vi.fn();
    const inDialog = (picker: () => VNode): VNode =>
      h(DialogRoot, { defaultOpen: true, 'onUpdate:open': onDialog }, () =>
        h(DialogContent, null, () => [h(DialogTitle, null, () => 'Visit'), picker()]),
      );
    const { host, escapes } = renderListening(prevent, { wrap: inDialog });
    await screen.findByRole('dialog');
    await openAndMove(host);
    place().focus();
    await host.user.keyboard('{Escape}');
    await settle();
    expect(escapes).toHaveBeenCalledTimes(1);
    expect(list()).not.toBeNull();
    expect(onDialog).not.toHaveBeenCalled();
  });

  it('is asked again at the next attempt, and a choice still closes', async () => {
    const { host, escapes } = renderListening(prevent);
    await openAndMove(host);
    await host.user.keyboard('{Escape}');
    await settle();
    await host.user.keyboard('{Escape}');
    await settle();
    expect(escapes).toHaveBeenCalledTimes(2);
    await host.user.keyboard('{Enter}');
    await listGone();
    expect(host.log).toEqual(['value', 'open', 'optionSelected']);
  });

  it.each([
    { how: 'Tab', act: ({ user }: Host) => user.tab() },
    {
      how: 'focus() on another element',
      act: () => {
        outside().focus();
        return Promise.resolve();
      },
    },
  ])('closes on $how, which nobody can refuse', async ({ act }) => {
    const { host, escapes, presses } = renderListening(prevent);
    await openAndMove(host);
    await act(host);
    await listGone();
    expect(host.log).toEqual(['open']);
    expect([escapes.mock.calls.length, presses.mock.calls.length]).toEqual([0, 0]);
  });
});

describe('TimePicker that allows a dismissal', () => {
  it.each(places)('emits escapeKeyDown once from $name and closes', async ({ place }) => {
    const { host, escapes } = renderListening(() => undefined);
    await openAndMove(host);
    place().focus();
    await host.user.keyboard('{Escape}');
    await listGone();
    expect(escapes).toHaveBeenCalledTimes(1);
    expect(host.log).toEqual(['open']);
    expect(focused()).toBe(place());
  });

  it('emits pointerDownOutside for a touch, closes once and leaves the focus where the touch put it', async () => {
    const { host, presses } = renderListening(() => undefined);
    await openAndMove(host);
    await touch(outside());
    await listGone();
    expect(presses).toHaveBeenCalledTimes(1);
    expect(host.log).toEqual(['open']);
    expect(focused()).toBe(outside());
  });

  it('closes without a listener on Escape, a mouse press and a touch', async () => {
    const host = renderPicker({ value: at(10, 0) });
    for (const act of [
      () => host.user.keyboard('{Escape}'),
      () => host.user.click(outside()),
      () => touch(outside()),
    ]) {
      await openAndMove(host);
      await act();
      await listGone();
      expect(host.log).toEqual(['open']);
    }
  });

  it('closes on an Escape that comes before the list is in the document', async () => {
    const { host, escapes } = renderListening(prevent);
    const press = (init: KeyboardEventInit): void => {
      segment('hour').dispatchEvent(new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true }));
    };
    press({ key: 'ArrowDown', altKey: true });
    press({ key: 'Escape' });
    await settle();
    expect(list()).toBeNull();
    expect(host.opens).toEqual([true, false]);
    expect(escapes).not.toHaveBeenCalled();
  });

  it('closes on Escape in a layout that has no list', async () => {
    const host = renderPicker({ value: at(10, 0), slot: () => [h(TimePickerField), h(TimePickerTrigger)] });
    trigger().focus();
    await host.user.keyboard('{Enter}');
    expect(host.opened()).toBe(true);
    await host.user.keyboard('{Escape}');
    expect(host.opened()).toBe(false);
  });

  it('leaves Escape alone while the list is closed', async () => {
    const prevented: boolean[] = [];
    const { host, escapes } = renderListening(prevent, {
      wrap: (picker) =>
        h('div', { onKeydown: (event: KeyboardEvent) => prevented.push(event.defaultPrevented) }, [picker()]),
    });
    await openAndMove(host);
    await host.user.keyboard('{Enter}');
    await listGone();
    await host.user.keyboard('{Escape}');
    expect(prevented.at(-1)).toBe(false);
    expect(escapes).not.toHaveBeenCalled();
    expect(list()).toBeNull();
  });
});
