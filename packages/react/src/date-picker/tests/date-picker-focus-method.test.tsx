// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DatePickerElement } from '../index';
import { must, Picker, RangePicker, root, spinbuttons, stubTopLayer } from './fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe.each([
  { name: 'DatePicker', Example: Picker },
  { name: 'DateRangePicker', Example: RangePicker },
])('focus() of the $name', ({ Example }) => {
  it('focuses the first segment with the given options', () => {
    const ref = createRef<DatePickerElement>();
    render(<Example ref={ref} />);
    expect(ref.current).toBe(root());
    const first = must(spinbuttons()[0]);
    const focus = vi.spyOn(first, 'focus');
    act(() => {
      ref.current?.focus({ preventScroll: true });
    });
    expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
    expect(document.activeElement).toBe(first);
  });
});
