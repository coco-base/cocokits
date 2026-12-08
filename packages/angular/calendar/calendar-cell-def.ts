import { DestroyRef, Directive, TemplateRef, inject } from '@angular/core';
import { injectCckCalendarHost } from './calendar-host';
import type { CckCalendarCellContext } from './calendar-types';

/**
 * Your own markup for the day cell, in place of the default button. The calendar draws it in every cell of the day
 * view. Write a `button[cckCalendarCellTrigger]` in it: the button gets the cell's attributes, key handling and click,
 * and it takes no input.
 *
 * The template gets the state of the cell as `let cell`. The month and year views keep the default cells.
 *
 * @example
 * <cck-calendar aria-label="Delivery day">
 *   <button cckCalendarCellTrigger *cckCalendarCellDef="let cell">{{ cell.text }}</button>
 * </cck-calendar>
 * @cckTemplate ng-template[cckCalendarCellDef]
 */
@Directive({ selector: 'ng-template[cckCalendarCellDef]', exportAs: 'cckCalendarCellDef' })
export class CckCalendarCellDef {
  /**
   * Types the template context: the state of the cell is `cell`.
   *
   * @param directive - The directive the template belongs to.
   * @param context - The context the calendar renders the template with.
   * @returns Always `true`; only the type matters.
   */
  static ngTemplateContextGuard(directive: CckCalendarCellDef, context: unknown): context is CckCalendarCellContext {
    return directive instanceof CckCalendarCellDef && typeof context === 'object';
  }

  private readonly host = injectCckCalendarHost('cckCalendarCellDef');
  private readonly template = inject<TemplateRef<CckCalendarCellContext>>(TemplateRef);

  constructor() {
    this.host.cellTemplate.set(this.template);
    inject(DestroyRef).onDestroy(() => {
      this.host.cellTemplate.update((current) => (current === this.template ? null : current));
    });
  }
}
