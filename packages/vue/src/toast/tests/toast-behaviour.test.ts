// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush, resetToastBrowser, roots, stack, stubToastBrowser, viewportElement, type Handle } from './fixtures';

const handle = {} as Handle;
beforeEach(async () => {
  stubToastBrowser();
  vi.useFakeTimers({ shouldAdvanceTime: false });
  stack(handle);
  await flush(20);
});
afterEach(resetToastBrowser);

const user = (): ReturnType<typeof userEvent.setup> =>
  userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
const press = (target: Element | Document, init: KeyboardEventInit): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
};

describe('Toast timer and close order', () => {
  it('closes after the default duration, calling onClose then onRemove once', async () => {
    const calls: string[] = [];
    handle.manager.add({
      id: 'a',
      description: 'Hi',
      onClose: () => calls.push('close'),
      onRemove: () => calls.push('remove'),
    });
    await flush(20);
    expect(roots()).toHaveLength(1);
    await flush(4900);
    expect(roots()).toHaveLength(1);
    await flush(200);
    expect(roots()).toHaveLength(0);
    expect(calls).toEqual(['close', 'remove']);
  });

  it('stays open while the window has no focus and closes after it is focused again', async () => {
    handle.manager.add({ id: 'w', description: 'Hi', duration: 1000 });
    await flush(20);
    window.dispatchEvent(new Event('blur'));
    await flush(1000);
    expect(roots()).toHaveLength(1);
    window.dispatchEvent(new Event('focus'));
    await flush(1100);
    expect(roots()).toHaveLength(0);
  });

  it('keeps a toast with duration 0 and one that sets its own duration for that long', async () => {
    handle.manager.add({ id: 'keep', description: 'Stays', duration: 0 });
    handle.manager.add({ id: 'short', description: 'Short', duration: 1000 });
    await flush(1200);
    expect(roots().map((root) => root.querySelector('.cck-toast__description')?.textContent)).toEqual(['Stays']);
    await flush(60_000);
    expect(roots()).toHaveLength(1);
  });

  it('stops every timer while the pointer is over the viewport and runs on with the time left', async () => {
    handle.manager.add({ id: 'a', description: 'Hi' });
    await flush(3000);
    viewportElement().dispatchEvent(new MouseEvent('pointerenter'));
    await flush(10_000);
    expect(roots()).toHaveLength(1);
    viewportElement().dispatchEvent(new MouseEvent('pointerleave'));
    await flush(1900);
    expect(roots()).toHaveLength(1);
    await flush(200);
    expect(roots()).toHaveLength(0);
  });

  it('stops the timers while focus is inside the viewport', async () => {
    handle.manager.add({ id: 'a', description: 'Hi', actionProps: { label: 'Undo' } });
    await flush(20);
    roots()[0].querySelector<HTMLElement>('.cck-toast__action')?.focus();
    await flush(20_000);
    expect(roots()).toHaveLength(1);
    document.querySelector<HTMLElement>('.cck-toast__action')?.blur();
    await flush(5100);
    expect(roots()).toHaveLength(0);
  });

  it('restarts the timer when an open id is added again, and changes the text in place', async () => {
    handle.manager.add({ id: 'a', description: 'One' });
    await flush(4000);
    handle.manager.add({ id: 'a', description: 'Two' });
    await flush(4000);
    expect(roots()).toHaveLength(1);
    expect(roots()[0].querySelector('.cck-toast__description')?.textContent).toBe('Two');
    handle.manager.update('a', { title: 'Title', duration: 0 });
    await flush(20_000);
    expect(roots()[0].querySelector('.cck-toast__title')?.textContent).toBe('Title');
  });

  it('closes one toast by id and every toast without one', async () => {
    for (const id of ['a', 'b', 'c']) handle.manager.add({ id, description: id, duration: 0 });
    await flush(20);
    handle.manager.close('b');
    await flush(20);
    expect(roots()).toHaveLength(2);
    handle.manager.close();
    await flush(20);
    expect(roots()).toHaveLength(0);
  });
});

describe('Toast parts press', () => {
  it('runs the action onClick, then closes the toast', async () => {
    const onClick = vi.fn();
    handle.manager.add({ id: 'a', description: 'Hi', actionProps: { label: 'Undo', onClick } });
    await flush(20);
    const action = roots()[0].querySelector('.cck-toast__action');
    if (!action) throw new Error('No action');
    await user().click(action);
    expect(onClick).toHaveBeenCalledOnce();
    await flush(20);
    expect(roots()).toHaveLength(0);
  });

  it('closes with the close button, by keyboard too', async () => {
    handle.manager.add({ id: 'a', description: 'Hi', duration: 0 });
    await flush(20);
    const close = roots()[0].querySelector<HTMLElement>('.cck-toast__close');
    close?.focus();
    await user().keyboard('{Enter}');
    await flush(20);
    expect(roots()).toHaveLength(0);
  });

  it('closes only the toast that has Escape and stops the key from closing a dialog around it', async () => {
    handle.manager.add({ id: 'a', description: 'A', duration: 0 });
    handle.manager.add({ id: 'b', description: 'B', duration: 0 });
    await flush(20);
    const [newest] = roots();
    const event = press(newest, { key: 'Escape' });
    expect(event.defaultPrevented).toBe(true);
    await flush(20);
    expect(roots().map((root) => root.querySelector('.cck-toast__description')?.textContent)).toEqual(['A']);
  });
});

describe('Toast hotkey', () => {
  it('does nothing and prevents nothing while no toast is open', () => {
    const event = press(document.body, { key: 'F8', code: 'F8' });
    expect(event.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(document.body);
  });

  it('moves focus to the viewport and prevents the key while a toast is open', async () => {
    handle.manager.add({ id: 'a', description: 'Hi', duration: 0 });
    await flush(20);
    const event = press(document.body, { key: 'F8', code: 'F8' });
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(viewportElement());
  });

  it('leaves an event that is already prevented alone', async () => {
    handle.manager.add({ id: 'a', description: 'Hi', duration: 0 });
    await flush(20);
    const event = new KeyboardEvent('keydown', { key: 'F8', code: 'F8', bubbles: true, cancelable: true });
    document.body.addEventListener(
      'keydown',
      (e) => {
        e.preventDefault();
      },
      { once: true },
    );
    document.body.dispatchEvent(event);
    expect(document.activeElement).toBe(document.body);
  });
});

describe('Toast focus', () => {
  it('never takes focus when it appears', async () => {
    handle.manager.add({ id: 'a', description: 'Hi', actionProps: { label: 'Undo' } });
    await flush(20);
    expect(document.activeElement).toBe(document.body);
  });

  it('moves focus from a removed toast to the next shown one, else the viewport', async () => {
    handle.manager.add({ id: 'a', description: 'A', duration: 0 });
    handle.manager.add({ id: 'b', description: 'B', duration: 0 });
    await flush(20);
    const [newest, oldest] = roots();
    newest.focus();
    handle.manager.close('b');
    await flush(20);
    expect(document.activeElement).toBe(oldest);
    handle.manager.close('a');
    await flush(20);
    expect(document.activeElement).toBe(viewportElement());
  });

  it('leaves focus outside the toasts where it is', async () => {
    const outside = document.body.appendChild(document.createElement('button'));
    outside.focus();
    handle.manager.add({ id: 'a', description: 'A', duration: 0 });
    await flush(20);
    handle.manager.close('a');
    await flush(20);
    expect(document.activeElement).toBe(outside);
  });
});
