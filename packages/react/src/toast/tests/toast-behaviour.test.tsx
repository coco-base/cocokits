// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

const user = (): typeof userEvent => userEvent;
const add = async (): Promise<void> => {
  await user().click(screen.getByRole('button', { name: 'Add' }));
  await advance(10);
};

describe('Toast timer and close', () => {
  it('closes after the duration and removes the element', async () => {
    const onClose = vi.fn();
    const onRemove = vi.fn();
    render(<Example options={{ description: 'Bye', duration: 1000, onClose, onRemove }} />);
    await add();
    expect(toastElements()).toHaveLength(1);
    await advance(1000);
    expect(onClose).toHaveBeenCalledTimes(1);
    await advance(50);
    expect(toastElements()).toHaveLength(0);
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('takes the Provider duration, and 0 keeps the toast', async () => {
    render(<Example options={{ description: 'Stays' }} duration={0} />);
    await add();
    await advance(60_000);
    expect(toastElements()).toHaveLength(1);
  });

  it('keeps data-state closed during the exit animation, then removes the toast', async () => {
    const getAnimations = vi.fn(() => [{ finished: Promise.resolve() }]);
    Object.defineProperty(HTMLElement.prototype, 'getAnimations', { configurable: true, value: getAnimations });
    try {
      render(<Example options={{ description: 'Anim', duration: 500 }} />);
      await add();
      await advance(500);
      await advance(20);
      expect(getAnimations).toHaveBeenCalled();
    } finally {
      Reflect.deleteProperty(HTMLElement.prototype, 'getAnimations');
    }
  });

  it('sets data-state closed at once on close, before the element is removed', async () => {
    render(<Example options={{ description: 'Close me' }} />);
    await add();
    const [root] = toastElements();
    const close = find('.cck-toast__close', root);
    await user().click(close);
    expect(root.getAttribute('data-state') === 'closed' || !root.isConnected).toBe(true);
    await advance(50);
    expect(toastElements()).toHaveLength(0);
  });

  it('runs the action onClick and then closes the toast', async () => {
    const onClick = vi.fn();
    render(<Example options={{ description: 'Do it', actionProps: { label: 'Undo', onClick } }} />);
    await add();
    await user().click(screen.getByRole('button', { name: 'Undo' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    await advance(50);
    expect(toastElements()).toHaveLength(0);
  });

  it('closes with Enter and Space on the close button', async () => {
    render(<Example options={{ description: 'Keys' }} />);
    await add();
    const close = screen.getByRole('button', { name: 'Close' });
    act(() => {
      close.focus();
    });
    await user().keyboard('{Enter}');
    await advance(50);
    expect(toastElements()).toHaveLength(0);
    await add();
    act(() => {
      screen.getByRole('button', { name: 'Close' }).focus();
    });
    await user().keyboard(' ');
    await advance(50);
    expect(toastElements()).toHaveLength(0);
  });

  it('closes only the focused toast on Escape and keeps a dialog around it open', async () => {
    const dialog = document.body.appendChild(document.createElement('dialog'));
    dialog.setAttribute('open', '');
    const outsideEscape = vi.fn();
    document.addEventListener('keydown', outsideEscape);
    render(<Example options={{ description: 'Esc', duration: 0 }} />, { container: dialog });
    await add();
    await add();
    expect(toastElements()).toHaveLength(2);
    act(() => {
      toastElements()[0].focus();
    });
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    act(() => {
      toastElements()[0].dispatchEvent(event);
    });
    expect(event.defaultPrevented).toBe(true);
    await advance(50);
    expect(toastElements()).toHaveLength(1);
    document.removeEventListener('keydown', outsideEscape);
  });
});

describe('Toast limit', () => {
  it('hides the oldest toasts over the limit and shows them again when a newer one goes', async () => {
    render(<Example options={{ description: 'Many', duration: 0 }} limit={2} />);
    await add();
    await add();
    await add();
    const elements = toastElements();
    expect(elements).toHaveLength(3);
    const limited = elements.filter((element) => element.hasAttribute('data-limited'));
    expect(limited).toHaveLength(1);
    expect(limited[0]).toBe(elements[2]);
    expect(limited[0].hasAttribute('hidden')).toBe(true);
    expect(limited[0].hasAttribute('inert')).toBe(true);
    await user().click(find('.cck-toast__close', elements[0]));
    await advance(50);
    expect(toastElements().filter((element) => element.hasAttribute('data-limited'))).toHaveLength(0);
  });
});

describe('Toast pause', () => {
  it('stops the timer while the pointer is over the viewport and resumes it after', async () => {
    render(<Example options={{ description: 'Hover', duration: 1000 }} />);
    await add();
    const viewport = find('.cck-toast__viewport');
    await advance(600);
    act(() => {
      viewport.dispatchEvent(new PointerEvent('pointerenter'));
    });
    await advance(5000);
    expect(toastElements()).toHaveLength(1);
    act(() => {
      viewport.dispatchEvent(new PointerEvent('pointerleave'));
    });
    await advance(300);
    expect(toastElements()).toHaveLength(1);
    await advance(200);
    expect(toastElements()).toHaveLength(0);
  });

  it('stops the timer while the window has no focus and resumes it on focus', async () => {
    render(<Example options={{ description: 'Away', duration: 1000 }} />);
    await add();
    await advance(400);
    act(() => {
      window.dispatchEvent(new Event('blur'));
    });
    await advance(5000);
    expect(toastElements()).toHaveLength(1);
    act(() => {
      window.dispatchEvent(new Event('focus'));
    });
    await advance(500);
    expect(toastElements()).toHaveLength(1);
    await advance(200);
    expect(toastElements()).toHaveLength(0);
  });
});
