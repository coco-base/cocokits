import type { RootOption } from './option-types';
import { rootSize } from './option-helpers';
import {
  badgeSizeDefaultMode,
  badgeSizeModes,
  themeActiveColorDefaultMode,
  themeActiveColorModes,
} from './generated/token-modes';

const BADGE_VARIANTS = ['rounded', 'rectangle'] as const;

/** The options of the Badge. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type BadgeOptions = Readonly<{
  /**
   * @cckValue rounded - Fully round ends.
   * @cckValue rectangle - Small round corners.
   */
  variant: RootOption<typeof BADGE_VARIANTS>;
  color: RootOption<typeof themeActiveColorModes>;
  size: RootOption<typeof badgeSizeModes>;
}>;

/** The options of the Badge. */
export const badgeOptions: BadgeOptions = {
  variant: {
    attrName: 'variant',
    values: BADGE_VARIANTS,
    default: 'rounded',
    partNames: ['root'],
    description: 'Pill or small radius.',
  },
  color: {
    attrName: 'cck-color',
    values: themeActiveColorModes,
    default: themeActiveColorDefaultMode,
    partNames: ['root'],
    description: 'Seven colors.',
  },
  size: rootSize(badgeSizeModes, badgeSizeDefaultMode, 'Four sizes.'),
};
