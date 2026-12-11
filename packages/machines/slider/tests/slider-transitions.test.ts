import { describe, expect, it } from 'vitest';
import {
  getSliderKeyBinding,
  getSliderPointer,
  getSliderPointerValue,
  pickSliderThumb,
  sliderKeymap,
  sliderMeta,
  transitionSlider,
  type SliderEvent,
  type SliderGesture,
  type SliderProps,
  type SliderThumbIndex,
  type SliderTrackBox,
  type SliderValue,
} from '../index';

const base = (over: Partial<SliderProps> = {}): SliderProps => ({ baseId: 's1', ...over });
const track: SliderTrackBox = { start: 100, size: 200 };

const key = (thumb: SliderThumbIndex, name: string, shiftKey = false): SliderEvent => ({
  type: 'THUMB.KEY_DOWN',
  thumb,
  key: name,
  shiftKey,
  event: null,
});

const down = (
  pointer: number,
  over: Partial<Extract<SliderEvent, { type: 'TRACK.POINTER_DOWN' }>> = {},
): SliderEvent => ({
  type: 'TRACK.POINTER_DOWN',
  pointer,
  track,
  pointerId: 1,
  button: 0,
  event: null,
  ...over,
});

const move = (pointer: number, pointerId = 1): SliderEvent => ({
  type: 'TRACK.POINTER_MOVE',
  pointer,
  track,
  pointerId,
  event: null,
});

const up = (pointerId = 1): SliderEvent => ({ type: 'TRACK.POINTER_UP', pointerId, event: null });

describe('the keymap and the meta table agree', () => {
  const metaRows = sliderMeta.keyboard.map((row) => row.key).filter((row) => row !== 'Tab / Shift+Tab');
  const keymapRows = [...new Set(sliderKeymap.map((binding) => binding.row))];

  it('has the same rows in both directions', () => {
    expect([...metaRows].sort()).toEqual([...keymapRows].sort());
  });

  it('lists Tab as native', () => {
    expect(sliderMeta.keyboard.some((row) => row.key === 'Tab / Shift+Tab')).toBe(true);
  });
});

describe('getSliderKeyBinding', () => {
  it.each([
    { input: { key: 'ArrowRight' }, row: 'Right Arrow, Up Arrow' },
    { input: { key: 'ArrowUp' }, row: 'Right Arrow, Up Arrow' },
    { input: { key: 'ArrowLeft' }, row: 'Left Arrow, Down Arrow' },
    { input: { key: 'ArrowDown' }, row: 'Left Arrow, Down Arrow' },
    { input: { key: 'PageUp' }, row: 'Page Up / Page Down' },
    { input: { key: 'PageDown', shiftKey: true }, row: 'Page Up / Page Down' },
    { input: { key: 'ArrowRight', shiftKey: true }, row: 'Shift + an arrow key' },
    { input: { key: 'ArrowDown', shiftKey: true }, row: 'Shift + an arrow key' },
    { input: { key: 'Home' }, row: 'Home / End' },
    { input: { key: 'End' }, row: 'Home / End' },
  ])('finds $input.key', ({ input, row }) => {
    expect(getSliderKeyBinding(input)?.row).toBe(row);
  });

  it.each([
    { key: 'a' },
    { key: 'Tab' },
    { key: 'ArrowRight', ctrlKey: true },
    { key: 'ArrowRight', altKey: true },
    { key: 'Home', metaKey: true },
    { key: 'ArrowRight', isComposing: true },
  ])('ignores %o', (input) => {
    expect(getSliderKeyBinding(input)).toBeUndefined();
  });
});

