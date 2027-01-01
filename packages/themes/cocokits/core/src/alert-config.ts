import { themeActiveColorModes, alertSizeDefaultMode, alertSizeModes } from './generated/token-modes';
import { rootSize } from './option-helpers';
import type { RootOption } from './option-types';

/** The looks of the box: a tinted fill, a full fill or a border; no token collection holds them. */
const ALERT_VARIANTS = ['soft', 'solid', 'outline'] as const;

/**
 * The options of the Alert. It has no hover, focus or pressed look: it is a message, not a control. All three sit on
 * the root. Not an interface: an interface has no index signature, which `ThemeConfig` needs.
 */
export type AlertOptions = Readonly<{
  /**
   * @cckValue soft - A light fill.
   * @cckValue solid - A full fill.
   * @cckValue outline - A border and no fill.
   */
  variant: RootOption<typeof ALERT_VARIANTS>;
  color: RootOption<typeof themeActiveColorModes>;
  size: RootOption<typeof alertSizeModes>;
}>;

/** The options of the Alert. */
export const alertOptions: AlertOptions = {
  variant: {
    attrName: 'variant',
    values: ALERT_VARIANTS,
    default: 'soft',
    partNames: ['root'],
    description: 'Look of the box: a tinted fill, a full fill or a border.',
  },
  color: {
    attrName: 'cck-color',
    values: themeActiveColorModes,
    default: 'neutral',
    partNames: ['root'],
    description: 'Color family of the box, for a severity or a category.',
  },
  size: rootSize(
    alertSizeModes,
    alertSizeDefaultMode,
    'Padding and gaps. The text is smaller in sm, the icon is larger in lg.',
  ),
};
