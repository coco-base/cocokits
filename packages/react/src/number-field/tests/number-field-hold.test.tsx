// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { useState, type ReactElement, type RefCallback } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NumberField, type NumberFieldStepperProps } from '../index';
import { Field, increase, spin } from './fixtures';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Dispatches a pointer event with the facts the repeat reads; jsdom has no `pointerType`. */
function pointer(
  target: EventTarget,
  type: 'pointerdown' | 'pointerup' | 'pointercancel' | 'pointerleave',
  pointerType = 'mouse',
  button = 0,
): void {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, button });
  Object.defineProperty(event, 'pointerType', { value: pointerType });
  act(() => {
    target.dispatchEvent(event);
  });
}

const wait = (ms: number): void => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};

/** A controlled field, so each step renders the parent and `stepper` makes the ref again. */
function Controlled({
  stepper,
  seen,
}: {
  readonly stepper: (ref: RefCallback<HTMLElement>) => NumberFieldStepperProps;
  readonly seen: (node: HTMLElement | null) => void;
}): ReactElement {
  const [value, setValue] = useState<number | null>(0);
  return (
    <NumberField.Root value={value} onValueChange={setValue}>
      <NumberField.Input aria-label="Quantity" />
      <NumberField.Increment
        {...stepper((node) => {
          seen(node);
        })}
      />
    </NumberField.Root>
  );
}

describe('NumberField hold to repeat', () => {
  it.each<[string, (ref: RefCallback<HTMLElement>) => NumberFieldStepperProps]>([
    ['the stepper', (ref) => ({ ref })],
    ['its `render` element', (ref) => ({ render: <button ref={ref} /> })],
  ])('goes on while the parent renders with a new inline `ref` on %s', (_name, stepper) => {
    const seen = vi.fn<(node: HTMLElement | null) => void>();
    render(<Controlled stepper={stepper} seen={seen} />);
    pointer(increase(), 'pointerdown');
    expect(spin().value).toBe('1');
    wait(400);
    expect(spin().value).toBe('2');
    wait(60);
    expect(spin().value).toBe('3');
    pointer(document, 'pointerup');
    wait(1000);
    expect(spin().value).toBe('3');
    expect(seen).toHaveBeenLastCalledWith(increase());
  });

  it('steps at once for a mouse press, after 400 ms starts to repeat every 60 ms, and stops on release', () => {
    const onValueChange = vi.fn();
    render(<Field defaultValue={0} onValueChange={onValueChange} />);
    pointer(increase(), 'pointerdown');
    expect(spin().value).toBe('1');
    expect(document.activeElement).toBe(spin());
    wait(399);
    expect(spin().value).toBe('1');
    wait(1);
    expect(spin().value).toBe('2');
    wait(60);
    expect(spin().value).toBe('3');
    wait(120);
    expect(spin().value).toBe('5');
    pointer(document, 'pointerup');
    wait(1000);
    expect(spin().value).toBe('5');
    expect(onValueChange).toHaveBeenCalledTimes(5);
    expect(onValueChange).toHaveBeenLastCalledWith(5, expect.objectContaining({ reason: 'increment-press' }));
  });

  it('takes no step for a touch press, one for a release before the delay', () => {
    render(<Field defaultValue={0} />);
    pointer(increase(), 'pointerdown', 'touch');
    expect(spin().value).toBe('0');
    expect(document.activeElement).not.toBe(spin());
    wait(200);
    pointer(document, 'pointerup', 'touch');
    expect(spin().value).toBe('1');
    wait(1000);
    expect(spin().value).toBe('1');
  });

  it('repeats a touch hold after the delay and takes no extra step on release', () => {
    render(<Field defaultValue={0} />);
    pointer(increase(), 'pointerdown', 'touch');
    wait(400);
    expect(spin().value).toBe('1');
    wait(120);
    expect(spin().value).toBe('3');
    pointer(document, 'pointerup', 'touch');
    expect(spin().value).toBe('3');
  });

  it.each([
    [
      'pointercancel',
      (): void => {
        pointer(document, 'pointercancel');
      },
    ],
    [
      'the pointer leaving the button',
      (): void => {
        pointer(increase(), 'pointerleave');
      },
    ],
    [
      'a window blur',
      (): void => {
        act(() => {
          window.dispatchEvent(new Event('blur'));
        });
      },
    ],
  ])('stops on %s', (_name, stop) => {
    render(<Field defaultValue={0} />);
    pointer(increase(), 'pointerdown');
    wait(460);
    expect(spin().value).toBe('3');
    stop();
    wait(1000);
    expect(spin().value).toBe('3');
  });

  it('stops at the limit', () => {
    render(<Field defaultValue={0} max={2} />);
    pointer(increase(), 'pointerdown');
    wait(2000);
    expect(spin().value).toBe('2');
    expect(increase().disabled).toBe(true);
  });

  it('does nothing for a secondary button or a disabled button', () => {
    const { rerender } = render(<Field defaultValue={0} />);
    pointer(increase(), 'pointerdown', 'mouse', 2);
    wait(1000);
    expect(spin().value).toBe('0');
    rerender(<Field defaultValue={0} disabled />);
    pointer(increase(), 'pointerdown');
    wait(1000);
    expect(spin().value).toBe('0');
  });

  it('stops when the field becomes read-only', () => {
    const { rerender } = render(<Field defaultValue={0} />);
    pointer(increase(), 'pointerdown');
    wait(400);
    expect(spin().value).toBe('2');
    rerender(<Field defaultValue={0} readOnly />);
    wait(1000);
    expect(spin().value).toBe('2');
  });

  it('leaves no timer and no listener when the component is removed during a hold', () => {
    const add = vi.spyOn(document, 'addEventListener');
    const remove = vi.spyOn(document, 'removeEventListener');
    const { unmount } = render(<Field defaultValue={0} />);
    pointer(increase(), 'pointerdown');
    wait(500);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    const added = add.mock.calls.map(([type]) => type).filter((type) => type.startsWith('pointer'));
    const removed = remove.mock.calls.map(([type]) => type).filter((type) => type.startsWith('pointer'));
    expect(added.length).toBeGreaterThan(0);
    expect([...new Set(removed)].sort()).toEqual([...new Set(added)].sort());
  });

  it('steps once for a click without a pointer press', () => {
    render(<Field defaultValue={0} />);
    act(() => {
      increase().click();
    });
    expect(spin().value).toBe('1');
  });
});