describe('keys on one thumb (every row of the Keyboard table)', () => {
  const props = base({ min: 0, max: 100, step: 1, largeStep: 10 });
  it.each([
    // [key, shift, from, to]
    ['ArrowRight', false, 0, 1],
    ['ArrowRight', false, 50, 51],
    ['ArrowUp', false, 50, 51],
    ['ArrowLeft', false, 50, 49],
    ['ArrowDown', false, 50, 49],
    ['ArrowLeft', false, 0, undefined],
    ['ArrowRight', false, 100, undefined],
    ['PageUp', false, 50, 60],
    ['PageDown', false, 50, 40],
    ['PageUp', false, 95, 100],
    ['PageDown', false, 5, 0],
    ['ArrowRight', true, 50, 60],
    ['ArrowUp', true, 50, 60],
    ['ArrowLeft', true, 50, 40],
    ['ArrowDown', true, 50, 40],
    ['Home', false, 0, undefined],
    ['Home', false, 50, 0],
    ['Home', false, 100, 0],
    ['End', false, 0, 100],
    ['End', false, 50, 100],
    ['End', false, 100, undefined],
  ] as const)('%s (shift %s) from %i gives %s', (name, shift, from, to) => {
    const result = transitionSlider({ ...props, value: from }, key(0, name, shift));
    if (to === undefined) {
      expect(result).toEqual({});
    } else {
      expect(result).toEqual({ value: to, commit: to });
    }
  });

  it('uses 10 times the step as the large step by default', () => {
    expect(transitionSlider(base({ value: 0, step: 5 }), key(0, 'PageUp')).value).toBe(50);
  });

  it('snaps a large step that is off the grid', () => {
    expect(transitionSlider(base({ value: 0, step: 5, largeStep: 12 }), key(0, 'PageUp')).value).toBe(10);
  });

  it('keeps decimals exact', () => {
    expect(transitionSlider(base({ value: 0.2, min: 0, max: 1, step: 0.1 }), key(0, 'ArrowRight')).value).toBe(0.3);
  });

  it('does nothing for a key that is not handled', () => {
    expect(transitionSlider({ ...props, value: 5 }, key(0, 'a'))).toEqual({});
  });

  it.each([{ disabled: true }, { readOnly: true }])('changes nothing by keys while %o', (facts) => {
    expect(transitionSlider({ ...props, ...facts, value: 50 }, key(0, 'ArrowRight'))).toEqual({});
    expect(transitionSlider({ ...props, ...facts, value: 50 }, key(0, 'End'))).toEqual({});
  });

  it('moves the vertical slider with the same keys', () => {
    const vertical = { ...props, orientation: 'vertical' as const, value: 50 };
    expect(transitionSlider(vertical, key(0, 'ArrowUp')).value).toBe(51);
    expect(transitionSlider(vertical, key(0, 'ArrowDown')).value).toBe(49);
  });
});

describe('keys on a range', () => {
  const range = (value: SliderValue, over: Partial<SliderProps> = {}) => base({ value, ...over });

  it.each([
    { name: 'start ArrowRight', thumb: 0, key: 'ArrowRight', from: [20, 80], to: [21, 80] },
    { name: 'end ArrowRight', thumb: 1, key: 'ArrowRight', from: [20, 80], to: [20, 81] },
    { name: 'end ArrowLeft', thumb: 1, key: 'ArrowLeft', from: [20, 80], to: [20, 79] },
    { name: 'start Home', thumb: 0, key: 'Home', from: [20, 80], to: [0, 80] },
    { name: 'start End stops at the end thumb', thumb: 0, key: 'End', from: [20, 80], to: [80, 80] },
    { name: 'end Home stops at the start thumb', thumb: 1, key: 'Home', from: [20, 80], to: [20, 20] },
    { name: 'end End', thumb: 1, key: 'End', from: [20, 80], to: [20, 100] },
    { name: 'start PageUp stops at the end thumb', thumb: 0, key: 'PageUp', from: [75, 80], to: [80, 80] },
    { name: 'end PageDown stops at the start thumb', thumb: 1, key: 'PageDown', from: [20, 25], to: [20, 20] },
  ])('$name', ({ thumb, key: name, from, to }) => {
    const result = transitionSlider(range(from as unknown as SliderValue), key(thumb as SliderThumbIndex, name));
    expect(result.value).toEqual(to);
    expect(result.commit).toEqual(to);
  });

  it('never crosses and keeps minStepsBetweenThumbs', () => {
    const props = range([20, 30], { minStepsBetweenThumbs: 10 });
    expect(transitionSlider(props, key(0, 'ArrowRight'))).toEqual({});
    expect(transitionSlider(props, key(1, 'ArrowLeft'))).toEqual({});
    expect(transitionSlider(props, key(0, 'End'))).toEqual({});
    expect(transitionSlider(range([20, 40], { minStepsBetweenThumbs: 10 }), key(0, 'End')).value).toEqual([30, 40]);
    expect(transitionSlider(range([20, 40], { minStepsBetweenThumbs: 10 }), key(1, 'Home')).value).toEqual([20, 30]);
  });

  it('does nothing for a thumb that does not exist', () => {
    expect(transitionSlider(base({ value: 5 }), key(1, 'ArrowRight'))).toEqual({});
  });
});

