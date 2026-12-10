// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Toast } from '../index';
import { Example, advance, stubPopover, toastElements, find } from './fixtures';

beforeEach(() => {
  stubPopover();
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  document.body.innerHTML = '';
});

const add = async (): Promise<void> => {
  await userEvent.click(screen.getByRole('button', { name: 'Add' }));
  await advance(10);
};
const viewport = (): HTMLElement => find('.cck-toast__viewport');
const press = (init: KeyboardEventInit): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  act(() => {
    document.body.dispatchEvent(event);
  });
  return event;
};

describe('Toast hotkey', () => {
  it('moves focus to the viewport and prevents the key only while a toast is open', async () => {
    render(<Example options={{ description: 'x', duration: 0 }} />);
    await advance(10);
    expect(press({ code: 'F8', key: 'F8' }).defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(document.body);
    await add();
    const event = press({ code: 'F8', key: 'F8' });
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(viewport());
  });

  it('leaves an event that is already prevented alone', async () => {
    render(<Example options={{ description: 'x', duration: 0 }} />);
    await add();
    document.addEventListener(
      'keydown',
      (event) => {
        event.preventDefault();
      },
      { once: true, capture: true },
    );
    press({ code: 'F8', key: 'F8' });
    expect(document.activeElement).not.toBe(viewport());
  });

  it('needs every entry of a custom hotkey, and does nothing for []', async () => {
    const { rerender } = render(
      <Toast.Provider>
        <Toast.Viewport hotkey={['altKey', 'KeyT']} />
        <Open />
      </Toast.Provider>,
    );
    await add();
    expect(press({ code: 'KeyT', key: 't' }).defaultPrevented).toBe(false);
    expect(press({ code: 'F8', key: 'F8' }).defaultPrevented).toBe(false);
    expect(press({ code: 'KeyT', key: 't', altKey: true }).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(viewport());
    expect(viewport().getAttribute('aria-label')).toBe('Notifications (Alt+T)');
    (document.activeElement as HTMLElement).blur();
    rerender(
      <Toast.Provider>
        <Toast.Viewport hotkey={[]} />
        <Open />
      </Toast.Provider>,
    );
    expect(press({ code: 'F8', key: 'F8' }).defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(document.body);
  });

  it('stops the timers while focus is inside the viewport and runs them after it leaves', async () => {
    render(<Example options={{ description: 'x', duration: 1000 }} />);
    await add();
    press({ code: 'F8', key: 'F8' });
    await advance(5000);
    expect(toastElements()).toHaveLength(1);
    act(() => {
      (document.querySelector('button') as HTMLElement).focus();
    });
    await advance(1100);
    expect(toastElements()).toHaveLength(0);
  });
});

function Open(): React.ReactElement {
  const manager = Toast.useToastManager();
  return (
    <button
      type="button"
      onClick={() => {
        manager.add({ description: 'x', duration: 0 });
      }}
    >
      Add
    </button>
  );
}

describe('Toast focus', () => {
  it('never takes focus when it appears', async () => {
    render(<Example options={{ description: 'x', duration: 0 }} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    await advance(10);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Add' }));
  });

  it('moves focus to the next toast when the focused one is removed', async () => {
    render(<Example options={{ description: 'x', duration: 0 }} />);
    await add();
    await add();
    const [first, second] = toastElements();
    const close = find('.cck-toast__close', first);
    act(() => {
      close.focus();
    });
    await userEvent.click(close);
    await advance(50);
    expect(toastElements()).toHaveLength(1);
    expect(document.activeElement).toBe(second);
  });

  it('returns focus to the remembered element when the last toast is removed', async () => {
    render(<Example options={{ description: 'x', duration: 0 }} />);
    const trigger = screen.getByRole('button', { name: 'Add' });
    await add();
    act(() => {
      trigger.focus();
    });
    press({ code: 'F8', key: 'F8' });
    expect(document.activeElement).toBe(viewport());
    const [root] = toastElements();
    act(() => {
      root.focus();
    });
    const close = find('.cck-toast__close', root);
    act(() => {
      close.focus();
    });
    await userEvent.click(close);
    await advance(50);
    expect(toastElements()).toHaveLength(0);
    expect(document.activeElement).toBe(trigger);
  });

  it('leaves focus outside the toasts where it is', async () => {
    render(<Example options={{ description: 'x', duration: 1000 }} />);
    const trigger = screen.getByRole('button', { name: 'Add' });
    await add();
    act(() => {
      trigger.focus();
    });
    await advance(1100);
    expect(toastElements()).toHaveLength(0);
    expect(document.activeElement).toBe(trigger);
  });
});
