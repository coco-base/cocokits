import { DestroyRef, Directive, TemplateRef, inject } from '@angular/core';
import { injectCckCalendarHost } from './calendar-host';

/**
 * Your own markup for the header, in place of the default one. The calendar draws it inside the header part. Place
 * the parts of the default header in it, in any order and beside your own content: `button[cckCalendarPrevTrigger]`,
 * `button[cckCalendarNextTrigger]`, `button[cckCalendarViewTrigger]`, `cck-calendar-heading` and
 * `cck-calendar-view-trigger-icon`. They work as the default ones do.
 *
 * @example
 * <cck-calendar aria-label="Report period">
 *   <ng-template cckCalendarHeader>
 *     <button cckCalendarViewTrigger>
 *       <cck-calendar-heading />
 *       <cck-calendar-view-trigger-icon />
 *     </button>
 *     <button cckCalendarPrevTrigger></button>
 *     <button cckCalendarNextTrigger></button>
 *   </ng-template>
 * </cck-calendar>
 * @cckTemplate ng-template[cckCalendarHeader]
 */
@Directive({ selector: 'ng-template[cckCalendarHeader]', exportAs: 'cckCalendarHeader' })
export class CckCalendarHeader {
  private readonly host = injectCckCalendarHost('cckCalendarHeader');
  private readonly template = inject<TemplateRef<void>>(TemplateRef);

  constructor() {
    this.host.headerTemplate.set(this.template);
    inject(DestroyRef).onDestroy(() => {
      this.host.headerTemplate.update((current) => (current === this.template ? null : current));
    });
  }
}
