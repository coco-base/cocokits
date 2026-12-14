import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CckDateFieldImports } from '../index';
import { segment } from './fixtures';

/** Moves focus the way a `focus()` call does in a browser: the `focusout` has no related target. */
function moveFocus(element: HTMLElement): void {
  document.activeElement?.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
  element.focus();
}

describe('Date field clearing by Backspace', () => {
  // A focus call between segments must not count as leaving the field, or the emptied segment comes back.
  it('empties every segment in turn when focus moves by focus() calls, and emits null', async () => {
    const holder: { value: Date | null } = { value: new Date(2027, 0, 20) };
    const { fixture } = await render(`<cck-date-field aria-label="x" locale="en-US" [(value)]="holder.value" />`, {
      imports: [...CckDateFieldImports],
      componentProperties: { holder },
    });
    for (const [unit, presses] of [
      ['month', 1],
      ['day', 2],
      ['year', 4],
    ] as const) {
      moveFocus(segment(unit));
      for (let count = 0; count < presses; count += 1) await userEvent.keyboard('{Backspace}');
    }
    await fixture.whenStable();
    expect(holder.value).toBeNull();
  });
});
