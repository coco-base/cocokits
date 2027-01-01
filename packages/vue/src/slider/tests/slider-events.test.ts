// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, fireEvent } from '@testing-library/vue';
import { h, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import { SliderRoot, SliderThumb, SliderTrack } from '../index';
import { boxTrack, inputs, move, one, pair, press, release, root, values } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const first = (calls: unknown[][]): unknown[] => calls.map((call) => call[0]);

describe('Slider pointer', () => {
  it('a press at 75 percent sets 75, a drag to 25 ends there: changes, then one commit', async () => {
    const change = vi.fn();
    const commit = vi.fn();
    mountView(() => one({ defaultValue: 10, 'onUpdate:modelValue': change, onValueCommit: commit }));
    const track = boxTrack(200);
    await press(track, { clientX: 150 });
    expect(values()).toEqual(['75']);
    expect(root().hasAttribute('data-dragging')).toBe(true);
    expect(document.querySelector('.cck-slider__thumb')?.hasAttribute('data-dragging')).toBe(true);
    await move(track, { clientX: 100 });
    await move(track, { clientX: 70 });
    await move(track, { clientX: 50 });
    expect(commit).not.toHaveBeenCalled();
    await release(track, { clientX: 50 });
    expect(values()).toEqual(['25']);
    expect(first(change.mock.calls)).toEqual([75, 50, 35, 25]);
    expect(commit).toHaveBeenCalledTimes(1);
    expect(commit).toHaveBeenCalledWith(25);
    expect(root().hasAttribute('data-dragging')).toBe(false);
  });

  it('focuses the moved thumb, and a press without a change gives no commit', async () => {
    const commit = vi.fn();
    mountView(() => one({ defaultValue: 50, onValueCommit: commit }));
    const track = boxTrack(200);
    await press(track, { clientX: 100 });
    await release(track, { clientX: 100 });
    expect(document.activeElement).toBe(inputs()[0]);
    expect(commit).not.toHaveBeenCalled();
  });

  it('moves the nearer thumb of a range and keeps the thumbs from crossing', async () => {
    const commit = vi.fn();
    mountView(() => pair({ onValueCommit: commit }));
    const track = boxTrack(200);
    await press(track, { clientX: 180 });
    expect(values()).toEqual(['20', '90']);
    await move(track, { clientX: 20 });
    expect(values()).toEqual(['20', '20']);
    await release(track, { clientX: 20 });
    expect(commit).toHaveBeenCalledWith([20, 20]);
    expect(document.activeElement).toBe(inputs()[1]);
  });

  it('follows the vertical axis: the bottom is min', async () => {
    mountView(() => one({ orientation: 'vertical', defaultValue: 0 }));
    const track = boxTrack(200, true);
    await press(track, { clientY: 50 });
    expect(values()).toEqual(['75']);
    await release(track, { clientY: 50 });
  });

  it('ignores a secondary button, a second pointer, and the native input as target', async () => {
    const change = vi.fn();
    mountView(() => pair({ 'onUpdate:modelValue': change }));
    const track = boxTrack(200);
    await fireEvent.pointerDown(track, { clientX: 100, pointerId: 1, button: 2 });
    expect(change).not.toHaveBeenCalled();
    await press(track, { clientX: 190 }, 1);
    await press(track, { clientX: 10 }, 2);
    await move(track, { clientX: 10 }, 2);
    expect(values()).toEqual(['20', '95']);
    await release(track, { clientX: 95 }, 1);
    change.mockClear();
    await fireEvent.pointerDown(inputs()[0], { clientX: 100, pointerId: 3, button: 0 });
    expect(change).not.toHaveBeenCalled();
  });

  it('does nothing while disabled, and only focuses while read-only', async () => {
    const change = vi.fn();
    const disabled = ref(true);
    mountView(() =>
      one({
        defaultValue: 10,
        disabled: disabled.value,
        readonly: !disabled.value,
        'onUpdate:modelValue': change,
      }),
    );
    await press(boxTrack(200), { clientX: 150 });
    expect(values()).toEqual(['10']);
    expect(document.activeElement).not.toBe(inputs()[0]);
    disabled.value = false;
    await Promise.resolve();
    await press(boxTrack(200), { clientX: 150 });
    expect(values()).toEqual(['10']);
    expect(document.activeElement).toBe(inputs()[0]);
    expect(change).not.toHaveBeenCalled();
  });
});

describe('Slider keys', () => {
  it.each([
    ['{ArrowRight}', 51],
    ['{ArrowUp}', 51],
    ['{ArrowLeft}', 49],
    ['{ArrowDown}', 49],
    ['{PageUp}', 60],
    ['{PageDown}', 40],
    ['{Shift>}{ArrowRight}{/Shift}', 60],
    ['{Home}', 0],
    ['{End}', 100],
  ])('%s moves 50 to %i, with one change and one commit', async (keys, expected) => {
    const change = vi.fn();
    const commit = vi.fn();
    mountView(() => one({ defaultValue: 50, 'onUpdate:modelValue': change, onValueCommit: commit }));
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard(keys);
    expect(values()).toEqual([String(expected)]);
    expect(change.mock.calls).toEqual([[expected]]);
    expect(commit.mock.calls).toEqual([[expected]]);
  });

  it('uses largeStep, stops at the limits and gives nothing at the end', async () => {
    const commit = vi.fn();
    mountView(() => one({ defaultValue: 95, largeStep: 25, onValueCommit: commit }));
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{PageUp}');
    expect(values()).toEqual(['100']);
    commit.mockClear();
    await user.keyboard('{PageUp}');
    expect(commit).not.toHaveBeenCalled();
  });

  it('Home and End of a range stop at the neighbour; Tab goes start then end', async () => {
    mountView(() => pair({ minStepsBetweenThumbs: 5 }));
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).toBe(inputs()[0]);
    await user.keyboard('{End}');
    expect(values()).toEqual(['75', '80']);
    await user.tab();
    expect(document.activeElement).toBe(inputs()[1]);
    await user.keyboard('{Home}');
    expect(values()).toEqual(['75', '80']);
    await user.keyboard('{ArrowRight}');
    expect(values()).toEqual(['75', '81']);
  });

  it('changes nothing while read-only', async () => {
    const change = vi.fn();
    mountView(() => one({ defaultValue: 50, readonly: true, 'onUpdate:modelValue': change }));
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{ArrowRight}{End}');
    expect(values()).toEqual(['50']);
    expect(change).not.toHaveBeenCalled();
  });

  it('respects a key that the author prevented', async () => {
    const change = vi.fn();
    mountView(() =>
      h(SliderRoot, { ariaLabel: 'Volume', defaultValue: 50, 'onUpdate:modelValue': change }, () =>
        h(SliderTrack, null, () =>
          h(SliderThumb, {
            onKeydown: (event: KeyboardEvent) => {
              event.preventDefault();
            },
          }),
        ),
      ),
    );
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(change).not.toHaveBeenCalled();
  });
});

