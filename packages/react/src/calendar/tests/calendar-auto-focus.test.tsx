// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CalendarRootBaseProps } from '../index';
import { Example, RangeExample, tabStop } from './fixtures';

afterEach(cleanup);

const roots = [
  { name: 'Calendar', make: (props: CalendarRootBaseProps): ReactElement => <Example {...props} /> },
  { name: 'Range calendar', make: (props: CalendarRootBaseProps): ReactElement => <RangeExample {...props} /> },
];

const focusedCell = (): string | null => document.activeElement?.getAttribute('data-value') ?? null;

describe.each(roots)('$name autoFocus', ({ make }) => {
  it('focuses the day with the tab stop after mount', () => {
    render(make({ autoFocus: true }));
    expect(document.activeElement).toBe(tabStop());
    expect(focusedCell()).toBe('2026-12-06');
  });

  it('works in StrictMode', () => {
    render(<StrictMode>{make({ autoFocus: true })}</StrictMode>);
    expect(focusedCell()).toBe('2026-12-06');
  });

  it('without it the focus stays', () => {
    render(make({}));
    expect(document.activeElement).toBe(document.body);
  });

  it('set to true later, the focus stays', () => {
    const { rerender } = render(make({ autoFocus: false }));
    rerender(make({ autoFocus: true }));
    expect(document.activeElement).toBe(document.body);
  });

  it.each([
    { view: 'month', expected: '2026-12-01' },
    { view: 'year', expected: '2026-01-01' },
  ] as const)('focuses the cell with the tab stop in the $view view', ({ view, expected }) => {
    render(make({ autoFocus: true, defaultView: view }));
    expect(focusedCell()).toBe(expected);
  });

  it('a disabled calendar takes no focus', () => {
    render(make({ autoFocus: true, disabled: true }));
    expect(document.activeElement).toBe(document.body);
  });

  it('server render does not throw', () => {
    expect(renderToString(make({ autoFocus: true }))).toContain('>December 2026</span>');
  });

  it('reports no focused date', () => {
    const onFocusedValueChange = vi.fn();
    render(make({ autoFocus: true, onFocusedValueChange }));
    expect(focusedCell()).toBe('2026-12-06');
    expect(onFocusedValueChange).not.toHaveBeenCalled();
  });
});
