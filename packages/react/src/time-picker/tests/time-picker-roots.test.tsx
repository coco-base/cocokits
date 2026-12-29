// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PLACES, containerIn, findIn, type Place } from '../../internal/tests/root-places';
import { Picker, stubTopLayer } from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe.each(PLACES)('a time picker that becomes read-only with the focus on its trigger, in $modes', ({ modes }) => {
  it.each(['closed', 'open'])('list %s: the focus goes to the first segment', async (list) => {
    const container = containerIn(modes);
    const place = container.getRootNode() as Place;
    const { rerender } = render(<Picker />, { container });
    const trigger = findIn(place, '.cck-time-picker__trigger');
    trigger.focus();
    if (list === 'open') fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe(String(list === 'open'));
    expect(place.activeElement).toBe(trigger);
    rerender(<Picker readOnly />);
    await act(() => new Promise((resolve) => setTimeout(resolve, 40)));
    expect(place.activeElement).toBe(findIn(place, '[data-type="hour"]'));
  });
});
