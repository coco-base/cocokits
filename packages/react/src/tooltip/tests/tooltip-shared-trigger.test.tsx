// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import type { ComponentType, ReactElement, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Dialog } from '../../dialog';
import { Menu } from '../../menu';
import { Popover } from '../../popover';
import { Tooltip } from '../index';

/** jsdom has no top layer and no modal dialog: emulate `:modal`, `showPopover` and the dialog methods. */
function stubTopLayer(): void {
  Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: 2000 });
  const matches = Reflect.get(Element.prototype, 'matches') as (this: Element, selector: string) => boolean;
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
    if (selector === ':modal') return this.localName === 'dialog' && this.hasAttribute('data-modal');
    return matches.call(this, selector);
  });
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    this.style.display = 'block';
  };
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
    this.setAttribute('data-modal', '');
    this.querySelector<HTMLElement>('[autofocus], a[href], button, input, select, textarea')?.focus();
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.removeAttribute('data-modal');
    this.dispatchEvent(new Event('close'));
  };
}

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

type Kind = 'menu' | 'sub-menu' | 'popover' | 'dialog';
type Nesting = 'tooltip outside' | 'overlay outside';
type Shown = 'nothing' | 'tooltip' | 'overlay';

interface TriggerProps {
  readonly render?: ReactElement;
  readonly nativeButton?: boolean;
  readonly children?: ReactNode;
}

const TRIGGERS: Record<Kind, ComponentType<TriggerProps>> = {
  menu: Menu.Trigger,
  'sub-menu': Menu.SubTrigger,
  popover: Popover.Trigger,
  dialog: Dialog.Trigger,
};

/** The element that is a Tooltip trigger and an overlay trigger, nested in the order asked for. */
function Shared({ kind, nesting }: { readonly kind: Kind; readonly nesting: Nesting }): ReactElement {
  const Overlay = TRIGGERS[kind];
  const nativeButton = kind !== 'sub-menu';
  return nesting === 'tooltip outside' ? (
    <Tooltip.Trigger nativeButton={nativeButton} render={<Overlay />}>
      Label
    </Tooltip.Trigger>
  ) : (
    <Overlay render={<Tooltip.Trigger nativeButton={nativeButton} />}>Label</Overlay>
  );
}

function Example({
  kind,
  nesting,
  shown,
}: {
  readonly kind: Kind;
  readonly nesting: Nesting;
  readonly shown: Shown;
}): ReactElement {
  const overlayOpen = shown === 'overlay';
  const trigger = (
    <Tooltip.Root defaultOpen={shown === 'tooltip'}>
      <Shared kind={kind} nesting={nesting} />
      <Tooltip.Content>Tip</Tooltip.Content>
    </Tooltip.Root>
  );
  switch (kind) {
    case 'menu':
      return (
        <Menu.Root defaultOpen={overlayOpen}>
          {trigger}
          <Menu.Content>
            <Menu.Item>Edit</Menu.Item>
          </Menu.Content>
        </Menu.Root>
      );
    case 'sub-menu':
      return (
        <Menu.Root defaultOpen>
          <Menu.Trigger>Actions</Menu.Trigger>
          <Menu.Content>
            <Menu.Sub defaultOpen={overlayOpen}>
              {trigger}
              <Menu.SubContent>
                <Menu.Item>Email</Menu.Item>
              </Menu.SubContent>
            </Menu.Sub>
          </Menu.Content>
        </Menu.Root>
      );
    case 'popover':
      return (
        <Popover.Root defaultOpen={overlayOpen}>
          {trigger}
          <Popover.Content aria-label="Share link">Body</Popover.Content>
        </Popover.Root>
      );
    case 'dialog':
      return (
        <Dialog.Root defaultOpen={overlayOpen}>
          {trigger}
          <Dialog.Content>
            <Dialog.Title>Delete project</Dialog.Title>
          </Dialog.Content>
        </Dialog.Root>
      );
  }
}

const KINDS: readonly Kind[] = ['menu', 'sub-menu', 'popover', 'dialog'];
const NESTINGS: readonly Nesting[] = ['tooltip outside', 'overlay outside'];
const SHOWN: readonly { readonly shown: Shown; readonly state: string }[] = [
  { shown: 'nothing', state: 'closed' },
  { shown: 'tooltip', state: 'closed' },
  { shown: 'overlay', state: 'open' },
];
const ROWS = KINDS.flatMap((kind) =>
  NESTINGS.flatMap((nesting) => SHOWN.map(({ shown, state }) => ({ kind, nesting, shown, state }))),
);

describe('Tooltip trigger shared with an overlay trigger', () => {
  it.each(ROWS)(
    '$kind, $nesting, $shown: the overlay data-state and id show ($state)',
    async ({ kind, nesting, shown, state }) => {
      render(<Example kind={kind} nesting={nesting} shown={shown} />);
      const trigger = await screen.findByText('Label');
      await waitFor(() => {
        expect(trigger.getAttribute('data-state')).toBe(state);
      });
      // The tooltip describes the trigger by an element whose id starts with the id of the tooltip.
      const described = trigger.getAttribute('aria-describedby')?.split(' ').at(-1) ?? '';
      const tooltipId = described.slice(0, described.lastIndexOf('-'));
      expect(tooltipId).not.toBe('');
      expect(trigger.id).toMatch(/-trigger$/);
      expect(trigger.id).not.toBe(`${tooltipId}-trigger`);
      if (shown === 'tooltip') expect(document.querySelector('.cck-tooltip__content')).not.toBeNull();
      // The menu names its content by the trigger id.
      if (shown === 'overlay' && kind === 'menu') {
        expect(document.querySelector(`[aria-labelledby="${trigger.id}"]`)).not.toBeNull();
      }
    },
  );

  it('keeps the data-state and the id of a tooltip trigger with no overlay', async () => {
    render(
      <Tooltip.Root defaultOpen>
        <Tooltip.Trigger>Label</Tooltip.Trigger>
        <Tooltip.Content>Tip</Tooltip.Content>
      </Tooltip.Root>,
    );
    const trigger = await screen.findByText('Label');
    expect(trigger.getAttribute('data-state')).toBe('open');
    expect(trigger.id).toMatch(/-trigger$/);
  });
});
