// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubTopLayer } from '../../autocomplete/tests/fixtures';
import { must, nextTask } from './choice-fixtures';
import { rows, table, tree, type Row, type Source } from './disabled-while-focused-fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/**
 * What Chromium does when a commit of React disables the focused element: the focus goes to the body while React
 * ignores events, so no handler hears of it. jsdom does not blur a disabled element, so call it just before the
 * control is disabled.
 */
function loseFocusUnheard(): void {
  const stop = (event: Event): void => {
    event.stopImmediatePropagation();
  };
  window.addEventListener('blur', stop, true);
  window.addEventListener('focusout', stop, true);
  (document.activeElement as HTMLElement).blur();
  window.removeEventListener('blur', stop, true);
  window.removeEventListener('focusout', stop, true);
  expect(document.activeElement).toBe(document.body);
}

/** Renders the row with the focus in its control. */
function setup(
  row: Row,
  source: Source,
): { marks: () => boolean[]; setDisabled: (disabled: boolean) => Promise<void> } {
  const view = render(tree(row, source, false));
  const field = screen.getByTestId('field');
  const marked = [field, ...(row.root === undefined ? [] : [must(field.querySelector(row.root))])];
  act(() => {
    must(field.querySelector<HTMLElement>(row.target)).focus();
  });
  return {
    marks: () => marked.map((element) => element.hasAttribute('data-focused')),
    setDisabled: async (disabled) => {
      view.rerender(tree(row, source, disabled));
      // The control hears of its fieldset from a mutation observer.
      await act(nextTask);
    },
  };
}

describe('data-focused of a control that is disabled while it has the focus', () => {
  it.each(table)('$name: goes away and stays away after a missed blur, disabled by its $source', async (row) => {
    const { marks, setDisabled } = setup(row, row.source);
    expect(marks()).not.toContain(false);
    loseFocusUnheard();
    await setDisabled(true);
    expect(marks()).not.toContain(true);
    await setDisabled(false);
    expect(marks()).not.toContain(true);
  });

  it.each(rows)('$name: comes back when the control is enabled again before it lost the focus', async (row) => {
    const { marks, setDisabled } = setup(row, 'own prop');
    await setDisabled(true);
    expect(marks()).not.toContain(true);
    await setDisabled(false);
    expect(marks()).not.toContain(false);
  });
});