describe('Slider native input', () => {
  it('three input events are three changes and the change event is one commit', async () => {
    const change = vi.fn();
    const commit = vi.fn();
    mountView(() => one({ defaultValue: 10, 'onUpdate:modelValue': change, onValueCommit: commit }));
    const input = inputs()[0];
    for (const next of ['20', '30', '40']) await fireEvent.input(input, { target: { value: next } });
    expect(first(change.mock.calls)).toEqual([20, 30, 40]);
    expect(commit).not.toHaveBeenCalled();
    await fireEvent.change(input);
    expect(commit.mock.calls).toEqual([[40]]);
  });

  it('read-only: no change, no commit, and the input shows the state value again', async () => {
    const change = vi.fn();
    const commit = vi.fn();
    mountView(() => one({ defaultValue: 10, readonly: true, 'onUpdate:modelValue': change, onValueCommit: commit }));
    const input = inputs()[0];
    await fireEvent.input(input, { target: { value: '60' } });
    await fireEvent.change(input);
    expect(input.value).toBe('10');
    expect(change).not.toHaveBeenCalled();
    expect(commit).not.toHaveBeenCalled();
  });

  it('the browser clamps a native value to the limits of the input, so a thumb stops at its neighbour', async () => {
    const change = vi.fn();
    mountView(() => pair({ 'onUpdate:modelValue': change }));
    await fireEvent.input(inputs()[0], { target: { value: '95' } });
    expect(values()).toEqual(['80', '80']);
    expect(change).toHaveBeenCalledWith([80, 80]);
  });
});

describe('Slider controlled and uncontrolled', () => {
  it('a write from outside emits nothing, and the next user change emits the normalised value', async () => {
    const change = vi.fn();
    const value = ref(20);
    mountView(() => one({ modelValue: value.value, 'onUpdate:modelValue': change }));
    value.value = 30;
    await Promise.resolve();
    await Promise.resolve();
    expect(values()).toEqual(['30']);
    expect(change).not.toHaveBeenCalled();
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(change).toHaveBeenCalledWith(31);
    // The change shows at once over the value the parent keeps.
    expect(values()).toEqual(['31']);
  });

  it('follows a parent that sets the value from the event', async () => {
    const value = ref<number | readonly [number, number]>([20, 80]);
    mountView(() =>
      pair({
        modelValue: value.value,
        'onUpdate:modelValue': (next: number | readonly [number, number]) => {
          value.value = next;
        },
      }),
    );
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(values()).toEqual(['22', '80']);
    expect(value.value).toEqual([22, 80]);
  });

  it('keeps its own value without a bound model', async () => {
    mountView(() => one({ defaultValue: 5 }));
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(values()).toEqual(['6']);
  });
});
