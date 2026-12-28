// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, type ReactElement, type Ref } from 'react';
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import type { CalendarElement, CalendarRootBaseProps, CalendarRootProps, RangeCalendarRootProps } from '../index';
import { Example, RangeExample, day, query, tabStop } from './fixtures';

afterEach(cleanup);

const roots = [
  { name: 'Calendar', make: (props: CalendarRootBaseProps): ReactElement => <Example {...props} /> },
  { name: 'Range calendar', make: (props: CalendarRootBaseProps): ReactElement => <RangeExample {...props} /> },
];

describe.each(roots)('$name focus()', ({ make }) => {
  it('focuses the day with the tab stop and reports nothing', () => {
    const ref = createRef<CalendarElement>();
    const onFocusedValueChange = vi.fn();
    render(make({ ref, onFocusedValueChange }));
    ref.current?.focus();
    expect(document.activeElement).toBe(day('2026-12-06'));
    expect(onFocusedValueChange).not.toHaveBeenCalled();
  });

  it('passes its options to that element', () => {
    const ref = createRef<CalendarElement>();
    render(make({ ref }));
    const focus = vi.spyOn(day('2026-12-06'), 'focus');
    ref.current?.focus({ preventScroll: true });
    expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
  });

  it('follows the focus stop after a move', async () => {
    const ref = createRef<CalendarElement>();
    render(make({ ref }));
    day('2026-12-06').focus();
    await userEvent.keyboard('{ArrowRight}');
    day('2026-12-07').blur();
    ref.current?.focus();
    expect(document.activeElement).toBe(day('2026-12-07'));
  });

  it('focuses the cell of the shown view', () => {
    const ref = createRef<CalendarElement>();
    render(make({ ref, defaultView: 'month' }));
    ref.current?.focus();
    expect(document.activeElement).toBe(tabStop());
    expect(document.activeElement?.getAttribute('data-value')).toBe('2026-12-01');
  });

  it('does nothing in a disabled calendar', () => {
    const ref = createRef<CalendarElement>();
    render(make({ ref, disabled: true }));
    ref.current?.focus();
    expect(document.activeElement).toBe(document.body);
  });

  it('keeps the div as the ref, also with a callback ref and a rendered element', () => {
    const own = vi.fn<(element: HTMLDivElement | null) => void>();
    const inner = createRef<HTMLElement>();
    render(make({ ref: own, render: <section ref={inner} /> }));
    const root = query('.cck-calendar');
    expect(own).toHaveBeenCalledWith(root);
    expect(inner.current).toBe(root);
    root.focus();
    expect(document.activeElement).toBe(day('2026-12-06'));
  });
});

describe('CalendarElement', () => {
  it('is the type of the ref of both roots, and a ref to a div still fits', () => {
    expectTypeOf<CalendarElement>().toExtend<HTMLDivElement>();
    expectTypeOf<CalendarRootProps['ref']>().toEqualTypeOf<Ref<CalendarElement> | undefined>();
    expectTypeOf<RangeCalendarRootProps['ref']>().toEqualTypeOf<Ref<CalendarElement> | undefined>();
    expectTypeOf<Ref<HTMLDivElement>>().toExtend<CalendarRootProps['ref']>();
  });
});