describe('the pointer maths', () => {
  it.each([
    { pointer: 100, expected: 0 },
    { pointer: 200, expected: 50 },
    { pointer: 300, expected: 100 },
    { pointer: 0, expected: 0 },
    { pointer: 999, expected: 100 },
  ])('horizontal pointer $pointer is $expected', ({ pointer, expected }) => {
    expect(getSliderPointerValue(pointer, track, 'horizontal', { min: 0, max: 100 })).toBe(expected);
  });

  it('puts the lowest value at the bottom when vertical', () => {
    expect(getSliderPointerValue(300, track, 'vertical', { min: 0, max: 100 })).toBe(0);
    expect(getSliderPointerValue(100, track, 'vertical', { min: 0, max: 100 })).toBe(100);
    expect(getSliderPointerValue(250, track, 'vertical', { min: 0, max: 100 })).toBe(25);
  });

  it('gives min for a track of no size', () => {
    expect(getSliderPointerValue(5, { start: 0, size: 0 }, 'horizontal', { min: 3, max: 9 })).toBe(3);
  });

  it('reads the axis of the orientation from the event and the rect', () => {
    const point = { clientX: 10, clientY: 20 };
    const rect = { left: 1, top: 2, width: 30, height: 40 };
    expect(getSliderPointer('horizontal', point, rect)).toEqual({ pointer: 10, track: { start: 1, size: 30 } });
    expect(getSliderPointer('vertical', point, rect)).toEqual({ pointer: 20, track: { start: 2, size: 40 } });
  });

  it.each([
    { values: [50], target: 10, expected: 0 },
    { values: [20, 80], target: 30, expected: 0 },
    { values: [20, 80], target: 70, expected: 1 },
    { values: [20, 80], target: 50, expected: 0 },
    { values: [40, 40], target: 10, expected: 0 },
    { values: [40, 40], target: 90, expected: 1 },
    { values: [40, 40], target: 40, expected: 0 },
  ])('picks thumb $expected for $target among $values', ({ values, target, expected }) => {
    expect(pickSliderThumb(values, target)).toBe(expected);
  });
});

