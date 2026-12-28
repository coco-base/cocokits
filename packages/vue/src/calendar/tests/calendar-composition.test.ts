// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, ref, type VNode } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import {
  CalendarCell,
  CalendarCellTrigger,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHead,
  CalendarHeadCell,
  CalendarHeader,
  CalendarHeading,
  CalendarNext,
  CalendarPrev,
  CalendarRoot,
  CalendarViewTrigger,
  CalendarViewTriggerIcon,
  RangeCalendarRoot,
  type CalendarCellState,
} from '../index';
import { START, day, example, heading, query } from './fixtures';

afterEach(cleanup);

/** The whole calendar written out, part by part. */
function composed(props: Record<string, unknown> = {}): VNode {
  return h(CalendarRoot, { 'aria-label': 'Appointment date', defaultFocusedValue: START, ...props }, () => [
    h(CalendarHeader, null, () => [
      h(CalendarPrev),
      h(CalendarViewTrigger, null, () => [h(CalendarHeading), h(CalendarViewTriggerIcon)]),
      h(CalendarNext),
    ]),
    h(CalendarGrid, null, () => [
      h(CalendarGridHead, null, () => h(CalendarHeadCell)),
      h(CalendarGridBody, null, () => h(CalendarCell, null, () => h(CalendarCellTrigger))),
    ]),
  ]);
}

/** The markup with the generated ids replaced, so two renders compare equal. */
const markup = (html: string): string => html.replace(/v-\d+|v:\d+/g, 'ID').replace(/<!--[\s\S]*?-->/g, '');

