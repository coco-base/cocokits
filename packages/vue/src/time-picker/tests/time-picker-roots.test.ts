// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/vue';
import { ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { view } from '../../internal/tests/mount-helpers';
import { PLACES, containerIn, findIn, type Place } from '../../internal/tests/root-places';
import { picker, stubTopLayer } from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 40));

describe.each(PLACES)('a time picker that becomes read-only with the focus on its trigger, in $modes', ({ modes }) => {
  it.each(['closed', 'open'])('list %s: the focus goes to the first segment', async (list) => {
    const container = containerIn(modes);
    const place = container.getRootNode() as Place;
    const readonly = ref(false);
    render(
      view(() => picker({ readonly: readonly.value })),
      { container },
    );
    const trigger = findIn(place, '.cck-time-picker__trigger');
    trigger.focus();
    if (list === 'open') await fireEvent.click(trigger);
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe(String(list === 'open'));
    expect(place.activeElement).toBe(trigger);
    readonly.value = true;
    await settle();
    expect(place.activeElement).toBe(findIn(place, '[data-type="hour"]'));
  });
});
