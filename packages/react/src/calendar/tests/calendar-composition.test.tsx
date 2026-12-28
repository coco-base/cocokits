// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Calendar, RangeCalendar, type CalendarCellState } from '../index';
import { Example, day, heading, query } from './fixtures';

afterEach(cleanup);

const START = new Date(2026, 11, 6);

function Composed(props: { readonly numberOfMonths?: number }): React.ReactElement {
  return (
    <Calendar.Root aria-label="Date" defaultFocusedValue={START} {...props}>
      <Calendar.Header>
        <Calendar.PrevTrigger />
        <Calendar.ViewTrigger>
          <Calendar.Heading />
          <Calendar.ViewTriggerIcon />
        </Calendar.ViewTrigger>
        <Calendar.NextTrigger />
      </Calendar.Header>
      <Calendar.Grid>
        <Calendar.GridHead>
          <Calendar.HeadCell />
        </Calendar.GridHead>
        <Calendar.GridBody>
          <Calendar.Cell>
            <Calendar.CellTrigger />
          </Calendar.Cell>
        </Calendar.GridBody>
      </Calendar.Grid>
    </Calendar.Root>
  );
}

/** The markup with the generated ids replaced, so two renders compare equal. */
const markup = (html: string): string => html.replace(/_r_[a-z0-9]+_/g, 'ID');

