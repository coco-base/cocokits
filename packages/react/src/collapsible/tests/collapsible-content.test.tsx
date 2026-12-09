// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Collapsible } from '../index';
import { contentOf, cssAnimation, Example } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Reflect.deleteProperty(HTMLElement.prototype, 'getAnimations');
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollHeight');
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollWidth');
});

const trigger = (): HTMLElement => screen.getByRole('button', { name: 'Details' });
const formKeys = (): string[] => [...new FormData(screen.getByRole('form')).keys()];

describe('Collapsible closed content', () => {
  it('keeps the element hidden, with no child element and no text, and out of the form', () => {
    render(<Example />);
    const content = contentOf(trigger());
    expect(content.hasAttribute('hidden')).toBe(true);
    expect(content.childElementCount).toBe(0);
    expect(content.textContent.trim()).toBe('');
    expect(formKeys()).toEqual([]);
  });

  it('fills the content when it opens, and its field joins the form', async () => {
    render(<Example />);
    await userEvent.click(trigger());
    expect(contentOf(trigger()).textContent).toContain('Orders leave');
    expect(formKeys()).toEqual(['note']);
  });

  it('keeps the children from the first render with forceMount, hidden and in the form', async () => {
    render(<Example forceMount />);
    const content = contentOf(trigger());
    expect(content.hasAttribute('hidden')).toBe(true);
    expect(content.childElementCount).toBeGreaterThan(0);
    expect(formKeys()).toEqual(['note']);
    await userEvent.click(trigger());
    expect(content.hasAttribute('hidden')).toBe(false);
  });

  it('loses typed text of unmounted content after close and open, and keeps it with forceMount', async () => {
    const { unmount } = render(<Example defaultOpen />);
    await userEvent.type(screen.getByRole('textbox', { name: 'note' }), 'abc');
    await userEvent.click(trigger());
    await userEvent.click(trigger());
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'note' }).value).toBe('');
    unmount();
    render(<Example defaultOpen forceMount />);
    await userEvent.type(screen.getByRole('textbox', { name: 'note' }), 'abc');
    await userEvent.click(trigger());
    await userEvent.click(trigger());
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'note' }).value).toBe('abc');
  });

  it('points aria-controls at the content before and after it opens', async () => {
    render(<Example />);
    const id = trigger().getAttribute('aria-controls') ?? '';
    expect(document.getElementById(id)).not.toBeNull();
    await userEvent.click(trigger());
    expect(trigger().getAttribute('aria-controls')).toBe(id);
    expect(document.getElementById(id)?.hasAttribute('hidden')).toBe(false);
  });
});

describe('Collapsible animation and size', () => {
  it('writes no size variable on the first render and writes them after the first toggle', async () => {
    Object.defineProperty(HTMLElement.prototype, 'scrollHeight', { value: 120, configurable: true });
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', { value: 300, configurable: true });
    render(<Example defaultOpen />);
    const content = contentOf(trigger());
    expect(content.getAttribute('style')).toBeNull();
    await userEvent.click(trigger());
    await userEvent.click(trigger());
    expect(content.style.getPropertyValue('--collapsible-content-height')).toBe('120px');
    expect(content.style.getPropertyValue('--collapsible-content-width')).toBe('300px');
  });

  it('keeps the content shown with its children until the exit animation ends, then hides it', async () => {
    render(<Example defaultOpen />);
    const content = contentOf(trigger());
    let finish: () => void = () => undefined;
    const finished = new Promise<void>((resolve) => {
      finish = resolve;
    });
    Object.defineProperty(content, 'getAnimations', { value: () => [cssAnimation(finished)], configurable: true });
    await userEvent.click(trigger());
    expect(content.getAttribute('data-state')).toBe('closed');
    expect(content.hasAttribute('hidden')).toBe(false);
    expect(content.textContent).toContain('Orders leave');
    finish();
    await waitFor(() => {
      expect(content.hasAttribute('hidden')).toBe(true);
    });
    expect(content.childElementCount).toBe(0);
    expect(content.textContent.trim()).toBe('');
  });

  it('hides at once when nothing animates', async () => {
    render(<Example defaultOpen />);
    await userEvent.click(trigger());
    expect(contentOf(trigger()).hasAttribute('hidden')).toBe(true);
  });

  it('cancels a running close when it opens again', async () => {
    render(<Example defaultOpen />);
    const content = contentOf(trigger());
    Object.defineProperty(content, 'getAnimations', {
      value: () => [cssAnimation(new Promise<void>(() => undefined))],
      configurable: true,
    });
    await userEvent.click(trigger());
    await userEvent.click(trigger());
    expect(content.getAttribute('data-state')).toBe('open');
    expect(content.hasAttribute('hidden')).toBe(false);
  });
});

describe('Collapsible focus when the content closes', () => {
  function Bound({ disabledTrigger = false }: { readonly disabledTrigger?: boolean }): ReactElement {
    const [open, setOpen] = useState(true);
    return (
      <>
        <button
          onClick={() => {
            setOpen(false);
          }}
        >
          close from outside
        </button>
        <button
          onClick={() => {
            setOpen(true);
          }}
        >
          open from outside
        </button>
        <Collapsible.Root open={open} disabled={disabledTrigger}>
          <Collapsible.Trigger>Details</Collapsible.Trigger>
          <Collapsible.Content>
            <a href="#rates">Rates</a>
            <button
              onClick={() => {
                setOpen(false);
              }}
            >
              close inside
            </button>
          </Collapsible.Content>
        </Collapsible.Root>
      </>
    );
  }

  it('moves focus from inside the content to the trigger when a click inside closes it', async () => {
    render(<Bound />);
    await userEvent.click(screen.getByRole('button', { name: 'close inside' }));
    expect(document.activeElement).toBe(trigger());
  });

  it('moves focus to the trigger when a bound value closes the content', async () => {
    render(<Bound />);
    screen.getByRole('link', { name: 'Rates' }).focus();
    await act(async () => {
      screen
        .getByRole('button', { name: 'close from outside' })
        .dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await Promise.resolve();
    });
    expect(document.activeElement).toBe(trigger());
  });

  it('closes by a click on the trigger and keeps focus on it', async () => {
    render(<Example defaultOpen />);
    await userEvent.click(trigger());
    expect(document.activeElement).toBe(trigger());
  });

  it('does not move focus that is elsewhere, nor when the trigger is disabled', async () => {
    render(<Bound />);
    const outside = screen.getByRole('button', { name: 'close from outside' });
    outside.focus();
    await userEvent.click(outside);
    expect(document.activeElement).toBe(outside);
    cleanup();
    render(<Bound disabledTrigger />);
    const link = screen.getByRole('link', { name: 'Rates' });
    link.focus();
    await act(async () => {
      screen
        .getByRole('button', { name: 'close from outside' })
        .dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await Promise.resolve();
    });
    expect(document.activeElement).not.toBe(trigger());
  });

  it('never moves focus when the content opens', async () => {
    render(<Bound />);
    await userEvent.click(screen.getByRole('button', { name: 'close from outside' }));
    const opener = screen.getByRole('button', { name: 'open from outside' });
    opener.focus();
    await userEvent.click(opener);
    expect(document.activeElement).toBe(opener);
  });
});
