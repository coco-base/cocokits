// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from '@testing-library/vue';
import { h, nextTick, ref, type VNode } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import { SliderMark, SliderMarks, SliderRange, SliderRoot, SliderThumb, SliderTrack } from '../index';
import { boxTrack, inputs, press, release } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const marks = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('.cck-slider__mark')];

function slider(props: Record<string, unknown>, marksSlot?: () => VNode[], markProps: Record<string, unknown> = {}) {
  return h(SliderRoot, { ariaLabel: 'Level', ...props }, () =>
    h(SliderTrack, null, () => [
      h(SliderRange),
      h(SliderMarks, markProps, marksSlot),
      h(SliderThumb, { index: 0 }),
      ...(Array.isArray(props.defaultValue) ? [h(SliderThumb, { index: 1 })] : []),
    ]),
  );
}

describe('SliderMarks', () => {
  it('draws one mark at every step, hidden from assistive technology, with the places and the range', () => {
    mountView(() => slider({ defaultValue: 40, step: 10 }));
    const box = document.querySelector('.cck-slider__marks');
    expect(box?.getAttribute('aria-hidden')).toBe('true');
    expect(box?.getAttribute('data-orientation')).toBe('horizontal');
    expect(box?.parentElement?.className).toContain('cck-slider__track');
    expect(marks()).toHaveLength(11);
    expect(marks()[1]?.style.getPropertyValue('--slider-mark-position')).toBe('10%');
    expect(marks().map((mark) => mark.hasAttribute('data-in-range'))).toEqual(
      Array.from({ length: 11 }, (_, n) => n <= 4),
    );
  });

  it('marks only the values between the two thumbs of a range', () => {
    mountView(() => slider({ defaultValue: [20, 60], step: 10 }));
    const inRange = marks().flatMap((mark, n) => (mark.hasAttribute('data-in-range') ? [n * 10] : []));
    expect(inRange).toEqual([20, 30, 40, 50, 60]);
  });

  it('draws the written marks with their labels and no automatic ones', () => {
    mountView(() =>
      slider({ defaultValue: 30 }, () => [
        h(SliderMark, { value: 0 }, () => 'Low'),
        h(SliderMark, { value: 25 }, () => '25'),
        h(SliderMark, { value: 100 }),
      ]),
    );
    expect(marks().map((mark) => mark.textContent)).toEqual(['Low', '25', '']);
    expect(marks()[1]?.style.getPropertyValue('--slider-mark-position')).toBe('25%');
    expect(marks()[1]?.hasAttribute('data-in-range')).toBe(true);
    expect(marks()[2]?.hasAttribute('data-in-range')).toBe(false);
  });

  it('follows the root facts: orientation and disabled', () => {
    mountView(() =>
      slider({ defaultValue: 0, orientation: 'vertical', disabled: true }, () => [h(SliderMark, { value: 50 })]),
    );
    expect(marks()[0]?.getAttribute('data-orientation')).toBe('vertical');
    expect(marks()[0]?.hasAttribute('data-disabled')).toBe(true);
  });

  it('marks only the first step when the value is at the start', () => {
    mountView(() => slider({ defaultValue: 0, step: 50 }));
    expect(marks().map((mark) => mark.hasAttribute('data-in-range'))).toEqual([true, false, false]);
  });

  it('hides a mark outside the scale and warns once in development', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mountView(() =>
      slider({}, () => [h(SliderMark, { value: 150 }, () => '150'), h(SliderMark, { value: Number.NaN })]),
    );
    expect(marks().every((mark) => mark.hasAttribute('hidden'))).toBe(true);
    expect(warn).toHaveBeenCalledTimes(2);
    expect(String(warn.mock.calls[0]?.[0])).toContain('outside the scale');
  });

  it('warns once for more than 100 automatic marks, and not for 51', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mountView(() => slider({ defaultValue: 40, step: 2 }));
    expect(warn).not.toHaveBeenCalled();
    cleanup();
    mountView(() => slider({ defaultValue: 40, step: 1 }));
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('automatic marks');
  });

  it('logs each mark warning once per mark, also when it comes back', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const value = ref(150);
    mountView(() => slider({}, () => [h(SliderMark, { value: value.value })]));
    for (const next of [50, 150]) {
      value.value = next;
      await nextTick();
    }
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('gives the 50 mark data-in-range when the value moves from 49 to 50', async () => {
    mountView(() =>
      slider({ defaultValue: 49 }, () => [
        h(SliderMark, { value: 0 }),
        h(SliderMark, { value: 50 }, () => 'Half'),
        h(SliderMark, { value: 100 }),
      ]),
    );
    expect(marks()[1]?.hasAttribute('data-in-range')).toBe(false);
    await fireEvent.keyDown(inputs()[0], { key: 'ArrowRight' });
    expect(inputs()[0].value).toBe('50');
    expect(marks()[1]?.hasAttribute('data-in-range')).toBe(true);
  });

  it('a press on the label of a mark at 75 percent sets 75 once and focuses the thumb', async () => {
    const change = vi.fn();
    mountView(() =>
      slider({ defaultValue: 10, 'onUpdate:modelValue': change }, () => [h(SliderMark, { value: 75 }, () => 'High')]),
    );
    const track = boxTrack(200);
    await press(screen.getByText('High'), { clientX: 150 });
    await release(track, { clientX: 150 });
    expect(inputs()[0].value).toBe('75');
    expect(change.mock.calls).toEqual([[75]]);
    expect(document.activeElement).toBe(inputs()[0]);
  });

  it('merges class, style and attributes, and supports as', () => {
    mountView(() =>
      slider(
        { defaultValue: 10 },
        () => [
          h(SliderMark, { value: 10, class: 'm', style: { color: 'red' } }),
          h(SliderMark, { value: 20, as: 'i' }),
        ],
        { class: 'mine', 'data-x': '1' },
      ),
    );
    const box = document.querySelector<HTMLElement>('.cck-slider__marks');
    expect(box?.classList.contains('mine')).toBe(true);
    expect(box?.classList.contains('cck-slider__marks')).toBe(true);
    expect(box?.getAttribute('data-x')).toBe('1');
    expect(marks()[0]?.classList.contains('m')).toBe(true);
    expect(marks()[0]?.classList.contains('cck-slider__mark')).toBe(true);
    expect(marks()[0]?.style.color).toBe('red');
    expect(marks()[0]?.style.getPropertyValue('--slider-mark-position')).toBe('10%');
    expect(marks()[1]?.localName).toBe('i');
  });

  it('needs a SliderRoot', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(() => mountView(() => h(SliderMarks))).toThrow('must be used inside <SliderRoot>');
  });
});
