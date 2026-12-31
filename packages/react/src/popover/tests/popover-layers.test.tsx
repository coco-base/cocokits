// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useLayoutEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { DirectionProvider } from '@cocokits/react-core';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { Dialog } from '../../dialog';
import { Menu } from '../../menu';
import { Tooltip } from '../../tooltip';
import { Popover } from '../index';
import { stubLayout } from '../../internal/tests/stub-layout';
import { button, nextFrame, popover, stubTopLayer } from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('dir');
});

type OpenChange = (open: boolean, details: { reason: string; event: Event | null }) => void;

const reasons = (fn: Mock<OpenChange>): unknown[] => fn.mock.calls.map((call) => [call[0], call[1].reason]);

/** A Tooltip, open, on a button inside an open Popover. */
function Stack({
  onPopover,
  onTooltip,
}: {
  readonly onPopover: Mock<OpenChange>;
  readonly onTooltip: Mock<OpenChange>;
}): ReactElement {
  return (
    <StrictMode>
      <button>after</button>
      <Popover.Root defaultOpen onOpenChange={onPopover}>
        <Popover.Trigger>Share</Popover.Trigger>
        <Popover.Content aria-label="Share link">
          <p>Anyone with the link can view.</p>
          <Tooltip.Root defaultOpen onOpenChange={onTooltip}>
            <Tooltip.Trigger>Copy</Tooltip.Trigger>
            <Tooltip.Content>Copy the link</Tooltip.Content>
          </Tooltip.Root>
        </Popover.Content>
      </Popover.Root>
    </StrictMode>
  );
}

const tooltip = (): HTMLElement | null => document.querySelector<HTMLElement>('.cck-tooltip__content');

describe('Tooltip over a Popover', () => {
  it('closes both on a press outside, the tooltip first', async () => {
    const onPopover = vi.fn<OpenChange>();
    const onTooltip = vi.fn<OpenChange>();
    render(<Stack onPopover={onPopover} onTooltip={onTooltip} />);
    await waitFor(() => {
      expect(tooltip()).not.toBeNull();
    });
    await userEvent.click(screen.getByRole('button', { name: 'after' }));
    await waitFor(() => {
      expect(popover()).toBeNull();
    });
    expect(tooltip()).toBeNull();
    expect(reasons(onTooltip)).toEqual([[false, 'outside-press']]);
    expect(reasons(onPopover)).toEqual([[false, 'outside-press']]);
    expect(onTooltip.mock.invocationCallOrder[0]).toBeLessThan(onPopover.mock.invocationCallOrder[0] ?? 0);
  });

  it('closes only the tooltip on a press inside the popover', async () => {
    const onPopover = vi.fn<OpenChange>();
    const onTooltip = vi.fn<OpenChange>();
    render(<Stack onPopover={onPopover} onTooltip={onTooltip} />);
    await waitFor(() => {
      expect(tooltip()).not.toBeNull();
    });
    await userEvent.click(screen.getByText('Anyone with the link can view.'));
    await waitFor(() => {
      expect(tooltip()).toBeNull();
    });
    expect(popover()).not.toBeNull();
    expect(reasons(onTooltip)).toEqual([[false, 'outside-press']]);
    expect(onPopover).not.toHaveBeenCalled();
  });
});

/** A child that takes the focus as it mounts, before the Content around it has its layer. */
function SelfFocused(): ReactElement {
  const ref = useRef<HTMLButtonElement | null>(null);
  useLayoutEffect(() => {
    ref.current?.focus();
  }, []);
  return <button ref={ref}>self focused</button>;
}

describe('Popover with a child that focuses itself, inside another overlay', () => {
  // jsdom has no `show` and no `close` of a dialog.
  beforeEach(() => {
    HTMLDialogElement.prototype.show = function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  it.each<{ outer: string; view: (onOpenChange: Mock<OpenChange>, children: ReactNode) => ReactElement }>([
    {
      outer: 'a Popover',
      view: (onOpenChange, children) => (
        <Popover.Root onOpenChange={onOpenChange}>
          <Popover.Trigger>Outer</Popover.Trigger>
          <Popover.Content aria-label="Outer content">{children}</Popover.Content>
        </Popover.Root>
      ),
    },
    {
      outer: 'a Menu',
      view: (onOpenChange, children) => (
        <Menu.Root onOpenChange={onOpenChange}>
          <Menu.Trigger>Outer</Menu.Trigger>
          <Menu.Content aria-label="Outer content">{children}</Menu.Content>
        </Menu.Root>
      ),
    },
    {
      outer: 'a non-modal Dialog',
      view: (onOpenChange, children) => (
        <Dialog.Root modal={false} onOpenChange={onOpenChange}>
          <Dialog.Trigger>Outer</Dialog.Trigger>
          <Dialog.Content aria-label="Outer content">{children}</Dialog.Content>
        </Dialog.Root>
      ),
    },
  ])('leaves $outer open, which reports nothing', async ({ view }) => {
    const onOuter = vi.fn<OpenChange>();
    const onInner = vi.fn<OpenChange>();
    const user = userEvent.setup();
    render(
      <StrictMode>
        {view(
          onOuter,
          <Popover.Root onOpenChange={onInner}>
            <Popover.Trigger>Inner</Popover.Trigger>
            <Popover.Content aria-label="Inner content">
              <SelfFocused />
            </Popover.Content>
          </Popover.Root>,
        )}
      </StrictMode>,
    );
    await user.click(button('Outer'));
    const outerContent = await screen.findByLabelText('Outer content');
    onOuter.mockClear();
    await user.click(button('Inner'));
    await screen.findByLabelText('Inner content');
    await act(nextFrame);
    expect(document.activeElement).toBe(button('self focused'));
    expect(outerContent.isConnected).toBe(true);
    expect(outerContent.getAttribute('data-state')).toBe('open');
    expect(onOuter).not.toHaveBeenCalled();
    expect(reasons(onInner)).toEqual([[true, 'trigger']]);
  });
});

describe('Popover direction', () => {
  it('follows a dir change on the page while open', async () => {
    stubLayout(() => document.querySelector('.cck-popover__trigger'));
    function Page(): ReactElement {
      const [dir, setDir] = useState<'ltr' | 'rtl'>('ltr');
      return (
        <DirectionProvider dir={dir}>
          <Popover.Root defaultOpen>
            <Popover.Trigger>Share</Popover.Trigger>
            <Popover.Content aria-label="Share link" side="left">
              <button
                onClick={() => {
                  document.documentElement.setAttribute('dir', 'rtl');
                  setDir('rtl');
                }}
              >
                flip
              </button>
            </Popover.Content>
          </Popover.Root>
        </DirectionProvider>
      );
    }
    render(<Page />);
    await waitFor(() => {
      expect(popover()).not.toBeNull();
    });
    const host = document.querySelector('[popover]');
    expect(host?.getAttribute('dir')).toBe('ltr');
    await userEvent.click(screen.getByRole('button', { name: 'flip' }));
    await waitFor(() => {
      expect(host?.getAttribute('dir')).toBe('rtl');
    });
    expect(popover()?.getAttribute('data-side')).toBe('left');
  });
});

describe('Popover initial focus', () => {
  it('prefers a later [autofocus] element over the first tabbable', async () => {
    render(
      <Popover.Root>
        <Popover.Trigger>Share</Popover.Trigger>
        <Popover.Content aria-label="Share link">
          <button>first</button>
          <button
            ref={(element) => {
              element?.setAttribute('autofocus', '');
            }}
          >
            second
          </button>
        </Popover.Content>
      </Popover.Root>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Share' }));
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'second' }));
    });
  });
});
