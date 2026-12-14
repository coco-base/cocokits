// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { Day, segment } from './fixtures';

afterEach(cleanup);

/** Moves focus the way a `focus()` call does in a browser: the `focusout` has no related target. */
function moveFocus(element: HTMLElement): void {
  document.activeElement?.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
  element.focus();
}

/** A field bound to a state that a button also sets, the way a story binds it. */
function Bound(): ReactElement {
  const [value, setValue] = useState<Date | null>(new Date(2026, 11, 5));
  return (
    <>
      <Day value={value} onValueChange={setValue} />
      <button
        type="button"
        onClick={() => {
          setValue(new Date(2027, 0, 20));
        }}
      >
        Set day
      </button>
      <p>State: {value === null ? 'none' : value.toLocaleDateString('en-US')}</p>
    </>
  );
}

describe('DateField clearing by Backspace', () => {
  // A focus call between segments must not count as leaving the field, or the emptied segment comes back.
  it('empties a bound field segment by segment and writes none', async () => {
    const user = userEvent.setup();
    render(<Bound />);
    moveFocus(segment('month'));
    await user.keyboard('11');
    moveFocus(segment('day'));
    await user.keyboard('{ArrowUp}');
    await user.click(screen.getByRole('button', { name: 'Set day' }));
    for (const [unit, presses] of [
      ['month', 1],
      ['day', 2],
      ['year', 4],
    ] as const) {
      moveFocus(segment(unit));
      for (let count = 0; count < presses; count += 1) await user.keyboard('{Backspace}');
    }
    expect(screen.getByText(/^State:/).textContent).toBe('State: none');
  });
});
