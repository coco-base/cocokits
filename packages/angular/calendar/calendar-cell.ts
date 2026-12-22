import { NgTemplateOutlet } from '@angular/common';
import { Component, ElementRef, Injector, ViewEncapsulation, computed, forwardRef, inject, input } from '@angular/core';
import { CckAttrs, bindAttrs } from '@cocokits/angular-core';
import type { CalendarCellState } from '@cocokits/machines/calendar';
import { CCK_CALENDAR, injectCckCalendar } from './calendar-base';
import { CCK_CALENDAR_CELL, CckCalendarCellTrigger, type CckCalendarCellHost } from './calendar-cell-trigger';

/**
 * One `td` of a grid: the `cell` part, its button and its hidden description. The calendar writes it for every day,
 * month and year. In the day view it shows the template of `*cckCalendarCellDef` when there is one.
 *
 * @internal
 */
@Component({
  selector: 'td[cckCalendarCell]',
  encapsulation: ViewEncapsulation.None,
  imports: [CckAttrs, CckCalendarCellTrigger, NgTemplateOutlet],
  providers: [{ provide: CCK_CALENDAR_CELL, useExisting: forwardRef(() => CckCalendarCell) }],
  host: {
    '[class]': 'props().class',
    '[attr.role]': 'props().role',
    '[attr.aria-selected]': 'props()["aria-selected"]',
  },
  template: `
    @if (template(); as def) {
      <ng-container
        [ngTemplateOutlet]="def"
        [ngTemplateOutletContext]="{ $implicit: cell() }"
        [ngTemplateOutletInjector]="injector"
      />
    } @else {
      <button cckCalendarCellTrigger></button>
    }
    @if (description(); as text) {
      <span [class]="text.class" [cckAttrs]="calendar._theme().cellDescription" [attr.id]="text.id" hidden>{{
        text.text
      }}</span>
    }
  `,
})
export class CckCalendarCell implements CckCalendarCellHost {
  /** The state of the cell. */
  readonly cell = input.required<CalendarCellState>({ alias: 'cckCalendarCell' });

  /** @internal */
  protected readonly calendar = injectCckCalendar('cell');

  /** Gives the cell def template this cell and its calendar, wherever the template is written. */
  protected readonly injector = Injector.create({
    providers: [
      { provide: CCK_CALENDAR_CELL, useValue: this },
      { provide: CCK_CALENDAR, useValue: this.calendar },
    ],
    parent: inject(Injector),
  });

  protected readonly props = computed(() => this.calendar.parts().cell(this.cell()));
  protected readonly description = computed(() => this.calendar.parts().cellDescription(this.cell()));
  protected readonly template = computed(() => (this.cell().view === 'day' ? this.calendar._cellTemplate() : null));

  constructor() {
    bindAttrs(inject<ElementRef<Element>>(ElementRef).nativeElement, () => this.calendar._theme().cell);
  }
}
