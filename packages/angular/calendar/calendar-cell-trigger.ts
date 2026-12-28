import {
  Component,
  ElementRef,
  ViewEncapsulation,
  InjectionToken,
  computed,
  inject,
  input,
  type Signal,
} from '@angular/core';
import { afterReplay, bindAttrs, itemThemeAttrs, listenLast } from '@cocokits/angular-core';
import { calendarAnatomy, type CalendarCellState } from '@cocokits/machines/calendar';
import { injectCckCalendar } from './calendar-base';

/** The cell that a `cckCalendarCellTrigger` button belongs to. The cell gives it to its content and to the cell def template. @internal */
export interface CckCalendarCellHost {
  /** The state of the cell. */
  readonly cell: Signal<CalendarCellState>;
}

/** The nearest cell of a calendar. @internal */
export const CCK_CALENDAR_CELL = new InjectionToken<CckCalendarCellHost>('CCK_CALENDAR_CELL');

function injectCell(): Signal<CalendarCellState> {
  const host = inject(CCK_CALENDAR_CELL, { optional: true });
  if (!host) {
    throw new Error(
      'CocoKits: cckCalendarCellTrigger must be placed in a day cell, inside a <cck-calendar> or a <cck-range-calendar>.',
    );
  }
  return host.cell;
}

/**
 * The button of one day, month or year: the focus stop and the click target. The calendar draws it in every cell.
 * In a `*cckCalendarCellDef` template, write it on your own `button`.
 *
 * @remarks It takes its date and state from the cell it sits in, so it needs no input. An empty button shows the day
 * text; content you write inside it wins.
 *
 * @example
 * <button cckCalendarCellTrigger *cckCalendarCellDef="let cell">{{ cell.text }}</button>
 * @cckPart cellTrigger
 * @cckSlot default - Your own content for the cell, such as the day and a mark. When not set, the button shows the day text.
 */
@Component({
  selector: 'button[cckCalendarCellTrigger]',
  exportAs: 'cckCalendarCellTrigger',
  encapsulation: ViewEncapsulation.None,
  template: `<ng-content>{{ cell().text }}</ng-content>`,
  host: {
    '[class]': 'props().class',
    '[attr.type]': 'props().type',
    '[attr.tabindex]': 'props().tabIndex',
    '[attr.aria-label]': 'ariaLabel() || props()["aria-label"]',
    '[attr.aria-current]': 'props()["aria-current"]',
    '[attr.aria-disabled]': 'props()["aria-disabled"]',
    '[attr.aria-describedby]': 'props()["aria-describedby"]',
    '[attr.data-value]': 'props()["data-value"]',
    '[attr.data-selected]': 'props()["data-selected"]',
    '[attr.data-range-start]': 'props()["data-range-start"]',
    '[attr.data-range-end]': 'props()["data-range-end"]',
    '[attr.data-today]': 'props()["data-today"]',
    '[attr.data-weekend]': 'props()["data-weekend"]',
    '[attr.data-outside-month]': 'props()["data-outside-month"]',
    '[attr.data-unavailable]': 'props()["data-unavailable"]',
    '[attr.data-disabled]': 'props()["data-disabled"]',
    '(click)': 'replayed($event)',
    '(keydown)': 'props().onKeyDown($event)',
    '(pointerenter)': 'props().onPointerEnter()',
    '(focus)': 'props().onFocus()',
  },
})
export class CckCalendarCellTrigger {
  /**
   * The accessible name of the button, as `aria-label`. When not set, the full date names it.
   * Bind it as `[aria-label]`, not `[attr.aria-label]`.
   * @cckSemantic none
   * @cckParity The native attribute.
   */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

  private readonly calendar = injectCckCalendar('cckCalendarCellTrigger');
  protected readonly cell = injectCell();
  private readonly itemAttrs = itemThemeAttrs(calendarAnatomy);

  /** @internal */
  protected readonly props = computed(() => this.calendar.parts().cellTrigger(this.cell()));

  constructor() {
    const element = inject<ElementRef<Element>>(ElementRef).nativeElement;
    bindAttrs(element, () => this.itemAttrs('cellTrigger', { dayTone: this.cell().tone }));
    // After the consumer's own click listeners, so their `preventDefault()` vetoes the pick.
    listenLast(element, 'click', this.activate);
  }

  private readonly activate = (event: Event): void => {
    this.props().onClick(event);
  };

  /** A click made before hydration reaches only a `host` listener; `listenLast` does not see it. */
  protected replayed(event: Event): void {
    afterReplay(event, this.activate);
  }
}
