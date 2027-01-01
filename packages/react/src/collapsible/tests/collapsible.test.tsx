// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { must } from '../../internal/tests/choice-fixtures';
import { Collapsible, type CollapsibleChangeDetails } from '../index';
import { contentOf, Example } from './fixtures';

afterEach(cleanup);

const trigger = (): HTMLElement => screen.getByRole('button', { name: 'Details' });

describe('Collapsible state', () => {
  it('starts closed with the parts of the anatomy', () => {
    render(<Example />);
    const button = trigger();
    const content = contentOf(button);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.getAttribute('type')).toBe('button');
    expect(button.className).toBe('cck-collapsible__trigger');
    expect(button.getAttribute('data-state')).toBe('closed');
    expect(content.className).toBe('cck-collapsible__content');
    expect(content.hasAttribute('hidden')).toBe(true);
    expect(content.getAttribute('data-state')).toBe('closed');
    expect(content.hasAttribute('role')).toBe(false);
    const root = button.closest('.cck-collapsible');
    expect(root?.tagName).toBe('DIV');
    expect(root?.getAttribute('data-state')).toBe('closed');
    expect(root?.hasAttribute('data-disabled')).toBe(false);
    expect(root?.hasAttribute('role')).toBe(false);
  });

  it('starts open with defaultOpen and toggles on click', async () => {
    render(<Example defaultOpen />);
    const button = trigger();
    const content = contentOf(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(content.hasAttribute('hidden')).toBe(false);
    expect(content.textContent).toContain('Orders leave');
    await userEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.getAttribute('data-state')).toBe('closed');
    expect(content.hasAttribute('hidden')).toBe(true);
    await userEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(content.hasAttribute('hidden')).toBe(false);
  });

  it('toggles with Enter and Space on the native button', async () => {
    render(<Example />);
    trigger().focus();
    await userEvent.keyboard('{Enter}');
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    await userEvent.keyboard(' ');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });

  it('shows a change at once over an `open` the parent keeps, and follows a new one', async () => {
    const { rerender } = render(<Example open={false} />);
    await userEvent.click(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    rerender(<Example open={false} />);
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    rerender(<Example open />);
    rerender(<Example open={false} />);
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });

  it('does nothing on a click that the author handler prevented', async () => {
    render(
      <Collapsible.Root>
        <Collapsible.Trigger
          onClick={(event) => {
            event.preventDefault();
          }}
        >
          Details
        </Collapsible.Trigger>
        <Collapsible.Content>x</Collapsible.Content>
      </Collapsible.Root>,
    );
    await userEvent.click(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });

  it('disables the trigger and ignores a click, while a bound value still changes it', async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Example disabled onOpenChange={onOpenChange} />);
    const button = trigger();
    expect(button.hasAttribute('disabled')).toBe(true);
    expect(button.hasAttribute('data-disabled')).toBe(true);
    expect(button.closest('.cck-collapsible')?.hasAttribute('data-disabled')).toBe(true);
    expect(contentOf(button).hasAttribute('data-disabled')).toBe(true);
    await userEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    rerender(<Example disabled open onOpenChange={onOpenChange} />);
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe('Collapsible change callback', () => {
  function Controlled({
    onChange,
  }: {
    readonly onChange: (open: boolean, d: CollapsibleChangeDetails) => void;
  }): ReactElement {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button
          onClick={() => {
            setOpen((value) => !value);
          }}
        >
          outside
        </button>
        <Collapsible.Root
          open={open}
          onOpenChange={(next, details) => {
            onChange(next, details);
            setOpen(next);
          }}
        >
          <Collapsible.Trigger>Details</Collapsible.Trigger>
          <Collapsible.Content>text</Collapsible.Content>
        </Collapsible.Root>
      </>
    );
  }

  it('fires once per user toggle with the new value and the reason trigger, and not for a bound write', async () => {
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    await userEvent.click(trigger());
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]?.[0]).toBe(true);
    const details = onChange.mock.calls[0]?.[1] as CollapsibleChangeDetails;
    expect(details.reason).toBe('trigger');
    expect(details.event).toBeInstanceOf(Event);
    await userEvent.click(screen.getByRole('button', { name: 'outside' }));
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(onChange).toHaveBeenCalledTimes(1);
    await userEvent.click(trigger());
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange.mock.calls[1]?.[0]).toBe(true);
  });

  it('fires for an uncontrolled toggle too', async () => {
    const onOpenChange = vi.fn();
    render(<Example onOpenChange={onOpenChange} />);
    await userEvent.click(trigger());
    await userEvent.click(trigger());
    expect(onOpenChange.mock.calls.map((call) => call[0] as boolean)).toEqual([true, false]);
  });
});

describe('Collapsible with several triggers, nested roots and misuse', () => {
  it('toggles the one state from each trigger and gives each the same ARIA', async () => {
    render(
      <Collapsible.Root>
        <Collapsible.Trigger>Open it</Collapsible.Trigger>
        <Collapsible.Content>
          text <Collapsible.Trigger>Close it</Collapsible.Trigger>
        </Collapsible.Content>
      </Collapsible.Root>,
    );
    const first = screen.getByRole('button', { name: 'Open it' });
    await userEvent.click(first);
    const second = screen.getByRole('button', { name: 'Close it' });
    expect(second.getAttribute('aria-controls')).toBe(first.getAttribute('aria-controls'));
    expect(second.getAttribute('aria-expanded')).toBe('true');
    await userEvent.click(second);
    expect(first.getAttribute('aria-expanded')).toBe('false');
  });

  it('gives a part to its nearest root', async () => {
    render(
      <Collapsible.Root defaultOpen>
        <Collapsible.Trigger>Outer</Collapsible.Trigger>
        <Collapsible.Content>
          <Collapsible.Root>
            <Collapsible.Trigger>Inner</Collapsible.Trigger>
            <Collapsible.Content>inner text</Collapsible.Content>
          </Collapsible.Root>
        </Collapsible.Content>
      </Collapsible.Root>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Inner' }));
    expect(screen.getByRole('button', { name: 'Inner' }).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('button', { name: 'Outer' }).getAttribute('aria-expanded')).toBe('true');
    await userEvent.click(screen.getByRole('button', { name: 'Outer' }));
    expect(screen.getByRole('button', { name: 'Outer' }).getAttribute('aria-expanded')).toBe('false');
  });

  it.each([
    ['Collapsible.Trigger', <Collapsible.Trigger key="t">x</Collapsible.Trigger>],
    ['Collapsible.Indicator', <Collapsible.Indicator key="i" />],
    ['Collapsible.Content', <Collapsible.Content key="c">x</Collapsible.Content>],
  ])('throws the named error for %s outside a root', (name, element) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(element)).toThrow(`CocoKits: <${name}> must be placed within <Collapsible.Root>.`);
    error.mockRestore();
  });

  it('forwards the id, style, ARIA and data attributes of the author', () => {
    render(
      <Collapsible.Root id="r" data-x="1" style={{ color: 'red' }}>
        <Collapsible.Trigger id="t" aria-label="Toggle" data-y="2" />
        <Collapsible.Content data-z="3">x</Collapsible.Content>
      </Collapsible.Root>,
    );
    const button = screen.getByRole('button', { name: 'Toggle' });
    expect(button.id).toBe('t');
    expect(button.getAttribute('data-y')).toBe('2');
    const root = must(button.closest<HTMLElement>('.cck-collapsible'));
    expect(root.id).toBe('r');
    expect(root.style.color).toBe('red');
    expect(root.getAttribute('data-x')).toBe('1');
  });
});