describe('the pointer start-state table', () => {
  // The track runs from pointer 100 (value 0) to 300 (value 100): a pointer p is the value (p - 100) / 2.
  const at = (value: number): number => 100 + value * 2;

  it.each([
    { name: 'one thumb, a press on the track', props: { value: 20 }, press: 75, thumb: 0, value: 75 },
    { name: 'one thumb, a press near the thumb', props: { value: 20 }, press: 21, thumb: 0, value: 21 },
    { name: 'range, nearer the start thumb', props: { value: [20, 80] }, press: 30, thumb: 0, value: [30, 80] },
    { name: 'range, nearer the end thumb', props: { value: [20, 80] }, press: 60, thumb: 1, value: [20, 60] },
    { name: 'range, same distance', props: { value: [20, 80] }, press: 50, thumb: 0, value: [50, 80] },
    { name: 'range, together, press before', props: { value: [40, 40] }, press: 10, thumb: 0, value: [10, 40] },
    { name: 'range, together, press after', props: { value: [40, 40] }, press: 90, thumb: 1, value: [40, 90] },
    {
      name: 'range with a gap, the press is held off the neighbour',
      props: { value: [20, 80], minStepsBetweenThumbs: 10 },
      press: 100,
      thumb: 1,
      value: [20, 100],
    },
    {
      name: 'range with a gap, the start cannot pass',
      props: { value: [20, 80], minStepsBetweenThumbs: 10 },
      press: 0,
      thumb: 0,
      value: [0, 80],
    },
  ])('$name', ({ props, press, thumb, value }) => {
    const state = base({ ...(props as Partial<SliderProps>) });
    const result = transitionSlider(state, down(at(press)));
    expect(result.value).toEqual(value);
    expect(result.focus).toBe(thumb);
    expect(result.capture).toBe(true);
    expect(result.gesture).toMatchObject({ kind: 'pointer', thumb, pointerId: 1 });
  });

  it('changes nothing for a press on the centre of a thumb but still starts the drag', () => {
    const result = transitionSlider(base({ value: 50 }), down(at(50)));
    expect(result.value).toBeUndefined();
    expect(result.gesture).toMatchObject({ thumb: 0 });
    expect(result.focus).toBe(0);
  });

  it('does nothing while disabled: no focus, no value, no drag', () => {
    expect(transitionSlider(base({ value: 20, disabled: true }), down(at(75)))).toEqual({});
  });

  it('only focuses the nearest thumb while read-only', () => {
    expect(transitionSlider(base({ value: [20, 80], readOnly: true }), down(at(70)))).toEqual({ focus: 1 });
    expect(transitionSlider(base({ value: 20, readOnly: true }), down(at(70)))).toEqual({ focus: 0 });
  });

  it('ignores a secondary button', () => {
    expect(transitionSlider(base({ value: 20 }), down(at(75), { button: 2 }))).toEqual({});
  });

  it('ignores a second pointer during a drag', () => {
    const gesture: SliderGesture = { kind: 'pointer', thumb: 0, startValue: 20, pointerId: 1 };
    expect(transitionSlider(base({ value: 20, gesture }), down(at(75), { pointerId: 2 }))).toEqual({});
    expect(transitionSlider(base({ value: 20, gesture }), move(at(75), 2))).toEqual({});
  });

  it('leaves a press on the native input to its own events', () => {
    expect(transitionSlider(base({ value: 20 }), down(at(75), { targetIsInput: true }))).toEqual({});
  });

  it('measures a vertical track from the bottom', () => {
    const state = base({ value: 0, orientation: 'vertical' });
    expect(transitionSlider(state, down(at(25))).value).toBe(75);
  });
});

describe('a drag', () => {
  it('gives changes while moving and exactly one commit at the end', () => {
    let state = base({ value: 20 });
    const changes: SliderValue[] = [];
    const commits: SliderValue[] = [];
    const run = (event: SliderEvent): void => {
      const result = transitionSlider(state, event);
      if (result.value !== undefined) {
        changes.push(result.value);
        state = { ...state, value: result.value };
      }
      if (result.commit !== undefined) commits.push(result.commit);
      if (result.gesture !== undefined) state = { ...state, gesture: result.gesture };
    };
    run(down(250));
    run(move(200));
    run(move(150));
    run(move(150));
    run(up());
    expect(changes).toEqual([75, 50, 25]);
    expect(commits).toEqual([25]);
    expect(state.gesture).toBeNull();
  });

  it('gives no commit for a press and release without a value change', () => {
    const start = base({ value: 50 });
    const pressed = transitionSlider(start, down(200));
    const released = transitionSlider({ ...start, gesture: pressed.gesture }, up());
    expect(released).toEqual({ gesture: null });
  });

  it('gives no commit when the value comes back to where it began', () => {
    const gesture: SliderGesture = { kind: 'pointer', thumb: 0, startValue: 50, pointerId: 1 };
    expect(transitionSlider(base({ value: 50, gesture }), up())).toEqual({ gesture: null });
  });

  it('commits the whole value of a range', () => {
    const gesture: SliderGesture = { kind: 'pointer', thumb: 1, startValue: [20, 80], pointerId: 1 };
    expect(transitionSlider(base({ value: [20, 60], gesture }), up())).toEqual({ gesture: null, commit: [20, 60] });
  });

  it('follows the pointer only for the dragged thumb', () => {
    const gesture: SliderGesture = { kind: 'pointer', thumb: 1, startValue: [20, 80], pointerId: 1 };
    expect(transitionSlider(base({ value: [20, 80], gesture }), move(100)).value).toEqual([20, 20]);
  });

  it('ignores moves and releases of another pointer or without a drag', () => {
    expect(transitionSlider(base({ value: 20 }), move(250))).toEqual({});
    expect(transitionSlider(base({ value: 20 }), up())).toEqual({});
    const gesture: SliderGesture = { kind: 'pointer', thumb: 0, startValue: 20, pointerId: 1 };
    expect(transitionSlider(base({ value: 20, gesture }), up(2))).toEqual({});
  });
});

