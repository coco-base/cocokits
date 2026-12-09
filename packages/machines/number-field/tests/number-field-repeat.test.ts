import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createStepRepeat, STEP_REPEAT_DELAY, STEP_REPEAT_TICK, type StepRepeatTarget } from '../index';

class Target extends EventTarget {
  count(type: string): number {
    return this.registered.filter((entry) => entry.type === type && entry.active).length;
  }
  readonly registered: { type: string; listener: unknown; active: boolean }[] = [];
  override addEventListener(type: string, listener: EventListenerOrEventListenerObject | null): void {
    super.addEventListener(type, listener);
    this.registered.push({ type, listener, active: true });
  }
  override removeEventListener(type: string, listener: EventListenerOrEventListenerObject | null): void {
    super.removeEventListener(type, listener);
    for (const entry of this.registered) if (entry.type === type && entry.listener === listener) entry.active = false;
  }
}

class Button extends Target implements StepRepeatTarget {
  readonly view = new Target();
  readonly ownerDocument = Object.assign(new Target(), { defaultView: this.view });
}

function pointer(type: string, init: { pointerType?: string; button?: number } = {}): Event {
  return Object.assign(new Event(type, { cancelable: true }), { pointerType: 'mouse', button: 0, ...init });
}

function setup(over: { stepResult?: () => boolean; disabled?: () => boolean } = {}) {
  const button = new Button();
  const steps: string[] = [];
  const focus = vi.fn();
  const stop = createStepRepeat(button, {
    step: (event) => {
      steps.push(event.type);
      return over.stepResult?.() ?? true;
    },
    focusInput: focus,
    isDisabled: over.disabled ?? (() => false),
  });
  const listeners = () =>
    button.count('pointerup') +
    button.ownerDocument.count('pointerup') +
    button.ownerDocument.count('pointercancel') +
    button.count('pointerleave') +
    button.view.count('blur');
  return { button, steps, focus, stop, listeners };
}

