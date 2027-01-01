// @vitest-environment jsdom
import { act, cleanup, render, renderHook } from '@testing-library/react';
import type { ReasonChangeEvent } from '@cocokits/shared';
import { StrictMode, useState, type ReactElement } from 'react';
import { flushSync } from 'react-dom';
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import type { CancelableChangeDetails } from '../cancelable-change-details';
import { useControllableState } from '../use-controllable-state';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

type Change = ReasonChangeEvent<'user' | 'other'>;
const user = { reason: 'user', event: null } as const;
const other = { reason: 'other', event: null } as const;

const options = (value: boolean | undefined, onChange?: (value: boolean, event: Change) => void) => ({
  value,
  defaultValue: false,
  onChange,
  name: 'test',
});

describe('useControllableState', () => {
  it('changes its own state when unbound, and reports only a change', () => {
    const onChange = vi.fn();
    const { result } = renderHook(() => useControllableState(options(undefined, onChange)));
    act(() => {
      result.current[1](false, user);
    });
    expect(onChange).not.toHaveBeenCalled();
    act(() => {
      result.current[1](true, user);
    });
    expect(result.current[0]).toBe(true);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(true, { value: true, reason: 'user', event: null });
  });

  it('changes at once when bound, and keeps the change while the parent passes the same value', () => {
    const onChange = vi.fn();
    const { result, rerender } = renderHook(({ value }) => useControllableState(options(value, onChange)), {
      initialProps: { value: false as boolean | undefined },
    });
    act(() => {
      result.current[1](true, user);
    });
    expect(result.current[0]).toBe(true);
    rerender({ value: false });
    expect(result.current[0]).toBe(true);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(true, { value: true, reason: 'user', event: null });
  });

  it('takes a changed value of the parent while rendering, and reports nothing', () => {
    const onChange = vi.fn();
    const shown: boolean[] = [];
    const { rerender } = renderHook(
      ({ value }) => {
        const [state] = useControllableState(options(value, onChange));
        shown.push(state);
      },
      { initialProps: { value: false as boolean | undefined } },
    );
    shown.length = 0;
    rerender({ value: true });
    expect(new Set(shown)).toEqual(new Set([true]));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('compares two values of the parent with isSameValue', () => {
    const { result, rerender } = renderHook(
      ({ value }) =>
        useControllableState<Date, Change>({
          value,
          defaultValue: new Date(0),
          onChange: undefined,
          name: 'test',
          isSameValue: (a, b) => a.getTime() === b.getTime(),
        }),
      { initialProps: { value: new Date(1) } },
    );
    act(() => {
      result.current[1](new Date(2), user);
    });
    rerender({ value: new Date(1) });
    expect(result.current[0].getTime()).toBe(2);
    rerender({ value: new Date(3) });
    expect(result.current[0].getTime()).toBe(3);
  });

  it('keeps the last value when the parent stops to pass one, and warns', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { result, rerender } = renderHook(({ value }) => useControllableState(options(value)), {
      initialProps: { value: true as boolean | undefined },
    });
    rerender({ value: undefined });
    expect(result.current[0]).toBe(true);
    expect(error).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('changed from controlled to uncontrolled'));
  });

  it.each([true, false])('shows what the parent writes synchronously in the handler (cancelable %s)', (cancelable) => {
    let change: () => void = () => undefined;
    function Child({ value, onChange }: { value: string; onChange: (next: string) => void }): ReactElement {
      const [state, setState] = useControllableState<string, CancelableChangeDetails<'user'>>({
        value,
        defaultValue: '',
        onChange,
        name: 'test',
        cancelable,
      });
      change = () => void setState('typed', user);
      return <output>{state}</output>;
    }
    function Parent(): ReactElement {
      const [value, setValue] = useState('start');
      return (
        <Child
          value={value}
          onChange={(next) => {
            flushSync(() => {
              setValue(next.toUpperCase());
            });
          }}
        />
      );
    }
    const { container } = render(
      <StrictMode>
        <Parent />
      </StrictMode>,
    );
    act(() => {
      change();
    });
    expect(container.textContent).toBe('TYPED');
  });

  it('gives the same setter on every render, and its argument has no value', () => {
    const { result, rerender } = renderHook(() => useControllableState(options(undefined)));
    const first = result.current[1];
    rerender();
    expect(result.current[1]).toBe(first);
    expectTypeOf<keyof Parameters<typeof first>[1]>().toEqualTypeOf<'reason' | 'event'>();
  });

  it('gives onChange an event type with the value', () => {
    type OnChange = NonNullable<Parameters<typeof useControllableState<boolean, Change>>[0]['onChange']>;
    expectTypeOf<Parameters<OnChange>[1]['value']>().toEqualTypeOf<boolean>();
  });

  it.each([undefined, false])('reports a second request before the next render against the first one (%s)', (value) => {
    const onChange = vi.fn();
    const { result } = renderHook(() => useControllableState(options(value, onChange)));
    act(() => {
      result.current[1](true, user);
      result.current[1](true, other);
    });
    expect(onChange).toHaveBeenCalledExactlyOnceWith(true, { value: true, reason: 'user', event: null });
  });

  describe('the quiet setter', () => {
    const setup = (start: boolean | undefined) => {
      const onChange = vi.fn();
      const view = renderHook(({ value }) => useControllableState(options(value, onChange)), {
        initialProps: { value: start },
      });
      return { ...view, onChange };
    };

    it('changes an unbound state without a report', () => {
      const { result, onChange } = setup(undefined);
      act(() => {
        result.current[2](true);
      });
      expect(result.current[0]).toBe(true);
      expect(onChange).not.toHaveBeenCalled();
    });

    it('keeps the value that the parent passes', () => {
      const { result } = setup(true);
      act(() => {
        result.current[2](false);
      });
      expect(result.current[0]).toBe(true);
    });

    it('changes a value that the user has changed away from the value of the parent', () => {
      const { result, onChange } = setup(false);
      act(() => {
        result.current[1](true, user);
      });
      onChange.mockClear();
      act(() => {
        result.current[2](false);
      });
      expect(result.current[0]).toBe(false);
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe('cancelable', () => {
    const cancelable = (
      value: boolean | undefined,
      onChange: (value: boolean, details: CancelableChangeDetails<'user'>) => void,
    ) => ({ value, defaultValue: false, onChange, name: 'test', cancelable: true });

    it('gives cancel() and isCanceled, and keeps an uncontrolled state when canceled', () => {
      const onChange = vi.fn((_value: boolean, details: CancelableChangeDetails<'user'>) => {
        expect(details.isCanceled).toBe(false);
        details.cancel();
        expect(details.isCanceled).toBe(true);
      });
      const { result } = renderHook(() => useControllableState(cancelable(undefined, onChange)));
      let accepted = true;
      act(() => {
        accepted = result.current[1](true, user);
      });
      expect(accepted).toBe(false);
      expect(result.current[0]).toBe(false);
      expect(onChange).toHaveBeenCalledWith(
        true,
        expect.objectContaining({ value: true, reason: 'user', isCanceled: true }),
      );
    });

    it('accepts a change that is not canceled', () => {
      const { result } = renderHook(() => useControllableState(cancelable(undefined, vi.fn())));
      let accepted = false;
      act(() => {
        accepted = result.current[1](true, user);
      });
      expect(accepted).toBe(true);
      expect(result.current[0]).toBe(true);
    });

    it('keeps a bound value too when canceled', () => {
      const { result } = renderHook(() =>
        useControllableState(
          cancelable(false, (_value, details) => {
            details.cancel();
          }),
        ),
      );
      let accepted = true;
      act(() => {
        accepted = result.current[1](true, user);
      });
      expect(accepted).toBe(false);
      expect(result.current[0]).toBe(false);
    });
  });
});