describe('the native input path (direct use)', () => {
  const input = (value: number, thumb: SliderThumbIndex = 0): SliderEvent => ({
    type: 'INPUT.INPUT',
    thumb,
    value,
    event: null,
  });
  const change: SliderEvent = { type: 'INPUT.CHANGE', thumb: 0, event: null };

  it('gives three changes and one commit for three input events and one change', () => {
    let state = base({ value: 10 });
    const changes: SliderValue[] = [];
    const commits: SliderValue[] = [];
    const run = (event: SliderEvent): void => {
      const result = transitionSlider(state, event);
      if (result.value !== undefined) {
        changes.push(result.value);
        state = { ...state, value: result.value };
      }
      if (result.commit !== undefined) commits.push(result.commit);
      if (result.gesture !== undefined) state = { ...state, gesture: result.gesture };
    };
    run(input(11));
    run(input(12));
    run(input(13));
    run(change);
    expect(changes).toEqual([11, 12, 13]);
    expect(commits).toEqual([13]);
  });

  it('writes the state value back and emits nothing while read-only', () => {
    expect(transitionSlider(base({ value: 10, readOnly: true }), input(40))).toEqual({ writeBack: 0 });
  });

  it('writes a value beyond the neighbour limit back', () => {
    const result = transitionSlider(base({ value: [20, 40], minStepsBetweenThumbs: 5 }), input(39));
    expect(result.value).toEqual([35, 40]);
    expect(result.writeBack).toBe(0);
  });

  it('writes the value back when the neighbour refuses and the value does not change', () => {
    expect(transitionSlider(base({ value: [35, 40], minStepsBetweenThumbs: 5 }), input(39))).toEqual({ writeBack: 0 });
  });

  it('writes an off-grid number back after snapping it', () => {
    const result = transitionSlider(base({ value: 0, step: 10 }), input(14));
    expect(result.value).toBe(10);
    expect(result.writeBack).toBe(0);
  });

  it('gives no events for a disabled slider', () => {
    expect(transitionSlider(base({ value: 10, disabled: true }), input(20))).toEqual({});
  });

  it('gives no commit when the native change comes without a value change', () => {
    expect(transitionSlider(base({ value: 10 }), change)).toEqual({});
    const gesture: SliderGesture = { kind: 'native', thumb: 0, startValue: 10 };
    expect(transitionSlider(base({ value: 10, gesture }), change)).toEqual({ gesture: null });
  });

  it('moves a thumb of a range', () => {
    expect(transitionSlider(base({ value: [20, 80] }), input(90, 1)).value).toEqual([20, 90]);
  });
});

describe('VALUE.SET', () => {
  it('gives the normalised value when it differs', () => {
    expect(transitionSlider(base({ value: 10 }), { type: 'VALUE.SET', value: 25 })).toEqual({ value: 25 });
    expect(transitionSlider(base({ value: 10, max: 20 }), { type: 'VALUE.SET', value: 99 })).toEqual({ value: 20 });
  });

  it('gives nothing when the value is the one shown', () => {
    expect(transitionSlider(base({ value: 10 }), { type: 'VALUE.SET', value: 10 })).toEqual({});
  });
});
