import { calendarIcon } from './pack/calendar';
import { checkIcon } from './pack/check';
import { chevronDownIcon } from './pack/chevron-down';
import { chevronLeftIcon } from './pack/chevron-left';
import { chevronRightIcon } from './pack/chevron-right';
import { chevronsLeftIcon } from './pack/chevrons-left';
import { chevronsRightIcon } from './pack/chevrons-right';
import { clockIcon } from './pack/clock';
import { closeIcon } from './pack/close';
import { minusIcon } from './pack/minus';
import { moreIcon } from './pack/more';
import { plusIcon } from './pack/plus';
import type { Icon } from './icon';

/** The names of the base icons. */
export type BaseIconName =
  | 'chevron-down'
  | 'chevron-left'
  | 'chevron-right'
  | 'chevrons-left'
  | 'chevrons-right'
  | 'check'
  | 'minus'
  | 'plus'
  | 'close'
  | 'more'
  | 'calendar'
  | 'clock';

/**
 * The icons every icon registry starts with, and the defaults of the unstyled components: a part with no content of
 * its own and no icon from the theme shows one of these.
 */
export const baseIcons: Readonly<Record<BaseIconName, Icon>> = {
  'chevron-down': chevronDownIcon,
  'chevron-left': chevronLeftIcon,
  'chevron-right': chevronRightIcon,
  'chevrons-left': chevronsLeftIcon,
  'chevrons-right': chevronsRightIcon,
  check: checkIcon,
  minus: minusIcon,
  plus: plusIcon,
  close: closeIcon,
  more: moreIcon,
  calendar: calendarIcon,
  clock: clockIcon,
};
