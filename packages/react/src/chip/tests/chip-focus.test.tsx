// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Chip } from '../index';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

interface Spec {
  readonly name: string;
  readonly disabled?: boolean;
  readonly selectable?: boolean;
}

/** Removable chips in one row. The author drops a chip on Enter on its remove button or on Delete in the chip. */
function Chips({
  initial,
  before = true,
  keep = false,
}: {
  readonly initial: readonly Spec[];
  readonly before?: boolean;
  readonly keep?: boolean;
}): ReactElement {
  const [specs, setSpecs] = useState(initial);
  const drop = (name: string): void => {
    if (!keep) setSpecs((current) => current.filter((spec) => spec.name !== name));
  };
  return (
    <>
      {before && <button>before</button>}
      <div>
        {specs.map((spec) => (
          <Chip
            key={spec.name}
            removable
            disabled={spec.disabled}
            {...(spec.selectable ? { defaultSelected: false } : {})}
            onRemove={() => {
              drop(spec.name);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Delete') drop(spec.name);
            }}
          >
            {spec.name}
          </Chip>
        ))}
      </div>
      <button>after</button>
      <button
        onClick={() => {
          drop('one');
        }}
      >
        drop
      </button>
    </>
  );
}

const names = (...list: string[]): Spec[] => list.map((name) => ({ name }));
const remove = (name: string): HTMLElement => screen.getByRole('button', { name: `Remove ${name}` });

describe('Chip focus after a standalone chip leaves', () => {
  it.each([
    { row: 'chip 1 of 3', specs: names('one', 'two', 'three'), from: 'one', target: () => remove('two') },
    { row: 'chip 2 of 3', specs: names('one', 'two', 'three'), from: 'two', target: () => remove('three') },
    { row: 'chip 3 of 3', specs: names('one', 'two', 'three'), from: 'three', target: () => remove('two') },
    {
      row: 'chip 1, chip 2 disabled',
      specs: [{ name: 'one' }, { name: 'two', disabled: true }, { name: 'three' }],
      from: 'one',
      target: () => remove('three'),
    },
    {
      row: 'chip 2, chips 1 and 3 disabled',
      specs: [{ name: 'one', disabled: true }, { name: 'two' }, { name: 'three', disabled: true }],
      from: 'two',
      target: () => screen.getByRole('button', { name: 'before' }),
    },
  ])('moves focus from the remove button of $row', async ({ specs, from, target }) => {
    const user = userEvent.setup();
    render(<Chips initial={specs} />);
    act(() => {
      remove(from).focus();
    });
    await user.keyboard('{Enter}');
    expect(screen.queryByText(from)).toBeNull();
    expect(document.activeElement).toBe(target());
  });

  it('moves focus to the button after the chips when the only chip leaves and nothing is before', async () => {
    const user = userEvent.setup();
    render(<Chips initial={names('one')} before={false} />);
    act(() => {
      remove('one').focus();
    });
    await user.keyboard('{Enter}');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'after' }));
  });

  it('moves focus from the toggle of a selectable chip to the toggle of the next chip', async () => {
    const user = userEvent.setup();
    render(
      <Chips
        initial={[
          { name: 'one', selectable: true },
          { name: 'two', selectable: true },
        ]}
      />,
    );
    act(() => {
      screen.getByRole('button', { name: 'one' }).focus();
    });
    await user.keyboard('{Delete}');
    expect(screen.queryByText('one')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'two' }));
  });

  it('leaves focus on the remove button when the author keeps the chip', async () => {
    const user = userEvent.setup();
    render(<Chips initial={names('one', 'two')} keep />);
    act(() => {
      remove('one').focus();
    });
    await user.keyboard('{Enter}');
    await Promise.resolve();
    expect(document.activeElement).toBe(remove('one'));
  });

  it('leaves focus alone when it is elsewhere as the chip leaves', async () => {
    const user = userEvent.setup();
    render(<Chips initial={names('one', 'two')} />);
    act(() => {
      remove('one').focus();
    });
    act(() => {
      screen.getByRole('button', { name: 'after' }).focus();
    });
    await user.click(screen.getByRole('button', { name: 'drop' }));
    expect(screen.queryByText('one')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'drop' }));
  });

  // Spec B7: "Another element; the author's code removes a chip | Focus unchanged", after a blur to nothing.
  it('moves no focus when the chip leaves after focus went nowhere', async () => {
    render(<Chips initial={names('one', 'two')} />);
    act(() => {
      remove('one').focus();
    });
    act(() => {
      remove('one').blur();
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(document.activeElement).toBe(document.body);
    fireEvent.click(screen.getByRole('button', { name: 'drop' }));
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.queryByText('one')).toBeNull();
    expect(document.activeElement).toBe(document.body);
  });
});