describe('Calendar composition', () => {
  it('renders the same markup written out as from the root alone', () => {
    const plain = mountView(() => example());
    const plainHtml = markup(plain.container.innerHTML);
    cleanup();
    const written = mountView(() => composed());
    expect(markup(written.container.innerHTML)).toBe(plainHtml);
  });

  it('repeats the grid for every visible month', () => {
    const plain = mountView(() => example({ numberOfMonths: 2 }));
    const plainHtml = markup(plain.container.innerHTML);
    cleanup();
    const written = mountView(() => composed({ numberOfMonths: 2 }));
    expect(markup(written.container.innerHTML)).toBe(plainHtml);
    expect(screen.getAllByRole('grid')).toHaveLength(2);
  });

  it('gives the slots the weekday and the cell state', () => {
    const weekdays: string[] = [];
    const cells: CalendarCellState[] = [];
    mountView(() =>
      example({}, () =>
        h(CalendarGrid, null, () => [
          h(CalendarGridHead, null, {
            default: (weekday: { label: string }) => {
              weekdays.push(weekday.label);
              return h(CalendarHeadCell, null, () => weekday.label.slice(0, 2));
            },
          }),
          h(CalendarGridBody, null, {
            default: (cell: CalendarCellState) => {
              cells.push(cell);
              return h(CalendarCell, null, () =>
                h(CalendarCellTrigger, null, { default: (state: CalendarCellState) => `${state.text}!` }),
              );
            },
          }),
        ]),
      ),
    );
    expect(weekdays.slice(0, 7)).toEqual([
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ]);
    expect(document.querySelector('th')?.textContent).toBe('Su');
    expect(cells.length).toBeGreaterThanOrEqual(35);
    expect(cells[0]).toMatchObject({ view: 'day', outsideMonth: true });
    expect(day('2026-12-06').textContent).toBe('6!');
    expect(query('.cck-calendar__announcement').textContent).toBe('December 2026');
  });

  it('keeps the behaviour of a header button given `as` and `asChild`', async () => {
    mountView(() =>
      example({}, () => [
        h(CalendarHeader, null, () => [
          h(CalendarNext, { class: 'mine', 'data-extra': '1' }, () => 'Next'),
          h(CalendarPrev, { asChild: true }, () => h('a', { href: '#', class: 'link' }, 'Back')),
        ]),
        h(CalendarGrid),
      ]),
    );
    const button = screen.getByRole('button', { name: 'Next month' });
    expect(button.className).toBe('mine cck-calendar__next-trigger');
    expect(button.getAttribute('data-extra')).toBe('1');
    expect(button.textContent).toBe('Next');
    const link = query('a.link');
    expect(link.classList.contains('cck-calendar__prev-trigger')).toBe(true);
    expect(link.hasAttribute('type')).toBe(false);
    expect(link.textContent).toBe('Back');
    await userEvent.click(button);
    expect(query('.cck-calendar__announcement').textContent).toBe('January 2027');
    await userEvent.click(link);
    expect(query('.cck-calendar__announcement').textContent).toBe('December 2026');
  });

  it('keeps the own aria-label of the child of a header button with `asChild`', () => {
    mountView(() =>
      example({}, () => h(CalendarPrev, { asChild: true }, () => h('a', { href: '#', 'aria-label': 'Back' }, '<'))),
    );
    expect(query('a').getAttribute('aria-label')).toBe('Back');
  });

  it('keeps the computed name when the child of a button with `asChild` has an undefined aria-label', () => {
    mountView(() =>
      example({}, () => [
        h(CalendarPrev, { asChild: true }, () => h('button', { 'aria-label': undefined }, '<')),
        h(CalendarGrid, null, () =>
          h(CalendarGridBody, null, () =>
            h(CalendarCell, null, () =>
              h(CalendarCellTrigger, { asChild: true }, () => h('button', { 'aria-label': undefined }, 'x')),
            ),
          ),
        ),
      ]),
    );
    expect(query('.cck-calendar__prev-trigger').getAttribute('aria-label')).toBe('Previous month');
    expect(query('[data-value="2026-12-07"]').getAttribute('aria-label')).toBe('Monday, December 7, 2026');
  });

  it('gives the default content to an asChild part without children', () => {
    mountView(() =>
      example({}, () =>
        h(CalendarHeader, null, () => [
          h(CalendarViewTrigger, { asChild: true }, () => h('div', { role: 'button', class: 'own' })),
          h(CalendarNext, { as: 'span' }),
        ]),
      ),
    );
    expect(query('.own').textContent).toBe('December 2026');
    expect(query('span.cck-calendar__next-trigger').hasAttribute('type')).toBe(false);
  });

  it('renders the root with `as` and gives its slot the facts', () => {
    const state = vi.fn();
    mountView(() =>
      example({ as: 'section', disabled: true }, () => {
        return h(CalendarGrid, { 'data-probe': 'x' });
      }),
    );
    state();
    expect(query('section.cck-calendar').getAttribute('role')).toBe('group');
    expect(query('section.cck-calendar').hasAttribute('data-disabled')).toBe(true);
    expect(query('table').getAttribute('data-probe')).toBe('x');
    expect(query('.cck-calendar__announcement').textContent).toBe('December 2026');
  });

  it('lets a handler on the cell button veto the key', async () => {
    mountView(() =>
      example({}, () =>
        h(CalendarGrid, null, () =>
          h(CalendarGridBody, null, () =>
            h(CalendarCell, null, () =>
              h(CalendarCellTrigger, {
                onKeydown: (event: KeyboardEvent) => {
                  event.preventDefault();
                },
              }),
            ),
          ),
        ),
      ),
    );
    day('2026-12-06').focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(document.activeElement?.getAttribute('data-value')).toBe('2026-12-06');
  });

  it('takes the same parts under the Range calendar', () => {
    mountView(() =>
      h(RangeCalendarRoot, { 'aria-label': 'Trip', defaultFocusedValue: START }, () => [
        h(CalendarHeader, null, () => h(CalendarViewTrigger)),
        h(CalendarGrid),
      ]),
    );
    expect(query('table').getAttribute('aria-multiselectable')).toBe('true');
    expect(heading()).toBe('December 2026');
  });

  it('names the part that is used outside its parent', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(() => mountView(() => h(CalendarHeader))).toThrow(
      'CocoKits: <CalendarHeader> must be placed within <CalendarRoot or RangeCalendarRoot>.',
    );
    expect(() => mountView(() => example({}, () => h(CalendarGridBody)))).toThrow(
      'CocoKits: <CalendarGridBody> must be placed within <CalendarGrid>.',
    );
  });

  it('lets the own aria-label of the grid and the day button win, and takes the computed name again without it', async () => {
    const own = ref<string | undefined>('own');
    const numberOfMonths = ref(1);
    mountView(() =>
      example({ numberOfMonths: numberOfMonths.value }, () => [
        h(CalendarHeading),
        h(CalendarGrid, { 'aria-label': own.value }, () =>
          h(CalendarGridBody, null, () =>
            h(CalendarCell, null, () => h(CalendarCellTrigger, { 'aria-label': own.value })),
          ),
        ),
      ]),
    );
    const facts = (): (string | null)[] => [
      query('table').getAttribute('aria-label'),
      query('table').getAttribute('aria-labelledby'),
      query('[data-value="2026-12-07"]').getAttribute('aria-label'),
    ];
    expect(facts()).toEqual(['own', null, 'own']);
    own.value = 'changed';
    await nextTick();
    expect(facts()).toEqual(['changed', null, 'changed']);
    own.value = undefined;
    await nextTick();
    expect(facts()).toEqual([null, query('.cck-calendar__heading').id, 'Monday, December 7, 2026']);
    own.value = 'own';
    numberOfMonths.value = 2;
    await nextTick();
    expect(query('table').getAttribute('aria-label')).toBe('own');
    own.value = undefined;
    await nextTick();
    expect(query('table').getAttribute('aria-label')).toBe('December 2026');
  });

  it('lets the own aria-labelledby of the grid win, and names it by the heading again without it', async () => {
    const own = ref<string | undefined>('own');
    mountView(() => example({}, () => [h(CalendarHeading), h(CalendarGrid, { 'aria-labelledby': own.value })]));
    const labelledBy = (): string | null => query('table').getAttribute('aria-labelledby');
    expect(labelledBy()).toBe('own');
    own.value = 'changed';
    await nextTick();
    expect(labelledBy()).toBe('changed');
    own.value = undefined;
    await nextTick();
    expect(labelledBy()).toBe(query('.cck-calendar__heading').id);
  });

  it.each([
    ['an empty', ''],
    ['a null', null],
  ])('keeps the computed names with %s aria-label or aria-labelledby', (_name, own) => {
    const named = { 'aria-label': own };
    mountView(() =>
      example({}, () => [
        h(CalendarPrev, named),
        h(CalendarHeading),
        h(CalendarNext, named),
        h(CalendarViewTrigger, named),
        h(CalendarGrid, { ...named, 'aria-labelledby': own }, () =>
          h(CalendarGridBody, null, () => h(CalendarCell, null, () => h(CalendarCellTrigger, named))),
        ),
      ]),
    );
    const name = (selector: string): string | null => query(selector).getAttribute('aria-label');
    expect(name('.cck-calendar__prev-trigger')).toBe('Previous month');
    expect(name('.cck-calendar__next-trigger')).toBe('Next month');
    expect(name('.cck-calendar__view-trigger')).toBe('December 2026, choose month and year');
    expect(name('[data-value="2026-12-07"]')).toBe('Monday, December 7, 2026');
    expect(name('table')).toBeNull();
    expect(query('table').getAttribute('aria-labelledby')).toBe(query('.cck-calendar__heading').id);
  });
});
