import type { Type } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { CckAttrs } from '@cocokits/angular-core';
import { CckCalendar, CckRangeCalendar } from '@cocokits/angular/calendar';
import { CckPopoverContent, CckPopoverTrigger } from '@cocokits/angular/popover';
import { CckSvgIcon } from '@cocokits/angular/svg-icon';
import { CckDatePickerField } from './date-picker-field';

/** What the template of both roots uses. @internal */
export const DATE_PICKER_LAYOUT_IMPORTS: Type<unknown>[] = [
  CckAttrs,
  NgTemplateOutlet,
  CckDatePickerField,
  CckPopoverTrigger,
  CckPopoverContent,
  CckCalendar,
  CckRangeCalendar,
  CckSvgIcon,
];
