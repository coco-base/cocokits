// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, type KeyboardEvent, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SegmentedFieldEdge } from '@cocokits/machines/date-field';
import { mergeProps } from '../merge-props';
import {
  SegmentElement,
  useSegmentedField,
  type SegmentedFieldArgs,
  type SegmentedFieldHandle,
} from '../segmented-field';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** A block that is none of the shipped ones: its own anatomy, two units, a reason of its own. */
const probe = { classes: { root: 'cck-probe', segment: 'cck-probe__segment' } };

type ProbeArgs = Partial<SegmentedFieldArgs<'option'>>;

interface ProbeProps extends ProbeArgs {
  readonly onHandle?: (handle: SegmentedFieldHandle<'option'>) => void;
  /** What the app puts on every segment, such as a handler that runs before the engine's. */
  readonly onSegmentKeyDown?: (event: KeyboardEvent<HTMLElement>) => void;
}

/** Tells the test about the handle after each commit. */
function HandleReport({
  handle,
  onHandle,
}: {
  readonly handle: SegmentedFieldHandle<'option'>;
  readonly onHandle: ProbeProps['onHandle'];
}): null {
  useEffect(() => {
    onHandle?.(handle);
  });
  return null;
}

function Probe({ onHandle, onSegmentKeyDown, ...args }: ProbeProps): ReactElement {
  const handle = useSegmentedField<'option'>({
    componentName: 'Probe',
    anatomy: probe,
    units: ['day', 'month'],
    locale: 'en-US',
    ariaLabel: 'Probe',
    ...args,
  });
  return (
    <>
      <HandleReport handle={handle} onHandle={onHandle} />
      <div {...mergeProps(handle.rootProps, { ref: handle.attachRoot })}>
        {handle.segments.map((segment) => (
          <SegmentElement key={segment.id} handle={handle} segment={segment} onKeyDown={onSegmentKeyDown} />
        ))}
        {handle.hiddenInput}
      </div>
      <button type="button">trigger</button>
      <button type="button">outside</button>
    </>
  );
}

const root = (): HTMLElement => {
  const element = document.querySelector<HTMLElement>('.cck-probe');
  if (!element) throw new Error('Expected the probe.');
  return element;
};
const unit = (type: string): HTMLElement => {
  const element = document.querySelector<HTMLElement>(`.cck-probe__segment[data-type="${type}"]`);
  if (!element) throw new Error(`Expected the ${type} segment.`);
  return element;
};

describe('a block built on the segmented field internals', () => {
  it('renders the segments of its own anatomy as direct children of the root, the hidden input apart', () => {
    render(<Probe />);
    const children = [...root().children];
    expect(children.slice(0, -1).every((child) => child.classList.contains('cck-probe__segment'))).toBe(true);
    expect(children.at(-1)?.tagName).toBe('INPUT');
    expect(root().getAttribute('role')).toBe('group');
    expect(root().querySelectorAll('*:not(.cck-probe__segment):not(input)')).toHaveLength(0);
  });

  it('gives each segment the id of the engine, with a counter for the literals', () => {
    render(<Probe id="p" />);
    expect([...root().children].slice(0, -1).map((child) => child.id)).toEqual(['p-month', 'p-literal-1', 'p-day']);
  });

  it('accepts typed digits, moves focus with the arrows and reports blur once', async () => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    const onFocus = vi.fn();
    render(<Probe onBlur={onBlur} onFocus={onFocus} />);
    await user.click(unit('month'));
    await user.keyboard('3');
    expect(unit('month').textContent).toBe('3');
    expect(document.activeElement).toBe(unit('day'));
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(unit('month'));
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).not.toHaveBeenCalled();
    await user.click(screen.getByText('outside'));
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('takes its host attributes from its own anatomy', () => {
    render(<Probe disabled required />);
    expect(root().classList.contains('cck-probe')).toBe(true);
    expect(root().hasAttribute('data-disabled')).toBe(true);
    expect(root().hasAttribute('data-required')).toBe(true);
  });
});

describe('the edge effect', () => {
  it('reports after-last for Right Arrow on the last segment and before-first for Left on the first', async () => {
    const user = userEvent.setup();
    const edges: SegmentedFieldEdge[] = [];
    render(<Probe onEdge={(edge) => edges.push(edge)} />);
    await user.click(unit('day'));
    await user.keyboard('{ArrowRight}');
    expect(edges).toEqual(['after-last']);
    expect(document.activeElement).toBe(unit('day'));
    await user.click(unit('month'));
    await user.keyboard('{ArrowLeft}');
    expect(edges).toEqual(['after-last', 'before-first']);
    await user.keyboard('{ArrowUp}{ArrowDown}{Home}');
    expect(edges).toHaveLength(2);
  });

  it('works unchanged without the hook', async () => {
    const user = userEvent.setup();
    render(<Probe />);
    await user.click(unit('day'));
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(unit('day'));
  });
});

