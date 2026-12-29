// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { useState, type ReactElement } from 'react';
import { flushSync } from 'react-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubTopLayer } from '../../autocomplete/tests/fixtures';
import { must, nextFrame, nextTask } from './choice-fixtures';
import { rows, tree, type Row } from './disabled-while-focused-fixtures';
import { loseFocusUnheard } from './focus-fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const target = (row: Row): HTMLElement => must(screen.getByTestId('field').querySelector<HTMLElement>(row.target));
const marks = (): number => document.querySelectorAll('[data-focused]').length;
const settle = (): Promise<void> =>
  act(async () => {
    await nextTask();
    for (let frame = 0; frame < 3; frame++) await nextFrame();
  });

describe.each(rows)('$name, focused again by the blur handler of the app', (row) => {
  it('shows the focus, and starts a visit that ends once', async () => {
    const onBlur = vi.fn();
    let setDisabled: (disabled: boolean) => void = () => undefined;
    const App = (): ReactElement => {
      const [disabled, set] = useState(false);
      setDisabled = set;
      return tree(row, 'own prop', disabled, onBlur);
    };
    render(<App />);
    const element = target(row);
    act(() => {
      element.focus();
    });
    const shown = marks();
    expect(shown).toBeGreaterThan(0);
    act(() => {
      setDisabled(true);
    });
    onBlur.mockImplementationOnce(() => {
      flushSync(() => {
        setDisabled(false);
      });
      element.focus();
    });
    loseFocusUnheard();
    act(() => {
      element.dispatchEvent(new FocusEvent('blur', { composed: true }));
      element.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
    });
    await settle();
    expect(document.activeElement).toBe(element);
    expect(marks()).toBe(shown);
    expect(onBlur).toHaveBeenCalledTimes(1);

    act(() => {
      element.blur();
    });
    await settle();
    expect(marks()).toBe(0);
    expect(onBlur).toHaveBeenCalledTimes(2);
  });
});
