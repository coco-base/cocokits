// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChipList, Radio, RadioGroup } from '../src/index';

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
});