describe('the key hook', () => {
  it('takes a key before the engine and leaves the default alone', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const seen: boolean[] = [];
    render(
      <Probe
        defaultValue="2026-12-05"
        onValueChange={onValueChange}
        onKeyDown={(event) => {
          if (event.altKey && event.key === 'ArrowDown') {
            seen.push(event.defaultPrevented);
            return true;
          }
          return false;
        }}
      />,
    );
    await user.click(unit('day'));
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    expect(seen).toEqual([false]);
    expect(unit('day').textContent).toBe('5');
    expect(onValueChange).not.toHaveBeenCalled();
    await user.keyboard('{ArrowDown}');
    expect(unit('day').textContent).toBe('4');
  });

  it('ignores a modified key without the hook', async () => {
    const user = userEvent.setup();
    render(<Probe defaultValue="2026-12-05" />);
    await user.click(unit('day'));
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    expect(unit('day').textContent).toBe('5');
  });

  it('does not call the hook for a key an app handler prevented', async () => {
    const user = userEvent.setup();
    const hook = vi.fn(() => false);
    render(
      <Probe
        defaultValue="2026-12-05"
        onKeyDown={hook}
        onSegmentKeyDown={(event) => {
          event.preventDefault();
        }}
      />,
    );
    await user.click(unit('day'));
    await user.keyboard('{ArrowUp}');
    expect(hook).not.toHaveBeenCalled();
    expect(unit('day').textContent).toBe('5');
  });
});

describe("the block's own value reason", () => {
  const given = new Date(2026, 5, 15, 9, 30);

  it.each([
    ['an empty field', undefined],
    ['a complete field', '2026-12-05'],
  ])('sets the value on %s and emits once with the reason', (_name, start) => {
    let handle: SegmentedFieldHandle<'option'> | undefined;
    const onValueChange = vi.fn();
    render(
      <Probe
        defaultValue={start}
        onValueChange={onValueChange}
        onHandle={(next) => {
          handle = next;
        }}
      />,
    );
    act(() => {
      handle?.setValue(given, 'option');
    });
    expect(unit('month').textContent).toBe('6');
    expect(unit('day').textContent).toBe('15');
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[0]).toEqual(given);
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'option' });
    expect(root().hasAttribute('data-dirty')).toBe(true);
  });

  it('sets the value on a half-filled field and empties every segment for null', async () => {
    const user = userEvent.setup();
    let handle: SegmentedFieldHandle<'option'> | undefined;
    const onValueChange = vi.fn();
    render(
      <Probe
        onValueChange={onValueChange}
        onHandle={(next) => {
          handle = next;
        }}
      />,
    );
    await user.click(unit('month'));
    await user.keyboard('3');
    act(() => {
      handle?.setValue(given, 'option');
    });
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(unit('month').textContent).toBe('6');
    act(() => {
      handle?.setValue(null, 'option');
    });
    expect(unit('month').textContent).toBe('mm');
    expect(unit('day').textContent).toBe('dd');
    expect(onValueChange.mock.calls[1]?.[0]).toBeNull();
  });

  it('keeps the reason of a shipped block closed to its own two reasons', () => {
    const args: SegmentedFieldArgs = {
      componentName: 'Probe',
      anatomy: probe,
      units: ['day'],
      locale: 'en-US',
      // @ts-expect-error A reason the block did not add is not in the union.
      onValueChange: (_value: Date | null, details: { reason: 'option' }) => details.reason,
    };
    expect(args.units).toEqual(['day']);
  });
});

describe('the focus boundary', () => {
  it('counts a registered button as inside the field', async () => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    const onFocus = vi.fn();
    let handle: SegmentedFieldHandle<'option'> | undefined;
    render(
      <Probe
        onBlur={onBlur}
        onFocus={onFocus}
        onHandle={(next) => {
          handle = next;
        }}
      />,
    );
    const stop = handle?.registerInside(screen.getByText('trigger'));
    await user.click(unit('month'));
    expect(onFocus).toHaveBeenCalledTimes(1);
    await user.click(screen.getByText('trigger'));
    expect(unit('month').closest('.cck-probe')?.hasAttribute('data-focused')).toBe(true);
    await user.click(unit('day'));
    expect(onBlur).not.toHaveBeenCalled();
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.click(screen.getByText('trigger'));
    await user.click(screen.getByText('outside'));
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(root().hasAttribute('data-touched')).toBe(true);
    expect(root().hasAttribute('data-focused')).toBe(false);
    stop?.();
  });

  it('reports a blur from a segment to the button after it is unregistered', async () => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    let handle: SegmentedFieldHandle<'option'> | undefined;
    render(
      <Probe
        onBlur={onBlur}
        onHandle={(next) => {
          handle = next;
        }}
      />,
    );
    const stop = handle?.registerInside(screen.getByText('trigger'));
    stop?.();
    await user.click(unit('month'));
    await user.click(screen.getByText('trigger'));
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});