describe('Calendar composition', () => {
  it('renders the same markup written out as from the root alone', () => {
    const plain = render(<Example aria-label="Date" />);
    const plainHtml = markup(plain.container.innerHTML);
    const composed = render(<Composed />);
    expect(markup(composed.container.innerHTML)).toBe(plainHtml);
  });

  it('repeats the grid for every visible month', () => {
    const plain = render(<Example aria-label="Date" numberOfMonths={2} />);
    const plainHtml = markup(plain.container.innerHTML);
    const composed = render(<Composed numberOfMonths={2} />);
    expect(markup(composed.container.innerHTML)).toBe(plainHtml);
    expect(screen.getAllByRole('grid')).toHaveLength(4);
  });

  it('gives a function child the weekday and the cell state', () => {
    const weekdays: string[] = [];
    const cells: CalendarCellState[] = [];
    render(
      <Calendar.Root aria-label="Date" defaultFocusedValue={START}>
        <Calendar.Grid>
          <Calendar.GridHead>
            {(weekday) => {
              weekdays.push(weekday.label);
              return <Calendar.HeadCell>{weekday.label.slice(0, 2)}</Calendar.HeadCell>;
            }}
          </Calendar.GridHead>
          <Calendar.GridBody>
            {(cell) => {
              cells.push(cell);
              return (
                <Calendar.Cell>
                  <Calendar.CellTrigger>{(state) => `${state.text}!`}</Calendar.CellTrigger>
                </Calendar.Cell>
              );
            }}
          </Calendar.GridBody>
        </Calendar.Grid>
      </Calendar.Root>,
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

  it('keeps the behaviour when render replaces a header button', async () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Calendar.Root aria-label="Date" defaultFocusedValue={START}>
        <Calendar.Header>
          <Calendar.NextTrigger ref={ref} render={<button type="button" className="mine" data-extra="1" />}>
            Next
          </Calendar.NextTrigger>
        </Calendar.Header>
        <Calendar.Grid />
      </Calendar.Root>,
    );
    const button = screen.getByRole('button', { name: 'Next month' });
    expect(button.className).toBe('cck-calendar__next-trigger mine');
    expect(button.getAttribute('data-extra')).toBe('1');
    expect(ref.current).toBe(button);
    await userEvent.click(button);
    expect(heading()).toBe('');
    expect(query('.cck-calendar__announcement').textContent).toBe('January 2027');
  });

  it('renders the function form of render with all props and the state', () => {
    const render$ = vi.fn<(props: Record<string, unknown>, state: unknown) => ReactElement>((props) => (
      <section {...props} />
    ));
    render(<Calendar.Root aria-label="Date" defaultFocusedValue={START} disabled render={render$ as never} />);
    expect(query('section.cck-calendar').getAttribute('role')).toBe('group');
    expect(render$.mock.calls[0]?.[1]).toEqual({ view: 'day', disabled: true, readOnly: false });
  });

  it('merges className and the ref on the root', () => {
    const ref = createRef<HTMLDivElement>();
    render(<Example ref={ref} className="mine" />);
    expect(query('.cck-calendar').className).toBe('cck-calendar mine');
    expect(ref.current).toBe(query('.cck-calendar'));
  });

  it('lets a handler on the cell button veto the key', async () => {
    render(
      <Calendar.Root aria-label="Date" defaultFocusedValue={START}>
        <Calendar.Grid>
          <Calendar.GridBody>
            <Calendar.Cell>
              <Calendar.CellTrigger
                onKeyDown={(event) => {
                  event.preventDefault();
                }}
              />
            </Calendar.Cell>
          </Calendar.GridBody>
        </Calendar.Grid>
      </Calendar.Root>,
    );
    day('2026-12-06').focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(document.activeElement?.getAttribute('data-value')).toBe('2026-12-06');
  });

  it('takes the Calendar parts under the Range calendar', () => {
    render(
      <RangeCalendar.Root aria-label="Trip" defaultFocusedValue={START}>
        <Calendar.Header>
          <Calendar.ViewTrigger />
        </Calendar.Header>
        <Calendar.Grid />
      </RangeCalendar.Root>,
    );
    expect(query('table').getAttribute('aria-multiselectable')).toBe('true');
    expect(heading()).toBe('December 2026');
  });

  it('exposes Root and the twelve parts on the Calendar', () => {
    expect(Object.keys(Calendar)).toEqual([
      'Root',
      'Header',
      'PrevTrigger',
      'NextTrigger',
      'ViewTrigger',
      'ViewTriggerIcon',
      'Heading',
      'Grid',
      'GridHead',
      'GridBody',
      'HeadCell',
      'Cell',
      'CellTrigger',
    ]);
  });

  it('exposes only Root on the Range calendar', () => {
    expect(Object.keys(RangeCalendar)).toEqual(['Root']);
    // @ts-expect-error The parts inside a Range calendar are the Calendar parts.
    expect(RangeCalendar.Header).toBeUndefined();
  });

  it('names the part that is used outside its parent', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Calendar.Header />)).toThrow(
      'CocoKits: <Calendar.Header> must be placed within <Calendar.Root>.',
    );
    expect(() =>
      render(
        <Calendar.Root aria-label="Date">
          <Calendar.GridBody />
        </Calendar.Root>,
      ),
    ).toThrow('CocoKits: <Calendar.GridBody> must be placed within <Calendar.Grid>.');
    error.mockRestore();
  });

  it('lets the own aria-label of the grid and the day button win, and takes the computed name again without it', () => {
    const view = (own: string | undefined, numberOfMonths = 1): ReactElement => (
      <Calendar.Root aria-label="Date" defaultFocusedValue={START} numberOfMonths={numberOfMonths}>
        <Calendar.Heading />
        <Calendar.Grid aria-label={own}>
          <Calendar.GridBody>
            <Calendar.Cell>
              <Calendar.CellTrigger aria-label={own} />
            </Calendar.Cell>
          </Calendar.GridBody>
        </Calendar.Grid>
      </Calendar.Root>
    );
    const facts = (): (string | null)[] => [
      query('table').getAttribute('aria-label'),
      query('table').getAttribute('aria-labelledby'),
      query('[data-value="2026-12-07"]').getAttribute('aria-label'),
    ];
    const { rerender } = render(view('own'));
    expect(facts()).toEqual(['own', null, 'own']);
    rerender(view('changed'));
    expect(facts()).toEqual(['changed', null, 'changed']);
    rerender(view(undefined));
    expect(facts()).toEqual([null, query('.cck-calendar__heading').id, 'Monday, December 7, 2026']);
    rerender(view('own', 2));
    expect(query('table').getAttribute('aria-label')).toBe('own');
    rerender(view(undefined, 2));
    expect(query('table').getAttribute('aria-label')).toBe('December 2026');
  });

  it('lets the own aria-labelledby of the grid win, and names it by the heading again without it', () => {
    const view = (own: string | undefined): ReactElement => (
      <Calendar.Root aria-label="Date" defaultFocusedValue={START}>
        <Calendar.Heading />
        <Calendar.Grid aria-labelledby={own} />
      </Calendar.Root>
    );
    const labelledBy = (): string | null => query('table').getAttribute('aria-labelledby');
    const { rerender } = render(view('own'));
    expect(labelledBy()).toBe('own');
    rerender(view('changed'));
    expect(labelledBy()).toBe('changed');
    rerender(view(undefined));
    expect(labelledBy()).toBe(query('.cck-calendar__heading').id);
  });

  it.each([
    ['an empty', ''],
    ['a null', null as unknown as undefined],
  ])('keeps the computed names with %s aria-label or aria-labelledby', (_name, own) => {
    render(
      <Calendar.Root aria-label="Date" defaultFocusedValue={START}>
        <Calendar.PrevTrigger aria-label={own} />
        <Calendar.Heading />
        <Calendar.NextTrigger aria-label={own} />
        <Calendar.ViewTrigger aria-label={own} />
        <Calendar.Grid aria-label={own} aria-labelledby={own}>
          <Calendar.GridBody>
            <Calendar.Cell>
              <Calendar.CellTrigger aria-label={own} />
            </Calendar.Cell>
          </Calendar.GridBody>
        </Calendar.Grid>
      </Calendar.Root>,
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