const press = (button: Button, init?: { pointerType?: string; button?: number }): Event => {
  const event = pointer('pointerdown', init);
  button.dispatchEvent(event);
  return event;
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('createStepRepeat', () => {
  it('uses 400 ms and 60 ms', () => {
    expect([STEP_REPEAT_DELAY, STEP_REPEAT_TICK]).toEqual([400, 60]);
  });

  it('steps at once on a mouse press, focuses the input and keeps the button from taking focus', () => {
    const { button, steps, focus } = setup();
    const event = press(button);
    expect(steps).toEqual(['pointerdown']);
    expect(focus).toHaveBeenCalledOnce();
    expect(event.defaultPrevented).toBe(true);
  });

  it('treats a pen as a mouse', () => {
    const { button, steps } = setup();
    press(button, { pointerType: 'pen' });
    expect(steps).toHaveLength(1);
  });

  it('repeats every 60 ms after 400 ms and stops on pointer up', () => {
    const { button, steps } = setup();
    press(button);
    vi.advanceTimersByTime(399);
    expect(steps).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(steps).toHaveLength(2);
    vi.advanceTimersByTime(120);
    expect(steps).toHaveLength(4);
    button.ownerDocument.dispatchEvent(pointer('pointerup'));
    vi.advanceTimersByTime(1000);
    expect(steps).toHaveLength(4);
  });

  it.each([
    ['pointercancel', (button: Button) => button.ownerDocument.dispatchEvent(pointer('pointercancel'))],
    ['pointer leaves the button', (button: Button) => button.dispatchEvent(pointer('pointerleave'))],
    ['window blur', (button: Button) => button.view.dispatchEvent(new Event('blur'))],
  ])('stops a hold on %s, armed and repeating', (_name, stopIt) => {
    const armed = setup();
    press(armed.button);
    stopIt(armed.button);
    vi.advanceTimersByTime(1000);
    expect(armed.steps).toHaveLength(1);
    expect(armed.listeners()).toBe(0);

    const repeating = setup();
    press(repeating.button);
    vi.advanceTimersByTime(500);
    const before = repeating.steps.length;
    stopIt(repeating.button);
    vi.advanceTimersByTime(1000);
    expect(repeating.steps).toHaveLength(before);
    expect(repeating.listeners()).toBe(0);
  });

  it('does not step or focus on a touch press, and steps once on a release before the delay', () => {
    const { button, steps, focus } = setup();
    press(button, { pointerType: 'touch' });
    expect(steps).toEqual([]);
    expect(focus).not.toHaveBeenCalled();
    vi.advanceTimersByTime(399);
    button.ownerDocument.dispatchEvent(pointer('pointerup', { pointerType: 'touch' }));
    expect(steps).toEqual(['pointerup']);
    vi.advanceTimersByTime(2000);
    expect(steps).toHaveLength(1);
  });

  it('repeats a touch hold after 400 ms and does not step again on release', () => {
    const { button, steps } = setup();
    press(button, { pointerType: 'touch' });
    vi.advanceTimersByTime(400);
    expect(steps).toHaveLength(1);
    vi.advanceTimersByTime(60);
    expect(steps).toHaveLength(2);
    button.ownerDocument.dispatchEvent(pointer('pointerup', { pointerType: 'touch' }));
    expect(steps).toHaveLength(2);
  });

  it('does nothing for a touch the browser took for scrolling (pointercancel)', () => {
    const { button, steps } = setup();
    press(button, { pointerType: 'touch' });
    button.ownerDocument.dispatchEvent(pointer('pointercancel', { pointerType: 'touch' }));
    vi.advanceTimersByTime(2000);
    expect(steps).toEqual([]);
  });

  it('steps once on a click without a pointer press, never on the click that follows a press', () => {
    const { button, steps } = setup();
    button.dispatchEvent(Object.assign(new Event('click'), { detail: 0 }));
    expect(steps).toEqual(['click']);
    button.dispatchEvent(Object.assign(new Event('click'), { detail: 1 }));
    expect(steps).toEqual(['click']);
  });

  it('does nothing for the secondary button or a disabled stepper', () => {
    const { button, steps, focus } = setup();
    press(button, { button: 2 });
    expect(steps).toEqual([]);
    expect(focus).not.toHaveBeenCalled();

    const disabled = setup({ disabled: () => true });
    press(disabled.button);
    disabled.button.dispatchEvent(Object.assign(new Event('click'), { detail: 0 }));
    expect(disabled.steps).toEqual([]);
  });

  it('stops when a step moves nothing (the limit)', () => {
    let left = 3;
    const { button, steps, listeners } = setup({ stepResult: () => left-- > 0 });
    press(button);
    vi.advanceTimersByTime(400 + 60 * 10);
    expect(steps).toHaveLength(4);
    expect(listeners()).toBe(0);
  });

  it('does not arm a repeat when the press itself moves nothing', () => {
    const { button, steps, listeners } = setup({ stepResult: () => false });
    press(button);
    vi.advanceTimersByTime(2000);
    expect(steps).toHaveLength(1);
    expect(listeners()).toBe(0);
  });

  it('stops when the field becomes disabled during a hold', () => {
    let disabled = false;
    const { button, steps } = setup({ disabled: () => disabled });
    press(button);
    vi.advanceTimersByTime(400);
    disabled = true;
    vi.advanceTimersByTime(1000);
    expect(steps).toHaveLength(2);
  });

  it('leaves no timer and no listener after removal, during a hold too', () => {
    const { button, steps, stop, listeners } = setup();
    press(button);
    vi.advanceTimersByTime(500);
    stop();
    expect(vi.getTimerCount()).toBe(0);
    expect(listeners()).toBe(0);
    expect(button.count('pointerdown') + button.count('click')).toBe(0);
    const before = steps.length;
    press(button);
    expect(steps).toHaveLength(before);
  });

  it('has listeners only while a hold lasts', () => {
    const { button, listeners } = setup();
    expect(listeners()).toBe(0);
    press(button);
    expect(listeners()).toBeGreaterThan(0);
    button.ownerDocument.dispatchEvent(pointer('pointerup'));
    expect(listeners()).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });
});
