// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, type KeyboardEvent, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SegmentedFieldEdge } from '@cocokits/machines/date-field';
import { DateField } from '../../date-field';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { TimeField, type TimeFieldRootProps } from '../../time-field';
import { mergeProps } from '../merge-props';
import {
  SegmentElement,
  useSegmentedField,
  type SegmentedFieldArgs,
  type SegmentedFieldHandle,
} from '../segmented-field';
import { nextTask, strict } from './choice-fixtures';
import { loseFocusToPage, withUnheardBlur } from './focus-fixtures';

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

  // WebKit leaves the caret in the segment when a press, a key or the app moves the focus out, and sends the text there.
  it('ignores text for a segment that has lost the focus', () => {
    const onValueChange = vi.fn();
    render(<Probe defaultValue="2026-12-05" onValueChange={onValueChange} />);
    const day = unit('day');
    act(() => {
      day.focus();
    });
    act(() => {
      screen.getByText('outside').focus();
    });
    const input = new InputEvent('beforeinput', {
      inputType: 'insertText',
      data: '7',
      bubbles: true,
      cancelable: true,
    });
    act(() => {
      day.dispatchEvent(input);
    });
    expect(input.defaultPrevented).toBe(true);
    expect(unit('day').textContent).toBe('5');
    expect(document.activeElement).toBe(screen.getByText('outside'));
    expect(onValueChange).not.toHaveBeenCalled();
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

// A lock ends the visit with the blur that the browser sends. A removed segment ends it without one.
describe('data-focused when the browser takes the focus', () => {
  type Source = 'own prop' | 'FormField' | 'fieldset';
  type Lock = 'disabled' | 'readOnly';
  const onFocus = vi.fn();
  const onBlur = vi.fn();
  const fields = [
    {
      name: 'the Date field',
      unit: 'day',
      ui: (own: Partial<Record<Lock, boolean>>) => (
        <DateField.Root locale="en-US" defaultValue="2026-12-05" onFocus={onFocus} onBlur={onBlur} {...own} />
      ),
    },
    {
      name: 'the Time field',
      unit: 'minute',
      ui: (own: Partial<Record<Lock, boolean>>) => (
        <TimeField.Root locale="en-US" defaultValue="2026-12-05T14:35" onFocus={onFocus} onBlur={onBlur} {...own} />
      ),
    },
  ];
  const sources: readonly Source[] = ['own prop', 'FormField', 'fieldset'];
  const tree = ({ ui }: (typeof fields)[number], source: Source, lock: Lock, locked: boolean): ReactElement =>
    strict(
      <fieldset disabled={source === 'fieldset' && locked}>
        <FormField label={<Label>Name</Label>} {...(source === 'FormField' && { [lock]: locked })}>
          {ui(source === 'own prop' ? { [lock]: locked } : {})}
        </FormField>
      </fieldset>,
    );
  const group = (): HTMLElement => screen.getByRole('group', { name: 'Name' });
  const part = (type: string): HTMLElement => {
    const element = group().querySelector<HTMLElement>(`[data-type="${type}"]`);
    if (!element) throw new Error(`Expected the ${type} segment.`);
    return element;
  };
  const focusOn = (type: string): void => {
    act(() => {
      part(type).focus();
    });
  };
  const focusedMarks = (): number => document.querySelectorAll('[data-focused]').length;
  /** Nothing shows the focus, no blur was reported and the field is not touched. */
  const expectOnlyTheFactGone = (): void => {
    expect(focusedMarks()).toBe(0);
    expect(onBlur).not.toHaveBeenCalled();
    expect(group().hasAttribute('data-touched')).toBe(false);
    expect(onFocus).toHaveBeenCalledOnce();
  };
  const expectLeftOnce = (): void => {
    expect(focusedMarks()).toBe(0);
    expect(onBlur).toHaveBeenCalledOnce();
    expect(group().hasAttribute('data-touched')).toBe(true);
    expect(onFocus).toHaveBeenCalledOnce();
  };

  beforeEach(() => {
    onFocus.mockClear();
    onBlur.mockClear();
  });

  it.each(fields.flatMap((field) => sources.map((source) => ({ ...field, source }))))(
    '$name: goes with a lock by its $source, and comes back with the next focus only',
    async (row) => {
      const { rerender } = render(tree(row, row.source, 'disabled', false));
      const lock = async (locked: boolean): Promise<void> => {
        rerender(tree(row, row.source, 'disabled', locked));
        // The field hears of its fieldset from a mutation observer.
        await act(nextTask);
      };
      focusOn(row.unit);
      expect(focusedMarks()).toBeGreaterThan(0);
      await lock(true);
      expectOnlyTheFactGone();
      await loseFocusToPage();
      expect(document.activeElement).toBe(document.body);
      expectLeftOnce();
      await lock(false);
      expectLeftOnce();
      focusOn(row.unit);
      expect(onFocus).toHaveBeenCalledTimes(2);
      expect(focusedMarks()).toBeGreaterThan(0);
    },
  );

  it('drops the half-typed edit of a field that is disabled, as on leaving', async () => {
    const user = userEvent.setup();
    const { rerender } = render(tree(fields[0], 'own prop', 'disabled', false));
    await user.click(part('day'));
    await user.keyboard('{Delete}');
    expect(part('day').textContent).toBe('dd');
    rerender(tree(fields[0], 'own prop', 'disabled', true));
    await loseFocusToPage();
    expect(part('day').textContent).toBe('5');
  });

  it.each(fields.flatMap((field) => (['own prop', 'FormField'] as const).map((source) => ({ ...field, source }))))(
    '$name: stays with a read-only lock by its $source, which keeps the focus',
    async (row) => {
      const { rerender } = render(tree(row, row.source, 'readOnly', false));
      focusOn(row.unit);
      for (const locked of [true, false]) {
        rerender(tree(row, row.source, 'readOnly', locked));
        await act(nextTask);
        expect(document.activeElement).toBe(part(row.unit));
        expect(group().hasAttribute('data-focused')).toBe(true);
      }
    },
  );

  describe('a Time field that loses its seconds', () => {
    const clock = (granularity: TimeFieldRootProps['granularity']): ReactElement =>
      strict(
        <TimeField.Root
          aria-label="Name"
          locale="en-US"
          defaultValue="2026-12-05T14:35:20"
          granularity={granularity}
          onFocus={onFocus}
          onBlur={onBlur}
        />,
      );

    it('has no data-focused when the focus was on the second', () => {
      const { rerender } = render(clock('second'));
      focusOn('second');
      expect(group().hasAttribute('data-focused')).toBe(true);
      withUnheardBlur(() => {
        rerender(clock('minute'));
      });
      expect(document.activeElement).toBe(document.body);
      expectOnlyTheFactGone();
      focusOn('hour');
      expect(onFocus).toHaveBeenCalledTimes(2);
      expect(group().hasAttribute('data-focused')).toBe(true);
    });

    it('keeps data-focused when the focus is on the hour', () => {
      const { rerender } = render(clock('second'));
      focusOn('hour');
      rerender(clock('minute'));
      expect(document.activeElement).toBe(part('hour'));
      expect(group().hasAttribute('data-focused')).toBe(true);
    });
  });
});
