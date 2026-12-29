// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Chip } from '../../chip';
import { FormField } from '../../form-field';
import { strict } from '../../internal/tests/choice-fixtures';
import { blurToPage } from '../../internal/tests/focus-fixtures';
import { ChipList } from '../index';
import { listRoot, nextFrame, nextTask, removeOf } from './fixtures';

const onFocus = vi.fn();
const onBlur = vi.fn();

beforeEach(() => {
  onFocus.mockClear();
  onBlur.mockClear();
});
afterEach(cleanup);

type Mode = 'items' | 'written';
interface PageProps {
  readonly mode: Mode;
  readonly value: readonly string[];
  readonly readOnly?: boolean;
}
const page = ({ mode, value, readOnly = false }: PageProps): ReactElement => (
  <>
    {strict(
      <FormField data-testid="field">
        <ChipList
          aria-label="Tags"
          value={value}
          readOnly={readOnly}
          onValueChange={() => undefined}
          onFocus={onFocus}
          onBlur={onBlur}
        >
          {mode === 'written'
            ? value.map((entry) => (
                <Chip key={entry} removable>
                  {entry}
                </Chip>
              ))
            : undefined}
        </ChipList>
      </FormField>,
    )}
    <button type="button">after</button>
  </>
);

const settle = (): Promise<void> =>
  act(async () => {
    await nextTask();
    for (let frame = 0; frame < 3; frame++) await nextFrame();
  });
const after = (): HTMLElement => screen.getByText('after');
const isFocusedShown = (): boolean[] =>
  [listRoot(), screen.getByTestId('field')].map((element) => element.hasAttribute('data-focused'));

const leaves = [
  {
    leave: 'a press on the page, then the focus on another element',
    run: () => {
      blurToPage();
      after().focus();
    },
  },
  {
    leave: 'the focus on another element',
    run: () => {
      after().focus();
    },
  },
  { leave: 'a press on the page', run: blurToPage },
];
const changes = [
  { change: 'removes the chip that had the focus', next: { value: ['a'] } },
  { change: 'makes the list read-only', next: { value: ['a', 'b'], readOnly: true } },
];
const table = (['items', 'written'] as const).flatMap((mode) =>
  changes.flatMap((change) => leaves.map((leave) => ({ mode, ...change, ...leave }))),
);

describe('the user has left the list', () => {
  it.each(table)('$leave: the app $change ($mode), and the focus is left alone', async ({ mode, run, next }) => {
    const { rerender } = render(page({ mode, value: ['a', 'b'] }));
    act(() => {
      removeOf('b').focus();
    });
    act(run);
    await settle();
    const active = document.activeElement;
    expect(onBlur).toHaveBeenCalledTimes(1);
    onFocus.mockClear();

    rerender(page({ mode, ...next }));
    await settle();
    expect(document.activeElement).toBe(active);
    expect(onFocus).not.toHaveBeenCalled();
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(isFocusedShown()).toEqual([false, false]);
  });
});

describe('no event told that the focus went to another element', () => {
  it.each(changes)('leaves the focus alone when the app $change', async ({ next }) => {
    const { rerender } = render(page({ mode: 'items', value: ['a', 'b'] }));
    act(() => {
      removeOf('b').focus();
    });
    const swallow = (event: Event): void => {
      event.stopImmediatePropagation();
    };
    window.addEventListener('focusout', swallow, true);
    act(() => {
      after().focus();
    });
    window.removeEventListener('focusout', swallow, true);
    rerender(page({ mode: 'items', ...next }));
    await settle();
    expect(document.activeElement).toBe(after());
  });
});

describe('the window has lost the focus', () => {
  it('moves the focus of a removed chip to the text box, as the user comes back to it', async () => {
    const { rerender } = render(page({ mode: 'items', value: ['a', 'b'] }));
    act(() => {
      removeOf('b').focus();
    });
    // The element reports its blur and stays the active element.
    act(() => {
      removeOf('b').dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    });
    rerender(page({ mode: 'items', value: ['a'] }));
    await settle();
    expect(document.activeElement).toBe(screen.getByRole('textbox'));
  });
});
