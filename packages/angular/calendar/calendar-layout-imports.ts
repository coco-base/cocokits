import { NgTemplateOutlet } from '@angular/common';
import { CckAttrs } from '@cocokits/angular-core';
import { CckCalendarCell } from './calendar-cell';
import { CckCalendarCellTrigger } from './calendar-cell-trigger';
import { CckCalendarHeading } from './calendar-heading';
import { CckCalendarNextTrigger, CckCalendarPrevTrigger } from './calendar-pager';
import { CckCalendarViewTrigger } from './calendar-view-trigger';
import { CckCalendarViewTriggerIcon } from './calendar-view-trigger-icon';

/** What the one template file of both roots uses. @internal */
export const CALENDAR_LAYOUT_IMPORTS = [
  CckAttrs,
  NgTemplateOutlet,
  CckCalendarCell,
  CckCalendarCellTrigger,
  CckCalendarHeading,
  CckCalendarNextTrigger,
  CckCalendarPrevTrigger,
  CckCalendarViewTrigger,
  CckCalendarViewTriggerIcon,
];
