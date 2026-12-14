// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { afterEach, describe, expect, it } from 'vitest';
import { ref } from 'vue';
import { mountView } from '../../internal/tests/mount-helpers';
import { day, segment } from './fixtures';

afterEach(cleanup);

/** Moves focus the way a `focus()` call does in a browser: the `focusout` has no related target. */
function moveFocus(element: HTMLElement): void {
  document.activeElement?.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
  element.focus();
}

describe('DateField clearing by Backspace', () => {
  // A focus call between segments must not count as leaving the field, or the emptied segment comes back.
  it('empties every segment in turn when focus moves by focus() calls, and writes null', async () => {
    const user = userEvent.setup();
    const value = ref<Date | null>(new Date(2027, 0, 20));
    mountView(() =>
      day({
        modelValue: value.value,
        'onUpdate:modelValue': (next: Date | null) => {
          value.value = next;
        },
      }),
    );
    for (const [unit, presses] of [
      ['month', 1],
      ['day', 2],
      ['year', 4],
    ] as const) {
      moveFocus(segment(unit));
      for (let count = 0; count < presses; count += 1) await user.keyboard('{Backspace}');
    }
    expect(value.value).toBeNull();
  });
});
