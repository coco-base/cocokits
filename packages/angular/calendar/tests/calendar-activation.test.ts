import { By } from '@angular/platform-browser';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CckCalendarImports } from '../index';
import { heading, must } from './helpers';

const imports = [...CckCalendarImports];
const veto = '(click)="$event.preventDefault()"';

/** The calendar of each part, with a consumer click handler that vetoes the activation of that part. */
const headerTemplate = (attributes: string): string => `
  <ng-template cckCalendarHeader>
    <button cckCalendarPrevTrigger ${attributes}></button>
    <button cckCalendarViewTrigger ${attributes}><cck-calendar-heading /></button>
    <button cckCalendarNextTrigger ${attributes}></button>
  </ng-template>`;

interface Part {
  readonly name: string;
  /** The calendar with a consumer `(click)` that calls `preventDefault()` on the part. */
  readonly vetoed: string;
  /** The calendar with no consumer handler; its part is found by `selector`. */
  readonly plain: string;
  readonly selector: string;
  /** What the part changes. */
  readonly observe: () => string;
  readonly before: string;
  readonly after: string;
}

const day = (): string => document.querySelector('cck-calendar')?.getAttribute('data-view') ?? '';
const picked = (): string => document.querySelector('[data-selected]')?.getAttribute('data-value') ?? 'none';

const parts: readonly Part[] = [
  {
    name: 'the cell trigger',
    vetoed: `<cck-calendar defaultFocusedValue="2026-12-05" aria-label="Date"><button cckCalendarCellTrigger ${veto} *cckCalendarCellDef="let cell">{{ cell.text }}</button></cck-calendar>`,
    plain: `<cck-calendar defaultFocusedValue="2026-12-05" aria-label="Date" />`,
    selector: 'button[data-value="2026-12-08"]:not([data-outside-month])',
    observe: picked,
    before: 'none',
    after: '2026-12-08',
  },
  {
    name: 'the previous button',
    vetoed: `<cck-calendar defaultFocusedValue="2026-12-05" aria-label="Date">${headerTemplate(veto)}</cck-calendar>`,
    plain: `<cck-calendar defaultFocusedValue="2026-12-05" aria-label="Date" />`,
    selector: 'button.cck-calendar__prev-trigger',
    observe: () => heading(),
    before: 'December 2026',
    after: 'November 2026',
  },
  {
    name: 'the next button',
    vetoed: `<cck-calendar defaultFocusedValue="2026-12-05" aria-label="Date">${headerTemplate(veto)}</cck-calendar>`,
    plain: `<cck-calendar defaultFocusedValue="2026-12-05" aria-label="Date" />`,
    selector: 'button.cck-calendar__next-trigger',
    observe: () => heading(),
    before: 'December 2026',
    after: 'January 2027',
  },
  {
    name: 'the view trigger',
    vetoed: `<cck-calendar defaultFocusedValue="2026-12-05" aria-label="Date">${headerTemplate(veto)}</cck-calendar>`,
    plain: `<cck-calendar defaultFocusedValue="2026-12-05" aria-label="Date" />`,
    selector: 'button.cck-calendar__view-trigger',
    observe: day,
    before: 'day',
    after: 'year',
  },
];

describe('Calendar activation', () => {
  it.each(parts)('a consumer click handler that prevents the default vetoes $name', async (part) => {
    const user = userEvent.setup();
    const { fixture } = await render(part.vetoed, { imports });
    expect(part.observe()).toBe(part.before);
    await user.click(must(document.querySelector<HTMLElement>(part.selector)));
    await fixture.whenStable();
    expect(part.observe()).toBe(part.before);
  });

  it.each(parts)('a click without a consumer handler activates $name once', async (part) => {
    const user = userEvent.setup();
    const { fixture } = await render(part.plain, { imports });
    await user.click(must(document.querySelector<HTMLElement>(part.selector)));
    await fixture.whenStable();
    expect(part.observe()).toBe(part.after);
  });

  // A click made before hydration reaches only the `host` listener; Angular marks the replayed event with phase 101.
  it.each(parts)('a replayed click activates $name once, and not when a listener prevented it', async (part) => {
    const { fixture } = await render(part.plain, { imports });
    const target = fixture.debugElement.query(By.css(part.selector));
    const replay = (prevent: boolean): MouseEvent => {
      const event = new MouseEvent('click', { cancelable: true });
      Object.defineProperty(event, 'eventPhase', { value: 101 });
      if (prevent) event.preventDefault();
      return event;
    };
    target.triggerEventHandler('click', replay(true));
    await Promise.resolve();
    await fixture.whenStable();
    expect(part.observe()).toBe(part.before);
    target.triggerEventHandler('click', replay(false));
    await Promise.resolve();
    await fixture.whenStable();
    expect(part.observe()).toBe(part.after);
  });
});
