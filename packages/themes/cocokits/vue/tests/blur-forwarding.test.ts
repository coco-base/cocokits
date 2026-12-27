// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/vue';
import { h, type Component } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ChipList,
  DateFieldRoot,
  DatePickerRoot,
  DateRangePickerRoot,
  NumberFieldInput,
  NumberFieldRoot,
  Radio,
  RadioGroup,
  SelectHeader,
  SelectRoot,
  SelectSearch,
  SliderRoot,
  SliderThumb,
  SliderTrack,
  TimeFieldRoot,
  TimePickerRoot,
} from '../src/index';
import { themed } from './helpers';
import { item, selectParts } from './select-parts';

/** jsdom has no top layer: the stub shows a popover, so the list of a Select can open. */
beforeEach(() => {
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    this.style.display = 'block';
  };
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(cleanup);

describe('blur of the themed groups', () => {
  it('forwards the blur of the radio group once when the focus leaves it', async () => {
    const onBlur = vi.fn();
    render(() =>
      h(RadioGroup, { ariaLabel: 'Plan', onBlur }, () => [h(Radio, { value: 'a' }), h(Radio, { value: 'b' })]),
    );
    const first = screen.getAllByRole('radio')[0];
    await fireEvent.focusIn(first);
    await fireEvent.focusOut(first, { relatedTarget: null });
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('forwards the blur of the chip list once when the focus leaves it', async () => {
    const onBlur = vi.fn();
    render(() => h(ChipList, { ariaLabel: 'Toppings', onBlur }));
    const input = screen.getByRole('textbox');
    await fireEvent.focusIn(input);
    await fireEvent.focusOut(input, { relatedTarget: null });
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('forwards the blur of the slider once when the focus leaves both thumbs', async () => {
    const onBlur = vi.fn();
    render(() =>
      h(SliderRoot, { ariaLabel: 'Price', defaultValue: [20, 80], onBlur }, () =>
        h(SliderTrack, null, () => [h(SliderThumb, { index: 0 }), h(SliderThumb, { index: 1 })]),
      ),
    );
    const [start, end] = screen.getAllByRole('slider');
    await fireEvent.focusIn(start);
    await fireEvent.focusOut(start, { relatedTarget: end });
    expect(onBlur).not.toHaveBeenCalled();
    await fireEvent.focusOut(end, { relatedTarget: null });
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['date field', DateFieldRoot],
    ['date picker', DatePickerRoot],
    ['date range picker', DateRangePickerRoot],
    ['time field', TimeFieldRoot],
    ['time picker', TimePickerRoot],
  ] as const)('forwards the root-level focus and blur of the %s once, not between its segments', async (_, Field) => {
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    render(themed(() => h(Field as Component, { ariaLabel: 'Field', onFocus, onBlur })));
    const [first, second] = screen.getAllByRole('spinbutton');
    await fireEvent.focusIn(first);
    await fireEvent.focusOut(first, { relatedTarget: second });
    await fireEvent.focusIn(second, { relatedTarget: first });
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).not.toHaveBeenCalled();
    await fireEvent.focusOut(second, { relatedTarget: null });
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('forwards the commit of the number field once when the input loses focus', async () => {
    const onUpdate = vi.fn();
    render(() =>
      h(NumberFieldRoot, { 'onUpdate:modelValue': onUpdate }, () => h(NumberFieldInput, { 'aria-label': 'Quantity' })),
    );
    const input = screen.getByRole('spinbutton');
    await fireEvent.focusIn(input);
    await fireEvent.update(input, '12');
    await fireEvent.focusOut(input, { relatedTarget: null });
    await fireEvent.blur(input);
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenCalledWith(12);
  });

  it('forwards the blur of the number field once when the focus leaves the input', () => {
    const onBlur = vi.fn();
    render(themed(() => h(NumberFieldRoot, { onBlur }, () => h(NumberFieldInput, { 'aria-label': 'Quantity' }))));
    const input = screen.getByRole('spinbutton');
    // The real focus moves, so a native listener that fell through to an element would be called too.
    input.focus();
    expect(onBlur).not.toHaveBeenCalled();
    input.blur();
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(onBlur).toHaveBeenCalledWith(expect.any(FocusEvent));
  });

  it('forwards the blur of the select once when the focus leaves it', async () => {
    const onBlur = vi.fn();
    render(themed(() => h(SelectRoot as Component, { onBlur }, () => selectParts())));
    const trigger = screen.getByRole('combobox');
    await fireEvent.focus(trigger);
    await fireEvent.blur(trigger, { relatedTarget: null });
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  describe('the select with a search', () => {
    const open = async (onBlur: () => void): Promise<void> => {
      render(
        themed(() =>
          h(SelectRoot as Component, { onBlur, filter: true }, () =>
            selectParts({ items: () => [h(SelectHeader, null, () => h(SelectSearch)), item('Cake'), item('Pizza')] }),
          ),
        ),
      );
      await fireEvent.click(screen.getByRole('combobox', { name: 'Dish' }));
      await screen.findByRole('listbox');
    };
    const dish = (): HTMLElement => screen.getByRole('combobox', { name: 'Dish' });
    const search = (): HTMLElement => screen.getByRole('combobox', { name: 'Search' });

    it('forwards one blur when the focus leaves from the trigger to outside', async () => {
      const onBlur = vi.fn();
      await open(onBlur);
      await fireEvent.blur(dish(), { relatedTarget: document.body });
      expect(onBlur).toHaveBeenCalledTimes(1);
    });

    it('forwards one blur when the focus leaves from the search to outside, and none to the trigger', async () => {
      const onBlur = vi.fn();
      await open(onBlur);
      await fireEvent.focusOut(search(), { relatedTarget: dish() });
      expect(onBlur).not.toHaveBeenCalled();
      await fireEvent.focusOut(search(), { relatedTarget: document.body });
      expect(onBlur).toHaveBeenCalledTimes(1);
    });

    it('forwards no blur when the focus moves from the trigger to the search', async () => {
      const onBlur = vi.fn();
      await open(onBlur);
      await fireEvent.blur(dish(), { relatedTarget: search() });
      expect(onBlur).not.toHaveBeenCalled();
    });
  });
});
