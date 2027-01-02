// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useEffect, useState, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Menu, type MenuSubChangeDetails, type MenuSubProps } from '../index';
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
const openMenus = (): number => document.querySelectorAll('[role="menu"][data-state="open"]').length;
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

/** Counts how often the exit of a closed element was waited for. */
let exits = 0;
/** Every closed element plays an exit animation of 20 ms, or until `end` is done. */
const stubExit = (end?: Promise<void>): void => {
  exits = 0;
  Element.prototype.getAnimations = function (this: Element) {
    if (this.getAttribute('data-state') !== 'closed') return [];
    exits += 1;
    const finished = end ?? new Promise((resolve) => setTimeout(resolve, 20));
    const effect = { getComputedTiming: () => ({ endTime: 20 }) };
    return [{ animationName: 'exit', playState: 'running', effect, finished } as unknown as Animation];
  };
};
const waitForExit = (): Promise<unknown> => act(() => new Promise((resolve) => setTimeout(resolve, 60)));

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
    if (hasExit) stubExit();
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
    await waitForExit();
    if (hasExit) expect(exits).toBeGreaterThan(0);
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

/** A menu with one submenu. With `keepsOpen` the parent takes each report and passes `true` again in an effect. */
function Kept({ keepsOpen, ...sub }: MenuSubProps & { readonly keepsOpen?: boolean }): ReactElement {
  const [isOpen, setOpen] = useState(true);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the case under test: a parent that does this
    if (!isOpen) setOpen(true);
  }, [isOpen]);
  return (
    <StrictMode>
      <Menu.Root>
        <Menu.Trigger>Actions</Menu.Trigger>
        <Menu.Content>
          <Menu.Sub
            {...sub}
            {...(keepsOpen && { open: isOpen })}
            onOpenChange={(open, details) => {
              report('sub')(open, details);
              setOpen(open);
            }}
          >
            <Menu.SubTrigger>Share</Menu.SubTrigger>
            <Menu.SubContent>
              <Menu.Item>Email</Menu.Item>
            </Menu.SubContent>
          </Menu.Sub>
        </Menu.Content>
      </Menu.Root>
    </StrictMode>
  );
}

describe.each([{ hasExit: false }, { hasExit: true }])(
  'a submenu that the parent keeps open (exit animation: $hasExit)',
  ({ hasExit }) => {
    it.each([{ open: true }, { defaultOpen: true }, { keepsOpen: true }])(
      'opens with each opening of the menu and reports each close once: %o',
      async (props) => {
        if (hasExit) stubExit();
        render(<Kept {...props} />);
        await settle();
        for (const count of [1, 2]) {
          await press(trigger());
          expect(menus()).toBe(2);
          await press(item('Email'));
          await waitForExit();
          expect(menus()).toBe(0);
          expect(reports).toEqual(Array.from({ length: count }, () => byParent('sub')));
        }
      },
    );
  },
);

describe('a menu that opens again during its exit animation', () => {
  let endExit = (): void => undefined;
  beforeEach(() => {
    stubExit(
      new Promise((resolve) => {
        endExit = resolve;
      }),
    );
  });
  const openAgain = async (): Promise<void> => {
    expect(openMenus()).toBe(0);
    await press(trigger());
    endExit();
    await settle();
  };

  it.each([{ open: true }, { defaultOpen: true }, { keepsOpen: true }])(
    'opens a submenu that the parent keeps open: %o',
    async (props) => {
      render(<Kept {...props} />);
      await settle();
      await press(trigger());
      await press(item('Email'));
      expect(menus()).toBe(2);
      await openAgain();
      expect(openMenus()).toBe(2);
      expect(reports).toEqual([byParent('sub')]);
      await press(item('Email'));
      expect(menus()).toBe(0);
      expect(reports).toEqual([byParent('sub'), byParent('sub')]);
    },
  );

  it('opens no submenu whose parent took the close', async () => {
    render(<Nested isBound />);
    await settle();
    await press(trigger());
    await press(item('Share'));
    await press(item('More'));
    await press(item('Export'));
    expect(menus()).toBe(3);
    await openAgain();
    expect(openMenus()).toBe(1);
    expect(states()).toBe('true,false,false');
  });

  it('opens no submenu that only the user opened', async () => {
    render(<Kept />);
    await settle();
    await press(trigger());
    await press(item('Share'));
    await press(item('Email'));
    expect(menus()).toBe(2);
    await openAgain();
    expect(openMenus()).toBe(1);
  });
});

it('reports nothing for a submenu that is closed, and nothing when the menu mounts', async () => {
  render(<Nested isBound />);
  await settle();
  await press(trigger());
  await press(trigger());
  expect(reports).toEqual([]);
});
