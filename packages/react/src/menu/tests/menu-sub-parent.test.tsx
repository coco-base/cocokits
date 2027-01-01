// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Menu, type MenuSubChangeDetails } from '../index';
import { nextFrame, stubTopLayer, trigger } from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Reflect.deleteProperty(Element.prototype, 'getAnimations');
  document.body.innerHTML = '';
});

type Report = readonly [level: string, open: boolean, reason: string, event: Event | null];
const reports: Report[] = [];
const report =
  (level: string) =>
  (open: boolean, details: MenuSubChangeDetails): void => {
    reports.push([level, open, details.reason, details.event]);
    // The close with the menu cannot be refused.
    if (details.reason === 'parent') details.cancel();
  };
beforeEach(() => {
  reports.length = 0;
});

const settle = (): Promise<void> =>
  act(async () => {
    for (let frame = 0; frame < 3; frame++) await nextFrame();
  });
const item = (name: string): HTMLElement => screen.getByRole('menuitem', { name });
const menus = (): number => document.querySelectorAll('[role="menu"]').length;
const states = (): string => screen.getByTestId('states').textContent;

/** A menu with a submenu in a submenu. With `isBound` the parent holds the open state of all three. */
function Nested({ isBound }: { readonly isBound: boolean }): ReactElement {
  const [root, setRoot] = useState(false);
  const [first, setFirst] = useState(false);
  const [second, setSecond] = useState(false);
  const bind = (level: string, open: boolean, setOpen: (open: boolean) => void): object => ({
    ...(isBound && { open }),
    onOpenChange: (next: boolean, details: MenuSubChangeDetails) => {
      report(level)(next, details);
      setOpen(next);
    },
  });
  return (
    <StrictMode>
      <output data-testid="states">{[root, first, second].join()}</output>
      <button
        type="button"
        data-testid="close"
        onClick={() => {
          setRoot(false);
        }}
      />
      <Menu.Root open={root} onOpenChange={setRoot}>
        <Menu.Trigger>Actions</Menu.Trigger>
        <Menu.Content>
          <Menu.Item>Edit</Menu.Item>
          <Menu.Sub {...bind('first', first, setFirst)}>
            <Menu.SubTrigger>Share</Menu.SubTrigger>
            <Menu.SubContent>
              <Menu.Item>Email</Menu.Item>
              <Menu.Sub {...bind('second', second, setSecond)}>
                <Menu.SubTrigger>More</Menu.SubTrigger>
                <Menu.SubContent>
                  <Menu.Item>Export</Menu.Item>
                </Menu.SubContent>
              </Menu.Sub>
            </Menu.SubContent>
          </Menu.Sub>
        </Menu.Content>
      </Menu.Root>
    </StrictMode>
  );
}

const press = async (element: HTMLElement): Promise<void> => {
  await userEvent.click(element);
  await settle();
};

// A press outside the whole menu also closes each submenu by itself, with its own reason.
const closes = [
  { how: 'an item', reason: 'parent', close: () => press(item('Export')) },
  { how: 'a press outside', reason: 'outside-press', close: () => press(document.body) },
  { how: 'the trigger', reason: 'outside-press', close: () => press(trigger()) },
  {
    how: 'the parent',
    reason: 'parent',
    close: () => {
      // A plain click, without the pointer events that count as a press outside.
      fireEvent.click(screen.getByTestId('close'));
      return settle();
    },
  },
];

const byParent = (level: string): Report => [level, false, 'parent', null];
const byLevel = (): Report[] => reports.toSorted(([a], [b]) => a.localeCompare(b));

describe.each([
  { isBound: true, hasExit: false },
  { isBound: false, hasExit: false },
  { isBound: true, hasExit: true },
])('a submenu whose menu closes (bound: $isBound, exit animation: $hasExit)', ({ isBound, hasExit }) => {
  beforeEach(() => {
    if (!hasExit) return;
    Element.prototype.getAnimations = function (this: Element) {
      if (this.getAttribute('data-state') !== 'closed') return [];
      const finished = new Promise((resolve) => setTimeout(resolve, 20));
      return [{ animationName: 'exit', finished } as unknown as Animation];
    };
  });

  async function openAll(): Promise<void> {
    render(<Nested isBound={isBound} />);
    await settle();
    await press(trigger());
    await press(item('Share'));
    await press(item('More'));
    expect(menus()).toBe(3);
    expect(states()).toBe('true,true,true');
    expect(reports.map(([level, open]) => [level, open])).toEqual([
      ['first', true],
      ['second', true],
    ]);
    reports.length = 0;
  }

  it.each(closes)('each level reports once after a close by $how, and stays closed', async ({ reason, close }) => {
    await openAll();
    await close();
    await act(() => new Promise((resolve) => setTimeout(resolve, 60)));
    expect(menus()).toBe(0);
    expect(byLevel()).toEqual(
      ['first', 'second'].map((level): unknown[] => [
        level,
        false,
        reason,
        reason === 'parent' ? null : expect.any(Event),
      ]),
    );
    expect(states()).toBe('false,false,false');
    await press(trigger());
    expect(menus()).toBe(1);
    expect(reports).toHaveLength(2);
  });

  it('only the inner one reports the close of the submenu around it, which reports its own reason', async () => {
    await openAll();
    act(() => {
      item('Email').focus();
    });
    await userEvent.keyboard('{ArrowLeft}');
    await settle();
    expect(byLevel()).toEqual([['first', false, 'key', expect.any(Event)], byParent('second')]);
    expect(states()).toBe('true,false,false');
  });
});

it('reports nothing for a submenu that is closed, and nothing when the menu mounts', async () => {
  render(<Nested isBound />);
  await settle();
  await press(trigger());
  await press(trigger());
  expect(reports).toEqual([]);
});
